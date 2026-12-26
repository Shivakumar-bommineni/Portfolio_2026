import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlarmClock, BookOpen, Bookmark, Briefcase, CalendarClock, ChevronRight, DatabaseBackup, FolderGit2, HelpCircle, IndianRupee, ListChecks, Mail, Send, StickyNote } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import useLoader from '@/hooks/useLoader';
import { ink } from '@/utils/accentTextColor';
import LoadError from '@/components/feedback/LoadError';
import ListSkeleton from '@/components/ui/ListSkeleton';
import StatTile from '@/components/ui/StatTile';
import BarList from '@/components/charts/BarList';
import SplitBar from '@/components/charts/SplitBar';
import { timeText } from '@/features/jobs/utils/jobs';
import useUnreadMessages from '@/features/messages/useUnreadMessages';
import { isOverdue } from '@/utils/taskDates';
import { timeAgo } from '@/utils/timeAgo';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { shownUser } from '@/layouts/topbar/shownUser';
import ActionCard from './components/ActionCard';
import AddedChart from './components/AddedChart';
import PrepStrip from './components/PrepStrip';
import DashCard, { CardEmpty } from './components/DashCard';
import { EMPTY_DATA, PAYMENTS, backupReminder, jobReminders, loadDashboard, masteryByCategory, paymentOf, sumAmount } from './utils/dashboardData';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isOwner = user?.role === 'super_admin';
  const [data, setData] = useState(EMPTY_DATA);
  const unread = useUnreadMessages(isOwner);
  const { loading, error, reload } = useLoader(() => loadDashboard(isOwner), setData);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  
  const { firstName, initials } = shownUser(user);

  // A list that could not be loaded is null: its card shows "–"
  const list = (key) => data[key] || [];
  const missing = (key) => Boolean(error) || data[key] === null;
  const questions = list('questions');
  const mastered = questions.filter((q) => q.is_mastered).length;
  const todos = list('todos');
  const openTodos = todos.filter((t) => t.status !== 'done');
  const overdue = todos.filter(isOverdue).length;
  const learning = list('learning').filter((r) => r.status === 'active');
  const projects = list('projects');
  const owed = projects.filter((p) => paymentOf(p) !== 'paid' && p.status !== 'cancelled');
  const unanswered = questions.filter((q) => !q.answer?.trim()).length;

  const billed = projects.filter((p) => p.status !== 'cancelled' || paymentOf(p) === 'paid');
  const none = (key, text) => <CardEmpty>{missing(key) ? "This couldn't be loaded." : text}</CardEmpty>;

  const backupText = backupReminder(data.lastBackup);
  const { followUps, interviews } = jobReminders(data.jobs || []);
  const attention = [
    interviews.length > 0 && { icon: CalendarClock, tone: '#8b5cf6', text: `Interview at ${interviews[0].company}`, note: `${timeText(interviews[0].interview_at)}${interviews.length > 1 ? ` · ${interviews.length - 1} more after it` : ''}`, to: '/jobs?next=interview' },
    followUps.length > 0 && { icon: Send, tone: '#3b82f6', text: `${followUps.length} job${followUps.length === 1 ? '' : 's'} to follow up`, note: followUps.slice(0, 3).map((j) => j.company).join(', '), to: '/jobs?next=due' },
    unread > 0 && { icon: Mail, tone: '#3b82f6', text: `${unread} unread message${unread === 1 ? '' : 's'}`, note: 'From your contact form', to: '/messages?filter=unread' },
    overdue > 0 && { icon: AlarmClock, tone: '#ef4444', text: `${overdue} overdue task${overdue === 1 ? '' : 's'}`, note: 'Past the due date', to: '/todos?due=overdue' },
    owed.length > 0 && { icon: IndianRupee, tone: '#f59e0b', text: `${owed.length} project${owed.length === 1 ? '' : 's'} not fully paid`, note: `Worth ₹${sumAmount(owed).toLocaleString('en-IN')} in total`, to: '/projects?payment=due' },
    unanswered > 0 && { icon: HelpCircle, tone: '#8b5cf6', text: `${unanswered} question${unanswered === 1 ? '' : 's'} without an answer`, note: 'Interview prep', to: '/interview?show=unanswered' },
    backupText && { icon: DatabaseBackup, tone: '#06b6d4', text: backupText, note: 'Download your notes, tasks and resume in one file', to: '/security' },
  ].filter(Boolean);

  const techStack = [
    { label: 'React', color: '#61dafb', bg: 'rgba(97,218,251,.12)' },
    { label: 'Node.js', color: '#68a063', bg: 'rgba(104,160,99,.12)' },
    { label: 'Next.js', color: 'var(--text)', bg: 'var(--surface-alt)' },
    { label: 'PostgreSQL', color: '#336791', bg: 'rgba(51,103,145,.12)' },
    { label: 'TypeScript', color: '#3178c6', bg: 'rgba(49,120,198,.12)' },
    { label: 'Express', color: 'var(--text-sec)', bg: 'var(--surface-alt)' },
    { label: 'Docker', color: '#2496ed', bg: 'rgba(36,150,237,.12)' },
    { label: 'Tailwind', color: '#38bdf8', bg: 'rgba(56,189,248,.12)' },
  ];

  const devResources = [
    { label: 'React Docs', url: 'https://react.dev', icon: '⚛️', color: '#61dafb' },
    { label: 'Node.js Docs', url: 'https://nodejs.org/docs', icon: '🟢', color: '#68a063' },
    { label: 'Next.js Docs', url: 'https://nextjs.org/docs', icon: '▲', color: '#888' },
    { label: 'PostgreSQL', url: 'https://www.postgresql.org/docs', icon: '🐘', color: '#336791' },
    { label: 'MDN Web Docs', url: 'https://developer.mozilla.org', icon: '📚', color: '#ff6900' },
    { label: 'DevDocs.io', url: 'https://devdocs.io', icon: '🔍', color: '#3d9dff' },
  ];

  return (
    <div className="dash-layout">
      <DashSidebar active="home" />
      <div className="dash-main">
        <DashTopbar title="Dashboard" subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} />

        <div className="dash-content">

          {/* Welcome Banner */}
          <div className="dash-welcome-banner">
            <div className="dash-welcome-bg" />
            <div className="dash-welcome-content">
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '.8rem', fontWeight: 600, opacity: .7, marginBottom: '.375rem' }}>
                  {greeting} 👋
                </div>
                <div style={{ fontSize: '1.7rem', fontWeight: 900, letterSpacing: '-.5px', lineHeight: 1.2, marginBottom: '.5rem' }}>
                  Welcome back, {firstName}!
                </div>
                <div style={{ fontSize: '.875rem', opacity: .75, maxWidth: 360, lineHeight: 1.6 }}>
                  Your personal developer workspace — notes, prep, portfolio, all in one place.
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
                  <button onClick={() => navigate('/portfolio-editor')} style={{
                    padding: '.55rem 1.1rem', borderRadius: 10,
                    background: '#fff', color: '#4f46e5',
                    fontSize: '.82rem', fontWeight: 800, border: 'none',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '.4rem',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    transition: 'transform .15s',
                  }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    Edit Portfolio
                  </button>
                  <button onClick={() => navigate('/notes')} style={{
                    padding: '.55rem 1.1rem', borderRadius: 10,
                    background: 'rgba(255,255,255,0.18)', color: '#fff',
                    fontSize: '.82rem', fontWeight: 700, border: '1px solid rgba(255,255,255,0.3)',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '.4rem',
                    backdropFilter: 'blur(8px)',
                  }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Quick Note
                  </button>
                </div>
              </div>
              <div className="dash-welcome-avatar">{initials}</div>
            </div>
          </div>

          {(error || data.problem) && <LoadError compact error={error || data.problem} onRetry={reload} what={error ? 'your numbers' : 'some of your numbers'} />}

          <PrepStrip prep={data.prep} />

          {/* Number cards: each one opens its list, already filtered */}
          <div className="ws-stats dsh-kpis">
            {isOwner && <StatTile icon={Mail} color="#3b82f6" num={unread} label="Unread messages" unknown={Boolean(error)} to="/messages" />}
            <StatTile icon={ListChecks} color="#10b981" num={openTodos.length} label="Open tasks" hint={overdue > 0 ? `${overdue} overdue` : ''} unknown={missing('todos')} to="/todos?status=open" />
            <StatTile icon={StickyNote} color="#f59e0b" num={list('notes').length} label="Saved notes" unknown={missing('notes')} to="/notes" />
            <StatTile icon={HelpCircle} color="#8b5cf6" num={questions.length} label="Interview questions" hint={questions.length ? `${Math.round((mastered / questions.length) * 100)}% mastered` : ''} unknown={missing('questions')} to="/interview" />
            <StatTile icon={BookOpen} color="#06b6d4" num={learning.length} label="Learning now" unknown={missing('learning')} to="/learning?status=active" />
            <StatTile icon={Briefcase} color="#ec4899" num={projects.filter((p) => p.status === 'active').length} label="Active projects" unknown={missing('projects')} to="/projects?status=active" />
            <StatTile icon={Bookmark} color="#3b82f6" num={list('bookmarks').length} label="Bookmarks" unknown={missing('bookmarks')} to="/bookmarks" />
            <StatTile icon={FolderGit2} color="#10b981" num={list('portfolio').length} label="Portfolio projects" unknown={missing('portfolio')} to="/portfolio-editor" />
          </div>

          {/* Graphs */}
          {!error && (loading && data === EMPTY_DATA ? <ListSkeleton cards rows={3} label="Loading graphs" /> : (
            <div className="dsh-grid">
              <AddedChart data={data} />

              <DashCard title="Needs attention">
                {attention.length === 0 ? <CardEmpty>{data.problem ? "Some things couldn't be loaded, so this may not be complete." : 'All clear. Nothing is waiting for you.'}</CardEmpty> : (
                  <ul className="dsh-list">
                    {attention.map((x) => (
                      <li key={x.to}><Link to={x.to}>
                        <span className="ws-tile" style={{ '--tone': x.tone }} aria-hidden="true"><x.icon size={17} /></span>
                        <span><b>{x.text}</b><small>{x.note}</small></span><ChevronRight size={16} aria-hidden="true" />
                      </Link></li>
                    ))}
                  </ul>
                )}
              </DashCard>

              <DashCard title="Tasks by status" to="/todos">
                {todos.length === 0 ? none('todos', 'No tasks yet.') : (
                  <SplitBar label="Tasks by status" parts={[
                    { key: 'todo', label: 'To do', value: todos.filter((t) => t.status === 'todo').length, color: 'var(--chart-1)', to: '/todos?status=todo' },
                    { key: 'in_progress', label: 'In progress', value: todos.filter((t) => t.status === 'in_progress').length, color: 'var(--chart-2)', to: '/todos?status=in_progress' },
                    { key: 'done', label: 'Done', value: todos.filter((t) => t.status === 'done').length, color: 'var(--chart-3)', to: '/todos?status=done' },
                  ]} />
                )}
              </DashCard>

              <DashCard title="Interview topics mastered" to="/interview">
                {questions.length === 0 ? none('questions', 'No questions yet.') : (
                  <BarList rows={masteryByCategory(questions).slice(0, 5).map(([name, g]) => ({ key: name, label: name, value: g.mastered, max: g.total, text: `${g.mastered} of ${g.total}`, to: `/interview?category=${encodeURIComponent(name)}` }))} />
                )}
              </DashCard>

              <DashCard title="Project payments" note={projects.length > billed.length ? 'Without unpaid cancelled projects' : ''} to="/projects">
                {billed.length === 0 ? none('projects', 'No client projects yet.') : (
                  <BarList rows={PAYMENTS.map((k) => { const sum = sumAmount(billed.filter((p) => paymentOf(p) === k)); return { key: k, label: { paid: 'Paid', partial: 'Partly paid', unpaid: 'Not paid' }[k], value: sum, max: sumAmount(billed), text: `₹${sum.toLocaleString('en-IN')}`, to: `/projects?payment=${k}` }; })} />
                )}
              </DashCard>

              <DashCard title="Learning progress" to="/learning">
                {learning.length === 0 ? none('learning', 'Nothing in progress.') : (
                  <BarList rows={learning.slice(0, 4).map((r) => ({ key: r.id, label: r.name, value: r.completed_units || 0, max: r.total_units || 0, text: r.total_units > 0 ? `${Math.min(100, Math.round((r.completed_units / r.total_units) * 100))}%` : `${r.completed_units || 0} done`, to: '/learning?status=active' }))} />
                )}
              </DashCard>

              {isOwner && (
                <DashCard wide title="Latest messages" to="/messages">
                  {list('messages').length === 0 ? none('messages', 'No messages yet.') : (
                    <ul className="dsh-list">
                      {list('messages').slice(0, 3).map((m) => (
                        <li key={m.id}><Link to={`/messages?open=${m.id}`}>
                          <span className="ws-tile" style={{ '--tone': m.is_read ? '#64748b' : '#3b82f6' }} aria-hidden="true"><Mail size={17} /></span>
                          <span><b>{m.name}</b><small>{m.message}</small></span><time>{timeAgo(m.created_at)}</time>
                        </Link></li>
                      ))}
                    </ul>
                  )}
                </DashCard>
              )}
            </div>
          ))}

          {/* Quick Actions */}
          <h2 className="dsh-title">Quick Actions</h2>
          <div className="actions-grid">
            <ActionCard
              gradient="linear-gradient(135deg,#3b82f6,#2563eb)"
              icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>}
              title="Write a Note"
              desc="Capture ideas, code snippets, and thoughts"
              to="/notes"
            />
            <ActionCard
              gradient="linear-gradient(135deg,#8b5cf6,#7c3aed)"
              icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>}
              title="Interview Prep"
              desc="Practice Q&A by category and difficulty"
              to="/interview"
            />
            <ActionCard
              gradient="linear-gradient(135deg,#f59e0b,#d97706)"
              icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>}
              title="Build Resume"
              desc="Create and print your professional resume"
              to="/resume"
            />
            <ActionCard
              gradient="linear-gradient(135deg,#10b981,#059669)"
              icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>}
              title="Edit Portfolio"
              desc="Update your public portfolio content & colors"
              to="/portfolio-editor"
            />
          </div>

          {/* Tech Stack */}
          <h2 className="dsh-title">Tech Stack</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.625rem' }}>
            {techStack.map((t) => (
              <div key={t.label} style={{
                display: 'flex', alignItems: 'center', gap: '.4rem',
                padding: '.35rem .875rem', borderRadius: 100,
                background: t.bg, border: `1px solid ${t.color}30`,
                fontSize: '.8rem', fontWeight: 700, color: ink(t.color),
              }}>
                {t.label}
              </div>
            ))}
          </div>

          {/* Dev Resources */}
          <h2 className="dsh-title">Developer Resources</h2>
          <div className="dev-resources-grid">
            {devResources.map((r) => (
              <a key={r.label} href={r.url} target="_blank" rel="noreferrer" className="dev-resource-card">
                <div className="dev-resource-icon">{r.icon}</div>
                <span className="dev-resource-label">{r.label}</span>
              </a>
            ))}
          </div>

          <footer className="dsh-foot">
            <span className="sb-mark"><span className="sb-mark-text">SB</span></span>
            <p><strong>Your portfolio is live</strong>Visitors see only the portfolio. Everything in this workspace is private.</p>
            <a className="btn btn-secondary" href="/" target="_blank" rel="noreferrer">View portfolio</a>
          </footer>
        </div>
      </div>
    </div>
  );
}
