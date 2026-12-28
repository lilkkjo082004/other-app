import React, { useEffect, useRef, useState } from 'react';
import { typed, weigh } from '../lib/actiongate.js';
import { lookAtPlan } from '../lib/ai.js';
import StopNote, { AskNote, WaitNote, LookNote } from './StopNote.jsx';

// Everything typed into Plan or Habits passes this before it is saved: first the words, on the
// device, then the second AI (lib/planlook.js). Returns `fine(text, again)` and what to show.
//   fine() is true only for words that have already passed. Otherwise it starts the check and
//   calls `again` once they have; a yes covers those exact words and is checked once more.
//   What is typed differently is checked anew.
export default function usePlanCheck({ minor = false, profile = null, kind = 'task' } = {}) {
  const [on, setOn] = useState(null), passed = useRef(null), turn = useRef(0), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  async function run(text, again, confirmed) {
    const n = ++turn.current, local = typed(text, minor); if (local === 'no') { setOn({ v: 'no', text }); return; }
    setOn({ v: 'look', text }); const look = await lookAtPlan({ type: kind, text }, { profile, confirmed });
    if (!alive.current || n !== turn.current) return; const v = weigh(local, look, text);      // closed, or something newer is being checked
    if (v === 'ok' || (v === 'ask' && confirmed)) { passed.current = text; setOn(null); again?.(); } else setOn({ v, text, again });
  }
  const fine = (text, again) => { if (passed.current === text) return true; if (on?.v === 'look' && on.text === text) return false; run(text, again, false); return false; }, close = () => { turn.current++; setOn(null); };
  const note = !on ? null : on.v === 'look' ? <LookNote /> : on.v === 'no' ? <StopNote onClose={close} /> : on.v === 'wait' ? <WaitNote text={on.text} onAgain={() => run(on.text, on.again, false)} onClose={close} /> : <AskNote text={on.text} onClose={close} onYes={() => run(on.text, on.again, true)} />;
  return [fine, note];
}
