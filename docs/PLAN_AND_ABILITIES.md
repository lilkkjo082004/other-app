# Tasks, projects, notes of chats, and what companions may do

| Part | File |
|---|---|
| Tasks, projects, milestones, who knows what | `src/lib/work.js` |
| What companions may help with and bring up | `src/lib/abilities.js` |
| Notes of long chats | `src/lib/summaries.js` |
| The Plan tab, and the four tabs | `src/screens/Plan.jsx`, `src/components/TabBar.jsx` |

**Plan** holds tasks, projects and goals. It works without AI and syncs item by item, so two devices don't undo each other.

**Who knows.** A project or task is shared with everyone, some companions, or no one. If only some know, it comes up only in private with them. Something added in a private chat stays with that companion, even inside a shared project, until the person shares it.

**Someone new** doesn't get what "everyone" knew before they came. Those items keep the names of the companions who were there, until the person shares them.

**Sensitive things** a companion writes down for the person, such as a health appointment, are kept for the person only until they share them. Card numbers and passwords are never kept.

**What companions do is real.** They can add a task, set a reminder, move it to another day, tick something off, add a milestone or save a note, only when asked. The card on the message shows what actually changed, with Undo. If a reply says it did something and nothing changed, the message says so. If it isn't clear which task was meant, nothing changes; the same milestone in two projects needs the project named. The day and the reminder time always move together. Undo says so when something was changed since and is left as it is.

**The person decides.** Settings has a switch for each kind of help and each kind of message companions may start. Every such message has "Why this?" with a way to turn them off.

**Planning a day.** "Help me plan my day" or "where do I even start" gets at most three things, in order, from the real list only. A focus session can say what it is for, and asks at the end whether it is finished.

**Without AI** the plan still works in the chat: "remind me to…", "add … to my list", "I finished …", "what's on today?", "where are we with …?" and "plan my day" are plain rules (`src/lib/builtin.js`) that go through the same steps, switches and Undo.

A plan the check recognizes as harmful isn't made, by any route, and a yes doesn't change that. New wordings still get past it. One it finds unclear waits for a yes, on a card or in Plan and Habits. The person's own words are checked as well as the short title a companion gives it. One that mentions medicine is made, with help named beside it (`src/lib/actiongate.js`, `SAFETY.md`).

**Refused by what they would do** (`planscenes.js`): fire or fumes in a closed room, driving after something that makes drowsy, medicine in somebody else's food, a dangerous dose, days without food, a small child left alone, stopping vital medicine. A yes doesn't change that. Everyday plans with the same words in them aren't refused.

**The same words at two times are two reminders**, asked for together, one after the other, or through cards. Each card shows its time. The same words at the same time are added once.

**Closing Other while something is checked loses nothing.** It is shown at the top of Plan and Habits the next time, with "Add it" and "Leave it out". It is never added by itself.

**Read by a second AI before it is saved** (`planlook.js`), with the whole request, and again after a yes or an edit. If it can't answer, ordinary things are saved and what reads like harm waits. Details, limits and cost: `SAFETY.md`.

**Paused reminders.** Something saved earlier that would now be refused isn't dropped quietly. The person is told once, without its words. It stays on the list with the reason and where help is, and other words bring the reminder back.

**Milestones** a companion adds in a private chat stay with that companion until the person shares them.

**Goals** that are personal or about danger are never brought up by a companion, and stay out of the group.

**Notes of long chats.** Companions are sent the last 30 messages. Every 40 older ones become up to six short notes, used only in that chat (group notes also in private with someone who was there). They are not made with memory off, from a chat set not to be learned from, from "don't remember" messages, from guests, or from anything about danger. Deleting a message they came from, or forgetting what was in it, removes them. They can be read and removed under Memories. At most about $0.005 for every 40 messages.

Tests: `test/plans.mjs`, `test/work.mjs`, `test/benchmark.mjs`, and the browser tests.
