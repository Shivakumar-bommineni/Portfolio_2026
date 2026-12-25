import { useEffect, useRef, useState } from 'react';
import { Clock, Eye, Flag } from 'lucide-react';
import RichText from '@/features/daily-prep/components/RichText';
import useUnsavedChanges from '@/hooks/useUnsavedChanges';
import { askConfirm } from '@/utils/confirm';
import { MARKS, clock } from '../utils/mock';

/** The interview itself. The clock compares times, so it stays right when the tab was in the background. */
export default function MockRun({ questions, minutes, onEnd }) {
  const [start] = useState(Date.now);
  const endsAt = start + minutes * 60000;
  const [now, setNow] = useState(start);
  const [marks, setMarks] = useState([]); // one per answered question
  const [shown, setShown] = useState(false);
  const ended = useRef(false);
  const at = marks.length;
  const left = Math.max(0, endsAt - now);
  useUnsavedChanges(true);

  const finish = (list) => {
    if (ended.current) return;
    ended.current = true;
    onEnd({ marks: questions.map((_, i) => list[i] || 'missed'), minutes: Math.max(1, Math.round((Math.min(Date.now(), endsAt) - start) / 60000)), timeUp: Date.now() >= endsAt });
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  useEffect(() => { if (now >= endsAt) finishRef.current(marks); }, [now, endsAt, marks]);

  const mark = (key) => {
    const next = [...marks, key];
    setMarks(next); setShown(false);
    if (next.length === questions.length) finish(next);
  };
  const stop = async () => { if (await askConfirm({ title: 'End the interview now?', text: 'Questions you have not answered count as missed.', action: 'End now', cancel: 'Go on', warning: true })) finish(marks); };

  const q = questions[Math.min(at, questions.length - 1)];
  return (
    <section className="ws-box mock-run" aria-label="Mock interview">
      <header>
        <b>Question {Math.min(at + 1, questions.length)} of {questions.length}</b>
        <span className={`mock-clock${left < 60000 ? ' is-low' : ''}`} role="timer" aria-label="Time left"><Clock size={16} aria-hidden="true" /> {clock(left)}</span>
        <button type="button" className="ws-text-btn" onClick={stop}><Flag size={15} /> End</button>
      </header>
      <div className="mock-bar" aria-hidden="true"><i style={{ width: `${(at / questions.length) * 100}%` }} /></div>
      <div className="mock-q" key={at}>
        <small>{q.skill}</small>
        <h2>{q.question}</h2>
        {!shown ? (
          <>
            <p>Say your answer out loud, as in a real interview. Then compare it.</p>
            <button type="button" className="btn btn-primary" onClick={() => setShown(true)}><Eye size={17} /> Show the answer</button>
          </>
        ) : (
          <>
            <div className="mock-answer"><RichText text={q.answer} /></div>
            <div className="mock-marks" role="group" aria-label="How was your answer?">
              <span>How was your answer?</span>
              {MARKS.map((m) => <button key={m.key} type="button" style={{ '--tone': m.tone }} onClick={() => mark(m.key)}>{m.label}</button>)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
