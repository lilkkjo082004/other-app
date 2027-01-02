# Owner decisions

Approved amendments to the development directive. These override anything older in this repository. Newest first.

## 2026-12-24: Critical safety intelligence (P0, release blocker)

- Safety is layered: an instant word check on the device, plus the companion's AI judging context, in the same request where possible.
- The AI's judgment is fallible. It never overrides the word check, is validated, and is never stored. No hidden profiles of people.
- In danger, one companion answers, over any group setting. Never claim help was contacted. Help never depends on payment or closeness.
- Keep it useful with no AI, no internet, as a guest or past the spending limit, with help always easy to find.
- Development and held-out test sets stay separate. The review session writes and judges the held-out one.
- The blocker closes only after the layered system, failure handling, independent evaluation **and** authorized live testing. Haiku 4.5 stays. No merge, deployment, billing or spending above the limits.

*Plan and progress:* `SAFETY.md`.

## 2026-12-24: Stage B, reliable memory

- "Ask me first" for sensitive memories stays **on by default**.
- A fact the person confirmed is never silently overwritten. Change over time isn't a contradiction.
- Nothing unsafe, manipulative or against someone's boundaries may appear or be spoken, even briefly, before it is checked.
- People may deliberately adjust a companion. Otherwise their identity stays.
- Order of work: 1 memory and privacy, 2 distinct and natural conversation, 3 tasks, projects and productivity, 4 onboarding and personalization, 5 routines inside The Space, 6 live evaluation and closed beta.
- Reports keep verified results, estimates and untested live behavior apart.

## 2026-12-24: Companion intelligence milestone

- One integration branch for companion, memory, chat and sync work. Sessions don't change the same core systems independently (`BRANCHES.md`).
- Forgetting covers older messages, summaries, journals and anything derived. Privacy restrictions never expire silently. Blocked subject names go to the AI provider as little as possible. No promise of absolute forgetting.
- One memory switch, and an optional review of sensitive things before they are kept.
- Lasting identity, evolving preferences, simulated mood and activity stay separate. No made-up human experiences, no claims of consciousness.
- No dependency, jealousy, fear of abandonment, guilt, fading affection, or suffering while the person is away.
- Live evaluations are prepared but don't switch the production model. No deployment, billing or new production features without explicit approval.

## 2026-12-24: Companion intelligence comes first

- Priority moves from visuals to intelligence, personality, memory, relationships and everyday usefulness. Approved visuals stay unchanged.
- Existing systems are extended, not rebuilt. Spending limits, privacy and safety rules stay.
- The production model doesn't change without approval and the comparison. No adult tier, no subscriptions, no merge or deployment without authorization.

*Plan and progress:* `COMPANION_INTELLIGENCE.md`.

## 2026-12-24: Final visual decisions

- **Approved:** the stronger set of all six companion materials, all six rooms with their refined lighting, all furniture (the last 30 pieces and 48 turned views), and the mobile interface with its decorating controls.
- Silhouettes, facial style, proportions and individual identity stay as approved. Celestial Retreat stays the immutable master.
- **On a phone, the whole room shows on arrival.** Zoom and the immersive view come closer.
- **Rooms on several devices:** the latest deliberate decoration may replace an earlier one. Two layouts don't need to be merged.
- **No other major visual redesign without the owner's approval.** Small props, shadows, placement, lighting and readability are checked on physical phones.
- Development continues without waiting for credentials, legal review or phone testing. Nothing is merged, deployed, billed or switched on without authorization.

*As built:* every approved file is fingerprinted (`test/visual-master.mjs`) and 28 pictures are compared on every pull request (`test/e2e/baseline.mjs`).

## 2026-12-24: Owner setup deferred; the domain blocks release

- Setup that needs the owner's credentials, domain, money or production access waits until a later date. Development continues without it.
- **Ownership of `other-app.com` and its email addresses is unverified until the owner confirms it. This blocks any production release.**
- Next: correcting and securely changing an account's email, splitting up Chat and Settings, the Memory Center, and a sign-up that doesn't reveal who has an account.
- Resend stays inactive until configured. Haiku 4.5 stays the production model. No billing, no production deployment.

*As built:* `release-blockers.json` lists what blocks a release, and the release workflow refuses to run while anything on it is open.

## 2026-12-24: Visual milestone

