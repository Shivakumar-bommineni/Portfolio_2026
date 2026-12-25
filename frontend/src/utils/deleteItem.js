import { isGone, saveErrorText } from './apiError';
import { askConfirm } from './confirm';
import { toast } from './toast';

/** Asks first, then deletes. true when the item is gone. */
export default async function deleteItem(title, request, text = 'This cannot be undone.') {
  if (!(await askConfirm({ title, text }))) return false;
  try { await request(); } catch (err) {
    if (!isGone(err)) { toast(saveErrorText(err, 'delete')); return false; }
  }
  return true;
}
