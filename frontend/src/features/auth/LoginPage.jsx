import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { playLoginOpening } from './components/LoginOpening';
import { errorText } from '@/utils/apiError';
import { authAPI } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { roleHome } from '@/routes/RoleRoute';
import { useTheme } from '@/context/ThemeContext';
import SessionSelectionScreen from './components/SessionSelectionScreen';
import { getDeviceId, getDeviceInfo, getUserPinpointLocation } from '@/utils/device';

const SunIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="5"/>
    <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
    <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
  </svg>
);
const MoonIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
  </svg>
);
const IconLock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
  </svg>
);
const IconEye = ({ open }) => open ? (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
  </svg>
) : (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);


const LX_CSS = `
.lx-page { --lx-x: 50%; --lx-y: 40%; overflow: hidden; }
.lx-grid { position: absolute; inset: 0; pointer-events: none; opacity: .5;
  background-image: radial-gradient(circle, color-mix(in srgb, var(--text) 16%, transparent) 1px, transparent 1.4px); background-size: 26px 26px;
  -webkit-mask-image: radial-gradient(420px circle at var(--lx-x) var(--lx-y), #000, transparent 70%); mask-image: radial-gradient(420px circle at var(--lx-x) var(--lx-y), #000, transparent 70%); }
.lx-spot { position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(520px circle at var(--lx-x) var(--lx-y), color-mix(in srgb, var(--primary) 16%, transparent), transparent 62%); }
.lx-particles { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.lx-particles i { position: absolute; bottom: -12px; left: calc(var(--i) * 6.4% + 2%); width: calc(3px + (var(--i) % 3) * 2px); height: calc(3px + (var(--i) % 3) * 2px);
  border-radius: 50%; background: color-mix(in srgb, var(--primary) 70%, #fff); opacity: 0;
  animation: lxRise calc(9s + (var(--i) % 5) * 2.2s) linear infinite; animation-delay: calc(var(--i) * -1.3s); }
@keyframes lxRise { 0% { transform: translateY(0) translateX(0); opacity: 0; } 12% { opacity: .55; } 100% { transform: translateY(-105vh) translateX(calc((var(--i) % 2 ? 1 : -1) * 40px)); opacity: 0; } }

@property --lx-a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
.lx-card { transform: perspective(1000px) rotateX(var(--lx-rx, 0deg)) rotateY(var(--lx-ry, 0deg)); transform-style: preserve-3d;
  animation: lxCardIn .8s cubic-bezier(.16,1,.3,1) backwards !important; transition: transform .15s ease-out, box-shadow .3s ease, border-color .3s ease; }
@keyframes lxCardIn { from { opacity: 0; transform: perspective(1000px) translateY(34px) scale(.95) rotateX(8deg); filter: blur(8px); } }
.lx-card::before { content: ""; position: absolute; inset: -1px; border-radius: inherit; padding: 1.5px; pointer-events: none;
  background: conic-gradient(from var(--lx-a), transparent 0 70%, var(--primary) 85%, #a78bfa 95%, transparent);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude;
  animation: lxSpin 5s linear infinite; }
@keyframes lxSpin { to { --lx-a: 360deg; } }
.lx-glare { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; mix-blend-mode: overlay; opacity: .9;
  background: radial-gradient(320px circle at var(--lx-gx, 50%) var(--lx-gy, 0%), rgba(255,255,255,.16), transparent 60%); }
.lx-card > :not(.lx-glare) { animation: lxUp .7s cubic-bezier(.16,1,.3,1) backwards; }
.lx-card > :nth-child(2) { animation-delay: .12s; } .lx-card > :nth-child(3) { animation-delay: .2s; }
.lx-card > :nth-child(4) { animation-delay: .28s; } .lx-card > :nth-child(5) { animation-delay: .36s; } .lx-card > :nth-child(6) { animation-delay: .44s; }
@keyframes lxUp { from { opacity: 0; transform: translateY(16px); filter: blur(6px); } }
.lx-word { display: inline-block; margin-right: .28em; animation: lxWord .7s cubic-bezier(.16,1,.3,1) backwards; animation-delay: calc(.25s + var(--w) * .12s); }
@keyframes lxWord { from { opacity: 0; transform: translateY(.5em); filter: blur(10px); } }
.lx-shake { animation: lxShake .5s cubic-bezier(.36,.07,.19,.97) !important; }
@keyframes lxShake { 10%,90% { transform: perspective(1000px) translateX(-2px); } 20%,80% { transform: perspective(1000px) translateX(4px); } 30%,50%,70% { transform: perspective(1000px) translateX(-7px); } 40%,60% { transform: perspective(1000px) translateX(7px); } }
.lx-bar { position: absolute; left: 12px; right: 12px; bottom: 0; height: 2px; border-radius: 2px; pointer-events: none;
  background: linear-gradient(90deg, var(--primary), #a78bfa); transform: scaleX(0); transform-origin: left; transition: transform .35s cubic-bezier(.2,.8,.2,1); }
.modern-login-input:focus ~ .lx-bar { transform: scaleX(1); }
.modern-login-input:focus { transform: translateY(-1px); }
.lx-btn { position: relative; overflow: hidden; }
.lx-btn::after { content: ""; position: absolute; inset: 0; pointer-events: none; transform: translateX(-120%);
  background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.35) 50%, transparent 70%); animation: lxShine 4.5s ease-in-out infinite; }
@keyframes lxShine { 0%, 60% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
.lx-btn:hover:not(:disabled) { transform: translateY(-2px) scale(1.01); }
.lx-btn.lx-loading::before { content: ""; position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; background: rgba(255,255,255,.7); transform-origin: left; animation: lxLoad 1.4s ease-in-out infinite; }
@keyframes lxLoad { 0% { transform: scaleX(0); } 60% { transform: scaleX(.85); } 100% { transform: scaleX(1); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .lx-card, .lx-card::before, .lx-card > *, .lx-word, .lx-particles i, .lx-btn::after { animation: none !important; }
  .lx-card { transform: none; } .lx-particles { display: none; }
}
`;

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { theme, toggle } = useTheme();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionSelectionData, setSessionSelectionData] = useState(null);
  const [shake, setShake] = useState(false);
  const pageRef = useRef(null);
  const cardRef = useRef(null);

  // shake the card whenever a login error is shown
  const fail = (msg) => { setError(msg); setShake(true); setTimeout(() => setShake(false), 520); };

  // cursor spotlight on the page + 3D tilt / glare on the card (fine pointers, no reduced motion)
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;
    const ok = window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ok) return undefined;
    const onMove = (e) => {
      page.style.setProperty('--lx-x', `${e.clientX}px`);
      page.style.setProperty('--lx-y', `${e.clientY}px`);
      const card = cardRef.current;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const near = x > -0.4 && x < 1.4 && y > -0.4 && y < 1.4;
      card.style.setProperty('--lx-rx', near ? `${((0.5 - y) * 6).toFixed(2)}deg` : '0deg');
      card.style.setProperty('--lx-ry', near ? `${((x - 0.5) * 8).toFixed(2)}deg` : '0deg');
      card.style.setProperty('--lx-gx', `${(x * 100).toFixed(0)}%`);
      card.style.setProperty('--lx-gy', `${(y * 100).toFixed(0)}%`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!phone || !password) { fail('Please fill in all fields'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(phone.trim())) { fail('Enter a valid email address'); return; }

    setLoading(true);
    setError('');
    setSessionSelectionData(null);

    try {
      const deviceId = getDeviceId();
      const deviceInfo = getDeviceInfo();
      const location = await getUserPinpointLocation();

      const res = await authAPI.login({
        identifier: phone.trim().toLowerCase(),
        password,
        deviceId,
        deviceInfo,
        location,
      });

      playLoginOpening(res.data.user, cardRef.current);
      login(res.data.user);
      navigate(roleHome(), { replace: true });
    } catch (err) {
      if (err.response?.status === 409 || err.response?.data?.requiresSessionSelection) {
        setSessionSelectionData({
          token: err.response.data.sessionSelectionToken,
          sessions: err.response.data.activeSessions || [],
        });
      } else {
        fail(errorText(err, 'Login failed. Please try again.').replace(/phone( number)?/gi, 'email'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSessionSelectionSuccess = (userData) => {
    playLoginOpening(userData);
    login(userData);
    navigate(roleHome(), { replace: true });
  };

  return (
    <div className="login-page-container lx-page" ref={pageRef}>
      <style>{LX_CSS}</style>
      <div className="lx-grid" aria-hidden="true" />
      <div className="lx-spot" aria-hidden="true" />
      <div className="lx-particles" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ "--i": i }} />)}</div>
      {/* Dynamic ambient floating glowing orbs */}
      <div className="login-orb login-orb-1" />
      <div className="login-orb login-orb-2" />
      <div style={{ position: 'absolute', inset: 0, background: 'var(--grad-soft)', pointerEvents: 'none', opacity: 0.6 }} />

      {/* theme toggle — top right corner */}
      <button className="theme-btn" onClick={toggle} title="Toggle theme"
        style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', zIndex: 10 }}>
        {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
      </button>

      {/* back to portfolio — top left */}
      <Link to="/" style={{
        position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 10,
        display: 'flex', alignItems: 'center', gap: '.5rem',
        fontSize: '.82rem', color: 'var(--text-muted)', fontWeight: 600,
        textDecoration: 'none', transition: 'all .2s ease',
        background: 'var(--surface-alt)', padding: '.45rem .85rem',
        borderRadius: '10px', border: '1px solid var(--border)',
      }}
        onMouseOver={(e) => {
          e.currentTarget.style.color = 'var(--primary)';
          e.currentTarget.style.transform = 'translateX(-3px)';
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.color = 'var(--text-muted)';
          e.currentTarget.style.transform = 'translateX(0)';
        }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
        Back to Portfolio
      </Link>

      {sessionSelectionData ? (
        <SessionSelectionScreen
          sessionSelectionToken={sessionSelectionData.token}
          activeSessions={sessionSelectionData.sessions}
          onSuccess={handleSessionSelectionSuccess}
          onCancel={() => setSessionSelectionData(null)}
        />
      ) : (
        /* modern card */
        <div className={`modern-login-card lx-card${shake ? " lx-shake" : ""}`} ref={cardRef}>
          <span className="lx-glare" aria-hidden="true" />
          {/* Top badge & header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem' }}>
              <div className="sb-mark" style={{ width: 38, height: 38, fontSize: '1rem' }}>
                <span className="sb-mark-text">SB</span>
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '.95rem', lineHeight: 1.2 }}>
                  ShivaKumar<span className="p-brand-accent">_B</span>
                </div>
                <div style={{ fontSize: '.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Private Workspace</div>
              </div>
            </div>

            {/* Active MDM Security Pill */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '.4rem',
              padding: '.25rem .6rem', borderRadius: '20px',
              background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.25)',
              fontSize: '.68rem', fontWeight: 700, color: 'var(--success)',
            }}>
              <span style={{
                width: 6, height: 6, borderRadius: '50%', background: '#10b981',
                animation: 'pulseGlow 2s infinite',
              }} />
              MDM Active<span className="dash-hide-sm">(1 Device)</span>
            </div>
          </div>

          <div style={{ fontWeight: 800, fontSize: '1.5rem', letterSpacing: '-.4px', marginBottom: '.35rem' }}>
            {['Owner', 'Login'].map((w, i) => <span key={w} className="lx-word" style={{ '--w': i }}>{w}</span>)}
          </div>
          <div style={{ fontSize: '.84rem', color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.45 }}>
            Access your secure developer dashboard and portfolio manager.
          </div>

          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              padding: '.75rem 1rem',
              borderRadius: 12,
              fontSize: '.82rem',
              fontWeight: 500,
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '.5rem',
              animation: 'slideInToast .25s ease-out',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>{error}</span>
            </div>
          )}

          <form noValidate onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* Phone */}
            <div>
              <label style={{ display: 'block', fontSize: '.78rem', fontWeight: 700, color: 'var(--text-sec)', marginBottom: '.4rem' }}>
                Email
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  className="modern-login-input"
                  type="email"
                  autoComplete="username"
                  placeholder="you@example.com"
                  maxLength={255}
                  style={{ paddingLeft: '1rem' }}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={loading}
                />
                <span className="lx-bar" aria-hidden="true" />
              </div>
            </div>

            {/* Password */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem' }}>
                <label style={{ fontSize: '.78rem', fontWeight: 700, color: 'var(--text-sec)' }}>
                  Password
                </label>
              </div>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  className="modern-login-input"
                  type={showPwd ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  style={{ paddingRight: '2.75rem', paddingLeft: '1rem' }}
                />
                <span className="lx-bar" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  tabIndex={-1}
                  style={{
                    position: 'absolute', right: '12px',
                    background: 'transparent', border: 'none',
                    color: 'var(--text-muted)', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: 4, transition: 'color .15s',
                  }}
                  onMouseOver={(e) => e.currentTarget.style.color = 'var(--text)'}
                  onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <IconEye open={showPwd} />
                </button>
              </div>
            </div>

            <button
              className={`login-btn-submit lx-btn${loading ? " lx-loading" : ""}`}
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                  <span>Verifying Session...</span>
                </>
              ) : (
                <>
                  <IconLock />
                  <span>Sign In Securely</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