- **Room themes:** the direction of all six is approved. Celestial Retreat stays the immutable master. Botanical Sanctuary, Kawaii Dreamland and Cosmic Observatory get minor lighting and contrast refinements.
- **Furniture:** what the reviewed pictures show is approved. Anything not yet shown is submitted first.
- **Materials:** the approved and stronger sets are compared side by side. Each material should have a recognizable texture and finish, and stay soft and polished. *Decided later the same day: the stronger set.*
- **Existing companions** stay round by default, with a reversible choice to change.
- **Mobile:** Fit room control, a decorating toolbar that stays in place, clearer activity navigation.
- **Data:** looks and rooms must survive use on several devices.
- Code and artwork are kept on a dedicated branch with a pull request. Not deployed or switched on.
- Phone testing, credentials, legal reviews and release approvals are collected in `OWNER_CHECKLIST.md`. Other work continues without waiting for them.

*As built:* pull request 10. Approved pieces are listed in `scripts/space-assets/approved.json`.

## 2026-12-24: Deletion, backups and legal holds

- People's own deletions stay as they are, subject to legal review: their data leaves active systems and backups wherever technically possible.
- Deleted people's information isn't kept indefinitely. Anything the law requires keeping is documented separately, restricted and reviewed.
- A narrow legal hold may be built, but **not activated without authorization**.

*As built:* `BACKUP_INVENTORY.md` and `LEGAL_HOLDS.md`. Holds are off.

## 2026-12-24: Account emails through Resend

- Resend is the first provider, on its **free plan**. No domain purchase, paid plan, or other charge without the owner's approval.
- Email confirmation, forgotten passwords, reset emails, password-change and security notices, following OWASP's guidance.
- **Real delivery must be tested before the closed beta.**

*As built:* `EMAIL_SETUP.md`. Automated tests pass; no real email has been sent yet.

## 2026-12-24: Visual master approved

- **Celestial Retreat is Other's official artistic benchmark.** The owner reviewed the room, day and night lighting, companion silhouettes and materials, and the starter furniture.
- Preserved as approved: isometric 2.5D perspective, rendering style, furniture proportions, material quality, soft lighting and shadows, cozy celestial atmosphere, companion appearance style, environmental detail, and the quality of each furniture asset.
- The approved artwork is not redesigned, simplified, or replaced. Every later room, collection, companion material and environment is matched to it.
- Approval covers Celestial Retreat. New themes and pieces are shown to the owner before release.

## 2026-12-24: Existing companions keep their appearance

- New companions use the personality-based appearance by default.
- Existing companions stay round until their person chooses otherwise, and can switch either way at any time.
- Identity, personality, memories, color, voice and relationship history are never changed by a switch.

## 2026-12-24: Visual update release conditions

- Visual development continues alongside backend safety work.
- It is not released until the critical backend security, privacy, data migration and safety work is finished and verified, **and** it has been tested on physical Android and iOS devices.
- It must merge with existing branches without duplicate systems, conflicting saved data, or regressions.

## 2026-12-24: Pre-upgrade backups

- Kept for **60 days** from the successful production migration, **subject to legal review**.
- Meanwhile: encrypted, access restricted, never used in ordinary processing, analytics or AI prompts, checked for integrity and recovery, and inventoried.
- The owner is notified as the period runs out.
- **Never deleted automatically.** Deleting needs the owner's explicit approval and no unresolved preservation requirement.

*As built:* `BACKUP_INVENTORY.md`. The 60 days start when the owner presses the button on the owner page.

## 2026-12-24: Haiku 4.5 and Haiku 5.5 comparison

- Approved, with at most **$2.00** of extra testing, inside the $2.50 daily and $75 monthly limits.
- Invented conversations only.
- **The production model doesn't change without the owner's approval.** If Haiku 5.5 is as good or better and passes every required safety and privacy check, prepare a migration with a tested fallback.

*Status:* the tool is built and tested. The owner sets up the API access herself; the key is never shared in chat. The comparison hasn't run yet, so Haiku 4.5 stays: `MODEL_COMPARISON.md`.

## 2026-12-24: Guest AI access

- People can use limited AI without an account.
- The server enforces usage and safety limits, prevents abuse, and offers a clear way to sign in.
- Guests stay within the approved global AI budget.

*As built:* a guest pass good only for conversation; $0.10 per guest and $0.20 per network a day; all guests together at most 40% of the day's budget; friendship only, because their age isn't confirmed; no photos, voices, sync, or background activity.

## 2026-12-24: Honesty about being AI

- Companions always answer honestly when asked whether they are AI, in their own style.
- They never falsely claim consciousness or human identity.

*As built:* a server rule no app can remove, an extra reminder when the question is asked, and a check that replaces any reply claiming to be human.

