import { useState } from 'react';
import { Copy, Download } from 'lucide-react';
import useUnsavedChanges from '@/hooks/useUnsavedChanges';
import saveFile from '@/utils/saveFile';
import { toast } from '@/utils/toast';

/** Shown once, right after the codes are made. Leaving the page asks first until they are confirmed as saved. */
export default function RecoveryCodes({ codes, onDone }) {
  const [saved, setSaved] = useState(false);
  useUnsavedChanges(!saved);
  const text = codes.join('\n');

  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast('Recovery codes copied.', 'success'); } catch { toast("Couldn't copy. Select the codes, or download them."); }
  };
  const download = () => saveFile('workspace-recovery-codes.txt', `Recovery codes for your workspace login. Each one works once.\n\n${text}\n`, 'text/plain');

  return (
    <div className="safe-steps">
      <p><b>Save these recovery codes now.</b> If you lose your phone, each code lets you sign in once. They are not shown again.</p>
      <ul className="safe-codes">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
      <div className="safe-row">
        <button type="button" className="btn btn-secondary btn-sm" onClick={copy}><Copy size={15} /> Copy</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={download}><Download size={15} /> Download</button>
      </div>
      <label className="safe-check"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> I saved the codes in a safe place, not only on this phone</label>
      <div className="safe-row"><button type="button" className="btn btn-primary btn-sm" disabled={!saved} onClick={onDone}>Done</button></div>
    </div>
  );
}
