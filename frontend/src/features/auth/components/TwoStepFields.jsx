import { useState } from 'react';
import { KeyRound, Smartphone } from 'lucide-react';

/** Second step of the login: the code from the phone app, or one of the saved recovery codes. */
export default function TwoStepFields({ code, onCode, disabled }) {
  const [recovery, setRecovery] = useState(false);
  const swap = () => { setRecovery(!recovery); onCode(''); };

  const onChange = (e) => {
    if (recovery) { onCode(e.target.value.slice(0, 24)); return; }
    onCode(e.target.value.replace(/\D/g, '').slice(0, 6));
  };

  return (
    <div className="lx-rise">
      <label htmlFor="login-code">{recovery ? 'Recovery code' : 'Code from your authenticator app'}</label>
      <div className="lx-field">
        <input
          key={recovery ? 'recovery' : 'app'}
          id="login-code"
          name="one-time-code"
          className={`lx-input ${recovery ? 'is-recovery' : 'is-code'}`}
          type="text"
          inputMode={recovery ? 'text' : 'numeric'}
          autoComplete={recovery ? 'off' : 'one-time-code'}
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          placeholder={recovery ? 'xxxx-xxxx-xxxx-xxxx' : '000000'}
          value={code}
          onChange={onChange}
          disabled={disabled}
          aria-describedby="login-code-note"
        />
        {recovery ? <KeyRound size={17} aria-hidden="true" /> : <Smartphone size={17} aria-hidden="true" />}
        <span className="lx-bar" aria-hidden="true" />
      </div>
      <small className="lx-note" id="login-code-note">
        {recovery ? 'Each recovery code works once.' : 'Open the app on your phone and type the 6 digits. They change every 30 seconds.'}
      </small>
      <button type="button" className="lx-link" onClick={swap} disabled={disabled} style={{ marginLeft: '-.6rem', marginTop: '.2rem' }}>
        {recovery ? 'Use the code from my phone' : "I don't have my phone"}
      </button>
    </div>
  );
}