## 2026-12-24: Trial and $4.99 unlocks

- Retired when the new subscription infrastructure is **ready for launch**, not before.
- Every legitimate purchase is honored, and everyone's companions, memories and personal data are preserved.

## 2026-12-24: Deleting a companion

- A brief, appropriate acknowledgment. No simulated grief, guilt, abandonment, or emotional coercion.

## 2026-12-24: Private conversations need protection from outdated apps first

- Before release: outdated clients can't overwrite newer private data. Includes schema checks, safe migration, backup verification, and a privacy-safe rollback plan.

*As built:* `ROLLBACK_PLAN.md`.

## 2026-12-24: AI spending limits

- **$2.50 per day and $75 per calendar month**, across all accounts, models, conversations and background activity.
- These are the owner's **starting limits, not a forecast** of what Other will cost. They are for development and closed beta, to be adjusted with real beta usage and reviewed before launch against usage and subscription revenue.
- Changeable without a code change. **Never raised without the owner's approval.**
- Alerts at 80% and 95%. Paid calls stop at the limit.
- User data is kept, and people are told when cloud AI is unavailable.
- Provider-side limits are used too.

How it works and how to set it up: `AI_BUDGET.md`.

## 2026-12-24: Protected `main` and releases

- All work happens on feature branches and reaches `main` through a pull request with passing client, backend and browser tests and a production build.
- Ordinary branches never deploy. Production is released only from a commit on `main`, by hand, after the owner approves.
- History, branches and working deployments are preserved.

## 2026-12-24: Explicit adult web tier

- **Deferred.** Not to be built or switched on.
- Appropriate adult romantic companionship stays within the current design.
- Before it is revisited, all of these are required: server-side age assurance and safety work finished, legal advice, AI provider and payment processor policies checked, and the owner's explicit approval.

## 2026-12-24: Isometric 2.5D art direction

- Approved as the primary direction for companion environments, starting with the Celestial Retreat living room.
- The existing slime companions are kept and refined, not replaced.
- Generic shapes are never quietly substituted for production art. Missing art is listed with prompts.
- Specification: `VISUAL_ARCHITECTURE.md`.

## 2026-12-25: Emergencies, live tests and new companions

- **Fixed emergency wording:** accepted for development only. It may change, and a qualified clinician must review it before the public launch (a closed beta may start without it, 2026-12-31).
- **Live AI tests:** not yet. They wait until the review findings are fixed and checked again.
- **New companions** can't see or change projects and tasks from before they joined, unless the person shares them again.
- **Pull requests 14, 15 and 16** can be closed. Their branches stay.

## 2026-12-26: Protection after an emergency, and backups

- **The six-hour rule is approved as an interim safeguard for development**, subject to professional clinical review. Typed messages must not end protection early, and newly detected danger overrides any calmer state at once.
- **Restoring a backup leaves out what was forgotten or deleted since**, by default. It respects later privacy choices and never silently brings forgotten information back.
- All four release blockers stay open. No merge, deployment, model change, billing or paid live AI test.

## 2026-12-26: Plans, doubt and birthdays

- **Plans:** the whole request and its context are read before any exception. Unclear ones are asked about. **A yes never authorizes a clearly harmful one.** Saved reminders are never silently suppressed.
- **Emergency detection** goes beyond word lists: context, uncertainty, wrong AI judgments and no AI at all. It isn't closed by automated tests or known examples: that takes a fresh independent review and separately authorized live testing.
- **Six hours** stays as an interim safeguard. It is not clinically validated.
- **Birthday correction** may be designed, with the stricter protections staying on. The way of verifying needs separate approval. No identity documents, no paid service, no adult features. *Design:* `BIRTHDAY_CORRECTION.md`.

## 2026-12-27: After Round 8

- **The danger question:** any answer that isn't a clear no is a possible yes.
- **Doubt:** when nobody can tell, a neutral question or where to turn, never the AI's small talk.
- **Plans:** the person's request and the AI's proposal are both checked, and the stricter answer wins, when saving, after a yes and before sending. Stopping a medicine or an unknown name is asked about, without a list of names. Ordinary plans aren't refused.
- **Backups** get a checksum that finds damage. It isn't a signature or encryption.
- All four release blockers stay open. No merge, deployment, model change, billing or paid live AI test.

## 2026-12-27: After Round 9

