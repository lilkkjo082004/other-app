# Correcting a birthday that was typed wrong

**A design. Nothing here is built or switched on.** The way of verifying needs the owner's separate approval, after legal advice. Until then the stricter rules stay: a birthday under 18 keeps under-18 mode until the date it gives, whatever is typed later (`minorUntil` in `src/lib/choices.js`, `noteAge()` in `server/src/age.js`).

## The problem

An adult who types 2015 instead of 1995 is held in under-18 mode for years. The only way out today is erasing everything. But anything that lets a typed birthday loosen the rules also lets a child do it, and children know which year to type.

## Rules for any version

1. **Asking changes nothing.** Under-18 mode stays on while a request is open, and after it is refused.
2. **Never automatic.** Not by a timer, a second typed birthday, a checkbox, account age, payment, how someone writes, or an AI's opinion.
3. **Only the server decides,** and only one field: the locked date. The app can't.
4. **Never looser by accident.** If two devices, a backup or an older app disagree, the stricter date wins. Only an approved correction, with its own record, outranks it.
5. **No identity documents, photos of faces or paid services.** None is collected or bought under this design.
6. **It doesn't unlock anything new.** It gives back the ordinary adult settings. The explicit adult tier stays deferred.
7. **Under 13** is outside this. That account stays closed.

## Steps

| Step | What happens |
|---|---|
| 1. Catch it early | **At sign-up, before anything is saved,** show the age it works out to: "That makes you 11. Is that right?" It can be changed there freely once. This prevents most mistakes, and asks for nothing. Someone who gave an age under 18, went back and gave an older one is treated as the first answer |
| 2. Ask | Signed-in people only. Profile → "This birthday is wrong". They give the right date and choose why: typed wrong, someone else used the device, or other. No free text, so nothing private is written down |
| 3. Wait | At least 7 days. The account's confirmed email gets a notice at once, with "This wasn't me", which closes the request |
| 4. Check | A person looks at it, using the approved method below. Never the AI, and never the chats |
| 5. Decide | Approved, refused, or more needed. When in doubt: refused. The person is told in plain words and can ask again after 90 days, twice at most |
| 6. Correct | The server replaces the locked date and notes when, by whom and by which method. The app shows it at the next sync |
| 7. Take back | If something later points to a child, the stricter date returns at once |

**Refuse without looking further** when the account belongs to a school, a parent asked for the limits, a birthday under 18 was given more than once or on more than one device, or the account has asked twice before.

A reviewer sees: both dates, when each was typed, how the request was made, and whether the email is confirmed. **Never** chats, memories, moods, companions or anything about danger. If a reviewer can't decide from that, the answer is no.

## Which method? For the owner, with legal advice

| Method | Good | Bad |
|---|---|---|
| **A. Manual review of the facts above** | No new data, no cost | Weak: it shows a typing mistake is likely, not that someone is an adult |
| **B. A parent, or a second adult, confirms by email** | Little data | Easy to fake |
| **C. A bank card check with no charge** | Common elsewhere | Needs payments, which are on hold. Minors can have cards |
| **D. A specialist age-check service** | Strongest | Costs money, and shares personal data with another company |
| **E. No correction; start a new account, with export and import** | Simple | A child can do the same, and companions are lost. An older backup would have to keep the stricter date |

**Recommended to consider first:** step 1 now, since it only prevents mistakes, and A only for clear typing errors: one digit or two swapped digits, corrected within 14 days of the first entry, with a confirmed email and no other sign of a minor. Everything else is refused until the owner approves a stronger method. **A alone must not be used to open anything meant for adults only.**

Questions for the lawyer: which laws apply where (such as COPPA in the US and state age-assurance laws), whether A is enough for anything at all, how long the record of a request may be kept, and what a parent may ask for.

## If it is approved

- A table with a `user_id`: erased in `deleteAccount`, in both stores, and part of the data download.
- One owner-only page for deciding, with a second look at the first 50 decisions.
- Limits on asking: per account, network and day.
- Tests that must pass first: nothing changes while it is open; no client can approve; an older app, second device or backup can't bring back either the wrong date or a looser one; "This wasn't me" closes it; a deleted account leaves nothing.

Step 1 changes sign-up, so it waits for the owner's yes as well.
