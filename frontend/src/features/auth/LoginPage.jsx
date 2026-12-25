import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, CircleAlert, Eye, EyeOff, KeyRound, Lock, Mail, Moon, Sun } from 'lucide-react';
import { playLoginOpening } from './components/LoginOpening';
import { errorText } from '@/utils/apiError';
import { authAPI } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { roleHome } from '@/routes/RoleRoute';
import { useTheme } from '@/context/ThemeContext';
import LoginBrand from './components/LoginBrand';
import TwoStepFields from './components/TwoStepFields';
import SessionSelectionScreen from './components/SessionSelectionScreen';
import { getDeviceId, getDeviceInfo, getUserPinpointLocation } from '@/utils/device';
import './LoginPage.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { theme, toggle } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionSelectionData, setSessionSelectionData] = useState(null);
  const [askCode, setAskCode] = useState(false); // the password was right, two-step login is on
  const [code, setCode] = useState('');
  const [caps, setCaps] = useState(false);
  const [shake, setShake] = useState(false);
  const pageRef = useRef(null);
  const sideRef = useRef(null);
  const cardRef = useRef(null);

  // shake the card whenever a login error is shown
  const fail = (msg) => { setError(msg); setShake(true); setTimeout(() => setShake(false), 520); };

  // cursor spotlight on the form side, the logo turns to the cursor, 3D tilt / glare on the card (fine pointers, no reduced motion)
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;
    const ok = window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ok) return undefined;
    const onMove = (e) => {
      const side = sideRef.current?.getBoundingClientRect();
      page.style.setProperty('--lx-x', `${e.clientX - (side?.left || 0)}px`);
      page.style.setProperty('--lx-y', `${e.clientY - (side?.top || 0)}px`);
      page.style.setProperty('--lx-lx', `${((0.5 - e.clientY / window.innerHeight) * 26).toFixed(1)}deg`);
      page.style.setProperty('--lx-ly', `${((e.clientX / window.innerWidth - 0.3) * 30).toFixed(1)}deg`);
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
    if (!email || !password) { fail('Please fill in all fields'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { fail('Enter a valid email address'); return; }
    if (askCode && !code.trim()) { fail('Enter the code'); return; }

    setLoading(true);
    setError('');
    setSessionSelectionData(null);

    try {
      const deviceId = getDeviceId();
      const deviceInfo = getDeviceInfo();
      const location = await getUserPinpointLocation();

      const res = await authAPI.login({
        identifier: email.trim().toLowerCase(),
        password,
        ...(askCode && { code: code.trim() }),
        deviceId,
        deviceInfo,
        location,
      });

      playLoginOpening(res.data.user, cardRef.current);
      login(res.data.user);
      navigate(roleHome(), { replace: true });
    } catch (err) {
      if (err.response?.data?.requiresTwoStep) {
        setAskCode(true);
      } else if (err.response?.status === 409 || err.response?.data?.requiresSessionSelection) {
        setSessionSelectionData({
          token: err.response.data.sessionSelectionToken,
          sessions: err.response.data.activeSessions || [],
        });
        backToPassword(); // the code is used up: coming back from the device list starts again
      } else {
        setCode('');
        fail(errorText(err, 'Login failed. Please try again.').replace(/phone( number)?/gi, 'email'));
      }
    } finally {
      setLoading(false);
    }
  };

  const backToPassword = () => { setAskCode(false); setCode(''); setError(''); };

  const handleSessionSelectionSuccess = (userData) => {
    playLoginOpening(userData);
    login(userData);
    navigate(roleHome(), { replace: true });
  };

  const isPhone = /^\+?[\d\s-]{7,}$/.test(email.trim());
  const checkCaps = (e) => setCaps(Boolean(e.getModifierState?.('CapsLock')));

  return (
    <div className="lx-page" ref={pageRef}>
      <LoginBrand />
      <div className="lx-rings" aria-hidden="true">
        <i /><i /><i />
        {loading && <><b /><b /><b /></>}
      </div>

      <main className="lx-side" ref={sideRef}>
        <div className="lx-bg" aria-hidden="true">
          <div className="lx-grid" />
          <div className="lx-spot" />
          <div className="lx-particles">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
        </div>

        {sessionSelectionData ? (
          <SessionSelectionScreen
            sessionSelectionToken={sessionSelectionData.token}
            activeSessions={sessionSelectionData.sessions}
            onSuccess={handleSessionSelectionSuccess}
            onCancel={() => setSessionSelectionData(null)}
          />
        ) : (
          <div className={`lx-card${shake ? ' lx-shake' : ''}`} ref={cardRef}>
            <span className="lx-glare" aria-hidden="true" />
            <h1>
              {(askCode ? ['Two-step', 'Login'] : ['Owner', 'Login']).map((w, i) => <span key={w} className="lx-word" style={{ '--w': i }}>{w}</span>)}
            </h1>
            <p className="lx-sub lx-rise">{askCode ? 'Your password is right. One more step.' : 'Sign in to open your dashboard.'}</p>

            {error && (
              <div className="lx-error" role="alert"><CircleAlert size={17} aria-hidden="true" /><span>{error}</span></div>
            )}

            <form className="lx-form" noValidate onSubmit={handleSubmit}>
              {askCode ? <TwoStepFields code={code} onCode={setCode} disabled={loading} /> : (<>
              <div className="lx-rise" style={{ '--r': 1 }}>
                <label htmlFor="login-email">Email</label>
                <div className="lx-field">
                  <input
                    id="login-email"
                    name="email"
                    className="lx-input"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    maxLength={255}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    aria-invalid={isPhone || undefined}
                    aria-describedby={isPhone ? 'login-email-hint' : undefined}
                  />
                  <Mail size={17} aria-hidden="true" />
                  <span className="lx-bar" aria-hidden="true" />
                </div>
                {isPhone && <small className="lx-hint" id="login-email-hint">This is a phone number. Use your email address.</small>}
              </div>

              <div className="lx-rise" style={{ '--r': 2 }}>
                <label htmlFor="login-password">Password</label>
                <div className="lx-field">
                  <input
                    id="login-password"
                    name="password"
                    className="lx-input has-eye"
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={checkCaps}
                    onKeyUp={checkCaps}
                    onBlur={() => setCaps(false)}
                    disabled={loading}
                  />
                  <Lock size={17} aria-hidden="true" />
                  <span className="lx-bar" aria-hidden="true" />
                  <button type="button" className="lx-eye" onClick={() => setShowPwd(!showPwd)} aria-label={showPwd ? 'Hide password' : 'Show password'}>
                    {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {caps && <small className="lx-hint" role="status">Caps Lock is on</small>}
              </div>
              </>)}

              <div className="lx-rise" style={{ '--r': 3, display: 'grid' }}>
                <button className="login-btn-submit" type="submit" disabled={loading}>
                  {loading
                    ? <><span className="spinner" aria-hidden="true" /><span>{askCode ? 'Checking the code…' : 'Checking your details…'}</span></>
                    : <>{askCode ? <KeyRound size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}<span>{askCode ? 'Verify and Open' : 'Sign In Securely'}</span></>}
                </button>
                {askCode && <button type="button" className="lx-link" onClick={backToPassword} disabled={loading}>Back to email and password</button>}
              </div>
            </form>
            {loading && <span className="lx-scan" aria-hidden="true" />}
          </div>
        )}
      </main>

      <Link to="/" className="lx-back"><ChevronLeft size={17} aria-hidden="true" />Back to Portfolio</Link>
      <button type="button" className="lx-theme" onClick={toggle} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
        {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
      </button>
    </div>
  );
}
