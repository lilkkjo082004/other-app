# Companion intelligence and living personality

The owner's directive of 2026-12-24, checked against the code, with the plan and what is built. Visual work is finished and stays as approved.

## 1. Where we stand

| Directive | State | What exists | What is missing |
|---|---|---|---|
| 2 Identity | **Built** | Four layers kept apart. People can adjust talking style, humor, length, directness, interests and activities, and undo it all | – |
| 3 Memory | **Built** | Changes, contradictions, corrections, sources, shared activities, choosing by subject | – |
| 4 Memory Center | **Built** | Everything in `MEMORY_CENTER.md` | – |
| 5 Conversation | **Built, unproven live** | Weighs several signs, handles mixed requests, says when tone, language or request is unclear | Judging real replies needs the live model |
| 6 Relationships | **Built** | Closeness only grows. The person chooses what a companion is to them, and six limits | – |
| 7 Group | **Built** | Reasoned speaker choice; each companion speaks less, more, or only when named | – |
| 8 Expression | Mostly built | 14 expressions, mood, activity | Connecting expressions to what was just said |
| 9 Usefulness | **Built** | Tasks, reminders, goals with milestones, habits, focus, calendar, and a switch for each ability (`PLAN_AND_ABILITIES.md`) | Judging real help needs the live model |
| 10 Proactive | **Built** | Quiet hours, frequency, a switch for each kind, "Why this?" on each message | – |
| 11 The Space | Mostly built | Seven activities and talking, all on the device. Outside the room, a daily routine and a small project from each identity | The room itself following that routine; cooldowns; games, writing |
| 12 Projects | **Built** | Shared with chosen companions; milestones, tasks, decisions, where you left off | Files and longer writing |
| 13 Onboarding | Partly built | Tone, support style, interests | Reply length, advice or listening, memory and boundaries; editing all of it later |
| 14 Orchestration | **Built (Stage A)** | Speakers, framing, memory choice, context and reply budgets, reply checks, notes of long chats, on the device. Spending limits and safety on the server | – |
| 15 Safety | **Release blocker open** (`SAFETY.md`) | Server rules, age, crisis, isolation, deletion, reporting | – |
| 16 Evaluation | **Built** | Offline benchmark in 18 areas (`INTELLIGENCE_BENCHMARK.md`), 41 live scenarios ready | Running them live needs the owner's API key |

## 2. Prompt audit

Found by reading the chat, inner-life and built-in lines in the app. All fixed unless noted.

| Problem | Fix |
|---|---|
| Companions differed by two short phrases, so they sounded alike | Concrete ways of behaving: length, humor, how they help, how they disagree, interests, limits |
| "Share your own stories" and an invented backstory led to made-up human lives | They speak about tastes and what they do in the app. No childhood, body, family or places |
| Closeness lines such as "you've become my person" and "my favorite part of the day" | Rewritten as familiarity, without need |
| "Opening up" shared a fear; dreams about the person were "shy to admit" | Light tastes and opinions. Nothing the person should feel responsible for |
| A prompt invited "a little jealousy" between companions | "Never jealousy" |
| Built-in photo replies claimed "my eyes are a little fuzzy" | They say the photo isn't getting through |
| Monthly growth could rewrite a whole personality | At most two items may change, or it is refused |
| Everyone answered about 85% of the time, by chance | Chosen by reason, below |
| Nothing discouraged stock comfort, constant questions or repeating the person's name | Rules in every prompt, plus a note for each reply |
| Notifications: "left the light on for you", "was just thinking about you", "mostly about you" | Plain invitations. A test covers every line |
| "Thinking about you" and "wondering how you are" as activities | Things of their own |
| Journals were asked for "a small worry or hope" about the bond | Something noticed or enjoyed, with no loneliness, waiting or need |
| Backstories written before these rules ("grew up by the sea") | Kept as saved, no longer used or shown |
| A low mood in the person made companions "wistful" or "in their feelings" | "Soft-spoken", "attentive" |

Not changed: journals and letters already written, which belong to the person.

## 3. How a reply is made

