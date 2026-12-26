import { useState } from 'react';
import { ink } from '@/utils/accentTextColor';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { CheckCircle2, Circle, CircleDot, Columns3, List, Trash2 } from 'lucide-react';
import ListSkeleton from '@/components/ui/ListSkeleton';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import useListView, { SORT_NEWEST, SORT_OLDEST, sortByText } from '@/hooks/useListView';
import exportCsv from '@/utils/exportCsv';
import { isOverdue } from '@/utils/taskDates';
import StatTile from '@/components/ui/StatTile';
import { askConfirm } from '@/utils/confirm';
import { todoAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import useOpenItem from '@/hooks/useOpenItem';
import LoadError from '@/components/feedback/LoadError';
import { toast } from '@/utils/toast';
import { isGone, saveErrorText } from '@/utils/apiError';
import useOutsideClose from '@/hooks/useOutsideClose';

const PRIORITIES = ['high', 'medium', 'low'];
const STATUSES   = ['todo', 'in_progress', 'done'];
const STATUS_META = {
  todo:        { label: 'To Do',       color: '#64748b', bg: 'rgba(100,116,139,.1)',  icon: '○' },
  in_progress: { label: 'In Progress', color: '#3b82f6', bg: 'rgba(59,130,246,.1)',   icon: '◑' },
  done:        { label: 'Done',        color: '#10b981', bg: 'rgba(16,185,129,.1)',   icon: '●' },
};
const PRIORITY_META = {
  high:   { label: 'High',   color: '#ef4444', bg: 'rgba(239,68,68,.1)'   },
  medium: { label: 'Medium', color: '#f59e0b', bg: 'rgba(245,158,11,.1)'  },
  low:    { label: 'Low',    color: '#10b981', bg: 'rgba(16,185,129,.1)'  },
};
const COLUMN_LIMIT = 8; // cards shown per board column until "Show all"
const dueTime = (t) => (t.due_date ? new Date(t.due_date).getTime() : Infinity);
const EMPTY = { title: '', description: '', priority: 'medium', status: 'todo', due_date: '', tags: '' };

function TaskModal({ form, setForm, onSave, onClose, saving }) {
  const outside = useOutsideClose(saving ? null : onClose);
  return (
    <div className="modal-overlay" {...outside}>
      <div className="modal" style={{ maxWidth: 500 }}>
        <div style={{ fontWeight: 900, fontSize: '1.1rem', marginBottom: '1.5rem' }}>
          {form.id ? 'Edit Task' : 'Add Task'}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.875rem' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Title *</label>
            <input className="form-input" placeholder="Task title..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Description</label>
            <textarea className="form-textarea" rows={3} placeholder="Details..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ minHeight: 70 }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.875rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Priority</label>
              <select className="filter-select" style={{ width: '100%' }} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_META[p].label}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Status</label>
              <select className="filter-select" style={{ width: '100%' }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Due Date</label>
            <input className="form-input" type="date" value={form.due_date ? form.due_date.slice(0, 10) : ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Tags (comma separated)</label>
            <input className="form-input" placeholder="Bug, Feature, Design" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={onSave} disabled={saving || !form.title.trim()}>
            {saving ? 'Saving…' : form.id ? 'Save Changes' : 'Add Task'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const sm = STATUS_META[task.status];
  const pm = PRIORITY_META[task.priority];
  const overdue = isOverdue(task);
  const nextStatus = task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : null;

  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
      padding: '1rem', display: 'flex', flexDirection: 'column', gap: '.625rem',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '.5rem' }}>
        <div className="ws-clamp" style={{ fontWeight: 800, fontSize: '.9rem', flex: 1, lineHeight: 1.4 }}>{task.title}</div>
        <span style={{ background: pm.bg, color: ink(pm.color), borderRadius: 100, padding: '.18rem .55rem', fontSize: '.65rem', fontWeight: 800, flexShrink: 0 }}>{pm.label}</span>
      </div>
      {task.description && <div className="ws-clamp" style={{ fontSize: '.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{task.description}</div>}
      {task.due_date && (
        <div style={{ fontSize: '.72rem', fontWeight: 700, color: overdue ? ink('#ef4444') : 'var(--text-muted)' }}>
          {overdue ? '⚠️ Overdue · ' : '📅 '}
          {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </div>
      )}
      {task.tags?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.25rem' }}>
          {task.tags.map((t) => <span key={t} className="note-tag">{t}</span>)}
        </div>
      )}
      <div className="ws-card-foot">
        {nextStatus && (
          <button onClick={() => onStatusChange(task, nextStatus)} style={{
            flex: 1, padding: '.35rem .5rem', borderRadius: 7, border: '1.5px solid var(--primary)',
            background: 'var(--primary-lt)', color: 'var(--primary)', fontSize: '.72rem',
            fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit',
          }}>
            → {STATUS_META[nextStatus].label}
          </button>
        )}
        <button className="btn btn-ghost btn-sm" onClick={() => onEdit(task)}>Edit</button>
        <button className="btn btn-ghost btn-sm" onClick={() => onDelete(task.id)} style={{ color: 'var(--error)' }} aria-label="Delete task"><Trash2 size={15} /></button>
      </div>
    </div>
  );
}

export default function TodoBoardPage() {
  const [tasks, setTasks]     = useState([]);
  const [form, setForm]       = useState(null);
  const [saving, setSaving]   = useState(false);
  const [view, setView]       = useState('kanban');
  const [full, setFull]       = useState({}); // board columns opened with "Show all"

  const { loading, error, reload } = useLoader(() => todoAPI.getAll(), (r) => setTasks(r.data.todos || []));
  useOpenItem(tasks, (t) => setForm({ ...t, tags: (t.tags || []).join(', ') }));

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const payload = { ...form, tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [] };
      if (form.id) {
        const r = await todoAPI.update(form.id, payload);
        setTasks((prev) => prev.map((x) => x.id === form.id ? r.data.todo : x));
      } else {
        const r = await todoAPI.create(payload);
        setTasks((prev) => [r.data.todo, ...prev]);
      }
      setForm(null);
    } catch (err) { toast(saveErrorText(err, 'save')); } finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!(await askConfirm({ title: 'Delete this task?' }))) return;
    try { await todoAPI.delete(id); } catch (err) {
      if (!isGone(err)) { toast(saveErrorText(err, 'delete')); return; }
    }
    setTasks((prev) => prev.filter((x) => x.id !== id));
  };

  const statusChange = async (task, newStatus) => {
    const r = await todoAPI.update(task.id, { ...task, status: newStatus }).catch((err) => { toast(saveErrorText(err, 'update')); return null; });
    if (r) setTasks((prev) => prev.map((x) => x.id === task.id ? r.data.todo : x));
  };

  const list = useListView(tasks, {
    text: (t) => `${t.title} ${t.description || ''} ${(t.tags || []).join(' ')}`,
    filters: {
      status: (t, v) => (v === 'open' ? t.status !== 'done' : t.status === v),
      priority: (t, v) => t.priority === v,
      due: (t, v) => (v === 'overdue' ? isOverdue(t) : !t.due_date),
    },
    sorts: [
      SORT_NEWEST, SORT_OLDEST,
      { key: 'due', label: 'Due soonest', compare: (a, b) => (dueTime(a) === dueTime(b) ? 0 : dueTime(a) - dueTime(b)) },
      { key: 'priority', label: 'Most important', compare: (a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority) },
      sortByText('title', 'Title A–Z'),
    ],
  });
  const chosen = list.get('status');
  const columns = STATUSES.filter((s) => !chosen || s === chosen || (chosen === 'open' && s !== 'done'));
  const cols = Object.fromEntries(STATUSES.map((s) => [s, list.all.filter((t) => t.status === s)]));
  const count = (s) => tasks.filter((t) => t.status === s).length;
  const tile = (s) => ({ num: count(s), active: chosen === s, onClick: () => list.set('status', chosen === s ? '' : s) });
  const download = () => exportCsv('tasks', list.all, [['Task', (t) => t.title], ['Details', (t) => t.description], ['Status', (t) => STATUS_META[t.status]?.label], ['Priority', (t) => t.priority], ['Due', (t) => (t.due_date ? t.due_date.slice(0, 10) : '')], ['Tags', (t) => t.tags]]);

  return (
    <div className="dash-layout">
      <DashSidebar active="todos" />
      <div className="dash-main">
        <DashTopbar title="Todo Board" subtitle="Your tasks and their progress" add={{ label: 'Add Task', onClick: () => setForm({ ...EMPTY }) }}>
          <div className="ws-seg" role="group" aria-label="View">
            <button type="button" onClick={() => setView('kanban')} aria-pressed={view === 'kanban'} aria-label="Board view" title="Board"><Columns3 size={16} /></button>
            <button type="button" onClick={() => setView('list')} aria-pressed={view === 'list'} aria-label="List view" title="List"><List size={16} /></button>
          </div>
        </DashTopbar>

        <div className="dash-content">
          <div className="ws-stats is-3">
            <StatTile unknown={Boolean(error)} icon={Circle} label="To do" color="#64748b" {...tile('todo')} />
            <StatTile unknown={Boolean(error)} icon={CircleDot} label="In progress" color="#3b82f6" {...tile('in_progress')} />
            <StatTile unknown={Boolean(error)} icon={CheckCircle2} label="Done" color="#10b981" {...tile('done')} />
          </div>

          {!error && <ListToolbar list={list} placeholder="Search tasks" noun="task" onExport={download} filters={[
            ['status', 'Status', 'Any status', [['open', 'Open'], ...STATUSES.map((v) => [v, STATUS_META[v].label])]],
            ['priority', 'Priority', 'Any priority', PRIORITIES.map((v) => [v, PRIORITY_META[v].label])],
            ['due', 'Due date', 'Any due date', [['overdue', 'Overdue'], ['none', 'No due date']]],
          ]} />}

          {loading ? (
            <ListSkeleton cards rows={3} label="Loading tasks" />
          ) : error ? (
            <LoadError error={error} onRetry={reload} what="your tasks" />
          ) : list.all.length === 0 && (list.isFiltered || view === 'list') ? (
            <NoResults icon={CheckCircle2} list={list} title="No tasks yet" text="Add your first task to get started." action={{ label: 'Add task', onClick: () => setForm({ ...EMPTY }) }} />
          ) : view === 'kanban' ? (
            /* Kanban */
            <div className="dash-kanban">
              {columns.map((s) => {
                const sm = STATUS_META[s];
                return (
                  <div key={s} style={{ background: 'var(--surface-alt)', borderRadius: 'var(--radius-lg)', padding: '.875rem', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.875rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }}>
                        <span style={{ color: ink(sm.color), fontWeight: 900 }}>{sm.icon}</span>
                        <span style={{ fontWeight: 800, fontSize: '.875rem' }}>{sm.label}</span>
                      </div>
                      <span style={{ background: sm.bg, color: ink(sm.color), borderRadius: 100, padding: '.15rem .55rem', fontSize: '.72rem', fontWeight: 800 }}>{cols[s].length}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '.625rem', minHeight: 80 }}>
                      {cols[s].length === 0 && (
                        <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)', fontSize: '.78rem' }}>No tasks</div>
                      )}
                      {(full[s] ? cols[s] : cols[s].slice(0, COLUMN_LIMIT)).map((t) => <TaskCard key={t.id} task={t} onEdit={(task) => setForm({ ...task, tags: (task.tags || []).join(', ') })} onDelete={remove} onStatusChange={statusChange} />)}
                      {!full[s] && cols[s].length > COLUMN_LIMIT && <button type="button" className="ws-text-btn" style={{ alignSelf: 'center' }} onClick={() => setFull({ ...full, [s]: true })}>Show all {cols[s].length}</button>}
                    </div>
                    {s === 'todo' && (
                      <button onClick={() => setForm({ ...EMPTY })} style={{ marginTop: '.625rem', width: '100%', padding: '.5rem', borderRadius: 8, border: '1.5px dashed var(--border)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '.8rem', fontWeight: 600, fontFamily: 'inherit' }}>
                        + Add task
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* List view */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
              {list.rows.map((t) => {
                const sm = STATUS_META[t.status];
                const pm = PRIORITY_META[t.priority];
                const overdue = isOverdue(t);
                return (
                  <div key={t.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '.875rem 1rem', display: 'flex', alignItems: 'center', gap: '1rem' }} className="todo-row">
                    <button onClick={() => { if (t.status !== 'done') statusChange(t, t.status === 'todo' ? 'in_progress' : 'done'); }} style={{ width: 20, height: 20, borderRadius: '50%', border: `2px solid ${sm.color}`, background: t.status === 'done' ? sm.color : 'transparent', cursor: t.status !== 'done' ? 'pointer' : 'default', flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="ws-cut" style={{ fontWeight: 700, fontSize: '.9rem', textDecoration: t.status === 'done' ? 'line-through' : 'none', color: t.status === 'done' ? 'var(--text-muted)' : 'var(--text)' }}>{t.title}</div>
                      {t.description && <div className="ws-cut" style={{ fontSize: '.75rem', color: 'var(--text-muted)', marginTop: '.15rem' }}>{t.description}</div>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexShrink: 0 }}>
                      {t.due_date && <span style={{ fontSize: '.7rem', color: overdue ? ink('#ef4444') : 'var(--text-muted)', fontWeight: 700 }}>{new Date(t.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
                      <span style={{ background: pm.bg, color: ink(pm.color), borderRadius: 100, padding: '.15rem .5rem', fontSize: '.65rem', fontWeight: 800 }}>{pm.label}</span>
                      <span style={{ background: sm.bg, color: ink(sm.color), borderRadius: 100, padding: '.15rem .5rem', fontSize: '.65rem', fontWeight: 800 }}>{sm.label}</span>
                      <button className="btn btn-ghost btn-sm" onClick={() => setForm({ ...t, tags: (t.tags || []).join(', ') })}>Edit</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => remove(t.id)} style={{ color: 'var(--error)' }} aria-label="Delete task"><Trash2 size={15} /></button>
                    </div>
                  </div>
                );
              })}
              <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
            </div>
          )}
        </div>
      </div>
      {form && <TaskModal form={form} setForm={setForm} onSave={save} onClose={() => setForm(null)} saving={saving} />}
    </div>
  );
}
