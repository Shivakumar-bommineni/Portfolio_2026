import { useState } from 'react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { Bookmark, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import ListSkeleton from '@/components/ui/ListSkeleton';
import DataTable, { Dash, DateCell, TagCell } from '@/components/ui/DataTable';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import useListView, { SORT_NEWEST, SORT_OLDEST, sortByText } from '@/hooks/useListView';
import exportCsv from '@/utils/exportCsv';
import { askConfirm } from '@/utils/confirm';
import { bookmarkAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import useOpenItem from '@/hooks/useOpenItem';
import LoadError from '@/components/feedback/LoadError';
import { toast } from '@/utils/toast';
import { isGone, saveErrorText } from '@/utils/apiError';
import useOutsideClose from '@/hooks/useOutsideClose';

const EMPTY = { url: '', title: '', description: '', tags: '' };

function Modal({ form, setForm, onSave, onClose, saving }) {
  const outside = useOutsideClose(saving ? null : onClose);
  return (
    <div className="modal-overlay" {...outside}>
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

/** The site of a bookmark, or null when its address is not a web link. */
const siteOf = (bm) => {
  try {
    const { protocol, hostname } = new URL(bm.url);
    return /^https?:$/.test(protocol) ? hostname : null;
  } catch { return null; }
};

function BookmarkName({ bm }) {
  const site = siteOf(bm);
  if (!site) return <><span className="tbl-name">{bm.title || bm.url}</span><small>{bm.url}</small></>;
  return (
    <div className="tbl-site">
      <span aria-hidden="true"><img src={bm.favicon_url || `https://www.google.com/s2/favicons?domain=${site}&sz=32`} alt="" width={18} height={18} onError={(e) => { e.target.style.display = 'none'; }} /></span>
      <div>
        <a className="tbl-name" href={bm.url} target="_blank" rel="noreferrer">{bm.title || bm.url}</a>
        <small>{site.replace(/^www\./, '')}</small>
      </div>
    </div>
  );
}

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState([]);
  const [form, setForm]           = useState(null);
  const [saving, setSaving]       = useState(false);

  const { loading, error, reload } = useLoader(() => bookmarkAPI.getAll(), (r) => setBookmarks(r.data.bookmarks || []));
  useOpenItem(bookmarks, (b) => setForm({ ...b, tags: (b.tags || []).join(', ') }));

  const list = useListView(bookmarks, {
    text: (b) => `${b.title || ''} ${b.url || ''} ${b.description || ''} ${(b.tags || []).join(' ')}`,
    filters: { tag: (b, tag) => (b.tags || []).includes(tag) },
    sorts: [SORT_NEWEST, SORT_OLDEST, sortByText('title')],
    sizes: [10, 25, 50],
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

  const columns = [
    { key: 'title', head: 'Title', width: '32%', cell: (b) => <BookmarkName bm={b} /> },
    { key: 'text', head: 'Description', cell: (b) => (b.description ? <div className="ws-clamp">{b.description}</div> : <Dash />) },
    { key: 'tags', head: 'Tags', width: '18%', cell: (b) => <TagCell tags={b.tags} /> },
    { key: 'date', head: 'Added', width: 124, cell: (b) => <DateCell value={b.created_at} /> },
  ];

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
            <ListSkeleton rows={6} label="Loading bookmarks" />
          ) : error ? (
            <LoadError error={error} onRetry={reload} what="your bookmarks" />
          ) : list.all.length === 0 ? (
            <NoResults icon={Bookmark} list={list} title="No bookmarks yet" text="Save links you want to find again." action={{ label: 'Add bookmark', onClick: () => setForm({ ...EMPTY }) }} />
          ) : (
            <>
            <DataTable label="Bookmarks" list={list} columns={columns} actions={(b) => (
              <>
                {siteOf(b) && <a className="ws-icon-btn" href={b.url} target="_blank" rel="noreferrer" aria-label={`Open ${b.title || b.url}`} title="Open"><ExternalLink size={16} /></a>}
                <button type="button" className="ws-icon-btn" onClick={() => setForm({ ...b, tags: (b.tags || []).join(', ') })} aria-label={`Edit ${b.title || b.url}`} title="Edit"><Pencil size={15} /></button>
                <button type="button" className="ws-icon-btn is-danger" onClick={() => remove(b.id)} aria-label={`Delete ${b.title || b.url}`} title="Delete"><Trash2 size={16} /></button>
              </>
            )} />
            <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
            </>
          )}
        </div>
      </div>
      {form && <Modal form={form} setForm={setForm} onSave={save} onClose={() => setForm(null)} saving={saving} />}
    </div>
  );
}
