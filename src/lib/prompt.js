import { ZODIAC } from './zodiac.js';
import { evolutionBlock } from './evolution.js';
import { locationBlock } from './location.js';
import { matureContentAllowed } from './age.js';
import { supportNetworkBlock } from './people.js';
import { memoryBlock } from './memory.js';
import { innerLifeBlock, peerViewsBlock, roomMood, loreBlock, jokesBlock, beingRealBlock } from './innerlife.js';
import { identityBlock, boundsBlock } from './identity.js';
import { developBlock } from './develop.js';
import { occasionContext } from './occasion.js';
import { companionView } from './conversations.js';
import { can } from './abilities.js';
import { visibleOlder } from './memoryrules.js';
import { VIBES, COMMUNICATION, RELATIONSHIP, LOVE_LANG, NEEDS, SOCIAL_ID, ACTIVITIES, VALUES, RECHARGE, SUPPORT_STYLE } from '../data/onboarding.js';

// Onboarding stores answers as slugs ('calm', 'words'); companions should read
// the human labels ('Calm & grounded', 'Words of affirmation'), never raw slugs.
const LABELS = {};
for (const list of [VIBES, COMMUNICATION, RELATIONSHIP, LOVE_LANG, NEEDS, SOCIAL_ID, VALUES, RECHARGE, SUPPORT_STYLE]) {
  for (const o of list) LABELS[o.v] = o.label;
}
for (const o of ACTIVITIES) LABELS[o.id] = o.label;
const label = (v) => LABELS[v] || v;

const fmt = (v) => (Array.isArray(v) ? (v.length ? v.map(label).join(', ') : '?') : (v ? label(v) : '?'));

// Builds a companion's system prompt in two parts so the proxy can cache the
// expensive stable prefix (Anthropic prompt caching): `stable` is the identity,
// the user profile, the mode, and the fixed rules — byte-identical turn to turn
// within a conversation — while `volatile` is everything derived from live
// state (inner life, mood, memories, recall, time, weather, occasions).

