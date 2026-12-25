import { useState } from 'react';
import { CircleX, ExternalLink, Handshake, MessagesSquare, Pencil, Send, Trash2 } from 'lucide-react';
import LoadError from '@/components/feedback/LoadError';
import DataTable, { Dash } from '@/components/ui/DataTable';
import ListSkeleton from '@/components/ui/ListSkeleton';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import StatTile from '@/components/ui/StatTile';
import useListView, { SORT_NEWEST, SORT_OLDEST, sortByText } from '@/hooks/useListView';
import useLoader from '@/hooks/useLoader';
import useOpenItem from '@/hooks/useOpenItem';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { jobAPI, resumeVersionAPI } from '@/services/api';
import { saveErrorText } from '@/utils/apiError';
import deleteItem from '@/utils/deleteItem';
import exportCsv from '@/utils/exportCsv';
import { dayText } from '@/utils/taskDates';
import { toast } from '@/utils/toast';
import JobForm from './components/JobForm';
import { STAGES, hasInterviewAhead, needsFollowUp, stageOf, timeText } from './utils/jobs';

const ICONS = { applied: Send, interview: MessagesSquare, offer: Handshake, rejected: CircleX };
const NEXT = [['due', 'Follow up now'], ['interview', 'Interview coming']];

function NextStep({ job }) {
  if (hasInterviewAhead(job)) return <span className="job-next"><b>Interview</b> {timeText(job.interview_at)}</span>;
  if (job.follow_up_on && job.stage !== 'rejected') return <span className={`job-next${needsFollowUp(job) ? ' is-due' : ''}`}><b>Follow up</b> {dayText(job.follow_up_on, { day: 'numeric', month: 'short' })}</span>;
  return <Dash />;
}

export default function JobTrackerPage() {
  const [jobs, setJobs] = useState([]);
  const [versions, setVersions] = useState([]);
  const [form, setForm] = useState(null); // 'new' or a job
  const { loading, error, reload } = useLoader(
    () => Promise.all([jobAPI.getAll(), resumeVersionAPI.getAll().catch(() => null)]),
    ([list, saved]) => { setJobs(list.data.jobs || []); setVersions(saved?.data.versions || []); },
  );
  const list = useListView(jobs, {
    text: (j) => `${j.company} ${j.role} ${j.location} ${j.salary} ${j.resume_name} ${j.notes}`,
    filters: { stage: (j, v) => j.stage === v, next: (j, v) => (v === 'due' ? needsFollowUp(j) : hasInterviewAhead(j)) },
    sorts: [SORT_NEWEST, SORT_OLDEST, sortByText('company', 'Company A–Z')],
    sizes: [10, 25, 50],
  });
  useOpenItem(jobs, setForm);

  const put = (job) => setJobs((all) => (all.some((j) => j.id === job.id) ? all.map((j) => (j.id === job.id ? job : j)) : [job, ...all]));
  const remove = async (job) => {
    if (!(await deleteItem(`Delete ${job.company}?`, () => jobAPI.delete(job.id)))) return;
    setJobs((all) => all.filter((j) => j.id !== job.id));
    setForm(null);
  };
  const changeStage = async (job, stage) => {
    put({ ...job, stage });
    try { put((await jobAPI.update(job.id, { ...job, stage })).data.job); } catch (err) { put(job); toast(saveErrorText(err, 'change the stage')); }
  };
  const download = () => exportCsv('job-applications', list.all, [
    ['Company', (j) => j.company], ['Role', (j) => j.role], ['Stage', (j) => stageOf(j.stage).label], ['Applied', (j) => j.applied_on], ['Follow up', (j) => j.follow_up_on],
    ['Interview', (j) => (j.interview_at ? timeText(j.interview_at) : '')], ['Salary', (j) => j.salary], ['Location', (j) => j.location], ['Resume', (j) => j.resume_name], ['Link', (j) => j.link], ['Notes', (j) => j.notes],
  ]);

  const columns = [
    { key: 'title', head: 'Company', cell: (j) => <><button type="button" className="tbl-name" onClick={() => setForm(j)}>{j.company}</button><small>{[j.role, j.location].filter(Boolean).join(' · ')}</small></> },
    { key: 'tags', head: 'Stage', width: 150, cell: (j) => (
      <select className="job-stage" style={{ '--tone': stageOf(j.stage).tone }} value={j.stage} onChange={(e) => changeStage(j, e.target.value)} onClick={(e) => e.stopPropagation()} aria-label={`Stage of ${j.company}`}>
        {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
    ) },
    { key: 'text', head: 'Next step', width: '21%', cell: (j) => <NextStep job={j} /> },
    { key: 'extra', head: 'Resume sent', width: '15%', cell: (j) => (j.resume_name ? <span className="ws-cut" style={{ display: 'block' }}>{j.resume_name}</span> : <Dash />) },
    { key: 'date', head: 'Applied', width: 124, cell: (j) => (j.applied_on ? dayText(j.applied_on) : <Dash />) },
  ];

  return (
    <div className="dash-layout">
      <DashSidebar active="jobs" />
      <div className="dash-main">
        <DashTopbar title="Job Tracker" subtitle="Every application and its next step" add={{ label: 'Add Job', onClick: () => setForm('new') }} />
        <div className="dash-content">
          {!error && (
            <>
              <div className="ws-stats">
                {STAGES.map((s) => <StatTile key={s.key} icon={ICONS[s.key]} color={s.tone} num={jobs.filter((j) => j.stage === s.key).length} label={s.label} unknown={loading && !jobs.length}
                  active={list.get('stage') === s.key} onClick={() => list.only('stage', list.get('stage') === s.key ? '' : s.key)} />)}
              </div>
              <ListToolbar list={list} placeholder="Search company, role or notes" noun="job" onExport={download} filters={[
                ['stage', 'Stage', 'All stages', STAGES.map((s) => [s.key, s.label])], ['next', 'Next step', 'Any next step', NEXT],
              ]} />
            </>
          )}
          {loading ? <ListSkeleton rows={6} label="Loading jobs" /> : error ? <LoadError error={error} onRetry={reload} what="your jobs" /> : list.all.length === 0 ? (
            <NoResults icon={Send} list={list} title="No applications yet" text="Add each job you apply for, and see here when to follow up." action={{ label: 'Add job', onClick: () => setForm('new') }} />
          ) : (
            <>
              <DataTable label="Job applications" list={list} columns={columns} onOpen={setForm} actions={(j) => (
                <>
                  {/^https?:\/\//i.test(j.link) && <a className="ws-icon-btn" href={j.link} target="_blank" rel="noreferrer" aria-label={`Open the job page of ${j.company}`} title="Open job page"><ExternalLink size={15} /></a>}
                  <button type="button" className="ws-icon-btn" onClick={() => setForm(j)} aria-label={`Edit ${j.company}`} title="Edit"><Pencil size={15} /></button>
                  <button type="button" className="ws-icon-btn is-danger" onClick={() => remove(j)} aria-label={`Delete ${j.company}`} title="Delete"><Trash2 size={15} /></button>
                </>
              )} />
              <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
            </>
          )}
        </div>
      </div>
      {form && <JobForm key={form.id || 'new'} job={form === 'new' ? null : form} versions={versions} onClose={() => setForm(null)} onSaved={(job) => { put(job); setForm(null); }} onDelete={() => remove(form)} />}
    </div>
  );
}
