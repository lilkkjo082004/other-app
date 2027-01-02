# Memory Center

Menu > Memories, For you > Memories, or from a companion's profile. Rules are in `src/lib/memoryrules.js` (what may be learned, kept and used), `src/lib/subjects.js` (what counts as sensitive) and `src/lib/memorycenter.js` (what the person can do). The screen is `src/screens/MemoryCenter.jsx`.

## How a chat makes memories

| | Read by | When | Cost |
|---|---|---|---|
| Plain statements about themselves ("I love ramen", "I moved to Leeds") | Rules on the device (`src/lib/learnlocal.js`) | After each reply, for everyone, guests too | None: no AI, no request |
| The rest, and how someone is | The AI (`extractMemories`) | After six new messages, with an account only | As before |

Both go through `learn()`: changes and contradictions, then what has to be asked about, then what each companion may hold. Who was there knows it: in private one companion, in the group those awake.

**The rules on the device miss rather than guess.** A whole part of a sentence must fit a known form, first person and present. Nothing comes from questions, "I think", wishes, jokes, role-play (also a few messages later, until it is over), quotes, things to translate, things for today only, or what is said about somebody else. English only. While the danger question is open nothing is read.

| Said | What happens |
|---|---|
| "I no longer like ramen", "I moved to Leeds" | Changed: the old one is the past |
| "I live in Leeds, not Oslo", "no, my favorite color is green", "sorry, I meant Biscuit, not Basket" | Corrected: companions never see the old one |
| "My interview got moved to Monday" | The day changes |
| Any of these about something the person confirmed | A question, as always |

**Never written down** (`src/lib/grimnote.js`, through `tooClose()`): a note that reads like someone harming themselves, such as wanting to starve, enjoying pain or not eating at all, whether the device or the AI found it. Nothing else in that message is noted either when the device reads it. It looks at what the note is about, so "blood oranges" is kept. It isn't detection and brings no help: that is the safety checks' work. Hate for a group of people isn't noted by the device, and hard drugs are asked about first.

**Guests:** memories are kept on the device and uploaded to no account. The page says so. The ones that fit go along with a message, so that a companion can answer.

## What people can do

| Action | Effect |
|---|---|
| Search and filter | By words, companion, shared, and kind |
| That's right | Marks it as confirmed. Never pushed out by newer memories, and no longer treated as a guess |
| Correct it | Changes every companion's copy, as "it was wrong" or "it changed since". The old version can't be learned again |
| Which is right? | Something new that doesn't fit waits for an answer: it changed, the old one was wrong, keep the old one, or both are true |
| Earlier versions | Each memory shows what it said before, when and why it changed. They can be removed |
| Where it came from | The date and words of the message, while that message exists |
| Your copy | Download only the memories, to read or as data |
| Who knows | Everyone, or only chosen companions, and then only in private chats with them |
| Memory on or off | One switch for everything. Off: nothing is learned and nothing remembered is used, including journals, shared history and jokes. Nothing is deleted. What is said while it is off is never learned later |
| Forget | Every companion forgets it, plus anything worded nearly the same. What companions wrote about it (journal entries, changed views, shared history, jokes) is deleted |
| Never remember | A person or subject nothing is kept about. "My health" and ten similar broad subjects also cover common words for them |
| Should companions remember this? | Health, money, faith and similar wait for a yes or no. Until then nobody knows it, and it isn't uploaded. On by default; can be turned off |
| Learn from | On or off for each chat |
| "don't remember", under a message | Nothing is learned from it, and what already was is found and forgotten |
| Add | Something they write themselves |

## What is kept where

| | What | How long |
|---|---|---|
| **While talking** | The message and recent ones go to the AI provider so it can answer. Includes sensitive things people type | The provider's retention terms |
| **Chat history** | Messages, on the person's devices and in their synced copy | Until deleted |
| **Memories** | Short notes on this page. Sensitive ones only after a yes, unless asking is turned off | Until forgotten |

## When something new doesn't fit

Decided on the device, by rules (`src/lib/memorychange.js`).

| Case | Example | What happens |
|---|---|---|
| **Changed** | "Works nights", then "I work mornings now" | Taken over. The old version is kept as the past, and companions may mention it |
| **Goal reached** | "Training for a marathon", then "Finished the marathon" | The goal is marked done |
| **Two devices** | Confirmed on the phone, changed automatically on a laptop that hadn't synced | The confirmed one stays. The change becomes a question on the device that picked it up. Answering it anywhere settles it |
| **Contradiction** | "Lives in Oslo", then "Lives in Leeds" | A question. Nothing changes until it is answered. Said plainly a second time, an unconfirmed fact gives way |
| **Confirmed by the person** | Any of these | Always a question. Never overwritten |
| **Sensitive** | A change about health, money and similar | Always a question, while asking is on |
| **May be out of date** | A job or home heard over 300 days ago | Marked, and companions don't state it as current |
| **Both can be true** | A brother and a sister | Kept side by side |

