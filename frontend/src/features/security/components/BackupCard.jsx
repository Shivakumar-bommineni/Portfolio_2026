import { useRef, useState } from 'react';
import { DatabaseBackup, Download, Upload } from 'lucide-react';
import ListSkeleton from '@/components/ui/ListSkeleton';
import LoadError from '@/components/feedback/LoadError';
import useLoader from '@/hooks/useLoader';
import { backupAPI } from '@/services/api';
import { errorText, saveErrorText } from '@/utils/apiError';
import { askConfirm } from '@/utils/confirm';
import saveFile from '@/utils/saveFile';
import { fullDate, timeAgo } from '@/utils/timeAgo';
import { toast } from '@/utils/toast';
import SecCard from './SecCard';

const FILE_TYPE = 'shivakumar-workspace-backup'; // as in the backend's backupService.js
const MAX_MB = 20;

const save = (backup, name) => {
  const at = new Date(backup.createdAt);
  const time = [at.getHours(), at.getMinutes(), at.getSeconds()].map((n) => String(n).padStart(2, '0')).join('');
  saveFile(`${name}-${at.toLocaleDateString('en-CA')}-${time}.json`, JSON.stringify(backup), 'application/json');
};

const readBackup = async (file) => {
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`The file is larger than ${MAX_MB} MB.`);
  let backup;
  try { backup = JSON.parse(await file.text()); } catch { throw new Error('This file cannot be read. Choose a backup file you downloaded here.'); }
  if (backup?.type !== FILE_TYPE || !backup.data) throw new Error('This is not a backup file of this workspace.');
  return backup;
};

export default function BackupCard() {
  const [last, setLast] = useState(undefined);
  const { error, reload } = useLoader(() => backupAPI.status(), (res) => setLast(res.data?.lastBackupAt ?? null));
  const [busy, setBusy] = useState(''); // 'download' | 'restore'
  const [problem, setProblem] = useState('');
  const [report, setReport] = useState(null);
  const picker = useRef(null);

  const fetchAndSave = async (name) => {
    const { data } = await backupAPI.download();
    save(data.backup, name);
    setLast(data.backup.createdAt);
  };

  const download = async () => {
    setBusy('download'); setProblem(''); setReport(null);
    try { await fetchAndSave('workspace-backup'); } catch (err) { setProblem(errorText(err, "Couldn't make the backup. Please try again.")); }
    setBusy('');
  };

  const restore = async (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // so the same file can be chosen again
    if (!file) return;
    setProblem(''); setReport(null);
    let backup;
    try { backup = await readBackup(file); } catch (err) { setProblem(err.message); return; }
    const count = Object.values(backup.data).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
    if (!(await askConfirm({
      title: 'Restore this backup?', action: 'Restore', cancel: 'Cancel', warning: true,
      text: `It is from ${fullDate(backup.createdAt)} and has ${count} items. Items that are in the file go back to how they were then. Newer items stay. A copy of today's data is downloaded first.`,
    }))) return;
    setBusy('restore');
    try {
      await fetchAndSave('workspace-before-restore');
    } catch (err) {
      setProblem(`Nothing was restored, because a copy of today's data could not be made. ${errorText(err)}`); setBusy(''); return;
    }
    try {
      const { data } = await backupAPI.restore(backup);
      setReport(data.report);
      toast('Your backup is restored.', 'success');
    } catch (err) { setProblem(err.response?.status === 413 ? 'The file is too large for the server.' : saveErrorText(err, 'restore the backup')); }
    setBusy('');
  };

  const body = () => {
    if (error) return <LoadError compact error={error} onRetry={reload} what="your backup details" />;
    if (last === undefined) return <ListSkeleton rows={2} label="Loading backup details" />;
    return (
      <>
        <p>One file with your notes, questions, tasks, learning, bookmarks, projects, portfolio, resume, prep progress and messages. Passwords and sign-in data are not in it.</p>
        <p className="safe-last">{last ? <>Last backup: <b title={fullDate(last)}>{timeAgo(last)}</b></> : <b>You have no backup yet.</b>}</p>
        <div className="safe-row">
          <button type="button" className="btn btn-primary btn-sm" onClick={download} disabled={Boolean(busy)}><Download size={15} /> {busy === 'download' ? 'Preparing…' : 'Download backup'}</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => picker.current.click()} disabled={Boolean(busy)}><Upload size={15} /> {busy === 'restore' ? 'Restoring…' : 'Restore from file'}</button>
          <input ref={picker} type="file" accept=".json,application/json" hidden onChange={restore} />
        </div>
        {problem && <p className="safe-error" role="alert">{problem}</p>}
        {report && (
          <div className="safe-report" role="status">
            <b>Restored</b>
            {report.length === 0 ? <p>The file was empty, so nothing changed.</p> : (
              <ul>{report.map((r) => <li key={r.label}><span>{r.label}</span><span>{[r.added && `${r.added} added`, r.updated && `${r.updated} put back`, r.skipped && `${r.skipped} skipped`].filter(Boolean).join(', ')}</span></li>)}</ul>
            )}
          </div>
        )}
        <small className="safe-note">The file is not locked with a password and includes messages from your visitors. Keep it somewhere private.</small>
      </>
    );
  };

  return <SecCard icon={DatabaseBackup} tone="#3b82f6" title="Backup and restore">{body()}</SecCard>;
}
