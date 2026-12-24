# Memory Center

Menu > Memories, For you > Memories, or from a companion's profile. Rules are in `src/lib/memoryrules.js` (what may be learned and kept) and `src/lib/memorycenter.js` (what the person can do). The screen is `src/screens/MemoryCenter.jsx`.

## What people can do

| Action | Effect |
|---|---|
| Search and filter | By words, companion, shared, and kind |
| That's right | Marks it as confirmed. Never pushed out by newer memories, and no longer treated as a guess |
| Correct it | Changes every companion's copy. The old version can't be learned again |
| Who knows | Everyone, or only chosen companions, and then only in private chats with them |
| Forget | Every companion forgets it, plus anything worded nearly the same |
| Never remember | A person or subject nothing is kept about |
| Learn from | On or off for each chat |
| "don't remember", under a message | Nothing is learned from it, and what already was is found and forgotten |
| Add | Something they write themselves |

## How a forgotten memory stays forgotten

1. **Old chats aren't read again.** Forgetting or correcting anything moves a marker, and learning only reads what is said after it.
2. **A fingerprint blocks it.** The main words are scrambled and kept, never the words themselves. Anything the AI proposes, a companion passes on, or another device sends is compared with it.
3. **Subjects are filtered twice:** the AI is told to leave them out, and its answer is checked.
4. **Devices agree.** Rules from both sides are kept when two devices combine. Only the person can lift one.

What they write, confirm or correct always wins over an older rule.

## What a memory records

Id, text, kind, date (events), the chat it came from, who knows it, whether it may come up in the group, when it was learned and last changed, whether it was said or guessed, whether the person confirmed it, and who it was heard from.

## What companions get

Not the whole list. Up to 14 facts and 9 impressions, chosen by what the conversation is about, what is coming up, what is recent, and what matters most. Events long over are left out unless they come up. Private memories never reach a group prompt (`conversations.js`).

## Limits to be honest about

- **A very different wording can slip through** if the person brings it up again. "Never remember" is the stronger choice.
- The original messages stay until deleted, and a companion can still refer to recent ones.
- Companions' own journals, letters, and shared moments may mention something forgotten. They aren't changed.
- Someone holding the saved session could test guesses against a fingerprint. They can't read it.
- "Never remember" subjects are stored as written, and are sent to the AI provider with each learning request.
- The live model hasn't been tested with the new instructions. Automated tests use simulated replies.
