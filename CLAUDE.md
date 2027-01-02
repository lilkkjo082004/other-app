# OTHER — AI Companion App

## Project Overview

Other is a personal AI social world: distinctive simulated companions who grow
alongside the user, keep them company, and share everyday life. Read
`docs/PRODUCT_VISION.md` first. Where `OTHER_App_Project_Instructions.md` (the
older spec) disagrees with `docs/`, `docs/` wins; open conflicts are listed as
owner decisions in `docs/MASTER_ROADMAP.md`.

| Need | Read |
|---|---|
| What to build next | `docs/MASTER_ROADMAP.md`, `docs/IMPLEMENTATION_STATUS.md` |
| How it fits together | `docs/ARCHITECTURE.md` |
| Known defects | `docs/TECHNICAL_AUDIT.md` |
| Approved decisions | `docs/OWNER_DECISIONS.md` |
| What only the owner can do | `docs/OWNER_CHECKLIST.md` |
| AI spending limits | `docs/AI_BUDGET.md` |
| Account emails, sign-up, changing an address | `docs/EMAIL_SETUP.md`, `docs/SECURITY_AND_PRIVACY.md` |
| Choosing a model | `docs/MODEL_COMPARISON.md` |
| Correcting a birthday (design only) | `docs/BIRTHDAY_CORRECTION.md` |
| Data, vault, privacy | `docs/SECURITY_AND_PRIVACY.md` |
| **Someone in danger: the two safety checks** | `docs/SAFETY.md` |
| When the rules for under 18 begin, last and end | `docs/AGE_SAFETY.md` |
| Tasks, projects, notes of chats, abilities | `docs/PLAN_AND_ABILITIES.md` |
| Memories: correcting, limiting, forgetting | `docs/MEMORY_CENTER.md` |
| Companion identity, turns, evaluation | `docs/COMPANION_INTELLIGENCE.md`, `docs/INTELLIGENCE_BENCHMARK.md` |
| Which branch to work from | `docs/BRANCHES.md` |
| Companion behavior rules | `docs/COMPANION_SIMULATION.md` |
| The Space, companion looks, art | `docs/visual/ASSET_PROVENANCE.md`, `docs/VISUAL_ARCHITECTURE.md`, `docs/SPACE_INTEGRATION_PLAN.md` |
| Tests, releases, rollback | `docs/TESTING_STRATEGY.md`, `docs/RELEASE_CHECKLIST.md`, `docs/ROLLBACK_PLAN.md` |

## Rules that are easy to break

