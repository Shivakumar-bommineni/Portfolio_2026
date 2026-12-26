import { useState } from 'react';
import { StickyNote } from 'lucide-react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import ListSkeleton from '@/components/ui/ListSkeleton';
import DataTable, { Dash, DateCell, TagCell } from '@/components/ui/DataTable';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import useListView, { SORT_NEWEST, SORT_OLDEST, sortByText } from '@/hooks/useListView';
import exportCsv from '@/utils/exportCsv';
import { askConfirm } from '@/utils/confirm';
import { notesAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import useOpenItem from '@/hooks/useOpenItem';
import LoadError from '@/components/feedback/LoadError';
import { toast } from '@/utils/toast';
import { isGone, saveErrorText } from '@/utils/apiError';
import useOutsideClose from '@/hooks/useOutsideClose';

const EditIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
  </svg>
);
const XIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

const EMPTY = { title: '', content: '', tags: '' };

function NoteModal({ note, onClose, onSave }) {
  const [form, setForm] = useState(note ? { title: note.title, content: note.content || '', tags: (note.tags || []).join(', ') } : EMPTY);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.title.trim()) { setErr('Title is required'); return; }
    setSaving(true); setErr('');
    try {
      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      if (note) {
        await notesAPI.update(note.id, payload);
      } else {
        await notesAPI.create(payload);
      }
      onSave();
    } catch (err) {
      setErr(saveErrorText(err, 'save'));
    } finally {
      setSaving(false);
    }
  };

  const outside = useOutsideClose(saving ? null : onClose);
  return (
    <div className="modal-overlay" {...outside}>
      <div className="modal">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div className="modal-title" style={{ margin: 0 }}>{note ? 'Edit Note' : 'New Note'}</div>
          <button className="btn-ghost btn-sm" onClick={onClose}><XIcon /></button>
        </div>

        {err && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{err}</div>}

        <div className="form-group">
          <label className="form-label">Title *</label>
          <input className="form-input" value={form.title} onChange={set('title')} placeholder="Note title..." autoFocus />
        </div>
        <div className="form-group">
          <label className="form-label">Content</label>
          <textarea className="form-textarea" value={form.content} onChange={set('content')}
            placeholder="Write your note here... (supports multi-line text, code snippets, etc.)"
            style={{ minHeight: 200 }} />
        </div>
        <div className="form-group">
          <label className="form-label">Tags (comma-separated)</label>
          <input className="form-input" value={form.tags} onChange={set('tags')} placeholder="react, node, api, tips..." />
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
            {saving ? <><div className="spinner" style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,.4)', borderTopColor: '#fff' }} /> Saving…</> : (note ? 'Save Changes' : 'Create Note')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Asks first; true when the note is gone. */
const deleteNote = async (note) => {
  if (!(await askConfirm({ title: 'Delete this note?', text: 'This cannot be undone.' }))) return false;
  try { await notesAPI.delete(note.id); } catch (err) {
    if (!isGone(err)) { toast(saveErrorText(err, 'delete')); return false; }
  }
  return true;
};

function ViewModal({ note, onClose, onEdit, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    if (await deleteNote(note)) onDelete(); else setDeleting(false);
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 640 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem', gap: '1rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800 }}>{note.title}</h2>
          <button className="btn-ghost btn-sm" onClick={onClose}><XIcon /></button>
        </div>

        {note.tags?.length > 0 && (
          <div className="note-tags" style={{ marginBottom: '1rem' }}>
            {note.tags.map((t) => <span key={t} className="note-tag">{t}</span>)}
          </div>
        )}

        <div style={{
          background: 'var(--bg-alt)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-sm)', padding: '1rem',
          fontSize: '.875rem', color: 'var(--text-sec)', lineHeight: 1.8,
          whiteSpace: 'pre-wrap', minHeight: 120,
          fontFamily: note.content?.startsWith('```') ? 'monospace' : 'inherit',
        }}>
          {note.content || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No content.</span>}
        </div>

        <div style={{ fontSize: '.73rem', color: 'var(--text-muted)', marginTop: '.875rem' }}>
          Created {new Date(note.created_at).toLocaleString('en-IN')}
          {note.updated_at !== note.created_at && ` · Updated ${new Date(note.updated_at).toLocaleString('en-IN')}`}
        </div>

        <div className="modal-footer">
          <button className="btn btn-danger btn-sm" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting…' : <><TrashIcon /> Delete</>}
          </button>
          <button className="btn btn-outline btn-sm" onClick={onClose}>Close</button>
          <button className="btn btn-primary btn-sm" onClick={onEdit}>
            <EditIcon /> Edit
          </button>
        </div>
      </div>
    </div>
  );
}

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [showNew, setShowNew] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);

  const { loading, error, reload: load } = useLoader(
    () => notesAPI.getAll(),
    (res) => setNotes(res.data.notes || [])
  );

  const list = useListView(notes, {
    text: (n) => `${n.title} ${n.content || ''} ${(n.tags || []).join(' ')}`,
    filters: { tag: (n, tag) => (n.tags || []).includes(tag) },
    sorts: [SORT_NEWEST, SORT_OLDEST, sortByText('title', 'Title A–Z')],
    sizes: [10, 25, 50],
  });
  useOpenItem(notes, setViewing);
  const tags = [...new Set(notes.flatMap((n) => n.tags || []))].sort();
  const download = () => exportCsv('notes', list.all, [['Title', (n) => n.title], ['Note', (n) => n.content], ['Tags', (n) => n.tags], ['Created', (n) => n.created_at]]);

  const remove = async (note) => { if (await deleteNote(note)) setNotes((all) => all.filter((n) => n.id !== note.id)); };
  const columns = [
    { key: 'title', head: 'Title', width: '26%', cell: (n) => <button type="button" className="tbl-name" onClick={() => setViewing(n)}>{n.title}</button> },
    { key: 'text', head: 'Note', cell: (n) => (n.content ? <div className="ws-clamp">{n.content.slice(0, 300)}</div> : <Dash />) },
    { key: 'tags', head: 'Tags', width: '18%', cell: (n) => <TagCell tags={n.tags} /> },
    { key: 'date', head: 'Created', width: 124, cell: (n) => <DateCell value={n.created_at} /> },
  ];

  return (
    <div className="dash-layout">
      <DashSidebar active="notes" />
      <div className="dash-main">
        <DashTopbar title="Notes" subtitle="Snippets, ideas and drafts" add={{ label: 'New Note', onClick: () => setShowNew(true) }} />

        <div className="dash-content">
          {!error && <ListToolbar list={list} placeholder="Search notes or tags" noun="note" onExport={download} filters={[
            ['tag', 'Tag', 'All tags', tags.map((t) => [t, t])],
          ]} />}

          {loading ? (
            <ListSkeleton rows={6} label="Loading notes" />
          ) : error ? (
            <LoadError error={error} onRetry={load} what="your notes" />
          ) : list.all.length === 0 ? (
            <NoResults icon={StickyNote} list={list} title="No notes yet" text="Create your first note to get started." action={{ label: 'Create note', onClick: () => setShowNew(true) }} />
          ) : (
            <>
            <DataTable label="Notes" list={list} columns={columns} onOpen={setViewing} actions={(n) => (
              <>
                <button type="button" className="ws-icon-btn" onClick={() => setEditing(n)} aria-label={`Edit ${n.title}`} title="Edit"><EditIcon /></button>
                <button type="button" className="ws-icon-btn is-danger" onClick={() => remove(n)} aria-label={`Delete ${n.title}`} title="Delete"><TrashIcon /></button>
              </>
            )} />
            <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
            </>
          )}
        </div>
      </div>

      {showNew && (
        <NoteModal onClose={() => setShowNew(false)} onSave={() => { setShowNew(false); load(); }} />
      )}
      {viewing && !editing && (
        <ViewModal
          note={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => { setEditing(viewing); setViewing(null); }}
          onDelete={() => { setViewing(null); load(); }}
        />
      )}
      {editing && (
        <NoteModal
          note={editing}
          onClose={() => setEditing(null)}
          onSave={() => { setEditing(null); load(); }}
        />
      )}
    </div>
  );
}