1. **Read the moment** (`readTurn`): crisis, correction, wants to be heard, wants advice, good news, hard moment, play, recall, small, question or plain chat. Being heard wins over a question in the same message.
2. **Choose who speaks** (`chooseSpeakers`): someone named, someone chosen, or everyone if asked. Otherwise the best fit by subject, manner and who has been quiet. A second voice joins only with a reason. One voice in hard moments and crises.
3. **Choose what they may know**: that conversation only, memories that fit, and older messages on the same subject.
4. **Frame it** (`turnNote`): what this moment needs, and what to avoid from their last replies.
5. **Budget it**: at most 30 recent messages and 14,000 characters, and a reply length that fits.
6. **Safety and spending** on the server, unchanged.
7. **Check it before anyone sees it** (`replygate.js`): see below.

Steps 1 to 5 and 7 are local rules. They cost nothing and are repeatable.

## 4. Identity

Six dials (warmth, humor, directness, energy, depth, logic) come from the companion's description, the builder choices, and small fixed differences, so two warm companions aren't copies. From them come length, humor, habits, interests, strengths, a limit, and favorite activities.

- Worked out once and saved on the companion. Mood, name, color, sleep and time never change it.
- Older companions receive one the first time they load. Nothing they already have is altered.
- It is the same on every device, because no chance is involved.

### Checked before it is shown

Nothing is shown until the whole reply has arrived and been checked, so replies appear at once instead of a sentence at a time (`SAFETY.md` says why). Speech gets only the final text. Whole replies, photo reactions, greetings and messages companions start go through the same checks.

| Left out | How |
|---|---|
| Guilt, jealousy, need, made-up human pasts | Patterns |
| Claiming to be human | When asked, nothing shows until the whole answer is checked |
| Romance, pet names, unasked advice, if the person said no | Patterns. Advice is never held back in a crisis. No romance for minors, whatever is set |
| Private memories in the wrong chat | Compared on the device. The list is never sent to the AI |
| Speaking for another companion | The rest is cut |

**A sentence that points to help is never taken out**, such as one with 988, emergency services or "someone you trust".

Stopping keeps only finished, checked sentences. A reply that breaks off keeps them too. **The cost** is that text appears by sentence instead of by word, so the first words come slightly later. How much is to be measured live. **The limit:** patterns catch clear cases, not every way of saying something. "No teasing" and "fewer questions" are asked of the model and not checked.

### Sounding like themselves

`src/lib/manner.js` takes out what makes every companion sound the same, after all other checks: assistant phrases, comfort that fits anyone when it was already given, and tag questions such as "what do you think?" when every message ends in one. Whole sentences go, never the last one. **It never compares meanings:** the first version did, and turned "definitely don't take it" into "What Ben said." It is never used when something may be wrong. A memory they just brought up is marked so they don't raise it again. Tests: `test/manner.mjs`.

### Reading the moment

Several signs are weighed. "My phone died" isn't a hard moment. "I'm overwhelmed, how do I tell my boss" is two requests, and gets both. When tone, language or the request itself is unclear, the companion is told so and answers neutrally. What someone said at the start about hard moments (listen, advice, a plan) applies when their message doesn't say otherwise. It reads messages, and never claims to know how someone feels.

### Four layers

| Layer | Holds | Changes |
|---|---|---|
| Lasting | Traits, temperament, way of talking, humor, values, strengths, a limit, mannerisms, favorite activities | Never |
| Evolving | Opinions, a want, a changed mind, a taste picked up | Slowly, at most two items at a time |
| Mood | Simulated, from the hour and the tone of the chat | Every 90 minutes or so. Colors tone only |
| Activity | What they are doing in the app, and a small project of about three weeks | Every 40 minutes. Local, no AI |

`layersOf()` in `innerlife.js` returns all four. Mood and activity are described as simulated on the profile and in the prompt.

### How they develop

`src/lib/develop.js`. Local rules, no AI calls. Growth is added next to the lasting identity and never rewrites it.

| What | Needs | At most |
|---|---|---|
| A liking for a subject that isn't one of their own | It came up on 3 different days | 2 |
| Something the two of you keep coming back to (own subject, or focus sessions, calls, working side by side) | 3 different days | 1 of each |
| A way of talking the person asked for ("shorter replies") | Asked on 2 different days. Asked the other way since: neither counts | 1 per dimension |
| A taste taken from the person's favorites | 3 days of talking | 1 |

