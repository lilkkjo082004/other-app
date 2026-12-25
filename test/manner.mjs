// How companions talk, and planning through conversation. Local rules only, no AI.
import { polish } from '../src/lib/manner.js';
import { replyRules, takeCare, finish } from '../src/lib/replygate.js';
import { ensureIdentity } from '../src/lib/identity.js';
import { stamp, dmId, GROUP } from '../src/lib/conversations.js';
import { readTurn, chooseSpeakers, turnNote } from '../src/lib/turn.js';
import { memoryBlock } from '../src/lib/memory.js';
import { workOf, newTask, newProject, newStep, carryOut, takeBack } from '../src/lib/work.js';
import { planTalk } from '../src/lib/builtin.js';
import { parseAction } from '../src/lib/actions.js';

let pass = 0, fail = 0;
const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${c || !x ? '' : `\n        ${x}`}`); };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const comp = (id, name, o = {}) => ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {}, ...o }), ava = comp('a', 'Ava'), ben = comp('b', 'Ben'), comps = [ava, ben], living = ['a', 'b'];
let n = 0; const say = (content, who = null, conv = dmId('a')) => stamp({ id: `m${++n}`, role: who ? 'assistant' : 'user', ...(who ? { companion: who } : {}), content, ts: Date.now() - 1e5 + n * 1000 }, conv);
const reply = (text, msgs, { who = ava, mode = 'private', care = 'none' } = {}) => { const r = replyRules({ comp: who, comps, msgs, mode, profile: { name: 'Sam' } }), t = `[[CARE:${care}]]\n${text}`; takeCare(t, r, true); return finish(t, r); };

console.log('less like every other chatbot');
for (const [text, want] of [['Great question! Go with the blue one.', 'Go with the blue one.'], ['Blue. Is there anything else I can help with?', 'Blue.'], ['Ugh, that’s so valid. He should have asked first.', 'He should have asked first.'], ['Of course! Tea first, then the forms.', 'Tea first, then the forms.']]) { const got = polish(text); ok(`“${text}”`, got === want || (want.startsWith('He') && got.endsWith(want)), got); }
ok('comfort said once may stay; the second time only what is new stays', polish('That sounds hard. What did she say then?') === 'That sounds hard. What did she say then?' && polish('That sounds hard. She could have called you first.', { mine: ['I hear you. What happened?'] }) === 'She could have called you first.');
ok('the last sentence is never taken away', polish('I hear you.', { mine: ['I hear you.'] }) === 'I hear you.' && polish('Great question!') === 'Great question!');
ok('not every message ends in a question', polish('Risotto, then. What’s in the fridge?', { mine: ['Tired of pasta?', 'Rice or potatoes?'] }) === 'Risotto, then.' && polish('Risotto, then. What’s in the fridge?', { mine: ['Tired of pasta?'] }).endsWith('?')); ok('“fewer questions” is kept to', reply('Risotto, then. What’s in the fridge?', [say('dinner ideas')], { who: comp('a', 'Ava', { bounds: { fewQuestions: true } }) }) === 'Risotto, then.');
ok('a question that is the whole reply stays', polish('Which one?', { mine: ['a?', 'b?'], few: true }) === 'Which one?'); ok('knowing something isn’t announced each time', polish('As you mentioned before, the dog hates rain.', { mine: ['You told me that the dog is old.'] }) === 'The dog hates rain.');
ok('nobody repeats themselves', polish('The corner piece is always the best piece of any lasagna. Fight me on that.', { mine: ['The corner piece is the best piece of any lasagna, always.'] }) === 'Fight me on that.');

console.log('and never at the cost of care');
{ const asked = [say('hm'), say('Rough?', ava), say('I guess'), say('How so?', ava), say('it’s nothing really')]; ok('a gentle question stays when the AI saw a reason for it', reply('That sounds heavy. Are you okay on your own tonight?', asked, { care: 'distress,possible,ask' }).endsWith('?')); }
ok('in a hard moment too', reply('That is a lot at once. What happened after that?', [say('one?', ava), say('x'), say('two?', ava), say('I’m so overwhelmed, everything is awful')]).endsWith('?'));

console.log('in the group');
{ const q = say('tea or coffee?', null, GROUP), b = say('Tea in the morning, coffee only when there is somebody to talk with.', ben, GROUP), said = (t) => reply(t, [q, b], { mode: 'group' }); ok('a second voice doesn’t repeat the first', said('Tea in the morning, coffee only when there is somebody to talk with.') === 'What Ben said.', said('Tea in the morning, coffee only when there is somebody to talk with.')); ok('and keeps what is its own', said('Tea in the morning, coffee when there is somebody to talk with. But only if the mug is ugly.') === 'But only if the mug is ugly.', said('Tea in the morning, coffee when there is somebody to talk with. But only if the mug is ugly.')); ok('a different view is untouched', said('Coffee, and I will not be taking questions.') === 'Coffee, and I will not be taking questions.'); }

console.log('remembering without reciting');
{ const m = [{ id: '1', text: 'Has a dog named Biscuit', kind: 'fact', ts: Date.now(), scope: 'group' }, { id: '2', text: 'Works nights at the bakery', kind: 'fact', ts: Date.now(), scope: 'group' }], b = memoryBlock(m, 'Sam', undefined, 'any plans', ['Biscuit the dog would love that beach.']); ok('something just brought up is marked, and still known', /Biscuit.*not again unless they do/.test(b) && /bakery/.test(b) && !/bakery.*not again/.test(b), b); }

console.log('deciding what to do');
ok('it is recognized', ['help me plan my day', 'what should I do first?', 'I have so much to do', 'where do I even start'].every((t) => readTurn(t).kind === 'plan'), ['help me plan my day', 'what should I do first?', 'I have so much to do', 'where do I even start'].map((t) => readTurn(t).kind).join()); ok('and one voice answers, from the real list', chooseSpeakers({ text: 'help me plan my day', awake: comps }).length === 1 && /don't invent tasks/.test(turnNote({ comp: ava, convo: [say('help me plan my day')], name: 'Sam', mode: 'private' }))); ok('being overwhelmed as well gets both', readTurn('I’m so overwhelmed, where do I even start').kind === 'mixed');

console.log('moving things and planning a project, with undo');
{ const now = new Date(2026, 11, 28, 9, 0).getTime(), vet = newTask('Call the vet', { at: new Date(2026, 11, 28, 15, 30).getTime() }, now), w = { ...workOf(), tasks: [vet, newTask('Water plants', { due: '2026-12-28' }, now)], projects: [{ ...newProject('Garden shed', {}, now), steps: [newStep('Pick the wood', null, now)] }, { ...newProject('Surprise party', { with: ['b'] }, now) }] }, go = (a, o = {}) => carryOut(w, a, { comp: ava, mode: 'group', living, msgId: 'm', conv: GROUP, now, ...o });
  const r = go({ type: 'move', text: 'call the vet', due: '2026-12-30' }), t = r?.work.tasks.find((x) => x.id === vet.id); ok('another day, and the reminder keeps its time', t?.due === '2026-12-30' && t.at === new Date(2026, 11, 30, 15, 30).getTime() && r.did.kind === 'moved', JSON.stringify(r?.did)); const u = takeBack(r.work, r.did, now + 5), b = u.work.tasks.find((x) => x.id === vet.id); ok('Undo puts it back exactly', b.due === vet.due && b.at === vet.at);
  const later = { ...r.work, tasks: r.work.tasks.map((x) => (x.id === vet.id ? { ...x, due: '2027-01-02' } : x)) }; ok('but not over a change the person made since', takeBack(later, r.did, now + 9).work.tasks.find((x) => x.id === vet.id).due === '2027-01-02'); ok('not into the past, not without a day, not when unclear', !go({ type: 'move', text: 'call the vet', due: '2026-12-01' }) && !go({ type: 'move', text: 'call the vet' }) && !go({ type: 'move', text: 'call the bank', due: '2026-12-30' }));
  const s = go({ type: 'step', project: 'garden shed', text: 'Paint the door', due: '2027-01-05' }); ok('a milestone is added at the end', s?.work.projects[0].steps.map((x) => x.text).join() === 'Pick the wood,Paint the door' && s.did.kind === 'step'); const back = takeBack(s.work, s.did, now + 5); ok('and taken back, for good', back.work.projects[0].steps.length === 1 && back.gone.length === 1);
  ok('never in a project this companion doesn’t know, twice, or about danger', !go({ type: 'step', project: 'surprise party', text: 'Buy cake' }) && go({ type: 'step', project: 'garden shed', text: 'pick the wood' }).did.kind === 'already' && !go({ type: 'step', project: 'garden shed', text: 'Hide from husband when he drinks' })); ok('nor when the switch is off', !carryOut({ ...w, can: { tasks: { on: false }, projects: { on: false } } }, { type: 'move', text: 'call the vet', due: '2026-12-30' }, { comp: ava, mode: 'group', living, now }));
  ok('both are read from a reply', parseAction('ok\n[[ACTION:{"type":"move","text":"x","due":"2026-12-30"}]]\n[[ACTION:{"type":"step","project":"p","text":"y"}]]').actions.length === 2); const p = planTalk('help me plan my day', { plan: { tasks: w.tasks, projects: [], goals: [] }, now }); ok('without AI: the real list, in order, and honest about it', /1\. Call the vet/.test(p) && /can’t weigh them up/.test(p), p); }

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
