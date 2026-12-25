import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import ListSkeleton from '@/components/ui/ListSkeleton';
import LoadError from '@/components/feedback/LoadError';
import useLoader from '@/hooks/useLoader';
import { authAPI } from '@/services/api';
import { errorText } from '@/utils/apiError';
import QrCode from './QrCode';
import RecoveryCodes from './RecoveryCodes';
import SecCard from './SecCard';

const LOW_CODES = 3;

/** Password (and code) fields with one button. `onSubmit` may throw: the message is shown here. */
function Check({ withPassword, withCode, codeLabel = 'Code from your phone', codeHint, action, danger, onSubmit, onCancel }) {
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ready = (!withPassword || password) && (!withCode || code.trim());

  const submit = async (e) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true); setError('');
    try { await onSubmit({ password, code: code.trim() }); } catch (err) { setError(errorText(err)); setCode(''); setBusy(false); }
  };

  return (
    <form className="safe-form" onSubmit={submit}>
      {withPassword && (
        <label><span>Your password</span>
          <input className="form-input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        </label>
      )}
      {withCode && (
        <label><span>{codeLabel}</span>
          <input className="form-input safe-code" autoComplete="one-time-code" inputMode={codeHint ? 'text' : 'numeric'} maxLength={24} autoCapitalize="none" spellCheck={false}
            placeholder="000000" value={code} onChange={(e) => setCode(e.target.value)} autoFocus={!withPassword} />
          {codeHint && <small>{codeHint}</small>}
        </label>
      )}
      {error && <p className="safe-error" role="alert">{error}</p>}
      <div className="safe-row">
        <button type="submit" className={`btn btn-sm ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={!ready || busy}>{busy ? 'Checking…' : action}</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

export default function TwoStepCard() {
  const [status, setStatus] = useState(null);
  const { error, reload } = useLoader(() => authAPI.twoStep(), (res) => setStatus(res.data));
  const [step, setStep] = useState(null); // 'password' | 'scan' | 'codes' | 'off' | 'renew'
  const [setup, setSetup] = useState(null); // { secret, uri }
  const [codes, setCodes] = useState([]);
  const close = () => { setStep(null); setSetup(null); setCodes([]); };
  const showCodes = (list) => { setCodes(list); setSetup(null); setStatus({ enabled: true, recoveryLeft: list.length }); setStep('codes'); };

  const start = async ({ password }) => { const { data } = await authAPI.twoStepSetup(password); setSetup(data); setStep('scan'); };
  const confirm = async ({ code }) => showCodes((await authAPI.twoStepEnable(code)).data.recoveryCodes);
  const renew = async ({ password, code }) => showCodes((await authAPI.twoStepNewCodes(password, code)).data.recoveryCodes);
  const turnOff = async ({ password, code }) => {
    await authAPI.twoStepDisable(password, code);
    setStatus({ enabled: false, recoveryLeft: 0 });
    close();
  };

  const eitherCode = 'A recovery code works too.';
  const body = () => {
    if (error) return <LoadError compact error={error} onRetry={reload} what="your two-step settings" />;
    if (!status) return <ListSkeleton rows={2} label="Loading two-step settings" />;
    switch (step) {
      case 'password': return <Check key="p" withPassword action="Continue" onSubmit={start} onCancel={close} />;
      case 'scan': return (
        <div className="safe-steps">
          <ol>
            <li>Open an authenticator app on your phone, for example Google Authenticator or Microsoft Authenticator.</li>
            <li>Add an account and scan this code.</li>
            <li>Type the 6 digits that the app shows.</li>
          </ol>
          <div className="safe-scan">
            <QrCode text={setup.uri} label="QR code for your authenticator app" />
            <div>
              <p>Can&apos;t scan it? Type this key in the app:</p>
              <code className="safe-key">{setup.secret.match(/.{4}/g).join(' ')}</code>
              <a href={setup.uri} className="ws-text-btn">Open in an app on this device</a>
            </div>
          </div>
          <Check key="s" withCode codeLabel="6-digit code" action="Turn on" onSubmit={confirm} onCancel={close} />
        </div>
      );
      case 'codes': return <RecoveryCodes codes={codes} onDone={close} />;
      case 'off': return <><p>Signing in will need only your password.</p><Check key="o" withPassword withCode codeHint={eitherCode} action="Turn off" danger onSubmit={turnOff} onCancel={close} /></>;
      case 'renew': return <><p>The old recovery codes stop working.</p><Check key="r" withPassword withCode codeHint={eitherCode} action="Make new codes" onSubmit={renew} onCancel={close} /></>;
      default: return status.enabled ? (
        <>
          <p>Signing in needs your password and a code from your phone.</p>
          <p className={status.recoveryLeft <= LOW_CODES ? 'safe-error' : ''}>{status.recoveryLeft} recovery code{status.recoveryLeft === 1 ? '' : 's'} left{status.recoveryLeft <= LOW_CODES ? '. Make new ones soon.' : '.'}</p>
          <div className="safe-row">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStep('renew')}>New recovery codes</button>
            <button type="button" className="btn btn-secondary btn-sm is-danger" onClick={() => setStep('off')}>Turn off</button>
          </div>
        </>
      ) : (
        <>
          <p>After your password, you also type a 6-digit code from an app on your phone. Someone who finds out your password still can&apos;t get in.</p>
          <div className="safe-row"><button type="button" className="btn btn-primary btn-sm" onClick={() => setStep('password')}>Set up two-step login</button></div>
        </>
      );
    }
  };

  return (
    <SecCard icon={ShieldCheck} tone={status?.enabled ? '#10b981' : '#f59e0b'} title="Two-step login"
      state={status && <span className="ws-chip" style={{ '--tone': status.enabled ? '#10b981' : '#f59e0b' }}>{status.enabled ? 'On' : 'Off'}</span>}>
      {body()}
    </SecCard>
  );
}
