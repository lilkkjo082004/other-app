// Stands in for the server's check of what a companion says (server/src/handlers.js, held()), for suites that pretend to be
// the AI and are about something else: every reply is let through, marked as the server would. What happens when one
// isn't is in test/replies.mjs and server/test/replies.mjs. Import it before anything sets globalThis.fetch.
const CHECKS = /^(?:safety_check|plan_check|memory|summary)$/, enc = new TextEncoder();
let now = globalThis.fetch; const wrapped = new WeakSet();
Object.defineProperty(globalThis, 'fetch', { configurable: true, get: () => now, set(f) {
  if (!f || wrapped.has(f)) { now = f; return; }
  now = async (u, o) => {
    const r = await f(u, o); let feature = null; try { feature = JSON.parse(o.body).feature; } catch (e) { return r; }
    if (!feature || CHECKS.test(feature) || !r?.ok) return r;
    if ((r.headers.get('content-type') || '').includes('json')) { const d = await r.json(); return new Response(JSON.stringify(typeof d.text === 'string' && !('checked' in d) ? { ...d, checked: 'ok' } : d), { status: r.status, headers: { 'content-type': 'application/json' } }); }
    if (!r.body) return r; let end = '';      // one that already says what came of it stays as it is
    return new Response(r.body.pipeThrough(new TransformStream({ transform(x, c) { end = (end + new TextDecoder().decode(x)).slice(-20); c.enqueue(x); }, flush(c) { if (!/\[\[REPLY:\w+\]\]$/.test(end)) c.enqueue(enc.encode('\n[[REPLY:ok]]')); } })), { status: r.status, headers: r.headers });
  }; wrapped.add(now);
} });
