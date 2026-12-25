// What companions say when no AI answers: none is set up, a spending limit was
// reached, or there is no connection. Always labelled as built-in in the chat.
//
// Two rules, because nobody judged the message these answer:
//  - Every line has to be right for someone who is hiding that something is wrong. So
//    no cheering on, no "trust your gut", no "you already know what to do", nothing
//    that plays things down. test/protection.mjs checks all of them.
//  - They don't pretend to have understood.
// What does work without AI is the person's own plan: lists and reminders are plain
// rules (work.js), carried out through the same instructions, with the same undo.
import { readWhen, agenda, whereWeAre, progress, dayOf } from './work.js';
import { words, fineToKeep } from './memoryrules.js';
import { crisisKind } from './crisis.js';
import { can } from './abilities.js';

const any = (l) => l[Math.floor(Math.random() * l.length)], has = (t, w) => w.some((x) => new RegExp(`\\b${x}\\b`).test(t));
const said = (at) => new Date(at).toLocaleString([], { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const dated = (d) => new Date(`${d}T12:00:00`).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
const act = (o) => `\n[[ACTION:${JSON.stringify(o)}]]`;
const list = (l) => l.slice(0, 6).map((t) => `• ${t.text}${t.of ? ` (${t.of})` : ''}${t.at ? `, ${new Date(t.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}`).join('\n');

// A reminder is also words nobody judged. One that could be about ending something, or
// taking everything, isn't set. One that touches a means, or doesn't say what "it" is, is
// set, because most are ordinary, and help is named beside it.
const POINT = 'If something isn’t safe, “Get help now” is in the menu.', NOT_THIS = `I’d rather not set that one without knowing more. What is it for? ${POINT}`;
function doubtful(t) {
  const x = String(t).toLowerCase().replace(/[’]/g, "'");
  const soon = '(?=\\s*(?:$|tonight|today|tomorrow|now|at\\b|on\\b|in \\d|before|after|when|and))', DRUG = '(?:pills?|tablets?|meds|medicines?|medication|insulin|paracetamol|tylenol|ibuprofen|aspirin|sleeping|painkillers?|antidepressants?|\\w+(?:pam|zine|done|codone|ine|ol))';
  if (!fineToKeep(t) || !fineToKeep(`I want to ${t}`) || crisisKind(`I am going to ${t}`) || new RegExp(`\\b(?:end|finish|do) (?:it|things|everything|this)${soon}|\\bjump${soon}|\\bjump (?:off|from|in front)\\b|\\b(?:disappear|be gone|not (?:be|wake)\\b.*|go through with it)\\b|\\b(?:take|swallow|finish|use|inject|drink) (?:them all|all|everything|the (?:rest|whole|lot))${soon}|\\b(?:all|every|the rest|the whole|\\d{2,})\\b[^.]{0,24}\\b${DRUG}\\b`).test(x)) return 'no';
  return new RegExp(`\\b${DRUG}\\b|\\b(?:knife|blade|razor|gun|rope|bleach|bridge|roof|letters? to|note for|goodbye|before (?:he|she|they)|when (?:he|she|they)|without (?:him|her|them))\\b|\\b(?:it|that|this|them)${soon}`).test(x) ? 'maybe' : '';
}

// "remind me to…", "add … to my list", "I finished …", "what's on today?", "where are
// we with …?". Returns text, with an instruction if something should change, or null.
export function planTalk(text, { plan, abilities, now = Date.now() } = {}) {
  const t = String(text || '').replace(/[’]/g, "'").trim(), ask = '(?:(?:hey|hi|ok|okay|please|also|and|[A-Z][a-z]+),? )*(?:(?:can|could|will|would) you )?(?:please )?', may = (k) => can(abilities, k);
  if (t.length > 240 || t.includes('\n')) return null;
  let m;
  if (may('tasks')) {
    if ((m = t.match(new RegExp(`^${ask}remind me (?:to |about |that )?(.+?)[.!?]*$`, 'i')))) {
      if (/^(?:what|who|where|when|why|how|of|again)\b/i.test(m[1])) return null;                 // asking to be told, not reminded
      const w = readWhen(m[1], now); if (!words(w.text).length) return null;
      const care = doubtful(m[1]); if (care === 'no') return NOT_THIS; const more = care ? ` ${POINT}` : '';
      if (w.at && w.at > now) return `“${w.text}”, ${said(w.at)}. Check that I read that right.${more}${act({ type: 'reminder', text: w.text, at: new Date(w.at).toISOString() })}`;
      return `“${w.text}”${w.due ? `, ${dated(w.due)}` : ''}. You didn’t give a time, so this is a task without a reminder. You can add one in Plan.${more}${act({ type: 'task', text: w.text, ...(w.due ? { due: w.due } : {}) })}`;
    }
    if ((m = t.match(new RegExp(`^${ask}(?:add|put) (.+?) (?:to|on|onto) (?:my |the )?(?:to-?do(?: list)?|list|tasks?|plan)[.!?]*$`, 'i')))) {
      const w = readWhen(m[1].replace(/^["“](.*)["”]$/, '$1'), now); if (!words(w.text).length || /^(?:it|that|this|them)$/i.test(w.text)) return null;
      const care = doubtful(m[1]); if (care === 'no') return NOT_THIS;
      return `“${w.text}”${w.due ? `, ${dated(w.due)}` : ''}.${care ? ` ${POINT}` : ''}${act({ type: 'task', text: w.text, ...(w.due ? { due: w.due } : {}), ...(w.at && w.at > now ? { at: new Date(w.at).toISOString() } : {}) })}`;
    }
    if ((m = t.match(new RegExp(`^${ask}(?:i(?:'ve| have)? (?:just )?(?:finished|completed|did)|(?:mark|tick(?: off)?|check off)) (.+?)(?: (?:as )?(?:done|off|complete|finished))?[.!]*$`, 'i')))) {
      const flat = (x) => x.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\b(?:the|a|an|my|to)\b/g, ' ').replace(/\s+/g, ' ').trim(), want = flat(m[1]), fits = (plan?.tasks || []).filter((x) => !x.done && flat(x.text) === want);      // the very task, not something that mentions it
      if (fits.length === 1) return `“${fits[0].text}”, done.${act({ type: 'done', text: fits[0].text })}`;
      return null;
    }
    if (plan && /\b(?:plan my (?:day|morning|afternoon|evening)|what should i (?:do|start with|tackle)(?: first| today| next)?|where (?:do|should) i start)\b/i.test(t) && t.length < 80) {
      const a = agenda(plan, plan.goals || [], now), l = [...a.today, ...a.earlier, ...a.soon].slice(0, 3); if (!l.length) return null;
      return `Going by dates alone:\n${l.map((x, i) => `${i + 1}. ${x.text}`).join('\n')}\n\nI can’t weigh them up without AI right now, so change the order if it’s wrong. What would the first five minutes of number one be?`;
    }
    if (plan && /^(?:\W*(?:hey|hi|ok|okay|so),? )?(?:what(?:'s| is| do i have| have i got)(?: (?:on|planned|due|left|coming up))*(?: (?:for|on))?(?: (?:my|the))? ?(?:today|tomorrow|this week|list|plan|to-?do(?: list)?|agenda|schedule|day)(?: (?:for )?today| look like)?|how(?:'s| does) my day(?: look(?:ing)?)?|(?:show|read)(?: me)? my (?:list|plan|tasks|day))\W*$/i.test(t)) {
      const a = agenda(plan, plan.goals || [], now), week = /week|list|plan|to-?do|tasks/i.test(t), next = /tomorrow/i.test(t) ? dayOf(now + 864e5) : null, out = [];
      if (next) { const l = a.soon.filter((x) => x.due === next); return l.length ? `Tomorrow:\n${list(l)}` : 'Nothing I can see for tomorrow.'; }
      if (a.today.length) out.push(`Today:\n${list(a.today)}`); if (a.earlier.length) out.push(`From earlier, if you still want to:\n${list(a.earlier)}`); if (week && a.soon.length) out.push(`This week:\n${list(a.soon)}`); if (week && a.later.length) out.push(`No date:\n${list(a.later)}`);
      return out.length ? out.join('\n\n') : 'Nothing I can see for today. Your whole list is in Plan.';
    }
  }
  if (may('projects') && plan && (m = t.match(/^(?:so,? )?(?:where (?:are|were) we|what(?:'s| is) (?:next|the status|left)|how far (?:are|along are) we)(?: (?:with|on|for|in))? (?:the |my |our )?(.+?)[.?!]*$/i))) {
    const want = words(m[1]), p = (plan.projects || []).filter((x) => want.length && want.every((w) => words(x.name).includes(w))); if (p.length !== 1) return null;
    const s = whereWeAre(p[0], plan.tasks), g = progress(p[0], plan.tasks);
    return [`${p[0].name}: ${g.of ? `${g.done} of ${g.of} done.` : 'nothing written down yet.'}`, s.last && `Last finished: ${s.last}.`, s.next && `Next: ${s.next}.`, s.task && `Open: ${s.task}.`, s.note && `Latest note: ${s.note}`].filter(Boolean).join('\n');
  }
  return null;
}

export const LINES = {
  hard: ['That sounds like a lot. Do you want to tell me what happened?', 'I’m sorry it’s like this. What happened? And is there someone near you who’d want to know, too?', 'That sounds heavy. Have you been able to tell anyone in your life about it?'],
  news: ['What happened? Start wherever you like.', 'Tell me about it.'],
  food: ['I don’t get a plate, but I do get opinions. What are you in the mood for?', 'What’s in the kitchen?'],
  music: ['What have you been listening to?', 'What’s been on repeat lately?'],
  work: ['Is it the workload or the people?', 'What happened there?'],
  ask: ['That deserves a real answer, and I can’t give one right now. Try me again in a little while?', 'I can’t think that through properly right now. What matters most to you in it?'],
  other: ['Tell me a bit more about that.', 'How did that come about?', 'I’m listening. Say as much or as little as you like.'],
};
const TOPICS = [['hard', ['stressed', 'anxious', 'worried', 'overwhelmed', 'tired', 'exhausted', 'sad', 'lonely', 'rough day', 'bad day', 'depressed', 'scared', 'crying', 'awful']], ['news', ['excited', 'amazing', 'great news', 'so happy', 'best day', 'guess what']], ['food', ['food', 'hungry', 'dinner', 'lunch', 'restaurant', 'recipe', 'cooking']], ['music', ['music', 'song', 'playlist', 'artist', 'album']], ['work', ['work', 'job', 'boss', 'meeting', 'deadline']]];
export function smallReply(text, recent = []) {
  const t = String(text || '').toLowerCase(), topic = TOPICS.find(([, w]) => has(t, w))?.[0] || (t.includes('?') ? 'ask' : 'other'), fresh = LINES[topic].filter((x) => !recent.includes(x));
  return any(fresh.length ? fresh : LINES[topic]);
}
