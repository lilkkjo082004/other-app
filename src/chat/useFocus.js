import { useState, useRef, useEffect } from 'react';
import { fineToKeep } from '../lib/memoryrules.js';

// A focus session: a quiet timer, with a companion for company if you like.
export function useFocus({ init, post, onDone }) {
  // Focus session (companion-set): a quiet timer that suppresses nudges.
  const [focusUntil, setFocusUntil] = useState(() => { try { const v = +localStorage.getItem('other_focus_until'); return v && v > Date.now() ? v : null; } catch (e) { return null; } });
  const focusRef = useRef(focusUntil);
  useEffect(() => { focusRef.current = focusUntil; }, [focusUntil]);
  // Body-doubling: the companion keeping you company during a focus session.
  const [focusBuddy, setFocusBuddy] = useState(() => { try { const id = localStorage.getItem('other_focus_buddy'); return id ? (init.find((c) => c.id === id) || null) : null; } catch (e) { return null; } });
  const focusBuddyRef = useRef(focusBuddy);
  useEffect(() => { focusBuddyRef.current = focusBuddy; }, [focusBuddy]);
  const forRef = useRef(null);                           // what it is for, and the chat it was asked in. Not saved.
  const [, setNowTick] = useState(0);
  function startFocus(minutes, buddy, opts = {}) {
    const about = String(opts.about || '').replace(/\s+/g, ' ').trim().slice(0, 80); forRef.current = about && fineToKeep(about) ? { about, conv: opts.conv } : null;
    const m = Math.max(1, Math.min(300, Number(minutes) || 25));
    const until = Date.now() + m * 60000;
    setFocusUntil(until);
    try { localStorage.setItem('other_focus_until', String(until)); } catch (e) { /* ignore */ }
    if (buddy) {
      setFocusBuddy(buddy);
      try { localStorage.setItem('other_focus_buddy', buddy.id); } catch (e) { /* ignore */ }
      // Cowork posts its own start/end lines, so it opts out of the generic ones.
      if (!opts.silent) post({ role: 'assistant', companion: buddy, content: `Settle in and start whenever you’re ready. I’ll keep it quiet for the whole ${m} minutes. ✦`, ts: Date.now() }, opts.conv);
    }
  }
  function endFocus(opts = {}) {
    setFocusUntil(null);
    try { localStorage.removeItem('other_focus_until'); localStorage.removeItem('other_focus_buddy'); } catch (e) { /* ignore */ }
    const buddy = focusBuddyRef.current;
    setFocusBuddy(null);
    if (buddy && !opts.silent) {
      const wrap = [
        'That’s time. How far did you get?',
        'Time’s up. Stretch a little before you decide what’s next.',
        'Done. Stop here, or one more round?',
      ][Math.floor(Math.random() * 3)], on = forRef.current; forRef.current = null;
      // Say "finished" and it can be ticked off, like anything else they ask for.
      post({ role: 'assistant', companion: buddy, content: on ? `That’s time on “${on.about}”. Finished, or is there more to go?` : wrap, ts: Date.now() }, on?.conv);
    }
  }
  useEffect(() => {
    if (!focusUntil) return;
    const iv = setInterval(() => { if (Date.now() >= focusUntil) { if (focusBuddyRef.current) onDone?.(focusBuddyRef.current.id); endFocus(); } else { setNowTick((t) => t + 1); } }, 1000);
    return () => clearInterval(iv);
  }, [focusUntil]);
  return { startFocus, focusRef, endFocus, focusUntil, focusBuddy };
}