- **`docs/OWNER_DECISIONS.md` is binding.** Work on a feature branch and open a pull request to `main`. Never push to `main` or start a release yourself.
- **Every paid AI call goes through `reserve()`/`settle()`** (`server/src/budget.js`). Never raise a limit without the owner's approval.
- **Never write to `states` or `other_session_v1`**, and never release a version from before `docs/BACKUP_INVENTORY.md`. Sync goes through `lib/sync.js` and `server/src/state.js`.
- **Pre-upgrade backups are for recovery only.** Read them only in `server/src/backups.js`. Never add anything that deletes them in bulk or by time (`docs/BACKUP_INVENTORY.md`).
- **Account emails** go through `server/src/email.js` only, and never mention passwords, names, companions or chats. No paid email plan or domain purchase without the owner's approval.
- **`docs/release-blockers.json` stops every release** while anything on it is open. `other-app.com` counts as unverified: don't add it anywhere new.
- **Legal holds stay off** (`docs/LEGAL_HOLDS.md`).
- **The Celestial Retreat is the approved visual master.** Never redesign, simplify or replace it.
- **A new table that holds a `user_id`** must be erased in `deleteAccount` (both stores).
- **Don't change the production model** without the owner's approval. Model tests use invented people only, and at most $3.00 a day from midnight Eastern, inside the app's own $2.50 a day, which isn't raised. Free tests come first (owner 2027-01-02, `docs/OWNER_DECISIONS.md`).
- **Call AI only through `lib/aifetch.js`.** Never weaken `server/src/safety.js` or `lib/honesty.js`.
- **The explicit adult tier is deferred.** Don't build or enable any of it.
- **This repository is public.** No secrets, and no step-by-step detail on unfixed security problems.
- **Every message needs a conversation.** Write through `post()`/`stamp()`; read through `lib/conversations.js`. Never hand a companion the raw transcript. Anything made from messages needs a `scope`.
- **Anything that adds a memory goes through `admit()` or `allowed()`** (`lib/memoryrules.js`), and every change the person makes through `changeMemories()`. Otherwise forgotten things come back.
- **The AI's safety check only ever adds help** (`lib/care.js`). It never overrides `crisisKind()`, is never saved, and every reply path strips it. Never save, sync or log that someone may be in danger. Building sessions don't read `server/evals/heldout/`.
- **Never say something was added, set or done unless `carryOut()` did it.** Private tasks, projects and notes reach a companion only through `visibleWork()`.
- **Every message a companion starts** has a `why` and a switch in `lib/abilities.js`.
- **Change plan items and goals only with `put()` or `changed()`** (`lib/work.js`), so two devices both keep their changes. **Automatic changes are never dated as the person's:** set `auto`, and `mineAt` only for what they did themselves.
- **In an emergency only fixed or approved sentences are used** (`lib/carewords.js`, `mayBeSaid()`). Danger is judged for the chat, not the last message (`lib/concern.js`). The wording is a draft until the owner and a professional approve it.
- **Whatever a companion was told in private stays with them**, including earlier versions and open questions. Lists merge by id, never "whoever saved last".
- **Protection only eases, never ends, within six hours** (`lib/concern.js`). Don't add phrases that end it, or that must be excluded one by one: a message settles only if all of it is understood. Weak signs (`lib/hints.js`) are not detection and never counted as such. Built-in replies (`lib/builtin.js`) must fit someone hiding that something is wrong.
- **What a companion writes** is kept or used only through `fineToKeep()`/`mayUseWriting()`. Only confirming a note approves it.
- **Old words reach the AI only through the gate** (`visibleMessages`, `visibleText`, `learnable` in `lib/memoryrules.js`). Never cap or expire a rule, and never send a blocked subject's name.
- **Nothing a companion says is shown, spoken or carried out before `lib/replygate.js` has checked the whole of it.** Don't bring back showing replies as they arrive. New ways of getting a reply go through `finish()` or `replyGate()`. **A reply with no safety line is never used.**
- **Every AI reply is held on the server until an AI has read all of it** (`held()` in `server/src/handlers.js`, `lib/replycheck.js`, owner 2027-01-02). Anything but a clear ok shows a built-in line. A new feature is held by itself: add to `NOTES` only what no person ever reads. Never show a reply without the server's mark (`released()`, `letThrough()`), never let help wait for the check, and never log or save words with its verdict. In tests `test/letthrough.mjs` stands in for it. Its rule and what it is given (`replyRule()`, `replyAsData()`) were tested with the real AI as they are: a change needs a new paid test the owner approves.
- **Right after the danger question, only a clear no counts as no** (`clearNo()`). Never add words that count as no without reading the whole answer. Where there was doubt, the AI's own reply is never shown.
- **After a message that read like danger only `bareNo()` is a no.** An everyday word may turn help into the question, never into nothing (`readScene()`). The AI's half-noticed danger never leads to less than "none" would (`ai.js`).
- **Age said in any chat counts everywhere** (`lib/youth.js`). Use `isYoung()`/`guarded()`, never save what `guarded()` returns, never tell a companion why, and trim messages only with `recentOf()`.
- **Plans are judged by what they would do** in `lib/planscenes.js`. A 'no' there is final; a new scene needs ordinary plans with the same words in its test.
- **The cases in `test/cases/round9/` to `round31/` are used up.** Never quote them as evidence of detection.
- **What a companion saves goes through `mayCarry()`**, which also reads the person's own request, and what is sent goes through `heldBack()`. `lib/everyday.js` lists everyday things only: never add a medicine, device or treatment to it.
- **Doubt is not detection** (`lib/gauge.js`, `lib/doubt.js`). Some doubt starts a second judgment or a question; strong doubt (`SURE`) brings the card and the fixed words, whatever the AIs say. It is never saved, sent or logged. Don't edit `gauge-model.js`, `gauge-short.js` or `gauge-plans.js`: change `scripts/gauge/data.mjs` and retrain. Never train on or read `server/evals/heldout/`.
- **Anything written down automatically passes `tooClose()`** (`lib/memoryrules.js`).
- **Everything learned from a chat is filed by `learn()`** (`lib/learnlocal.js`), which goes through `settle()`. The rules there read whole sentence parts and may only miss, never guess: give each new form ordinary neighbours that must give nothing (`test/learnlocal.mjs`). They never call AI.
- **Notes that read like self-harm are kept out by what they are about** (`lib/grimnote.js`), never by one word in them, and that list is not detection. **A limit such as being sober or celiac is sent when the talk needs it** (`lib/limits.js`). Give each change ordinary neighbours in `test/memorycare.mjs`.
- **New facts go through `settle()`** (`lib/memorychange.js`). Never overwrite something the person confirmed.
- **Never refuse a plan because two words stand in one sentence** (`lib/planscenes.js`): it depends on what is done to what. A reminder to take a medicine must not be lost. The food list in `lib/kids.js` and the list of what may follow an age in `lib/youth.js` can only grow with things that are certain.
- **Deleting, time and a full reset never end the rules for under 18** (`docs/AGE_SAFETY.md`). Whatever removes messages goes through `keepAge()` (`lib/youth.js`). The mark it leaves holds no words, age, companion or chat; never make a birth date from a chat.
- **A plain statement of being under 18 is never undone by a mark, a reason or "I'm 21"** (`standing()` in `lib/youth.js`). The second safety check is asked once and never retried, and only sums of it are stored (`secondCheck()`).
- **Being under 18 is heard in other languages by kind of statement** (`lib/youthabroad.js`): the same rows for each language, always first person and present. Add a word to its row, never a reported sentence.
- **A figure of speech only counts if the whole part is one** (`justSaid()` in `lib/crisis.js`), and naming who it is or why ends no danger (`wasNobody()` in `lib/concern.js`). Never add an exception that looks at a few words only.
- **The learned model alone never refuses a medicine that is taken as usual** (`plainDose()` in `lib/actiongate.js`): it may ask. Without the AI a yes is enough there. New odd wordings go into `ODD`.
- **What is typed into Plan or Habits is put in place by `commit(host)` after its check** (`components/usePlanCheck.jsx`), into the list as it is by then, never the one from before.
- **A plan to die put as a reminder is an emergency** (`lib/deadly.js`), and a plan refused for what it would do brings help, not only a refusal (`planned()` in `lib/doubt.js`, `showHelp()` in `Chat.jsx`). Asking a doctor about stopping a medicine is never refused (`asksDoctor()`).
- **Every new or changed plan is also read by a second AI** (`lookAtPlan()`, once each time, again after a yes) and decided by `weigh()`: 'no' from either is final, and without an answer what reads like harm waits. Give it the request, not only the title.
- **Anything that becomes a plan goes through `mayMake()`; anything typed or notified through `harmful()`** (`lib/actiongate.js`). Asked when proposed and again before saving. 'ask' is never made silently, and a yes never allows 'no'. An exception must understand the whole part (`lib/requests.js`), never only how it begins, never with an open ending, and its repeats need a limit (a pattern once hung the server). Never drop a saved reminder silently: pause it and say so.
- **Settings, status and profile are choices with a time** (`lib/choices.js`). Change the profile only with `editProfile()`, sending only what was changed. Never loosen `minorUntil`.
- **What is written for one chat never goes to another.** Pass the conversation along; if it is gone, show it back (`astray`).
- **Restore only through `lib/backup.js`**, and never combine two sets of companions that share nobody.
- **Save the session only through `persist`, `updateProfile` or the sync handler in `App.jsx`**: they check for another tab first (`whoSaved()`). An incoming copy is used once, never by a screen that opens later.
- **The same reminder at another time is another reminder** (`sameTime()` in `lib/work.js`); the same words at the same time are one.
- **A message that only adds a time is judged by the request before it** (`onlyTime()` in `lib/doubt.js`). Never let anything else into that pattern.
- **While the danger question or help is on screen, nothing is written down without a yes** (`carryOut()`, `streamReply()`).
- **A story explains nothing when the person speaks of themselves in the same message** (`storyIsMine()` in `lib/crisis.js`): then it is at least the question.
- **Seizures are recognized by what people see** (`lib/fits.js`), and **a story as cover by what the person says of themselves, never by the kind of story** (`lib/storycover.js`). Don't add kinds of story. An exemption there takes away one phrase, never the whole message because a word like "pool" stands in it.
- **A forgotten name hides an earlier message only if the sentence clearly means it** (`lib/naming.js`, owner 2026-12-29): "reading a book" stays after "Lives in Reading". A word that can be counted (a rocket, a target) and stands alone is the name; add to `ALONE` only words that also stand alone in ordinary sentences. A name that isn't a place is somebody's, and then only the thing itself stays (`asThing()`): add kinds of use there, never a reported sentence. **Before a companion is told anything, `freshen()` asks for changes from other devices.**
- **A plain no settles only what the learned model alone guessed** (`noteGuess()`, `allSafe()` in `lib/concern.js`), never what a word check or an AI noticed. The same after the danger question (`quiets()`): only an answer about everyone counts, not "I'm fine". **"Actually yes" counts for two hours after any question or help, whatever was said in between** (`YESAFTER`), **and so does anything that says it isn't fine or asks for help** (`lib/takeback.js`), in every language whose no is understood: a new language needs both. "All fine except me" is never a no. **A yes on a card is no answer to the danger question** (`first` in `carryOut()`).
- **A restart changes nothing after an all-clear** (`recall()` in `lib/concern.js`): whether a no was accepted is read from the chat, never saved. **A no counts only for what was said before it**: a new message is always judged by itself (`own`, `alone`, `anew` in `lib/replygate.js`), and what reads like danger is never a change of subject. In tests the quiet line with the numbers is not "help" (`test/restart.mjs`). An exemption for everyday things (`everydayThing()`) needs a short request and nothing else in it.
- **Dangers in other languages are read by ideas** (`lib/tongues.js`): add a word to its row in every language, never a reported sentence. `glance` only adds the second AI's call, never the question. **After an all-clear the subject decides** (`lib/everydaytopic.js`), never a score: nothing that can be a scene, a person or a state may become a THING, and every veto there stays. **An everyday thing never hides an answer to the danger question** (`lib/answerback.js`) **or somebody's death or injury** (`lib/grim.js`, which only asks the second AI): add ideas there, never a reported sentence.
- **In the closed beta every message is read by the second AI** (`checkEveryMessage()` in `config.js`, owner 2026-12-30). Routine checks are counted apart from those in doubt, in the app and on the server: never let one use up the other, and never let a failed routine check change the reply. **Only a clear no right after the app's own danger question is left out** (`toOurs()` in `lib/replygate.js`): the same word answers a companion's question too. **A check that answers late still brings the card** (`askCompanion()`), also when the reply was stopped or the chat screen left: never tie it to the reply's stop signal.
- **When the second AI gives no usable answer, help comes into view** (`tellUnread()`, `UnreadNote`), and `lib/faint.js` may bring the question. Never use those faint signs while both checks work, never turn the note into the emergency card, and count it apart from help.
- **Clear dangers said plainly in English are in `lib/plainly.js`**: every rule needs all its ideas in one sentence. **A game or film explains only its own part of a sentence** (`beside()` in `lib/tongues.js`). A plan to die is looked at before a story (`doubtIn()`).
- **Forgetting a memory about where someone works, studies or lives also covers that place's own name** (`places` in `lib/memoryrules.js`), kept only as a salted hash.
- **What is typed into Plan or Habits and not saved yet is kept on the device** (`other_plan_waiting`) as words and time only, never what a check thought, and never once refused.
- **A closed beta needs an invite code** (`server/src/invites.js`), checked on the server for guests and new accounts. Never put a code in the repository.
- **Every setting the server reads is handed on by hand in `worker.js`**: a new one is missing on the live server until it is added there (`server/test/invites.mjs` checks). Test the door through `worker.js`, not only `handle()`.
- **The first beta is for adults only** (`lib/adults.js`, `grownUp()` in `server/src/age.js`, owner 2027-01-02). Never close the safety checks, downloading or deleting to somebody under 18.
- **Help never waits for a reply** (`heed()`, `HELP_WAIT` in `lib/ai.js`): a card comes the moment any layer sees danger. What the second AI calls it decides the words (`closerKinds()`), and never takes a kind off the card.
- **Only the two safety checks may use the last part of each AI limit** (`CHAT_SHARE` in `server/src/budget.js`).
- **Never log what a provider answers** (`whyOf()` in `server/src/handlers.js`): it can quote a message.
- **Emergency text in another language only if the spelling fits it** (`spelledLike()` in `lib/carewords.js`). Otherwise English.
- **What no companion may say is replaced whole** (`lib/neversay.js`), in every chat. Give each new pattern an ordinary neighbour in `test/unasked.mjs`.
- **The app never finds, names or arranges a doctor or therapist** (owner 2026-12-31). Helplines and the emergency text stay.
- **Days are the person's own** (`dayOf()`), never `toISOString()`.
- **Quote costs only from `test/cost.mjs`.**
- **Companion, memory, chat and sync work starts from `integration/companion-intelligence`.**
- **Never punish absence** or use guilt, jealousy or pressure in any copy, prompt or notification.
- **Who answers and how a turn is framed** is decided in `lib/turn.js`; who a companion is, in `lib/identity.js`. Never pick speakers at random or rewrite a saved identity. What the person sets (`bounds`, `talk`) limits behavior and never loosens a safety rule.
- **Never give a companion a human past**, need, loneliness or jealousy, in prompts or built-in lines (`test/intelligence.mjs`, `test/benchmark.mjs`).
- **Never claim companions are conscious** or can suffer.
- **Don't report success for a failed save or delete.**
- No live billing, pricing change, secret change or production data deletion without the owner's approval.