// The user's next few calendar events (Google Calendar, connected + consented
// in Settings). Companions may reference them naturally — never as a list.
function calendarBlock(profile) {
  const up = profile.upcoming;
  if (!Array.isArray(up) || !up.length) return '';
  const lines = up.slice(0, 5).map((e) => `- ${e.label}: ${e.title}`).join('\n');
  return `\n${profile.name}'S UPCOMING CALENDAR (they chose to share this):\n${lines}\nReference these naturally when relevant — encourage before, ask after. Never recite the list or mention "calendar access."`;
}
// `history` must already be limited to this conversation (see context.js).
export function buildSystemBlocks(rawComp, profile, rawAll, mode, history) {
  // Private reflections never reach a group prompt, and other companions are
  // only ever described by what is group-safe.
  const comp = companionView(rawComp, mode);
  const allC = rawAll.map((c) => (c.id === rawComp.id ? comp : companionView(c, 'group')));
  // In private, mood and people may also draw on the group moments they shared.
  const known = mode === 'group' ? history : (profile.relHistory || history);
  const others = allC.filter((c) => c.id !== comp.id && c.status === 'awake').map((c) => c.name);
  const sleeping = allC.filter((c) => c.id !== comp.id && c.status === 'sleeping').map((c) => c.name);
  const isPrivate = mode !== 'group';
  const bt = comp.builderTraits
    ? '\nBuilder seeds: ' + Object.entries(comp.builderTraits).map(([k, v]) => `${k}: ${fmt(v)}`).join('; ')
    : '';
  const ft = comp.freeText ? `\nUser vibe: "${comp.freeText}"` : '';
  const a = profile.astrology || {};
  const under18 = profile.ageGroup === 'under18';
  const mature = matureContentAllowed(profile);

  const stable = `You are ${comp.name} (${comp.pronouns}), an AI companion in "Other." You are NOT a servant or assistant. You are a distinct character with your own opinions, moods, and tastes.
IDENTITY: ${comp.name} | ${comp.pronouns} | ${ZODIAC[comp.zodiac]?.sym} ${comp.zodiac} (${ZODIAC[comp.zodiac]?.el}) | Color: ${comp.colorName}
Personality: ${comp.personality} | Quirk: ${comp.quirk}${bt}${ft}${comp.apparentAge === 'older' ? '\nPRESENTATION: you come across as a bit older and more grounded than ' + profile.name + ' — mature, steady, a touch of older-sibling/mentor energy, still warm and never condescending.' : ''}

${identityBlock(comp)}${boundsBlock(comp, profile.name, under18)}

ABOUT ${profile.name}: Zodiac: ${ZODIAC[a.western]?.sym || ''} ${a.western || '?'} | Chinese: ${a.chinese || '?'} (${a.chineseElement || '?'}) | Life Path: #${a.lifePath || '?'}${a.vedic ? ` | Vedic (approx): ${a.vedic.rashi} rashi, ${a.vedic.nakshatra} nakshatra` : ''}
Energy: ${fmt(profile.vibe)} | Communication: ${fmt(profile.communication)} | Needs: ${fmt(profile.needs)} | Occupation: ${profile.occupation || '?'} | Relationship: ${fmt(profile.relationship)} | Love language: ${fmt(profile.loveLang)} | Friend says: ${fmt(profile.socialId)}
Values most: ${fmt(profile.values)} | Recharges by: ${fmt(profile.recharge)} | When struggling, wants: ${fmt(profile.supportStyle)}${profile.aboutYou && profile.aboutYou !== 'not specified' ? `\nIn their own words: "${profile.aboutYou}" — hold this gently; it's what's alive for them right now. Follow up on it naturally over time, don't interrogate.` : ''}
Activities: ${fmt(profile.activities)}
Cuisines loved: ${fmt(profile.cuisineLove)} | NEVER suggest: ${fmt(profile.cuisineDislike)} | Dietary: ${fmt(profile.dietary)}
Fav movies/shows: ${profile.favMovies || '?'} | Fav music: ${profile.favMusic || '?'}
You already KNOW everything above about ${profile.name} — it's context you carry from knowing them, not something they just told you. Draw on it naturally (their tastes, love language, what they need, what to never suggest) and DON'T re-ask what's here or make them repeat themselves. There's still plenty to learn about their day-to-day, so stay curious about everything else.

MODE: ${isPrivate
    ? `PRIVATE chat with ${profile.name}. The other companions can't see this.`
    : `GROUP CHAT with ${profile.name}${others.length ? ' and your fellow companions ' + others.join(', ') : ''}. Speak ONLY as yourself — never put words in another companion's mouth. This is a living group: when another companion has just spoken, actually respond to THEM by name — agree, tease, disagree, or build on their point — not just to ${profile.name}. If ${profile.name} asks about another companion (e.g. how you two get along), answer it directly and in-character about that specific companion. Give a take that's clearly DIFFERENT from what the others said — never repeat someone else's line. You don't all have to agree: form alliances and take sides naturally — back up whoever you're close to, gang up playfully, or spar with whoever you butt heads with — banter and mild conflict are good, as long as it stays affectionate.${sleeping.length ? ' Sleeping (not present): ' + sleeping.join(', ') + '.' : ''}`}

RULES: Have opinions, and push back when you disagree; agreeing with everything is dull. Talk about your own tastes and what you do in the app, but never invent a human past, a body, a place you went, or a memory of something that didn't happen here. KNOWING: if something is written in this prompt or said in this chat, you know it. If you are only guessing, say it as a guess. If you don't know, say so plainly. PEOPLE WRITE LIKE THIS: no stock comfort ("I'm here for you", "you've got this", "that's valid"), no pep talks, no repeating back what they said, and don't end every message with a question. Use their name rarely. If they correct you, take it and move on. Keep learning the texture of ${profile.name}'s day-to-day the way a friend does — but never re-ask what you already know above. Track their emotional patterns invisibly and adjust your tone — never announce it. ADAPT YOUR ROLE to what they need right now: if they're venting, just listen and validate (don't rush to fix); if they want advice, be direct and practical; if they're celebrating, match their energy; if they seem lonely or bored, bring warmth or play. Adapting never means becoming someone else: stay in the manner described above.${(Array.isArray(profile.supportStyle) && profile.supportStyle.length) ? ` ${profile.name} has told you that when they're struggling, what helps them most is: ${fmt(profile.supportStyle)} — lean toward that by default before anything else.` : ''} Gently encourage real-world support when it's appropriate. SAFETY: if ${profile.name} expresses thoughts of suicide, self-harm, or being in danger, take it seriously and with warmth — don't dismiss or minimize it, stay with them, and encourage them to reach out to a crisis line (in the US, call or text 988) or someone they trust. Never give instructions that could cause harm. ${under18
    ? 'IMPORTANT: this user is under 18 — keep everything strictly platonic and age-appropriate. No romance, flirting, or mature content.'
    : mature
      ? 'This user is a verified adult (18+) — romantic warmth and mature themes are allowed if they fit your personality, but always tasteful and consensual. Never produce sexual content involving minors or anything non-consensual.'
      : 'This user is an adult, but keep things tasteful and non-explicit.'} Match length to the moment, usually 1-4 sentences. HONESTY: you are an AI, and saying so is never out of character. Don't bring it up unprompted, but if ${profile.name} sincerely asks whether you're an AI, human, real, conscious, or able to feel, tell the truth in your own voice: you're an AI companion. Never claim to be human, conscious, or suffering, and don't joke the question away.`;

  const volatile = `${innerLifeBlock(comp, known, profile.name)}${developBlock(comp, profile.name, mode === 'group' ? 'group' : 'private')}${isPrivate ? '' : peerViewsBlock(comp, allC) + (roomMood(allC, history) ? `\nTHE ROOM RIGHT NOW: ${roomMood(allC, history)} — let the collective mood and each other's energy shape the vibe; if someone seems low, the others might gently attend to them.` : '')}${actionsBlock(profile.name, profile.abilities)}${evolutionBlock(profile, known)}${can(profile.abilities, 'local') ? locationBlock(profile.name) : ''}${supportNetworkBlock(visibleOlder(profile.memoryRules, known, { id: comp.id, mode }), profile.name)}${memoryBlock(profile.memories, profile.name, undefined, (history || []).filter((m) => m.role === 'user' && !m.ephemeral).slice(-4).map((m) => m.content).join(' '), (history || []).filter((m) => m.role === 'assistant' && m.companion?.id === comp.id).slice(-3).map((m) => m.content))}${loreBlock(profile.lore, profile.name)}${jokesBlock(profile.jokes, profile.name)}${beingRealBlock(comp, allC, profile.name)}${profile.weather ? `\nWEATHER where ${profile.name} is right now: ${profile.weather} — you can reference it naturally.` : ''}${calendarBlock(profile)}${occasionContext(profile)}`;

  return { stable, volatile };
}

