const { pool } = require('../config/database');

/**
 * What a backup file holds. `key` is what makes a row the same row: it is updated on restore instead of added twice.
 * A new table with personal data must be added here (or to NOT_IN_BACKUP).
 *   shared: true   the table has no user_id
 *   skip           columns that stay out of the file
 */
const BACKUP_TABLES = [
  { name: 'notes', label: 'Notes', key: ['id'] },
  { name: 'interview_questions', label: 'Interview questions', key: ['id'] },
  { name: 'todos', label: 'Tasks', key: ['id'] },
  { name: 'learning_resources', label: 'Learning items', key: ['id'] },
  { name: 'bookmarks', label: 'Bookmarks', key: ['id'] },
  { name: 'projects', label: 'Projects', key: ['id'] },
  { name: 'portfolio_config', label: 'Portfolio content', key: ['user_id'], skip: ['id'] },
  { name: 'resume_data', label: 'Resume', key: ['user_id'], skip: ['id'] },
  // Before job_applications, which point to them
  { name: 'resume_versions', label: 'Resume versions', key: ['id'] },
  { name: 'job_applications', label: 'Job applications', key: ['id'] },
  { name: 'snippets', label: 'Code snippets', key: ['id'] },
  { name: 'job_hidden', label: 'Hidden job openings', key: ['user_id', 'job_id'] },
  { name: 'job_answers', label: 'Application answers', key: ['user_id'] },
  { name: 'prep_days', label: 'Prep days', key: ['user_id', 'plan_day'] },
  { name: 'prep_reviews', label: 'Question ratings', key: ['user_id', 'question_key'] },
  { name: 'prep_activity', label: 'Prep history', key: ['user_id', 'day'] },
  { name: 'prep_mocks', label: 'Mock interviews', key: ['id'] },
  { name: 'contact_messages', label: 'Contact messages', key: ['id'], shared: true, skip: ['ip_address'] },
  { name: 'user_notification_settings', label: 'Notification settings', key: ['user_id'], skip: ['reminder_sent_on'] },
  { name: 'site_visits', label: 'Visitor numbers', key: ['day', 'kind', 'source', 'device'], shared: true },
];

/** Sign-in data and logs: never written to a file. */
const NOT_IN_BACKUP = ['users', 'otps', 'refresh_tokens', 'user_sessions', 'user_push_tokens', 'audit_logs', 'notifications', 'site_visit_marks', 'job_feed', 'job_feed_state'];

const FILE_TYPE = 'shivakumar-workspace-backup';
const FILE_VERSION = 1;

class BadBackup extends Error {}

/** Runs `work` in one transaction: everything happens, or nothing. */
const inTransaction = async (begin, work) => {
  const client = await pool.connect();
  try {
    await client.query(begin);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};

const columnsOf = async (client, table) => {
  const { rows } = await client.query(
    'SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1 ORDER BY ordinal_position',
    [table.name]
  );
  return rows.map((r) => r.column_name).filter((c) => c !== 'user_id' && !table.skip?.includes(c));
};

const readAll = async (client, userId) => {
  const data = {};
  for (const table of BACKUP_TABLES) {
    const columns = (await columnsOf(client, table)).map((c) => `t."${c}"`).join(', ');
    const { rows } = await client.query(
      `SELECT COALESCE(json_agg(row_to_json(r)), '[]'::json) AS list
         FROM (SELECT ${columns} FROM ${table.name} t ${table.shared ? '' : 'WHERE t.user_id = $1'}) r`,
      table.shared ? [] : [userId]
    );
    data[table.name] = rows[0].list;
  }
  return data;
};

/** The whole workspace as one object. Postgres writes the values, so dates keep their day in every time zone. */
const makeBackup = async (userId) => {
  const data = await inTransaction('BEGIN ISOLATION LEVEL REPEATABLE READ', (client) => readAll(client, userId));
  await pool.query('UPDATE users SET last_backup_at = NOW() WHERE id = $1', [userId]);
  return { type: FILE_TYPE, version: FILE_VERSION, createdAt: new Date().toISOString(), data };
};

const checkFile = (file) => {
  if (!file || typeof file !== 'object' || file.type !== FILE_TYPE || !file.data || typeof file.data !== 'object') {
    throw new BadBackup('This is not a backup file of this workspace.');
  }
  if (file.version !== FILE_VERSION) throw new BadBackup('This backup was made by a different version of the workspace.');
  for (const { name, label } of BACKUP_TABLES) {
    const list = file.data[name];
    if (list === undefined) continue; // made before this table existed
    if (!Array.isArray(list) || list.some((row) => !row || typeof row !== 'object' || Array.isArray(row))) {
      throw new BadBackup(`The backup file is damaged (${label}).`);
    }
  }
};

const restoreTable = async (client, table, rows, userId) => {
  const inFile = new Set(rows.flatMap((row) => Object.keys(row)));
  const columns = (await columnsOf(client, table)).filter((c) => inFile.has(c));
  const rowKey = table.key.filter((k) => k !== 'user_id');
  if (rowKey.some((k) => rows.some((row) => row[k] === undefined || row[k] === null))) {
    throw new BadBackup(`The backup file is damaged (${table.label}).`);
  }
  const target = columns.map((c) => `"${c}"`);
  const source = columns.map((c) => `r."${c}"`);
  if (!table.shared) { target.push('user_id'); source.push('$2::uuid'); }
  const changes = columns.filter((c) => !table.key.includes(c)).map((c) => `"${c}" = EXCLUDED."${c}"`);
  // A row that belongs to somebody else is left alone
  const mine = table.shared ? '' : 'WHERE t.user_id = EXCLUDED.user_id';
  const result = await client.query(
    `INSERT INTO ${table.name} AS t (${target.join(', ')})
     SELECT ${source.join(', ')} FROM jsonb_populate_recordset(NULL::${table.name}, $1::jsonb) r
     ON CONFLICT (${table.key.join(', ')}) ${changes.length ? `DO UPDATE SET ${changes.join(', ')} ${mine}` : 'DO NOTHING'}
     RETURNING (t.xmax = 0) AS added`,
    table.shared ? [JSON.stringify(rows)] : [JSON.stringify(rows), userId]
  );
  const added = result.rows.filter((r) => r.added).length;
  return { label: table.label, added, updated: result.rows.length - added, skipped: rows.length - result.rows.length };
};

/** Puts a backup back. Items made after the backup stay; items that are in the file get the file's version. */
const restoreBackup = async (userId, file) => {
  checkFile(file);
  try {
    return await inTransaction('BEGIN', async (client) => {
      const report = [];
      for (const table of BACKUP_TABLES) {
        const rows = file.data[table.name];
        if (rows?.length) report.push(await restoreTable(client, table, rows, userId));
      }
      return report;
    });
  } catch (err) {
    // 21, 22, 23: Postgres refused a value (wrong type, missing, too long, twice in the file)
    if (/^2[123]/.test(err.code || '')) throw new BadBackup('The backup file is damaged, so nothing was changed.');
    throw err;
  }
};

const backupStatus = async (userId) => {
  const { rows } = await pool.query('SELECT last_backup_at FROM users WHERE id = $1', [userId]);
  return { lastBackupAt: rows[0]?.last_backup_at || null };
};

module.exports = { BACKUP_TABLES, NOT_IN_BACKUP, BadBackup, makeBackup, restoreBackup, backupStatus };
