import { useRef, useState } from 'react';
import { ink } from '@/utils/accentTextColor';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { CheckCircle2, ExternalLink, Library, PauseCircle, PlayCircle, Trash2 } from 'lucide-react';
import ListSkeleton from '@/components/ui/ListSkeleton';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import useListView, { SORT_NEWEST, SORT_OLDEST, sortByText } from '@/hooks/useListView';
import exportCsv from '@/utils/exportCsv';
import StatTile from '@/components/ui/StatTile';
import { askConfirm } from '@/utils/confirm';
import { learningAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import useOpenItem from '@/hooks/useOpenItem';
import LoadError from '@/components/feedback/LoadError';
import { toast } from '@/utils/toast';
import { isGone, saveErrorText } from '@/utils/apiError';
import useOutsideClose from '@/hooks/useOutsideClose';

const TYPES = ['course', 'book', 'video', 'playlist', 'article', 'other'];
const progress = (r) => (r.total_units > 0 ? r.completed_units / r.total_units : 0);
const STATUSES = ['active', 'completed', 'paused'];
const STATUS_META = {
  active:    { label: 'Active',    color: '#3b82f6', bg: 'rgba(59,130,246,.12)' },
  completed: { label: 'Completed', color: '#10b981', bg: 'rgba(16,185,129,.12)' },
  paused:    { label: 'Paused',    color: '#f59e0b', bg: 'rgba(245,158,11,.12)' },
};
const TYPE_ICON = { course: '🎓', book: '📚', video: '🎥', playlist: '▶️', article: '📄', other: '🔗' };

const EMPTY = { name: '', type: 'course', url: '', total_units: '', completed_units: '', status: 'active', notes: '', tags: '' };

function Modal({ form, setForm, onSave, onClose, saving }) {
  const pct = form.total_units > 0 ? Math.min(100, Math.round((form.completed_units / form.total_units) * 100)) : 0;
  const outside = useOutsideClose(saving ? null : onClose);
  return (
    <div className="modal-overlay" {...outside}>
      <div className="modal" style={{ maxWidth: 540 }}>
        <div style={{ fontWeight: 900, fontSize: '1.1rem', marginBottom: '1.5rem' }}>
          {form.id ? 'Edit Resource' : 'Add Learning Resource'}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.875rem' }}>
          <div className="form-group" style={{ gridColumn: '1/-1', margin: 0 }}>
            <label className="form-label">Resource Name *</label>
            <input className="form-input" placeholder="e.g. React Complete Guide" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Type</label>
            <select className="filter-select" style={{ width: '100%' }} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {TYPES.map((t) => <option key={t} value={t}>{TYPE_ICON[t]} {t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Status</label>
            <select className="filter-select" style={{ width: '100%' }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ gridColumn: '1/-1', margin: 0 }}>
            <label className="form-label">URL</label>
            <input className="form-input" placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Total Lessons / Pages</label>
            <input className="form-input" type="number" min="0" placeholder="e.g. 40" value={form.total_units} onChange={(e) => setForm({ ...form, total_units: e.target.value })} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Completed</label>
            <input className="form-input" type="number" min="0" placeholder="e.g. 14" value={form.completed_units} onChange={(e) => setForm({ ...form, completed_units: e.target.value })} />
          </div>

          {form.total_units > 0 && (
            <div style={{ gridColumn: '1/-1' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.75rem', fontWeight: 700, marginBottom: '.3rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Progress preview</span>
                <span style={{ color: 'var(--primary)' }}>{pct}%</span>
              </div>
              <div style={{ height: 6, background: 'var(--surface-alt)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg,#3b82f6,#8b5cf6)', borderRadius: 3 }} />
              </div>
            </div>
          )}

          <div className="form-group" style={{ gridColumn: '1/-1', margin: 0 }}>
            <label className="form-label">Notes</label>
            <textarea className="form-textarea" rows={3} placeholder="Any notes about this resource..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ minHeight: 70 }} />
          </div>
          <div className="form-group" style={{ gridColumn: '1/-1', margin: 0 }}>
            <label className="form-label">Tags (comma separated)</label>
            <input className="form-input" placeholder="React, Frontend, Udemy" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={onSave} disabled={saving || !form.name.trim()}>
            {saving ? 'Saving…' : form.id ? 'Save Changes' : 'Add Resource'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LearningTrackerPage() {
  const [resources, setResources] = useState([]);
  const [form, setForm]           = useState(null);
  const [saving, setSaving]       = useState(false);

  const { loading, error, reload } = useLoader(() => learningAPI.getAll(), (r) => setResources(r.data.resources || []));
  useOpenItem(resources, (l) => setForm({ ...l, tags: (l.tags || []).join(', ') }));

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const payload = { ...form, tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [], total_units: Number(form.total_units) || 0, completed_units: Number(form.completed_units) || 0 };
      if (form.id) {
        const r = await learningAPI.update(form.id, payload);
        setResources((prev) => prev.map((x) => x.id === form.id ? r.data.resource : x));
      } else {
        const r = await learningAPI.create(payload);
        setResources((prev) => [r.data.resource, ...prev]);
      }
      setForm(null);
    } catch (err) { toast(saveErrorText(err, 'save')); } finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!(await askConfirm({ title: 'Delete this resource?', text: 'Its progress is deleted too.' }))) return;
    try { await learningAPI.delete(id); } catch (err) {
      if (!isGone(err)) { toast(saveErrorText(err, 'delete')); return; }
    }
    setResources((prev) => prev.filter((x) => x.id !== id));
  };

  // + and − count at once on screen; the result is saved a moment after the last click
  const latest = useRef([]);
  latest.current = resources;
  const timers = useRef({});
  const queue = useRef(Promise.resolve()); // one save after the other, so an older number never wins
  const quickProgress = (id, delta) => {
    latest.current = latest.current.map((x) => (x.id === id
      ? { ...x, completed_units: Math.max(0, Math.min(x.total_units || 9999, (x.completed_units || 0) + delta)) } : x));
    setResources(latest.current);
    clearTimeout(timers.current[id]);
    timers.current[id] = setTimeout(() => {
      queue.current = queue.current.then(async () => {
        const item = latest.current.find((x) => x.id === id);
        if (!item) return;
        try { await learningAPI.update(id, item); } catch (err) { toast(saveErrorText(err, 'update')); reload(); }
      });
    }, 400);
  };

  const list = useListView(resources, {
    text: (r) => `${r.name} ${(r.tags || []).join(' ')}`,
    filters: { status: (r, v) => r.status === v, type: (r, v) => r.type === v },
    sorts: [SORT_NEWEST, SORT_OLDEST, sortByText('name'), { key: 'progress', label: 'Most progress', compare: (a, b) => progress(b) - progress(a) }],
  });
  const download = () => exportCsv('learning', list.all, [['Name', (r) => r.name], ['Type', (r) => r.type], ['Status', (r) => r.status], ['Done', (r) => r.completed_units], ['Total', (r) => r.total_units], ['Added', (r) => r.created_at]]);

  const stats = {
    total: resources.length,
    active: resources.filter((r) => r.status === 'active').length,
    completed: resources.filter((r) => r.status === 'completed').length,
    paused: resources.filter((r) => r.status === 'paused').length,
  };

  return (
    <div className="dash-layout">
      <DashSidebar active="learning" />
      <div className="dash-main">
        <DashTopbar title="Learning Tracker" subtitle="Your courses, books and playlists" add={{ label: 'Add Resource', onClick: () => setForm({ ...EMPTY }) }} />

        <div className="dash-content">
          <div className="ws-stats">
            <StatTile unknown={Boolean(error)} icon={Library} num={stats.total} label="Total" color="#3b82f6" active={!list.get('status')} onClick={() => list.set('status', '')} />
            <StatTile unknown={Boolean(error)} icon={PlayCircle} num={stats.active} label="Active" color="#8b5cf6" active={list.get('status') === 'active'} onClick={() => list.set('status', 'active')} />
            <StatTile unknown={Boolean(error)} icon={CheckCircle2} num={stats.completed} label="Completed" color="#10b981" active={list.get('status') === 'completed'} onClick={() => list.set('status', 'completed')} />
            <StatTile unknown={Boolean(error)} icon={PauseCircle} num={stats.paused} label="Paused" color="#f59e0b" active={list.get('status') === 'paused'} onClick={() => list.set('status', 'paused')} />
          </div>

          {!error && <ListToolbar list={list} placeholder="Search resources" noun="resource" onExport={download} filters={[
            ['status', 'Status', 'Any status', STATUSES.map((v) => [v, STATUS_META[v].label])],
            ['type', 'Type', 'All types', TYPES.map((v) => [v, v[0].toUpperCase() + v.slice(1)])],
          ]} />}

          {/* Grid */}
          {loading ? (
            <ListSkeleton cards rows={3} label="Loading your learning list" />
          ) : error ? (
            <LoadError error={error} onRetry={reload} what="your learning list" />
          ) : list.all.length === 0 ? (
            <NoResults icon={Library} list={list} title="Nothing here yet" text="Add your first course, book or playlist." action={{ label: 'Add resource', onClick: () => setForm({ ...EMPTY }) }} />
          ) : (
            <>
            <div className="ws-card-grid">
              {list.rows.map((res) => {
                const pct = res.total_units > 0 ? Math.min(100, Math.round((res.completed_units / res.total_units) * 100)) : 0;
                const sm = STATUS_META[res.status] || STATUS_META.active;
                return (
                  <div key={res.id} style={{
                    background: 'var(--surface)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)', padding: '1.25rem',
                    display: 'flex', flexDirection: 'column', gap: '.75rem',
                    transition: 'all .15s',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', gap: '.5rem', alignItems: 'flex-start', flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: '1.4rem', flexShrink: 0 }}>{TYPE_ICON[res.type] || '🔗'}</span>
                        <div style={{ minWidth: 0 }}>
                          <div className="ws-clamp" style={{ fontWeight: 800, fontSize: '.925rem', marginBottom: '.15rem' }}>{res.name}</div>
                          <div style={{ fontSize: '.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'capitalize' }}>{res.type}</div>
                        </div>
                      </div>
                      <span style={{ background: sm.bg, color: ink(sm.color), borderRadius: 100, padding: '.2rem .6rem', fontSize: '.68rem', fontWeight: 800, flexShrink: 0, marginLeft: '.5rem' }}>
                        {sm.label}
                      </span>
                    </div>

                    {/* Progress */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.72rem', fontWeight: 700, marginBottom: '.3rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{res.completed_units} / {res.total_units || '?'} {res.type === 'book' ? 'pages' : 'lessons'}</span>
                        <span style={{ color: ink(sm.color) }}>{res.total_units > 0 ? `${pct}%` : '—'}</span>
                      </div>
                      <div style={{ height: 6, background: 'var(--surface-alt)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: `linear-gradient(90deg,${sm.color},${sm.color}aa)`, borderRadius: 3, transition: 'width .3s' }} />
                      </div>
                    </div>

                    {/* Quick +/- */}
                    <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
                      <button onClick={() => quickProgress(res.id, -1)} style={{ width: 28, height: 28, borderRadius: 7, border: '1.5px solid var(--border)', background: 'var(--surface-alt)', cursor: 'pointer', fontSize: '.9rem', fontWeight: 700, color: 'var(--text-sec)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
                      <span style={{ fontSize: '.75rem', color: 'var(--text-muted)', flex: 1, textAlign: 'center' }}>Progress</span>
                      <button onClick={() => quickProgress(res.id, 1)} style={{ width: 28, height: 28, borderRadius: 7, border: '1.5px solid var(--border)', background: 'var(--primary-lt)', cursor: 'pointer', fontSize: '.9rem', fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
                    </div>

                    {res.notes && <div style={{ fontSize: '.78rem', color: 'var(--text-muted)', lineHeight: 1.5, background: 'var(--surface-alt)', borderRadius: 8, padding: '.5rem .75rem' }}><div className="ws-clamp">{res.notes}</div></div>}

                    {res.tags?.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.3rem' }}>
                        {res.tags.map((t) => <span key={t} className="note-tag">{t}</span>)}
                      </div>
                    )}

                    <div className="ws-card-foot">
                      {res.url && <a href={res.url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm"><ExternalLink size={14} /> Open</a>}
                      <button className="btn btn-ghost btn-sm" onClick={() => setForm({ ...res, tags: (res.tags || []).join(', ') })}>Edit</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => remove(res.id)} style={{ color: 'var(--error)' }} aria-label="Delete resource"><Trash2 size={15} /></button>
                    </div>
                  </div>
                );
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
