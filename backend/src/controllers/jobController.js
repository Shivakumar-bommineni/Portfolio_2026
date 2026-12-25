const { pool } = require('../config/database');
const { ownedList, BadValue, text, choice, day, moment, webLink, id } = require('../utils/ownedList');

const STAGES = ['applied', 'interview', 'offer', 'rejected'];

module.exports = ownedList({
  table: 'job_applications',
  one: 'job',
  many: 'jobs',
  order: 'COALESCE(applied_on, created_at::date) DESC, created_at DESC',
  fields: {
    company: text('Company', 150, { required: true }),
    role: text('Role', 150, { required: true }),
    location: text('Location', 150),
    salary: text('Salary', 100),
    link: webLink('The job link'),
    stage: choice('Stage', STAGES),
    applied_on: day('The applied date'),
    follow_up_on: day('The follow-up date'),
    interview_at: moment('The interview time'),
    resume_version_id: id('The resume version'),
    // The name is kept next to the link, so it stays known after that version is deleted
    resume_name: text('The resume name', 100),
    notes: text('Notes', 10000),
  },
  prepare: async (row, userId) => {
    if (!row.resume_version_id) return;
    const { rows } = await pool.query('SELECT name FROM resume_versions WHERE id = $1 AND user_id = $2', [row.resume_version_id, userId]);
    if (!rows[0]) throw new BadValue('That resume version was deleted. Choose another one.');
    row.resume_name = rows[0].name;
  },
});
