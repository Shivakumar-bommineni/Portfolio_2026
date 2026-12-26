import { useState } from 'react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { CheckCircle2, HelpCircle, Hourglass } from 'lucide-react';
import ListSkeleton from '@/components/ui/ListSkeleton';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import useListView, { SORT_NEWEST, SORT_OLDEST } from '@/hooks/useListView';
import exportCsv from '@/utils/exportCsv';
import StatTile from '@/components/ui/StatTile';
import { askConfirm } from '@/utils/confirm';
import { interviewAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import useOpenItem from '@/hooks/useOpenItem';
import LoadError from '@/components/feedback/LoadError';
import { toast } from '@/utils/toast';
import { isGone, saveErrorText } from '@/utils/apiError';
import useOutsideClose from '@/hooks/useOutsideClose';

const XIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const ChevronIcon = ({ down }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    style={{ transform: down ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/>
  </svg>
);

const CATEGORIES = ['All', 'JavaScript', 'React', 'Node.js', 'Next.js', 'PostgreSQL', 'DSA', 'System Design', 'CSS', 'TypeScript', 'General'];
const DIFFICULTIES = ['All', 'easy', 'medium', 'hard'];

const diffBadge = { easy: 'badge-green', medium: 'badge-yellow', hard: 'badge-red' };

function IQModal({ q, onClose, onSave }) {
  const [form, setForm] = useState(q
    ? { question: q.question, answer: q.answer || '', category: q.category || 'General', difficulty: q.difficulty || 'medium' }
    : { question: '', answer: '', category: 'General', difficulty: 'medium' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.question.trim()) { setErr('Question is required'); return; }
    setSaving(true); setErr('');
    try {
      if (q) {
        await interviewAPI.update(q.id, form);
      } else {
        await interviewAPI.create(form);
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
          <div className="modal-title" style={{ margin: 0 }}>{q ? 'Edit Question' : 'Add Interview Question'}</div>
          <button className="btn-ghost btn-sm" onClick={onClose}><XIcon /></button>
        </div>

        {err && <div className="alert alert-error">{err}</div>}

        <div className="form-group">
          <label className="form-label">Question *</label>
          <textarea className="form-textarea" value={form.question} onChange={set('question')}
            placeholder="Enter the interview question..." style={{ minHeight: 90 }} autoFocus />
        </div>
        <div className="form-group">
          <label className="form-label">Answer / Notes</label>
          <textarea className="form-textarea" value={form.answer} onChange={set('answer')}
            placeholder="Write your answer, key points, or explanation..." style={{ minHeight: 160 }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select className="filter-select" style={{ width: '100%' }} value={form.category} onChange={set('category')}>
              {CATEGORIES.slice(1).map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Difficulty</label>
            <select className="filter-select" style={{ width: '100%' }} value={form.difficulty} onChange={set('difficulty')}>
              {DIFFICULTIES.slice(1).map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : q ? 'Save Changes' : 'Add Question'}
          </button>
        </div>
      </div>
    </div>
  );
}

function IQCard({ q, onToggle, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const [toggling, setToggling] = useState(false);

  const handleToggle = async (e) => {
    e.stopPropagation();
    setToggling(true);
    await onToggle(q);
    setToggling(false);
  };

  return (
    <div className={`iq-card ${q.is_mastered ? 'mastered' : ''}`}>
      <div className="iq-header" onClick={() => setOpen((o) => !o)}>
        <div style={{ flexShrink: 0 }}>
          <button
            className={`badge ${q.is_mastered ? 'badge-green' : 'badge-gray'}`}
            style={{ cursor: 'pointer', border: 'none' }}
            onClick={handleToggle} disabled={toggling} title={q.is_mastered ? 'Mark as not mastered' : 'Mark as mastered'}>
            {q.is_mastered ? <CheckIcon /> : '○'}
          </button>
        </div>
        <div style={{ flex: 1 }}>
          <div className="iq-q">{q.question}</div>
          <div style={{ display: 'flex', gap: '.4rem', marginTop: '.4rem', flexWrap: 'wrap' }}>
            <span className={`badge ${diffBadge[q.difficulty] || 'badge-gray'}`}>{q.difficulty}</span>
            <span className="badge badge-blue">{q.category}</span>
            {q.is_mastered && <span className="badge badge-green">Mastered ✓</span>}
          </div>
        </div>
        <ChevronIcon down={open} />
      </div>

      {open && (
        <div className="iq-body">
          {q.answer ? (
            <div className="iq-answer">{q.answer}</div>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '.85rem', paddingTop: '1rem' }}>
              No answer added yet. Click Edit to add one.
            </div>
          )}
          <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
            <button className="btn btn-outline btn-sm" onClick={() => onEdit(q)}>Edit</button>
            <button className="btn btn-danger btn-sm" onClick={() => onDelete(q)}>
              <TrashIcon />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InterviewPrepPage() {
  const [questions, setQuestions] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const { loading, error, reload: load } = useLoader(
    () => interviewAPI.getAll(),
    (res) => setQuestions(res.data.questions || [])
  );

  useOpenItem(questions, setEditing);
  const list = useListView(questions, {
    text: (q) => `${q.question} ${q.answer || ''}`,
    filters: {
      category: (q, v) => (q.category || 'General') === v,
      difficulty: (q, v) => q.difficulty === v,
      show: (q, v) => (v === 'mastered' ? q.is_mastered : v === 'remaining' ? !q.is_mastered : !q.answer?.trim()),
    },
    sorts: [SORT_NEWEST, SORT_OLDEST],
  });
  const categories = [...new Set([...CATEGORIES.filter((c) => c !== 'All'), ...questions.map((q) => q.category || 'General')])];
  const download = () => exportCsv('interview-questions', list.all, [['Question', (q) => q.question], ['Answer', (q) => q.answer], ['Category', (q) => q.category], ['Level', (q) => q.difficulty], ['Mastered', (q) => (q.is_mastered ? 'Yes' : 'No')]]);

  const handleToggle = async (q) => {
    try { await interviewAPI.update(q.id, { is_mastered: !q.is_mastered }); } catch (err) {
      toast(saveErrorText(err, 'update'));
      return;
    }
    setQuestions((qs) => qs.map((x) => x.id === q.id ? { ...x, is_mastered: !x.is_mastered } : x));
  };

  const handleDelete = async (q) => {
    if (!(await askConfirm({ title: 'Delete this question?', text: 'This cannot be undone.' }))) return;
    try { await interviewAPI.delete(q.id); } catch (err) {
      if (!isGone(err)) { toast(saveErrorText(err, 'delete')); return; }
    }
    setQuestions((qs) => qs.filter((x) => x.id !== q.id));
  };

  const mastered = questions.filter((q) => q.is_mastered).length;

  return (
    <div className="dash-layout">
      <DashSidebar active="interview" />
      <div className="dash-main">
        <DashTopbar title="Interview Prep" subtitle="Practise questions and track what you know" add={{ label: 'Add Question', onClick: () => setShowModal(true) }} />

        <div className="dash-content">
          <div className="ws-stats is-3">
            <StatTile unknown={Boolean(error)} icon={HelpCircle} num={questions.length} label="Questions" color="#3b82f6" active={!list.get('show')} onClick={() => list.set('show', '')} />
            <StatTile unknown={Boolean(error)} icon={CheckCircle2} num={mastered} label="Mastered" color="#10b981" active={list.get('show') === 'mastered'} onClick={() => list.set('show', 'mastered')} />
            <StatTile unknown={Boolean(error)} icon={Hourglass} num={questions.length - mastered} label="Remaining" color="#f59e0b" active={list.get('show') === 'remaining'} onClick={() => list.set('show', 'remaining')} />
          </div>

          {!error && <ListToolbar list={list} placeholder="Search questions" noun="question" onExport={download} filters={[
            ['category', 'Category', 'All categories', categories.map((c) => [c, c])],
            ['difficulty', 'Level', 'All levels', DIFFICULTIES.filter((d) => d !== 'All').map((d) => [d, d])],
            ['show', 'Progress', 'Any progress', [['mastered', 'Mastered'], ['remaining', 'Remaining'], ['unanswered', 'Without an answer']]],
          ]} />}

          {loading ? (
            <ListSkeleton rows={5} label="Loading questions" />
          ) : error ? (
            <LoadError error={error} onRetry={load} what="your interview questions" />
          ) : list.all.length === 0 ? (
            <NoResults icon={HelpCircle} list={list} title="No questions yet" text="Add interview questions to prepare for your next role." action={{ label: 'Add question', onClick: () => setShowModal(true) }} />
          ) : (
            <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
              {list.rows.map((q) => (
                <IQCard key={q.id} q={q}
                  onToggle={handleToggle}
                  onEdit={(item) => setEditing(item)}
                  onDelete={handleDelete}
                />
              ))}
            </div>
            <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
            </>
          )}
        </div>
      </div>

      {(showModal || editing) && (
        <IQModal
          q={editing}
          onClose={() => { setShowModal(false); setEditing(null); }}
          onSave={() => { setShowModal(false); setEditing(null); load(); }}
        />
      )}
    </div>
  );
}
