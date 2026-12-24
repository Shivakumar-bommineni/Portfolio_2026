import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { notesAPI, interviewAPI, portfolioAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import { ink } from '@/utils/accentTextColor';
import LoadError from '@/components/feedback/LoadError';
import { MetricCard as StatCard } from '@/components/ui';
import { SunIcon, MoonIcon } from '@/components/ui/ThemeIcons';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import NotificationDropdown from '@/features/notifications/components/NotificationDropdown';
import ActiveDevicesModal from '@/features/auth/components/ActiveDevicesModal';
import ChangePasswordModal from '@/features/auth/components/ChangePasswordModal';
import ActionCard from './components/ActionCard';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ notes: 0, mastered: 0, total_iq: 0, projects: 0 });
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showDevices, setShowDevices] = useState(false);
  const profileRef = useRef(null);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfile(false);
      }
    };
    if (showProfile) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('touchstart', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [showProfile]);

  const { error: statsError, reload: reloadStats } = useLoader(
    () => Promise.all([notesAPI.getAll(), interviewAPI.getAll(), portfolioAPI.get()]),
    ([nr, ir, pr]) => {
      const notes = nr.data.notes || [];
      const iq = ir.data.questions || [];
      const projects = pr.data.config?.projects || pr.data.portfolio?.projects || [];
      setStats({ notes: notes.length, total_iq: iq.length, mastered: iq.filter((q) => q.is_mastered).length, projects: projects.length });
    }
  );

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  
  // Format display name and initials (replaces generic 'Super' with 'Shivakumar' or user's real name)
  const isSuper = user?.fullName && user.fullName.toLowerCase().includes('super');
  const displayName = isSuper ? 'Shivakumar' : (user?.fullName?.split(' ')[0] || 'Shivakumar');
  const avatarInitials = isSuper ? 'SB' : (user?.fullName?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'SB');
  const masteredPct = stats.total_iq > 0 ? Math.round((stats.mastered / stats.total_iq) * 100) : 0;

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
      <DashSidebar active="home" onOpenDevices={() => setShowDevices(true)} />
      <div className="dash-main">
        {/* Top bar */}
        <header className="dash-topbar dash-topbar-home">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', fontSize: '.9rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              <span className="dash-crumb">Workspace</span>
              <svg className="dash-crumb" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
              <span style={{ color: 'var(--text)', fontWeight: 700 }}>Dashboard</span>
            </div>
          </div>

          <div className="dash-topbar-right" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', position: 'relative' }}>
            
            {/* Direct Link to Live Portfolio */}
            <Link to="/" target="_blank" rel="noreferrer" aria-label="Open public portfolio" style={{
              display: 'inline-flex', alignItems: 'center', gap: '.4rem',
              fontSize: '.78rem', fontWeight: 700, color: 'var(--text-sec)',
              padding: '.35rem .75rem', borderRadius: 8,
              background: 'var(--surface-alt)', border: '1px solid var(--border)',
              textDecoration: 'none', transition: 'all .15s',
            }}
              onMouseOver={(e) => { e.currentTarget.style.color = 'var(--primary)'; e.currentTarget.style.borderColor = 'var(--primary)'; }}
              onMouseOut={(e) => { e.currentTarget.style.color = 'var(--text-sec)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
              <span className="dash-hide-sm">Public Portfolio</span>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            </Link>

            {/* Notification Bell */}
            <NotificationDropdown />

            {/* Theme Toggle */}
            <button type="button" className="dash-icon-btn" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>

            {/* User Pill */}
            <div ref={profileRef} style={{ position: 'relative' }}>
              <div 
                onClick={() => { setShowProfile(!showProfile); setShowNotif(false); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '.625rem',
                  background: showProfile ? 'var(--surface-alt)' : 'transparent', 
                  border: showProfile ? '1px solid var(--primary)' : '1px solid var(--border)',
                  borderRadius: 100, padding: '.25rem .875rem .25rem .25rem',
                  cursor: 'pointer', marginLeft: '.25rem',
                  backgroundColor: 'var(--surface)', transition: 'all .2s'
                }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', background: 'var(--grad)',
                  color: '#fff', fontSize: '.8rem', fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {avatarInitials}
                </div>
                <span className="dash-hide-sm" style={{ fontSize: '.85rem', fontWeight: 700, color: 'var(--text)' }}>
                  {displayName}
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" style={{ transform: showProfile ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}><polyline points="6 9 12 15 18 9"/></svg>
              </div>

              {/* Profile Popover */}
              {showProfile && (
                <div style={{
                  position: 'absolute', top: '100%', right: 0, marginTop: '1rem',
                  width: 300, background: 'var(--surface)', border: '1px solid var(--border)',
                  borderRadius: 18, boxShadow: '0 20px 50px rgba(0,0,0,0.12)',
                  zIndex: 100, padding: '1.25rem',
                  animation: 'fadeInMenu .2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                }}>
                  {/* User Info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--grad)', color: '#fff', fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 12px rgba(37,99,235,0.25)' }}>
                      {avatarInitials}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 800, color: 'var(--text)', fontSize: '.95rem', marginBottom: '.15rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {user?.fullName || 'Shivakumar Bommineni'}
                      </div>
                      <div style={{ fontSize: '.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '.35rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        <span>{user?.email || 'shiv.b@hyd.chrpindia.com'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Active Security Summary Card */}
                  <div style={{
                    background: 'var(--surface-alt)',
                    borderRadius: 12,
                    padding: '.75rem .9rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '.35rem',
                    fontSize: '.75rem',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Status</span>
                      <span style={{ fontWeight: 700, color: '#10b981', display: 'flex', alignItems: 'center', gap: '.3rem' }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                        MDM Protected
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Concurrency</span>
                      <span style={{ fontWeight: 700, color: 'var(--text)' }}>1 Device at a time</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
                    <button 
                      onClick={() => { setShowProfile(false); setShowDevices(true); }}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.5rem', padding: '.65rem', background: 'var(--surface-alt)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)', fontSize: '.84rem', fontWeight: 600, cursor: 'pointer', transition: 'all .15s' }}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                      Active Devices & Locations
                    </button>
                    <button 
                      onClick={() => { setShowProfile(false); setShowChangePassword(true); }}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.5rem', padding: '.65rem', background: 'var(--surface-alt)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)', fontSize: '.84rem', fontWeight: 600, cursor: 'pointer', transition: 'all .15s' }}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                      Change Password
                    </button>
                    <div style={{ display: 'flex', gap: '.5rem' }}>
                      <button 
                        onClick={() => { setShowProfile(false); navigate('/portfolio-editor'); }}
                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.4rem', padding: '.65rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-sec)', fontSize: '.84rem', fontWeight: 600, cursor: 'pointer', transition: 'all .15s' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                        Settings
                      </button>
                      <button onClick={async () => { await logout(); navigate('/', { replace: true }); }} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.4rem', padding: '.65rem', background: '#ef4444', border: 'none', borderRadius: 10, color: '#fff', fontSize: '.84rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)' }}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                        Sign out
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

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
                  Welcome back, {displayName}!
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
              <div className="dash-welcome-avatar">{avatarInitials}</div>
            </div>
          </div>

          {/* Stats */}
          {statsError && <LoadError compact error={statsError} onRetry={reloadStats} what="your numbers" />}
          <div className="stats-row-v2 dash-grid-4">
            <StatCard
              num={stats.projects || 0} unknown={Boolean(statsError)}
              label="Total Projects"
              sub="Live in your portfolio"
              color="#10b981"
              icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>}
              onClick={() => navigate('/portfolio-editor')}
            />
            <StatCard
              num={stats.notes || 0} unknown={Boolean(statsError)}
              label="Saved Notes"
              sub="Personal snippets & ideas"
              color="#3b82f6"
              icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>}
              onClick={() => navigate('/notes')}
            />
            <StatCard
              num={stats.total_iq || 0} unknown={Boolean(statsError)}
              label="Interview Q&A"
              sub="Questions in your bank"
              color="#f59e0b"
              icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg>}
              onClick={() => navigate('/interview')}
            />
            <StatCard
              num={stats.mastered || 0} unknown={Boolean(statsError)}
              label="Mastered Modules"
              sub={statsError ? 'Completion rate' : `${masteredPct}% completion rate`}
              color="#8b5cf6"
              icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>}
              onClick={() => navigate('/interview')}
            />
          </div>

          {/* Mastered progress bar */}
          {stats.total_iq > 0 && (
            <div style={{
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius)', padding: '1rem 1.25rem', marginBottom: '1.75rem',
              display: 'flex', alignItems: 'center', gap: '1rem',
            }}>
              <div style={{ fontSize: '.8rem', fontWeight: 700, color: 'var(--text-sec)', minWidth: 120 }}>
                Interview Progress
              </div>
              <div style={{ flex: 1, height: 8, background: 'var(--surface-alt)', borderRadius: 100, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${masteredPct}%`, background: 'linear-gradient(90deg,#10b981,#34d399)', borderRadius: 100, transition: 'width .6s ease' }} />
              </div>
              <div style={{ fontSize: '.82rem', fontWeight: 800, color: 'var(--success)', minWidth: 40, textAlign: 'right' }}>
                {masteredPct}%
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div style={{ marginBottom: '1.125rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 800, fontSize: '.875rem' }}>Quick Actions</div>
            <span style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>Your workspace tools</span>
          </div>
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
          <div style={{ marginTop: '2rem', marginBottom: '1.125rem', fontWeight: 800, fontSize: '.875rem' }}>Tech Stack</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.625rem', marginBottom: '2rem' }}>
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
          <div style={{ marginBottom: '1.125rem', fontWeight: 800, fontSize: '.875rem' }}>Developer Resources</div>
          <div className="dev-resources-grid">
            {devResources.map((r) => (
              <a key={r.label} href={r.url} target="_blank" rel="noreferrer" className="dev-resource-card">
                <div className="dev-resource-icon">{r.icon}</div>
                <span className="dev-resource-label">{r.label}</span>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="dev-resource-arrow">
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                </svg>
              </a>
            ))}
          </div>

          {/* Footer note */}
          <div style={{
            marginTop: '2.5rem', padding: '1rem 1.5rem',
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', display: 'flex', alignItems: 'center', gap: '1rem',
          }}>
            <div className="badge-dot" style={{ width: 8, height: 8 }} />
            <span style={{ fontSize: '.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              Portfolio is live and publicly accessible · All tools are private and secure
            </span>
          </div>
        </div>
      </div>

      {showDevices && (
        <ActiveDevicesModal onClose={() => setShowDevices(false)} />
      )}

      {showChangePassword && (
        <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
      )}
    </div>
  );
}