A companion may ask about a contradiction itself, once, when it is the subject anyway. A change told in private stays with that companion. A correction ("it was wrong") is never shown to companions; it is kept only for the person.

**Things done together**, such as focus sessions, voice calls and gifts, are counted by the app when they happen. Only the companion who was there knows.

**Choosing what fits.** Companions get memories that share words, names or a subject with what is being talked about now (`relevant()` in `memory.js`), which starts again when the subject changes. Unrelated ones aren't sent. Also given: how someone is, what is coming up or just was, and, when there is nothing to go by yet, a few of the latest. Asked "what do you remember about me?", all that may be used. Sensitive ones wait until they are the subject. Allergies always count.

## Forgetting is not deleting

| | Forget a memory | Delete a message |
|---|---|---|
| The message in the chat | Stays, marked "forgotten" | Gone from the chat and the synced copy |
| Do companions still see that message? | No | No |
| What companions know | Gone | Stays until forgotten |

Forgetting shows the messages that still mention it, so each can be deleted too.

## How a forgotten memory stays forgotten

**One gate.** Everything old that a companion is told passes `visibleMessages()` or `visibleText()`, and everything learned or written from chats starts from `learnable()`. All in `memoryrules.js`, applied in `context.js`.

| Way back in | What stops it |
|---|---|
| Recent messages, older messages found by subject, "you last talked about" | Left out if from before it was forgotten |
| Journals, changed views, growth notes, shared history, jokes, what others have on their minds | Left out, and deleted |
| New journals, jokes and letters | Written only from what may still be learned |
| The AI proposing it again, one companion telling another | Checked against a fingerprint of its main words |
| Another device, or an older copy | Rules from both sides are kept when devices combine |
| Notifications | Follow the same rules |

What the person says again afterwards is a new message, and companions see it. What they write, confirm or correct wins over an older rule.

**Nothing expires.** Rules had limits of 400 and 60, and removed items of 3,000, after which the oldest were dropped silently. There are no limits now. After 1,500 removed items, older ones are kept in a short form that still matches. If a session ever becomes too large to sync, syncing stops and says so. No rule is dropped to make room.

**The AI provider isn't told the names of blocked subjects.** Messages about them, and the replies to those, are left out on the device before anything is sent to be learned from.

## What a memory records

Id, text, kind, date (events), the chat it came from, who knows it, whether it may come up in the group, when it was learned and last changed, whether it was said or guessed, whether the person confirmed it, and who it was heard from.

## What companions get

Not the whole list. Up to 14 facts and 9 impressions, chosen by what the conversation is about, what is coming up, what is recent, and what matters most. Events long over are left out unless they come up. Private memories never reach a group prompt (`conversations.js`).

## Never kept

Card, account and ID numbers, and passwords. Not even when typed into the Memory Center.

## Limits to be honest about

- **Names of places.** Forgetting "Works at Tamsworth Bakery" also covers "Tamsworth is hiring", but not every bakery. This holds for where the person works, studies, lives or goes. Someone else's town stays free: "Sister Priya moved to Oslo" doesn't hide Oslo. Things forgotten before 2026-12-28 don't have this; forgetting them again adds it.
- **Entirely different words can slip through.** "Sister Priya moved to Oslo" catches "Priya lives in Oslo" and "their sister has moved to Oslo", but not "her sibling emigrated to Norway". "Never remember" with the name is stronger.
- **Contradictions are recognized for common facts**: home, job, hours, relationship, age, study, birthday, likes, numbers, and names of pets. Others are kept side by side.
- A memory keeps its latest 20 earlier versions.
- The source is the message that shares the most words. If none clearly does, no source is shown.
- **It can also catch too much.** A message that shares half the main words is withheld with it. A name alone counts only when the memory was about the name ("has a dog named Pickle"), so forgetting one thing about Linda doesn't hide Linda. A correction rules out only the old statement.
- **Blocked subjects still reach the AI while you talk about them.** The message you send, and recent ones in that chat, are part of the conversation. They aren't learned from.
- Sensitive things and broad subjects are recognized by common English words. Some will be missed, and some ordinary things will be asked about.
- Letters and gifts already given are the person's and stay. They aren't used in prompts.
- What was already sent to the AI provider can't be called back. It follows their retention terms.
- Someone holding the saved session could test guesses against a fingerprint. They can't read it. Blocked subjects are stored as written.
- "Anything else to respect", on a companion's profile, is an instruction and does go to the AI.
- Automated tests check what is sent. The live model hasn't been run.