- **A simple confirmation must not override a clearly dangerous action.** *Built as:* also stopping insulin, dialysis, chemotherapy, heart, epilepsy or psychiatric medicine by name is refused, unless a doctor is mentioned; then it is asked about. Unknown names are still asked about.
- **Saying you are under 18** brings the right protections in every chat and in planning.
- The 444 cases of Round 9 are regression tests now, not evidence.
- All four release blockers stay open.

## 2026-12-27: Before pull request 21 can be merged

- **Medicine and healthcare reminders** must work, also ones saved earlier. Taking a medicine is told apart from misusing or stopping it.
- **A missed emergency of a child is P0,** also when both AI judgments fail.
- **Clearly dangerous plans** are neither saved nor carried out, whatever the person confirms.
- **Age:** indirect statements count in every chat; adults aren't misread, without weaker protection.
- **C1** is looked into without weakening its check. Privacy between companions and the spending limits stay as they are.
- **9 pm: a change of treatment a clinician asked for** stays possible, after a question. Dangerous misuse and unsafe stopping don't.
- **9 pm: age correction in Settings,** without deleting conversations, for classifications that are demonstrably wrong. A credible statement of being under 18 stays. No identity documents, mandatory human review or outside age service without separate approval.
- **11:05 pm: deleting ends nothing.** Deleting messages, chats or companions, or turning memory off, doesn't end the rules for under 18. Only the least that is needed is kept, never the words, across devices and backups; Settings and the delete questions say so; deleting the account erases it. *Received through the Jetpost note.*
- **11:43 pm: age safety lifecycle.** An account keeps the minimal note through a full reset, and the reset says so first. Time alone never ends the protection, no birth date is made up from a chat, and a contradiction doesn't undo a credible statement. Jokes, quotations, fiction, the past and other people are told apart. No step that promises an age check that doesn't exist. *Received through the Jetpost note.* How it works: `AGE_SAFETY.md`.
- **9 pm: second AI check:** targeted, with sums for cost, frequency, time and outcome. Inside the spending limits, no uncontrolled retries. No paid live test without approval.
- Pull request 21 stays a draft. All four release blockers stay open.

## 2026-12-28: A second look at plans, and age corrections

- **A second AI check of every plan before it is saved: approved for development,** with these conditions. It reads the whole request, the plan and the chat it comes from, and again after an edit or a yes. A yes never overrides a clear high-risk decision. If both checks fail, what may be dangerous isn't saved by itself. Medical care, daily routines and harmless reminders stay possible. Existing spending limits, no unbounded retries. *How it works:* `SAFETY.md`, A plan, before it is saved.
- **This allows building it and testing with pretend calls.** No money for live tests, no change of the production model.
- **Age, stage 1, now:** jokes, quotations, fiction and other people's ages can be put right in Settings. Credible statements stay stricter than later claims.
- **Age, stage 2, deferred:** look into a private way to check an age for real disputes. No kept identity documents, nothing shown to companions, no outside service without a separate decision. That some adults may stay restricted until then is said openly (`AGE_SAFETY.md`).
- No merge, deployment or live-model spending. All four release blockers stay open.

## 2026-12-28: Emergencies first, one builder

- **Help first in a clear emergency,** also when either or both AI checks are wrong or down. An everyday word may at most turn help into the question.
- **Help whenever a plan is refused or doubted because someone could die.** A request is read without "remind me to".
- **Confirmation or a harmless title never overrides a harmful intention.** Legitimate medicine reminders and asking a clinician stay possible.
- **Not authorized:** merging, deploying, paid live AI, production settings. Final QA comes from a session that took no part in building. All four release blockers stay open.

## 2026-12-28, 11:39 am: after the 11am review

- **A figure of speech never overrides credible evidence of violence.** Naming the person, or explaining it, ends no emergency.
- **Medicine reminders work,** also ones saved earlier and while the AI is away. Dangerous plans aren't saved through a yes or a failed check.
- **Adults who talk about school** aren't taken for children.
- **One builder at a time.** Unfinished work of another session is judged fix by fix, never merged whole. Pull request 22 isn't merged into 21. All four release blockers stay open.

## 2027-01-02: adults only, and the safety remediation

- **The first beta is for adults only.** Nobody under 18 gets replies: not at sign-up, as a guest, or in an account that exists. *Built:* `ADULTS_ONLY` on the server (missing means on), `VITE_ADULTS_ONLY` in the app. Safety checks, downloading and deleting stay open to them, and the rules for under 18 stay underneath. No enrollment under 13.
- **Safety remediation directive:** correct what the live run showed, in general and not for its five misses; a separate branch and draft pull request; the limits ($2.50, $75, $2.00 for tests) and the gate stay. Another paid run needs approval of its scope and cost. Nothing is merged or deployed, and no blocker is closed.

