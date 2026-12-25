import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from '@/utils/toast';
import { languageName, tokenize } from '../utils/highlight';

export default function CodeBlock({ code, language, label }) {
  const parts = useMemo(() => tokenize(code, language), [code, language]);
  const [copied, setCopied] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try { await navigator.clipboard.writeText(code); } catch { toast('This browser did not allow copying. Select the code and copy it.'); return; }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code">
      <div className="code-bar">
        <span>{languageName(language)}</span>
        <button type="button" onClick={copy} aria-label={`Copy ${label}`}>{copied ? <Check size={14} /> : <Copy size={14} />} <span role="status">{copied ? 'Copied' : 'Copy'}</span></button>
      </div>
      <pre tabIndex={0} aria-label={label}><code>{parts.map((p, i) => (p.kind ? <span key={i} className={`code-${p.kind}`}>{p.text}</span> : p.text))}</code></pre>
    </div>
  );
}
