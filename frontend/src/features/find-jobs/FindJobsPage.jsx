import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ExternalLink, Eye, EyeOff, ListChecks, RefreshCw, Send, Sparkles, TrendingUp } from 'lucide-react';
import LoadError from '@/components/feedback/LoadError';
import DataTable, { Dash } from '@/components/ui/DataTable';
import ListSkeleton from '@/components/ui/ListSkeleton';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import StatTile from '@/components/ui/StatTile';
import useListView, { sortByText } from '@/hooks/useListView';
import useLoader from '@/hooks/useLoader';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { jobAPI, jobSearchAPI } from '@/services/api';
import { saveErrorText } from '@/utils/apiError';
import { dayText, todayKey } from '@/utils/taskDates';

/** A week from today, as yyyy-mm-dd: when to write again if nothing is heard. */
const nextWeek = () => new Date(Date.now() + 7 * 864e5).toLocaleDateString('en-CA');
import { toast } from '@/utils/toast';
import ApplyPanel from './components/ApplyPanel';
import DetailsForm from './components/DetailsForm';
import MailForm from './components/MailForm';
import { MODES, REGIONS, ROLES, askedText, roleName, siteSearches, sourceName, verdictOf } from './utils/sites';
import { saveResumeFor } from './utils/jobResume';
import './FindJobsPage.css';

const BEST = { key: 'best', label: 'Best match', compare: (a, b) => b.fits - a.fits || b.stretch - a.stretch || b.score - a.score || new Date(b.posted || 0) - new Date(a.posted || 0) };
const NEWEST = { key: 'newest', label: 'Newest first', compare: (a, b) => new Date(b.posted || 0) - new Date(a.posted || 0) };
const SHOW = { fit: (j) => j.fits && !j.hidden, stretch: (j) => j.stretch && !j.hidden, all: (j) => !j.hidden, hidden: (j) => j.hidden };
const SEARCH_ROLES = ['React Developer', 'Full Stack Developer', 'Node.js Developer', 'Frontend Developer', 'Backend Developer'];
const CITIES = ['Hyderabad', 'Bengaluru', 'Pune', 'Chennai', 'India'];
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

