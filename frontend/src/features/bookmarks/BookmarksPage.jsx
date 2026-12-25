import { useState } from 'react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { Bookmark, ExternalLink, Trash2 } from 'lucide-react';
import ListSkeleton from '@/components/ui/ListSkeleton';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import useListView, { SORT_NEWEST, SORT_OLDEST, sortByText } from '@/hooks/useListView';
import exportCsv from '@/utils/exportCsv';
import { askConfirm } from '@/utils/confirm';
import { bookmarkAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import LoadError from '@/components/feedback/LoadError';
import { toast } from '@/utils/toast';
import { isGone, saveErrorText } from '@/utils/apiError';

const EMPTY = { url: '', title: '', description: '', tags: '' };

function Modal({ form, setForm, onSave, onClose, saving }) {
  // Only its buttons close this form: a click outside must not throw away what was typed
  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 480 }}>
        <div style={{ fontWeight: 900, fontSize: '1.1rem', marginBottom: '1.5rem' }}>
          {form.id ? 'Edit Bookmark' : 'Add Bookmark'}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.875rem' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">URL *</label>
            <input className="form-input" placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
            {!form.id && <div style={{ fontSize: '.7rem', color: 'var(--text-muted)', marginTop: '.25rem' }}>Title will be fetched automatically</div>}
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">{form.id ? 'Title' : 'Title (optional override)'}</label>
            <input className="form-input" placeholder="Auto-fetched from URL" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Description</label>
            <textarea className="form-textarea" rows={2} placeholder="What's this link about?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ minHeight: 60 }} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Tags (comma separated)</label>
            <input className="form-input" placeholder="React, Docs, Tutorial" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={onSave} disabled={saving || !form.url.trim()}>
            {saving ? (form.id ? 'Saving…' : 'Fetching & Saving…') : form.id ? 'Save Changes' : 'Add Bookmark'}
          </button>
        </div>
      </div>
    </div>
  );
}

function BookmarkCard({ bm, onEdit, onDelete }) {
  const favicon = bm.favicon_url || `https://www.google.com/s2/favicons?domain=${new URL(bm.url).hostname}&sz=32`;
  const domain = new URL(bm.url).hostname.replace('www.', '');
  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
      padding: '1rem 1.125rem', display: 'flex', flexDirection: 'column', gap: '.625rem',
      transition: 'border-color .15s',
    }}>
      <div style={{ display: 'flex', gap: '.625rem', alignItems: 'flex-start' }}>
        <img src={favicon} alt="" width={20} height={20} style={{ borderRadius: 4, flexShrink: 0, marginTop: 2, objectFit: 'contain' }} onError={(e) => { e.target.style.display = 'none'; }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <a href={bm.url} target="_blank" rel="noreferrer" style={{ fontWeight: 800, fontSize: '.9rem', color: 'var(--text)', textDecoration: 'none', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {bm.title || bm.url}
          </a>
          <div style={{ fontSize: '.72rem', color: 'var(--primary)', fontWeight: 600, marginTop: '.1rem' }}>{domain}</div>
        </div>
      </div>
      {bm.description && <div className="ws-clamp" style={{ fontSize: '.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{bm.description}</div>}
      {bm.tags?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.25rem' }}>
          {bm.tags.map((t) => <span key={t} className="note-tag">{t}</span>)}
        </div>
      )}
      <div className="ws-card-foot">
        <a href={bm.url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm"><ExternalLink size={14} /> Open</a>
        <button className="btn btn-ghost btn-sm" onClick={() => onEdit(bm)}>Edit</button>
        <button className="btn btn-ghost btn-sm" onClick={() => onDelete(bm.id)} style={{ color: 'var(--error)' }} aria-label="Delete bookmark"><Trash2 size={15} /></button>
      </div>
    </div>
  );
}

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState([]);
  const [form, setForm]           = useState(null);
  const [saving, setSaving]       = useState(false);

  const { loading, error, reload } = useLoader(() => bookmarkAPI.getAll(), (r) => setBookmarks(r.data.bookmarks || []));

  const list = useListView(bookmarks, {
    text: (b) => `${b.title || ''} ${b.url || ''} ${b.description || ''} ${(b.tags || []).join(' ')}`,
    filters: { tag: (b, tag) => (b.tags || []).includes(tag) },
    sorts: [SORT_NEWEST, SORT_OLDEST, sortByText('title')],
  });
  const download = () => exportCsv('bookmarks', list.all, [['Title', (b) => b.title], ['Link', (b) => b.url], ['Description', (b) => b.description], ['Tags', (b) => b.tags], ['Saved', (b) => b.created_at]]);
  const allTags = [...new Set(bookmarks.flatMap((b) => b.tags || []))].sort();

  const save = async () => {
    if (!form.url.trim()) return;
    setSaving(true);
    try {
      const payload = { ...form, tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [] };
      if (form.id) {
        const r = await bookmarkAPI.update(form.id, payload);
        setBookmarks((prev) => prev.map((x) => x.id === form.id ? r.data.bookmark : x));
      } else {
        const r = await bookmarkAPI.create(payload);
        setBookmarks((prev) => [r.data.bookmark, ...prev]);
      }
      setForm(null);
    } catch (err) { toast(saveErrorText(err, 'save')); } finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!(await askConfirm({ title: 'Delete this bookmark?' }))) return;
    try { await bookmarkAPI.delete(id); } catch (err) {
      if (!isGone(err)) { toast(saveErrorText(err, 'delete')); return; }
    }
    setBookmarks((prev) => prev.filter((x) => x.id !== id));
  };

  return (
    <div className="dash-layout">
      <DashSidebar active="bookmarks" />
      <div className="dash-main">
        <DashTopbar title="Bookmarks" subtitle={`${bookmarks.length} bookmark${bookmarks.length === 1 ? '' : 's'} saved`} add={{ label: 'Add Bookmark', onClick: () => setForm({ ...EMPTY }) }} />

        <div className="dash-content">
          {!error && <ListToolbar list={list} placeholder="Search bookmarks" noun="bookmark" onExport={download} filters={[
            ['tag', 'Tag', 'All tags', allTags.map((t) => [t, t])],
          ]} />}

          {loading ? (
            <ListSkeleton cards rows={6} label="Loading bookmarks" />
          ) : error ? (
            <LoadError error={error} onRetry={reload} what="your bookmarks" />
          ) : list.all.length === 0 ? (
            <NoResults icon={Bookmark} list={list} title="No bookmarks yet" text="Save links you want to find again." action={{ label: 'Add bookmark', onClick: () => setForm({ ...EMPTY }) }} />
          ) : (
            <>
            <div className="ws-card-grid">
              {list.rows.map((bm) => {
                try { return <BookmarkCard key={bm.id} bm={bm} onEdit={(b) => setForm({ ...b, tags: (b.tags || []).join(', ') })} onDelete={remove} />; }
                catch { return null; }
              })}
            </div>
            <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
            </>
          )}
        </div>
      </div>
      {form && <Modal form={form} setForm={setForm} onSave={save} onClose={() => setForm(null)} saving={saving} />}
    </div>
  );
}