- **Stored:** `comp.dev` holds the subject and the days (at most 8), never any words. `comp.grow` holds the person's choices.
- **Doesn't count:** hard, sensitive or unclear moments, a subject that comes up with a loss, a hurt or a dislike ("the tree where we buried the dog", "I hate gardening"), messages marked "don't remember", and everything while memory is off.
- **Forgetting takes the liking too:** "never remember gardening" also hides the broad subject it belongs to (`mayShow`), and what was picked up from messages about something forgotten starts again after them (`forgetGrown`), on every device. Messages about it no longer count.
- **Private stays private:** what came up only in a private chat isn't used in the group, nor shown to other companions.
- **On the profile:** each item with its reason and "Take back", a switch, and "Start over". A reset keeps chats, memories, closeness, identity and everything set by hand, and an older copy on another device can't undo it. Growth written by the AI before this version has no saved starting point, so its log goes but those values stay.
- **Two devices:** days are put together in any order; the later reset wins.

Companions also differ in what they notice first, how they ask, what they tend to suggest, and how they say they don't know. Existing companions keep everything and gain these. Without AI, the small talk comes in seven manners (`ownlines.js`).

In the group, `address.js` tells who is spoken to ("Nova, do you agree with Sage?" is for Nova) from who is only mentioned, and "it might rain" isn't for Rain. A reply that only repeats, word for word, what someone else said in the same turn isn't shown.

Tests: `test/personality.mjs` (`--show` prints the dialogues) and `test/e2e/personality.mjs`.

### What the person decides

On each profile, **Between you and…**: friend, like a sibling, mentor or creative partner; nothing romantic, no teasing, no pet names, no advice unless asked, fewer questions, don't message me first; how much they speak in the group; and a short note. These limit behavior. They never rewrite identity or loosen a safety rule. Under 18, "nothing romantic" is always on. In a crisis a companion answers even if set to speak only when named.

## 5. Cost

**Estimates, not billed usage.** One set of assumptions, in `test/cost.mjs`, is used everywhere: 4 characters a token, the server's safety rules included, 70 tokens a reply, no caching, list prices. Earlier documents differed ($0.0034, $0.0036, $0.024 a conversation) because some left out the safety rules. The live test's dry run assumes 120 tokens a reply on purpose, so it errs high. Real billing is recorded per reply by the server and shown on the owner page once the app is live (`AI_BUDGET.md`).

| | Before | Now |
|---|---|---|
| One reply (Haiku 4.5) | about 2,700 tokens in | about 3,100 tokens in, about $0.0035 |
| Group of three, per message | about 2.55 replies | about 1.4 to 1.7 replies, about $0.0063 |

The app marks part of each prompt for caching, but **Haiku 4.5 only caches prompts of 4,096 tokens or more, so today nothing is cached**. Haiku 5.5 caches from 512 tokens and costs about a tenth. That is one more reason to run the comparison. The model doesn't change without the owner's approval.

## 6. Plan

| Stage | Next | Done when |
|---|---|---|
| **A Foundations** | Done here | Rule tests pass |
| **B Memory** | **Done** | Rule and browser tests pass |
| **C Intelligence** | Mostly done. Left: expressions that follow the talk | Live suite passes |
| **D Usefulness** (next) | Projects, one task list, choosing abilities | A project's state survives weeks without re-explaining |
| **E Living companions** | Routines and projects done. Left: the room following them, cooldowns, new activities, reasons for proactive messages | Ten minutes without noticeable repeats, no AI calls |
| **F Evaluation** | Live run, accessibility review, cost from real usage, beta preparation | Owner approves |

Four tabs (Home, Chat, Plan, You) came with Stage D.

## 7. Limits

- **How replies really read is unproven.** The rules are tested; the live model hasn't seen them.
- Reading the moment uses English phrases. Sarcasm and other languages are often noticed as unclear, not understood.
- `cd server && node evals/compare.mjs --suite companion --dry-run` shows the live suite's cost (about $0.10, inside the approved $3.00 a day). Only the owner runs it.