export default function FindJobsPage() {
  const [data, setData] = useState(null);
  const [tracked, setTracked] = useState([]);
  const [open, setOpen] = useState(null); // { id, asked }
  const [details, setDetails] = useState(false);
  const [mailed, setMailed] = useState(null); // a job written to by email that is not in the list
  const [role, setRole] = useState(SEARCH_ROLES[0]);
  const [city, setCity] = useState(CITIES[0]);
  const { loading, error, reload } = useLoader(
    () => Promise.all([jobSearchAPI.getAll(), jobAPI.getAll().catch(() => null)]),
    ([found, mine]) => { setData(found.data); setTracked(mine?.data.jobs || []); },
  );

  // The company pages are read behind the answer, so ask again until that is done
  const refreshing = Boolean(data?.refreshing);
  useEffect(() => {
    if (!refreshing) return undefined;
    const timer = setInterval(() => { jobSearchAPI.getAll().then((res) => setData(res.data)).catch(() => {}); }, 5000);
    return () => clearInterval(timer);
  }, [refreshing]);

  const jobs = data?.jobs || [];
  const [params] = useSearchParams();
  // Without a choice, only what is worth applying to
  const list = useListView(params.get('show') ? jobs : jobs.filter((j) => (j.fits || j.stretch) && !j.hidden), {
    text: (j) => `${j.title} ${j.company} ${j.location} ${j.matched.join(' ')}`,
    filters: { show: (j, v) => (SHOW[v] || SHOW.all)(j), role: (j, v) => j.role === v, region: (j, v) => j.region === v, source: (j, v) => j.source === v, mode: (j, v) => j.mode === v, company: (j, v) => j.company === v, place: (j, v) => j.location.toLowerCase().includes(v) },
    sorts: [BEST, NEWEST, sortByText('company', 'Company A–Z')],
    sizes: [10, 25, 50],
  });

  const isTracked = (job) => tracked.some((t) => t.link === job.url || (same(t.company, job.company) && same(t.role, job.title)));
  const hide = async (job) => {
    try {
      await jobSearchAPI.setHidden(job.id, !job.hidden);
      setData((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === job.id ? { ...j, hidden: !job.hidden } : j)) }));
      setOpen(null);
    } catch (err) { toast(saveErrorText(err, 'change this')); }
  };
  const addToTracker = async (job) => {
    try {
      // The copy of the resume prepared for this job goes with it, so it stays known what was sent
      const version = await saveResumeFor(job).catch(() => null);
      const res = await jobAPI.create({
        company: job.company, role: job.title.slice(0, 150), stage: 'applied', location: job.location.slice(0, 150), link: job.url,
        applied_on: todayKey(), resume_name: version ? version.name : 'Main resume', salary: '', follow_up_on: nextWeek(), interview_at: null, resume_version_id: version?.id || null, notes: `Found on ${sourceName(job)}`,
      });
      setTracked((all) => [res.data.job, ...all]);
      toast('Added to your Job Tracker.', 'success');
    } catch (err) { toast(saveErrorText(err, 'add it to the tracker')); }
  };
  const addMailed = async () => {
    try {
      const res = await jobAPI.create({
        company: mailed.company, role: mailed.title, stage: 'applied', location: '', link: '', applied_on: todayKey(),
        resume_name: 'Main resume', salary: '', follow_up_on: nextWeek(), interview_at: null, resume_version_id: null, notes: `Applied by email to ${mailed.to}`,
      });
      setTracked((all) => [res.data.job, ...all]);
      setMailed(null);
      toast('Added to your Job Tracker.', 'success');
    } catch (err) { toast(saveErrorText(err, 'add it to the tracker')); }
  };
  const checkAgain = async () => {
    try {
      const { data: res } = await jobSearchAPI.refresh();
      if (res.started) setData((d) => ({ ...d, refreshing: true }));
      else toast('The company pages were checked a few minutes ago.');
    } catch (err) { toast(saveErrorText(err, 'check again')); }
  };

  const companies = [...new Set(jobs.map((j) => j.company))].sort().map((c) => [c, c]);
  const places = [['hyderabad', 'Hyderabad'], ['bengaluru', 'Bengaluru'], ['bangalore', 'Bangalore'], ['pune', 'Pune'], ['remote', 'Remote']];
  const tiles = [
    { key: 'fit', label: 'Fit you', icon: Sparkles, tone: '#10b981' },
    { key: 'stretch', label: 'Worth a try', icon: TrendingUp, tone: '#f59e0b' },
    { key: 'all', label: 'All openings', icon: ListChecks, tone: '#3b82f6' },
    { key: 'hidden', label: 'Hidden', icon: EyeOff, tone: '#64748b' },
  ];
  // Never read yet and not reading now: the company pages could not be reached
  const unread = !refreshing && !data?.fetchedAt;
  // Counted within the chosen Show group, so each tab says what it will list
  const group = jobs.filter(SHOW[list.get('show')] || ((j) => (j.fits || j.stretch) && !j.hidden));
  const current = open && jobs.find((j) => j.id === open.id);

  const columns = [
    { key: 'title', head: 'Job', cell: (j) => <><button type="button" className="tbl-name" onClick={() => setOpen({ id: j.id })}>{j.title}</button><small>{[j.company, j.location, j.source === 'himalayas' && 'via Himalayas'].filter(Boolean).join(' · ')}</small></> },
    { key: 'tags', head: 'Match', width: 150, cell: (j) => <><span className="ws-chip" style={{ '--tone': verdictOf(j).tone }}>{verdictOf(j).label}</span><small className="fj-sub">{roleName(j.role)} · {j.percent}%</small><small className="fj-sub" style={{ color: MODES[j.mode].tone, fontWeight: 700 }}>{MODES[j.mode].short}</small></> },
    { key: 'text', head: 'Your skills in it', width: '22%', cell: (j) => (j.matched.length ? <span className="fj-skills">{j.matched.slice(0, 4).join(', ')}{j.matched.length > 4 && ` +${j.matched.length - 4}`}</span> : <Dash />) },
    { key: 'extra', head: 'Asks', width: 104, cell: askedText },
    { key: 'date', head: 'Posted', width: 112, cell: (j) => (j.posted ? dayText(j.posted.slice(0, 10), { day: 'numeric', month: 'short' }) : <Dash />) },
  ];

  return (
    <div className="dash-layout">
      <DashSidebar active="find-jobs" />
      <div className="dash-main">
        <DashTopbar title="Find Jobs" subtitle="Openings from company career pages and remote job search, matched to your resume and projects" />
        <div className="dash-content">
          {loading ? <ListSkeleton rows={6} label="Loading jobs" /> : error ? <LoadError error={error} onRetry={reload} what="the openings" /> : (
            <>
              <div className="ws-box fj-bar">
                <p><b>Matching:</b> {data.profile.skills.slice(0, 8).join(', ')}{data.profile.skills.length > 8 && ` +${data.profile.skills.length - 8}`} · {data.profile.years} years</p>
                <span role="status">{refreshing ? 'Searching…' : data.fetchedAt ? `Checked ${new Date(data.fetchedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}</span>
                <button type="button" className="ws-text-btn" onClick={checkAgain} disabled={refreshing}><RefreshCw size={15} className={refreshing ? 'ws-spin' : ''} /> Check again</button>
                <button type="button" className="ws-text-btn" onClick={() => setDetails(true)}><Send size={15} /> My application details</button>
              </div>
              {data.failed.length > 0 && <p className="fj-note">No answer from {data.failed.join(', ')} last time.</p>}
              <div className="ws-stats">
                {tiles.map((t) => <StatTile key={t.key} icon={t.icon} color={t.tone} num={jobs.filter(SHOW[t.key]).length} label={t.label}
                  active={list.get('show') === t.key} onClick={() => list.only('show', list.get('show') === t.key ? '' : t.key)} />)}
              </div>
              <ListToolbar list={list} placeholder="Search title, company or skill" noun="job" filters={[
                ['show', 'Show', 'Fit you and worth a try', tiles.map((t) => [t.key, t.label])], ['role', 'Role', 'All roles', ROLES],
                ['region', 'Where', 'All locations', Object.entries(REGIONS).map(([k, r]) => [k, r.label])], ['place', 'City', 'Any city', places],
                ['company', 'Company', 'All companies', companies], ['source', 'Found on', 'All sources', [...new Set(jobs.map((j) => j.source))].map((s) => [s, s === 'himalayas' ? 'Himalayas' : sourceName({ source: s })])],
              ]} />
              <div className="ws-seg fj-modes" role="group" aria-label="Type of work">
                {[['', 'All'], ...Object.entries(MODES).map(([k, m]) => [k, m.label])].map(([key, label]) => (
                  <button key={key} type="button" className={list.get('mode') === key ? 'active' : ''} aria-pressed={list.get('mode') === key} onClick={() => list.set('mode', key)}>
                    {label} <b>{key ? group.filter((j) => j.mode === key).length : group.length}</b>
                  </button>
                ))}
              </div>
              {list.all.length === 0 ? (
                <NoResults icon={Send} list={list} title={jobs.length === 0 && refreshing ? 'Looking for openings' : unread ? "Couldn't read the company pages" : 'Nothing here right now'}
                  text={jobs.length === 0 && refreshing ? 'The first check takes up to a minute.' : unread ? 'Try "Check again" in ten minutes, or search the job sites below.' : 'Try "All openings", or search the job sites below.'} />
              ) : (
                <>
                  <DataTable label="Job openings" list={list} columns={columns} onOpen={(j) => setOpen({ id: j.id })} actions={(j) => (
                    <>
                      {isTracked(j)
                        ? <span className="fj-done" title="In your Job Tracker"><Check size={15} /><span>Applied</span></span>
                        : <a className="btn btn-primary btn-sm fj-apply" href={j.apply_url} target="_blank" rel="noreferrer" onClick={() => setOpen({ id: j.id, asked: true })} aria-label={`Apply for ${j.title} at ${j.company}`}>Apply</a>}
                      <button type="button" className="ws-icon-btn" onClick={() => hide(j)} aria-label={`${j.hidden ? 'Show' : 'Hide'} ${j.title} at ${j.company}`} title={j.hidden ? 'Show again' : 'Hide'}>{j.hidden ? <Eye size={15} /> : <EyeOff size={15} />}</button>
                    </>
                  )} />
                  <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
                </>
              )}
              <div className="ws-box fj-sites">
                <div className="ws-box-head"><strong>Got only an email address?</strong></div>
                <div>
                  <p>For a job that was shared with an email and no link.</p>
                  <MailForm profile={data.profile} answers={data.answers} onOpened={setMailed} />
                  {mailed && (
                    <div className="fj-asked" role="status">
                      <span>Did you send the email to {mailed.to}?</span>
                      <button type="button" className="btn btn-primary btn-sm" onClick={addMailed}>Yes, add to Job Tracker</button>
                    </div>
                  )}
                </div>
              </div>
              <div className="ws-box fj-sites">
                <div className="ws-box-head"><strong>Search the job sites too</strong></div>
                <div>
                  <p>These sites share no list with other apps, so each button opens their own search. Remote jobs marked "via Himalayas" come from <a href="https://himalayas.app" target="_blank" rel="noreferrer">himalayas.app</a>.</p>
                  <select className="form-input" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role to search">{SEARCH_ROLES.map((r) => <option key={r}>{r}</option>)}</select>
                  <select className="form-input" value={city} onChange={(e) => setCity(e.target.value)} aria-label="City to search">{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
                  <ul>{siteSearches(role, city, data.profile.years).map(([name, url]) => <li key={name}><a className="btn btn-secondary btn-sm" href={url} target="_blank" rel="noreferrer">{name} <ExternalLink size={13} /></a></li>)}</ul>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {current && <ApplyPanel key={current.id} job={current} profile={data.profile} answers={data.answers} tracked={isTracked(current)} asked={open.asked}
        onOpened={() => setOpen({ id: current.id, asked: true })} onApplied={addToTracker} onHide={hide} onDetails={() => setDetails(true)} onClose={() => setOpen(null)} />}
      {details && <DetailsForm answers={data.answers} years={data.profile.years} onClose={() => setDetails(false)} onSaved={() => { setDetails(false); reload(); }} />}
    </div>
  );
}