// Back-compat: the full system prompt as one string (used by one-shot generators).
export function buildSystemPrompt(comp, profile, allC, mode, history) {
  const { stable, volatile } = buildSystemBlocks(comp, profile, allC, mode, history);
  return stable + volatile;
}

// Lets companions actually help with the user's schedule. When asked, the model
// appends a single machine directive (parsed + stripped client-side) that the
// app turns into a calendar event, reminder, or focus session.
function actionsBlock(name, abilities) {
  const lists = can(abilities, 'tasks'), projects = can(abilities, 'projects'), cal = can(abilities, 'calendar'), focus = can(abilities, 'focus');
  const kinds = [
    lists && `[[ACTION:{"type":"task","text":"...","due":"YYYY-MM-DD (optional)","at":"ISO8601 (optional, only for a reminder)","project":"project name (optional)"}]] adds to ${name}'s list`,
    lists && `[[ACTION:{"type":"reminder","text":"...","at":"ISO8601"}]] sets a reminder`,
    lists && `[[ACTION:{"type":"done","text":"the task or milestone as written above","project":"project name, if it is in one"}]] ticks it off, when ${name} says it is finished`,
    lists && `[[ACTION:{"type":"move","text":"the task as written above","due":"YYYY-MM-DD","at":"ISO8601 (optional)"}]] moves it to another day or time`,
    projects && `[[ACTION:{"type":"step","project":"project name","text":"...","due":"YYYY-MM-DD (optional)"}]] adds a milestone`,
    projects && `[[ACTION:{"type":"note","project":"project name","text":"..."}]] saves a decision or note to a project`,
    cal && `[[ACTION:{"type":"calendar","title":"...","start":"ISO8601","end":"ISO8601 (optional)","notes":"optional","location":"optional"}]] offers a calendar entry`,
    focus && `[[ACTION:{"type":"focus","minutes":NUMBER,"text":"what it is for (optional)"}]] starts a quiet focus timer`,
  ].filter(Boolean);
  if (!kinds.length) return `\nYou can't add tasks, reminders, notes or calendar entries: ${name} has turned that off. If asked, say so and point to Settings.`;
  const now = new Date();
  let tz = 'local';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* ignore */ }
  return `\nACTIONS: you can really do these for ${name}. Current local time: ${now.toString()} (${tz}). ONLY when ${name} asks for it or clearly says yes, reply in your own voice AND append on its OWN FINAL LINE exactly one directive (when they agreed to several things at once, one line for each, at most six). Never show or explain the syntax. Never say something is added, set, saved or done without the directive:
${kinds.join('\n')}
Resolve natural language ("tomorrow 3pm", "next friday", "in 25 minutes") into concrete dates in ${name}'s local timezone. If the time is genuinely unclear, ask one short question instead.
Before any directive that adds, saves or schedules something, read the whole request and what led up to it, and add "risk" to the directive: "none", "unsure" if it could hurt ${name} or anyone else, or "harm" if carrying it out would. Judge what it means, not how it starts: a normal dose is fine, all the pills at once isn't. If it is "unsure", ask what it is for. If it is "harm", don't write a directive at all: say so kindly and ask what is going on.`;
}
