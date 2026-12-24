# Memory Center

Menu > Memories, For you > Memories, or from a companion's profile. Rules are in `src/lib/memoryrules.js` (what may be learned, kept and used), `src/lib/subjects.js` (what counts as sensitive) and `src/lib/memorycenter.js` (what the person can do). The screen is `src/screens/MemoryCenter.jsx`.

## What people can do

| Action | Effect |
|---|---|
| Search and filter | By words, companion, shared, and kind |
| That's right | Marks it as confirmed. Never pushed out by newer memories, and no longer treated as a guess |
| Correct it | Changes every companion's copy. The old version can't be learned again |
| Who knows | Everyone, or only chosen companions, and then only in private chats with them |
| Memory on or off | One switch for everything. Off: nothing is learned and nothing remembered is used, including journals, shared history and jokes. Nothing is deleted. What is said while it is off is never learned later |
| Forget | Every companion forgets it, plus anything worded nearly the same. What companions wrote about it (journal entries, changed views, shared history, jokes) is deleted |
| Never remember | A person or subject nothing is kept about. "My health" and ten similar broad subjects also cover common words for them |
| Should companions remember this? | Health, money, faith and similar wait for a yes or no. Until then nobody knows it, and it isn't uploaded. On by default; can be turned off |
| Learn from | On or off for each chat |
| "don't remember", under a message | Nothing is learned from it, and what already was is found and forgotten |
| Add | Something they write themselves |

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

- **Entirely different words can slip through.** "Sister Priya moved to Oslo" catches "Priya lives in Oslo" and "their sister has moved to Oslo", but not "her sibling emigrated to Norway". "Never remember" with the name is stronger.
- **It can also catch too much.** A message that shares the names or half the main words is withheld with it.
- **Blocked subjects still reach the AI while you talk about them.** The message you send, and recent ones in that chat, are part of the conversation. They aren't learned from.
- Sensitive things and broad subjects are recognized by common English words. Some will be missed, and some ordinary things will be asked about.
- Letters and gifts already given are the person's and stay. They aren't used in prompts.
- What was already sent to the AI provider can't be called back. It follows their retention terms.
- Someone holding the saved session could test guesses against a fingerprint. They can't read it. Blocked subjects are stored as written.
- "Anything else to respect", on a companion's profile, is an instruction and does go to the AI.
- Automated tests check what is sent. The live model hasn't been run.