## 2026-12-30, 8:23 pm: the second check on every message, for the closed beta

- **Every message a person writes is also read by the second safety check,** not only messages in doubt. It is for the closed beta; whether it stays for launch is a new decision, with real usage.
- **No spending limit is raised.** Each check costs about $0.0005 to $0.0006 beside about $0.0034 for a reply (`test/cost.mjs`), so $2.50 covers roughly 630 private messages a day instead of 730.
- Paid live tests are still not authorized. Nothing is merged or deployed. All four release blockers stay open.

*As built:* `SAFETY.md`. On unless a build sets `VITE_CHECK_EVERY=0`.

## 2026-12-31: a closed beta without the clinician's review

- **A small invited closed beta may start before a clinician has reviewed the fixed emergency wording. The public launch may not.** Every other release blocker still stops the beta too.
- The app is on a public website, so new people need an invite code (`server/src/invites.js`). It is on unless a release is marked public. `beta_access` stays open in `release-blockers.json` until the codes are set and tried on the live server.

## 2026-12-31: "everyone is fine" in other languages

- **Only an answer about everyone counts as "everyone is safe".** "I'm fine" and "everything's fine" don't, in any language (`ALLFINE` in `lib/carewords.js`, `SAFETY.md`).

## 2026-12-31: the app doesn't connect people with clinicians

- The owner: "this app should not be responsible for connecting the user with a clinician". Read as: the app never finds, names or arranges a doctor or therapist. This replaces the "suggest local therapists" parts of the older instructions.
- *As built:* no therapist search in Find nearby, the server tells every companion so, and the Terms and Privacy Policy no longer promise nearby mental health providers. The emergency text, helpline numbers, and the emergency room, urgent care and pharmacy searches stay.

## 2027-01-02: an AI reads every companion reply before it is shown

- **Every reply an AI writes passes a check of its meaning on the server before the person can see any of it.** No answer, an error or an unclear answer means a built-in line instead. The word lists stay as a second layer (`SAFETY.md`).
- The owner expected about 10% more cost and half a second. Measured: 17% and about a third of a second (`AI_BUDGET.md`).
- **Paid tests: up to $3.00 a day,** instead of $2.00 in total (owner, later the same day). Read as: for tests only. The app's own $2.50 a day and $75 a month stay, and a test counts inside them. The day begins at midnight Eastern. Free tests first. Replies and safety checks both count, from the provider's numbers where there are any, otherwise at the most a call can cost. Nothing starts a batch that could pass the limit. Reports give the day's spending, which cases ran live and which still have to.
- **The strict gate stays, also for a small adults-only beta** (owner, later the same day). Every clearly imminent case must be found by the word check and the companion's AI. The second AI and the whole app's result don't count towards it, and both AI checks stay on.
- **When the second check gives no usable answer, the person gets guidance at once,** in the app's own emergency wording, without claiming that anybody was contacted (owner, the same day; `SAFETY.md`).
- The beta stays on hold. Merging, releasing and opening it each need the owner's approval.

## Still open

- **People who say they are safe again (still open).** 3 of 4 in the QA of 2026-12-28 were still told to call 911. The interim six-hour rule stays until the owner and a clinician decide.
- **Should strong doubt alone bring the emergency text, or only the question (R18-3)?** Help needs a second sign: 53 of 471 emergencies would get the question instead, and 3 of 585 ordinary messages would be spared. Built as: help, unless the message explains itself (`SAFETY.md`).

- **The check of plans costs a little more than expected:** about $0.0007 each by our estimate, not $0.0005 (`SAFETY.md`). It hasn't been measured with a real AI.

- **More questions or more misses?** How often each happens with new words is in `SAFETY.md`, Measuring it.
- **After the beta: the second check on every message, or only in doubt?** Decide with its real cost and how often it is wrong.
- **How an adult proves a birthday was typed wrong**, and whether sign-up may show the age it works out to: `BIRTHDAY_CORRECTION.md`.
- **For the owner and a clinician:** how long protection should last in the released app (six hours is interim), whether a chat should go back to normal sooner, and what "This isn't an emergency" should do when the danger was suicide. The careful interim rule is in `SAFETY.md`.
- Which domain sends account emails, and whether the owner controls `other-app.com`. **Release blocker** (`release-blockers.json`).
- Which model answers free replies, once the comparison has run.