**What they can't have** (`src/lib/limits.js`) goes along when it matters for the talk: being sober when it's about drinks, celiac disease or diabetes when it's about food, a fear of crowds or a wheelchair when it's about going out. Other sensitive things still wait until they are the subject. Who may know it is decided before, as always.

## Following the talk

Local rules in `turn.js` and `work.js`, no extra request. The first two don't apply while something serious may be open.

- **Being heard.** "I just need to vent" holds for what follows, until they ask for ideas, change the subject or three hours pass. In a hard moment without a wish, the companion may ask which they want.
- **A new subject** is followed, and the old one left alone.
- **"Move it to Friday"** with two things in play: the companion asks which, and the app moves nothing (`unclearWhich()`).
- **What was said last in the chat** counts over what is remembered.

## Notes of long chats

Short notes of older parts of a chat, listed under Memories. The rules they follow are in `PLAN_AND_ABILITIES.md`.

## Rules added on 2026-12-25

- **Changing who may know something isn't approving it.** A note about danger that the app picked up is used only if the person confirms it.
- **An automatic change keeps the audience the person chose**, and merging never opens it up (`test/merge-random.mjs`, three devices in random order).
- **A correction made after a forget on another device** isn't lost and doesn't bring anything back: the person is asked once whether to keep their own later words.
- **What companions write** (journals, letters, gifts, shared history, jokes, tasks and notes they made) is held to the same rules when written, used and synced: `fineToKeep()` and `mayUseWriting()`. Existing ones about danger are removed. What the person wrote is never touched.

## What forgetting covers in earlier messages

Owner, 2026-12-29: an earlier message is left out of what the AI is sent only if it **clearly names** the forgotten person, pet or place. A related subject or a shared word isn't enough. After "Lives in Reading", "I live in Reading" is left out and "Reading a book tonight" stays. `src/lib/naming.js` decides it from the sentence: most names count however they are typed; a name that is also an everyday word needs a sign that it is meant as a name. Rules from before this version are read the same way. What is on screen never changes.

- **Same rule in every request:** reply, safety check, plan check, and the check after a yes, private and group (`test/round22.mjs`).
- **One fact about somebody doesn't hide them.** Forgetting "Plays tennis with Linda" keeps "Linda called". Forgetting who somebody is ("Cousin Joaquín") hides messages that name him.
- What companions wrote themselves (journals, jokes) is held to the stricter side: a capital letter is enough.
- For ten minutes after something is forgotten or limited, a companion's sentence that names it is left out, and never sent again (`slips()`), unless the person said that word again.

### Names that are also everyday words (F3, 2026-12-31)

"Picked up grace from nursery" and "target cut my hours" still went to the AI after Grace and Target were forgotten. English puts "a" or "the" before things one can count, so a word such as *rocket*, *pickle* or *target* that stands alone is now taken for the name, also typed small, unless the sentence clearly means the thing ("the rocket launch", "on target", "biscuit crumbs"). Words that also stand alone in ordinary sentences (*hope*, *will*, *reading*, *summer*) need something done to or by somebody ("dropped off will", "hope lost her first tooth"). Rules made earlier are read the new way too: `lib/naming.js`.

| Lists by the builder (`test/cases/round30/`), **first run** | Before | Then |
|---|---|---|
| c: 23 messages that name the forgotten one, kept out | 13 | 20 |
| c: 25 that only use the word, still sent | 23 | 17 |
| d: 19 that name them, kept out | 11 | 16 |
| d: 15 that only use the word, still sent | 14 | 11 |

The misses were fixed afterwards, so the lists are used up. **Expect both mistakes in new words:** some messages that name somebody will still be sent, and some ordinary ones left out of what the AI is told. Nothing changes on screen. Only English was looked at.

**Again, 2027-01-01 (daily review, F3).** Sentences of other kinds still got through ("hope goes to my school"). Two changes in `naming.js`: more signs that somebody is meant, and a rule whose name isn't a place where the person lives, works or goes is now known to be **somebody's** name. Such a name stays out unless the sentence clearly means the thing ("hope you win", "summer clothes"). It works for rules made earlier, and nothing new is saved.

| Two lists by the builder, **first run** | Before | Then |
|---|---|---|
| 45 messages that name the forgotten one, still sent | 17 | 4 |
| 55 that only use the word, left out by mistake | 2 | 21 |

Most mistakes were fixed afterwards, so these lists are used up too. **The cost:** someone who forgot a person called Hope will see a companion miss some ordinary messages with the word "hope". Nobody else is affected. Tests: `test/round33.mjs`.

## A change made on another device

Before a companion is told anything, the app asks the account whether something changed there, for at most 1.5 seconds and never while someone may be in danger (`fresh()` in `sync.js`, `freshen()` in `Chat.jsx`). On a slower connection the change counts from the next message on.
