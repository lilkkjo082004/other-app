import { useEffect, useRef } from 'react';

// Keeps the newest message in view, without pulling anyone away from reading back.
export function useStickToBottom({ atBottom, scrollRef, msgs, loading, note, setAtBottom, panel }) {
  // Only auto-scroll if the user is already near the bottom (don't yank them
  // away while they're reading back).
  useEffect(() => { if (atBottom) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [msgs, loading, note, atBottom]);
  const atBottomRef = useRef(true);
  const onScroll = () => {
    const el = scrollRef.current;
    if (el) { const at = el.scrollHeight - el.scrollTop - el.clientHeight < 80; atBottomRef.current = at; setAtBottom(at); }
  };
  const scrollToBottom = () => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  // Whenever the chat view becomes visible (fresh open, or returning from Home
  // or any panel — the transcript DOM doesn't exist while a panel is showing),
  // land on the latest message, not mid-conversation. Jump instantly (no
  // smooth) and re-pin a few times as layout settles (avatars, day separators,
  // photo thumbnails can change the height after first paint).
  useEffect(() => {
    if (panel) return;   // a panel (home/settings/…) is covering the chat
    const jump = () => {
      const el = scrollRef.current;
      if (el) { el.scrollTop = el.scrollHeight; atBottomRef.current = true; setAtBottom(true); }
      // Safety net: if the shell bound failed on this browser and the DOCUMENT
      // became the scroller, pin that to the bottom too.
      const doc = document.scrollingElement;
      if (doc && doc.scrollHeight > doc.clientHeight + 4) doc.scrollTop = doc.scrollHeight;
    };
    jump();
    const r = requestAnimationFrame(jump);
    // Re-pin as late content settles (ambient "while you were away" lines and
    // check-in/seasonal cards arrive up to a second after the view opens).
    const ts = [150, 500, 1200, 2000].map((ms) => setTimeout(jump, ms));
    return () => { cancelAnimationFrame(r); ts.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel]);
  // Instant pin to the latest message — used while typing (the input box grows)
  // and when the on-screen keyboard opens, so new messages never hide under it.
  const pinBottom = () => { const el = scrollRef.current; if (el) el.scrollTop = el.scrollHeight; };
  // The on-screen keyboard (and input growth) resizes the visual viewport; keep
  // the view pinned to the bottom when the user is already there.
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;
    const onResize = () => { if (atBottomRef.current) requestAnimationFrame(pinBottom); };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);
  return { onScroll, scrollToBottom, atBottomRef };
}