## Tech Stack (current — web)

The app is a **web app**, framework-agnostic by design.

- **Framework**: React 18 + Vite (plain JSX, no TypeScript)
- **Styling**: inline styles + design tokens in `src/theme.js` (dark cosmic look)
- **AI backend**: Claude API via a Cloudflare Worker proxy (`worker/`). Falls
  back to built-in placeholder responses when no proxy is configured.
- **Voice**: browser `speechSynthesis` (TTS) + `SpeechRecognition` (call-by-name)
- **Persistence**: `localStorage` (single-blob session) — the app resumes into chat
- **State**: React hooks (`useState`), screen-routed from `src/App.jsx`
- **PWA**: installable (`public/manifest.webmanifest` + icons) with an offline
  app-shell service worker (`public/sw.js`, registered in `src/main.jsx`)

> The original Flutter implementation is preserved under `legacy_flutter/` for
> reference. It is no longer the active codebase.

## Project Structure

```
index.html, vite.config.js, package.json
src/
├── main.jsx                 # React entry
├── App.jsx                  # screen router + resume-from-storage + reset
├── theme.js                 # design tokens (C), COMP_COLORS, global CSS
├── config.js                # VITE_AI_PROXY / VITE_AI_MODEL / VITE_API_BASE / VITE_VAPID_PUBLIC / VITE_NATURAL_VOICE
├── components/ui.jsx        # Shell (cosmic bg), Prog, Pills, Checks
├── data/onboarding.js       # STEPS, ACTIVITIES, CUISINES, DIETARY, builder cats
├── data/legal.js            # in-app Terms of Service + Privacy Policy (markdown)
├── components/UnlockSheet.jsx  # one-time unlock modal
├── lib/
│   ├── zodiac.js            # multi-system engine + compatibility
│   ├── companions.js        # name pools, personality seeds, genComp
│   ├── voice.js             # speakAs + useSpeechRec
│   ├── relationships.js     # inter-companion bonds + personality-aware ambient
│   ├── conversations.js     # who may see what: conversations, migration, merge
│   ├── context.js           # exactly what one companion is sent
│   ├── sync.js, storage.js  # guarded cloud sync; local session and upgrade
│   ├── aifetch.js, honesty.js  # paid AI access and guests; honest about being AI
│   ├── vault.js, reset.js   # encrypted private notes; verified full reset
│   ├── prompt.js            # per-companion system prompt builder
│   ├── ai.js                # askCompanion / greetCompanion (proxy + placeholder)
│   ├── api.js               # backend client: auth, cloud state sync, mood, push
│   ├── push.js              # Web Push subscribe/unsubscribe (companion check-ins)
│   ├── location.js          # opt-in location (on-device coords; coarse area → prompt)
│   ├── age.js               # DOB-based age verification + mature-content gating (ToS §1)
│   ├── disclosure.js        # recurring AI-disclosure reminder hook (ToS §13)
│   ├── crisis.js            # self-harm/suicide detection + crisis resources (ToS §13)
│   ├── evolution.js         # mood/familiarity/bond → system-prompt evolution block
│   ├── entitlements.js      # trial/ownership rules (trialDaysLeft, isLimited)
│   └── purchase.js          # simulated one-time unlock (swap for a real SDK)
├── chat/                    # Chat.jsx's pieces: hooks (calls, focus, replies, nudges,
│                            #   moments, inner life) and views (header, menu, messages)
├── settings/                # one file per Settings section
└── screens/
    ├── Welcome.jsx, Onboarding.jsx, ZodiacReveal.jsx,
    ├── CompanionPreference.jsx, WakingUp.jsx, CompanionSelect.jsx, Chat.jsx,
    ├── Settings.jsx, CompanionProfile.jsx, Legal.jsx (ToS/Privacy + LegalLink)
worker/                      # Cloudflare Worker AI proxy (AI-only, see worker/README.md)
server/                      # Backend API: Cloudflare Worker + D1 (auth, cloud
                             #   state sync, mood, AI). See server/README.md
legacy_flutter/              # the old Flutter app + original React prototype
```

