# Companion intelligence and living personality

The owner's directive of 2026-12-24, checked against the code, with the plan and what is built. Visual work is finished and stays as approved.

## 1. Where we stand

| Directive | State | What exists | What is missing |
|---|---|---|---|
| 2 Identity | **Built (Stage A)** | `lib/identity.js`: saved once, shapes every prompt, shown on profiles | People editing it; opinions that build on it |
| 3 Memory | Mostly built | Facts, events, people, goals, preferences, impressions, with date, source, scope, confidence and confirmation. Relevant ones are chosen per message | Contradictions found when learning; correction history; memories about companions' own activities |
| 4 Memory Center | **Built** (pull request 14) | Search, correct, forget, never remember, choose who knows | Turn memory off entirely in one step; review sensitive items before saving; export only memories |
| 5 Conversation | **First part built (Stage A)** | Reads the moment, picks up old threads, limits questions and name use, accepts corrections | Judging real replies needs the live model |
| 6 Relationships | Partly built | Closeness only grows. Need and dependence removed from built-in lines | Named kinds of relationship the person chooses; boundaries |
| 7 Group | **Built (Stage A)** | `lib/turn.js` picks who answers and why | A setting for how talkative the group is |
| 8 Expression | Mostly built | 14 expressions, mood, activity | Connecting expressions to what was just said |
| 9 Usefulness | Partly built | Goals, habits, focus sessions, journal, reminders, calendar, check-ins, grounding | One task list; choosing which abilities are on |
| 10 Proactive | Mostly built | Quiet hours, frequency, opt-out | Per-companion choice; "why am I seeing this?" |
| 11 The Space | Mostly built | Seven activities and talking, all on the device | Each companion's own routine from their identity; cooldowns; games, writing |
| 12 Projects | Not started | Goals only | Everything in section 12 |
| 13 Onboarding | Partly built | Tone, support style, interests | Reply length, advice or listening, memory and boundaries; editing all of it later |
| 14 Orchestration | **Built (Stage A)** | Speakers, framing, memory choice, context and reply budgets, reply checks, on the device. Spending limits and safety on the server | Conversation summaries |
| 15 Safety | Built earlier | Server rules, age, crisis, isolation, deletion, reporting | – |
| 16 Evaluation | **Built (Stage A)** | 43 rule tests, 18 live scenarios ready | Running them needs the owner's API key |

## 2. Prompt audit

Found by reading the chat, inner-life and built-in lines in the app. Push notification wording on the server has not been re-read yet. All fixed unless noted.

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
| A low mood in the person made companions "wistful" or "in their feelings" | "Soft-spoken", "attentive" |

Not changed: journals and letters already written, which belong to the person.

## 3. How a reply is made

1. **Read the moment** (`readTurn`): crisis, correction, wants to be heard, wants advice, good news, hard moment, play, recall, small, question or plain chat. Being heard wins over a question in the same message.
2. **Choose who speaks** (`chooseSpeakers`): someone named, someone chosen, or everyone if asked. Otherwise the best fit by subject, manner and who has been quiet. A second voice joins only with a reason. One voice in hard moments and crises.
3. **Choose what they may know**: that conversation only, memories that fit, and older messages on the same subject.
4. **Frame it** (`turnNote`): what this moment needs, and what to avoid from their last replies.
5. **Budget it**: at most 30 recent messages and 14,000 characters, and a reply length that fits.
6. **Safety and spending** on the server, unchanged.
7. **Check it** (`checkReply`): nobody speaks for anyone else, no labels, and an honest answer about being AI.

Steps 1 to 5 and 7 are local rules. They cost nothing and are repeatable.

## 4. Identity

Six dials (warmth, humor, directness, energy, depth, logic) come from the companion's description, the builder choices, and small fixed differences, so two warm companions aren't copies. From them come length, humor, habits, interests, strengths, a limit, and favorite activities.

- Worked out once and saved on the companion. Mood, name, color, sleep and time never change it.
- Older companions receive one the first time they load. Nothing they already have is altered.
- It is the same on every device, because no chance is involved.

## 5. Cost

Estimated from prompt size, not billed usage.

| | Before | Now |
|---|---|---|
| One reply (Haiku 4.5) | about 2,700 tokens in | about 3,000 tokens in, about $0.0034 |
| Group of three, per message | about 2.55 replies | about 1.7 replies, about $0.006 |

The app marks part of each prompt for caching, but **Haiku 4.5 only caches prompts of 4,096 tokens or more, so today nothing is cached**. Haiku 5.5 caches from 512 tokens and costs about a tenth. That is one more reason to run the comparison. The model doesn't change without the owner's approval.

## 6. Plan

| Stage | Next | Done when |
|---|---|---|
| **A Foundations** | Done here | Rule tests pass |
| **B Memory** | Contradictions, correction history, one switch to turn memory off, review of sensitive items, memory-only export | A contradiction is asked about, never silently chosen |
| **C Intelligence** | Conversation summaries, relationship kinds and boundaries, how talkative the group is, expressions that follow the talk | Live suite passes |
| **D Usefulness** | Projects, one task list, choosing abilities | A project's state survives weeks without re-explaining |
| **E Living companions** | Routines from identity, cooldowns, new activities, per-companion proactive settings with reasons | Ten minutes without noticeable repeats, no AI calls |
| **F Evaluation** | Live run, accessibility review, cost from real usage, beta preparation | Owner approves |

Four-tab navigation comes with Stage D, because projects and tasks decide what the tabs hold.

## 7. Limits

- **How replies really read is unproven.** The rules are tested; the live model hasn't seen them.
- Reading the moment uses English phrases. Sarcasm and other languages will be misread, and then the companion simply gets no special framing.
- `cd server && node evals/compare.mjs --suite companion --dry-run` shows the live suite's cost (about $0.10, inside the approved $2.00). Only the owner runs it.
