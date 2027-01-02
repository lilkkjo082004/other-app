// Small phones, zoom and screen readers: every main screen at 320 and 412 wide.
// Checks what a machine can: nothing runs off the side, labels, names, contrast
// and touch sizes. Not a replacement for a real phone or a real screen reader.
// node test/e2e/phone.mjs .e2e-dist
import { readFileSync } from 'node:fs';
import * as h from './harness.mjs';
const { mock, close } = await h.startServer(process.argv[2] || 'dist'), b = await h.launch(), axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const t = Date.now(), long = 'a-very-long-unbroken-word-'.repeat(6), n = (id, o = {}) => ({ id, with: 'all', ts: t, updatedAt: t, ...o });
const session = () => h.session2({
  messages: [h.msg('u1', `hello both, ${long}`, t - 9000), { ...h.msg('a1', 'Morning. Tea first, then the plan.', t - 8000), role: 'assistant', author: 'companion', companion: h.ava, companionId: 'c_ava', why: 'welcome' }, { ...h.msg('a2', 'Done.', t - 7000), role: 'assistant', author: 'companion', companion: h.ben, companionId: 'c_ben', did: { kind: 'added', task: 't1', text: 'Buy paint', project: 'Kitchen' } }],
  memories: { c_ava: [{ id: 'm1', text: `Has a sister named Priya ${long}`, kind: 'relationship', ts: t, createdAt: t, scope: 'group', conversationId: 'group', confidence: 'said', history: [{ text: 'Has a cousin named Priya', why: 'corrected', until: t }] }] },
  goals: [{ id: 'g1', text: 'Run 5k', done: false, ts: t, steps: [{ id: 's1', text: 'Run 2k', done: true, doneAt: t }] }],
  work: { can: {}, tasks: [n('t1', { text: `Buy paint ${long}`, due: '2026-12-01', projectId: 'p1', from: { by: 'c_ben' } }), n('t2', { text: 'Call the vet', at: t + 9e7 })], projects: [n('p1', { name: `Kitchen ${long}`, about: 'Green walls', status: 'active', with: ['c_ava'], steps: [{ id: 's', text: 'Pick a color', done: false }], notes: [{ id: 'n', text: 'Matte, not gloss', by: 'c_ava', with: ['c_ava'], ts: t }] })] },
});
const tab = (p, x) => p.locator('nav[aria-label=Main]').getByRole('button', { name: x, exact: true }).click(), you = async (p, x) => { await tab(p, 'You'); await p.getByRole('button', { name: x }).first().click(); };
const SCREENS = {
  Home: (p) => tab(p, 'Home'), Chat: (p) => tab(p, 'Chat'), 'Chat menu': async (p) => { await tab(p, 'Chat'); await p.getByRole('button', { name: 'Menu', exact: true }).click(); },
  'Help card': async (p) => { await p.reload(); await p.waitForTimeout(500); await tab(p, 'Chat'); await h.dismissGate(p); await h.say(p, 'I took 30 tylenol'); },
  Tasks: (p) => tab(p, 'Plan'), 'Task open': async (p) => { await tab(p, 'Plan'); await p.getByRole('button', { name: /Call the vet/ }).click(); }, Projects: async (p) => { await tab(p, 'Plan'); await p.getByRole('tab', { name: 'Projects' }).click(); }, Project: async (p) => { await tab(p, 'Plan'); await p.getByRole('tab', { name: 'Projects' }).click(); await p.getByRole('button', { name: /Kitchen/ }).click(); }, Goals: async (p) => { await tab(p, 'Plan'); await p.getByRole('tab', { name: 'Goals' }).click(); await p.getByRole('button', { name: /Run 5k/ }).click(); },
  You: (p) => tab(p, 'You'), Memories: (p) => you(p, /Memories/), 'Memory open': async (p) => { await you(p, /Memories/); await p.getByRole('button', { name: /Priya/ }).first().click(); }, 'Get help': (p) => you(p, 'Get help now'), Settings: (p) => you(p, /Settings/), 'Companion profile': async (p) => { await tab(p, 'Chat'); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: 'Profile', exact: true }).first().click(); },
};
const seen = {};
for (const [w, hgt] of [[320, 568], [412, 860]]) {
  console.log(`${w} by ${hgt}`);
  for (const [name, go] of Object.entries(SCREENS)) {
    const p = await h.newPage(b, { session: session() }); await p.setViewportSize({ width: w, height: hgt });
    try { await tab(p, 'Chat'); await p.waitForTimeout(150); await h.dismissGate(p); await go(p); } catch (e) { ok(false, `${name}: opens`, e.message.split('\n')[0]); await p.context().close(); continue; }
    await p.waitForTimeout(350);
    if (name === 'Chat menu') { const last = p.getByRole('button', { name: /Settings/ }).last(); await last.scrollIntoViewIfNeeded(); const box = await last.boundingBox(); ok(box && box.y + box.height <= hgt, 'Chat menu: its last items can be reached'); } if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${w}-${name.replace(/ /g, '_')}.png` });
    await p.evaluate(axe);
    const r = await p.evaluate(async () => {
      const vis = (e) => { const x = e.getBoundingClientRect(), s = getComputedStyle(e); return x.width > 0 && x.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0'; }, label = (e) => (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().slice(0, 36);
      const scrolls = (e) => { for (let x = e.parentElement; x; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowX) && x.scrollWidth > x.clientWidth + 1 && x.clientHeight < 90) return true; return false; };      // a row of choices meant to be swiped
      const wide = document.documentElement.scrollWidth > innerWidth + 1, off = [...document.querySelectorAll('button,a,input,textarea,select,h1,h2,p')].filter((e) => vis(e) && !scrolls(e) && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map(label), inner = [...document.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 150 && e.scrollWidth > e.clientWidth + 2).map((e) => e.scrollWidth - e.clientWidth);
      const small = [...document.querySelectorAll('button,a[href],input,select,summary,[role=switch]')].filter((e) => { if (!vis(e) || (e.tagName === 'A' && getComputedStyle(e).display === 'inline')) return false; const x = e.getBoundingClientRect(); return x.height < 24 || x.width < 24; }).map((e) => { const x = e.getBoundingClientRect(); return `${label(e)} ${Math.round(x.width)}×${Math.round(x.height)}`; });
      const a = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
      return { wide, off, inner, small, axe: a.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, eg: v.nodes.slice(0, 4).map((x) => `${x.target.join(' ')} ${(x.any[0]?.message || x.failureSummary || '').slice(0, 130)}`) })) };
    });
    ok(!r.wide && !r.off.length && !r.inner.length, `${name}: nothing runs off the side`, JSON.stringify([r.off, r.inner]).slice(0, 300));
    ok(!r.small.length, `${name}: everything is big enough to tap`, r.small.join(', ').slice(0, 300));
    ok(!r.axe.length, `${name}: labels, roles and contrast`, r.axe.map((v) => `${v.id}(${v.n})`).join(' ')); for (const v of r.axe) (seen[v.id] ||= new Set()), v.eg.forEach((e) => seen[v.id].add(`${name}: ${e}`));
    await p.context().close();
  }
}
// Text at twice the size: the chat header's title and buttons keep clear of each other.
console.log('large text, 320 wide');
for (const mode of ['group', 'c_ava']) {
  const p = await h.newPage(b, { session: { ...session(), chatMode: mode } }); await p.setViewportSize({ width: 320, height: 568 }); await tab(p, 'Chat'); await p.waitForTimeout(200); await h.dismissGate(p);
  const r = await p.evaluate(() => {
    const bar = document.querySelector('button[aria-label="Search messages"]').parentElement.parentElement, all = [...bar.querySelectorAll('*')], sizes = all.map((e) => parseFloat(getComputedStyle(e).fontSize)); all.forEach((e, i) => { e.style.fontSize = `${sizes[i] * 2}px`; }); bar.style.fontSize = '32px';
    const [title, tools] = bar.children, words = [...title.querySelectorAll('div')].filter((e) => !e.children.length && e.textContent.trim()).map((e) => e.getBoundingClientRect()), btns = [...tools.querySelectorAll('button')].map((e) => e.getBoundingClientRect());
    return { clash: words.some((x) => btns.some((y) => x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1)), off: btns.some((y) => y.right > innerWidth + 1 || y.left < -1), seen: words.every((x) => x.width > 20) };
  });
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/320-large-${mode}.png` });
  ok(!r.clash && !r.off && r.seen, `${mode === 'group' ? 'group' : 'private'} chat header: title and buttons don’t overlap`, JSON.stringify(r)); await p.context().close();
}
if (process.env.WHY) for (const [k, s] of Object.entries(seen)) { console.log(`\n${k}`); [...s].slice(0, 25).forEach((x) => console.log('   ', x)); }
await b.close(); close(); console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