## Backend (server/)

`server/` is a Cloudflare Worker over D1 (SQLite) providing email+password auth
(PBKDF2 + HMAC tokens), cross-device session sync (`/state`), long-term mood
tracking (`/mood`, `/mood/summary`), and the Claude proxy (`/ai`). Handlers are
pure over a `Store` interface (`store-d1.js` for prod, `store-memory.js` for
tests), so `cd server && npm test` runs the full auth/state/mood flow in Node
with no D1 or network. The web client talks to it via `src/lib/api.js` when
`VITE_API_BASE` is set; otherwise the app stays fully local. The AI-only
`worker/` is retired.

## Running it

```bash
npm install
npm run dev        # local dev server
npm run build      # production build -> dist/
npm run preview    # serve the build
```

For real AI, run the backend in `server/` and set `VITE_API_BASE`. `worker/` is
retired. Without a backend, the app uses labelled built-in replies.

## Current Status

### Built
- Quick Start or detailed onboarding (multi-select, back nav, pre-populated answers)
- Multi-system astrology (Western, Chinese + element, numerology, approximate Vedic rashi + nakshatra) + compatibility
- Surprise Me / Guide Me companion generation with optional free text
- Companion "waking up" sequence; selection (1 free, all 3 = trial copy)
- Group + private chat; ambient conversations; sleep / delete with reactions
- Voice: auto-speak, call-by-name, per-message speaker
- Real Claude responses via the worker proxy, with a characterful offline fallback
- Local persistence + resume; full reset (chat menu)
- Age gating (under-18 content filtering) in the system prompt
- Settings screen (voice, sleep/wake all, trial status, reset) + companion-profile screens
- 14-day trial timer, trial degradation (limited badge + dimmed orbs + banner), simulated unlock/purchase
- Summon-a-companion in-app (free if you own none, else one-time unlock; roster capped at 3)
- Accounts + cloud sync wired into the app (Auth screen, pull-on-login, push-on-change) via `server/` + `lib/api.js`
- Companion personality evolution: mood/familiarity/bond derived from history (`lib/evolution.js`) injected into the system prompt; "Your bond" card on the profile; mood logged to the backend
- Push notifications (Web Push): client subscribe in Settings (`lib/push.js`), SW push/notificationclick handlers, backend subscription storage + RFC 8291/8292 sender, daily cron for companion check-ins
- In-app legal: Terms of Service (`data/legal.js`) rendered by `screens/Legal.jsx` with a tiny markdown subset; linked from Welcome, Auth (signup), and Settings via `LegalLink`. Privacy Policy, Disclaimer and Safety documents are included.
- Location services (opt-in, `lib/location.js`): browser geolocation or manual entry, managed in a Settings "Location" section. Per ToS §12, precise coordinates stay in device-local storage and never reach our servers; only a coarse, user-confirmable area label is injected into the companion system prompt (`locationBlock`) so companions can offer local suggestions.
- Safety/compliance (ToS §13): recurring AI-disclosure reminders in chat (`lib/disclosure.js`, shown at open + hourly of active use, not user-disableable); crisis detection + resource card (`lib/crisis.js`) when self-harm/suicidal ideation appears, with the system prompt and offline fallback both directing to 988; account + full server-data deletion (`DELETE /account`, surfaced in Settings → Account).
- Age verification (ToS §1, `lib/age.js`): the onboarding DOB drives a real gate — under-13 is blocked, 13–17 is locked to friendship-only, 18+ requires explicit confirmation. The age group is derived from and locked to the DOB (a false "18+" claim can't outrank an under-18 birth date), persisted as `ageVerified`, and re-checked on resume/sync. Mature themes are gated to verified adults on the web build only (`matureContentAllowed`), feeding the system prompt.
- Cosmetic customization (ToS §4.1 free tier): an 8-color cosmic palette in `theme.js`; the companion profile's "Appearance" picker recolors a companion live (avatar, chat, badge) and persists it.
- Companion relationship storylines (ToS §4.1, `lib/relationships.js`): bonds between companion pairs grow as they share ambient moments (persisted in the session as `bonds`); ambient conversations are generated from the pair's personalities + bond stage (just met → close), shown on each open and surfaced on the profile's "Relationships" card.
- Polish: approximate Vedic astrology (`getVedic` in `lib/zodiac.js`, surfaced on the reveal + system prompt); a "Call by name" toggle and a push-frequency selector (daily/few/off, honored by the cron via the synced session) in Settings; optional natural (ElevenLabs) voices via the backend `/tts` proxy (`VITE_NATURAL_VOICE`), with browser-TTS fallback. Per-companion voice customization on the profile (`lib/voice.js`): a curated natural-voice preset list when the backend is on, or device voice + tone (warm/bright/deep/soft) in browser mode, each with a live Preview; the chosen voice persists on the companion and is honored by `speakAs`.
- UX pass: accessibility (aria-labels on controls, `role="switch"` toggles, `:focus-visible`, `prefers-reduced-motion`, contrast bump); chat quality-of-life (message timestamps + day separators, copy-with-attribution, scroll-to-bottom, multi-line textarea input, in-app delete-confirm modal); resumable + skippable onboarding (draft persisted to `localStorage`); resilience (offline banner via `navigator.onLine`, and group replies fetched concurrently).

### Needs Building (web)
- See `docs/MASTER_ROADMAP.md` for the full plan
- Real payment integration (replace `lib/purchase.js`) — on hold
- Store packaging (native wrapper for Google Play); set `window.__OTHER_NATIVE__` in that build so mature content stays web-only
- Provisioning (needs the owner's Cloudflare account): run `server/deploy.sh` to create D1, apply the schema, set secrets (AUTH_SECRET, ANTHROPIC_API_KEY, VAPID_PRIVATE), and deploy. Rate limiting on `/ai` + auth is built in (`rate_limits` table, `AI_RATE_LIMIT`/`AUTH_RATE_LIMIT` vars).

## Feature Tracker

`docs/feature-tracker.csv` is the canonical, up-to-date feature list (Category,
Feature, Description, Status, Priority, Notes) — it supersedes the stale
`OTHER_App_Specs.xlsx`. Update it whenever a feature is added or its status
changes, and re-import it into the owner's Google Sheet (File → Import →
Replace). Use the directive's statuses
(Not started, In progress, Implemented, Testing, Verified, Blocked, Deferred).
Older rows say Built / Partial / Future; Built means coded, not verified.

## Business Entity

Extratac LLC (Douglasville, GA). Privacy Officer: Krristen Jones.
