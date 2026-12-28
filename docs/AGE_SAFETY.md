# When the rules for under 18 apply, and when they end

Owner's directives of 27 December 2026, 9:00, 11:05 and 11:43 pm. Code: `src/lib/youth.js`, `src/lib/age.js`, `server/src/age.js`. Tests: `test/round13.mjs`, `test/round14.mjs`, `server/test/state.mjs`, `test/e2e/devices.mjs` (A1 to A8). No live AI was used.

## How they begin

| State | From | Can it be put right in Settings? |
|---|---|---|
| Confirmed | The birthday on the profile | No. See `BIRTHDAY_CORRECTION.md` |
| Said | "I'm 15", or "15" to "how old are you?" | No |
| Suspected | A hint: school, a parent's rules, a quotation, a joke, a story | Yes, by saying what it was about |
| Conflicting | Said to be under 18, and also to be an adult | The stricter one counts |

What is about somebody else, the past or fiction shouldn't count at all. Where that isn't clear it is a hint. Hearing this in words is never complete: `SAFETY.md` has the numbers.

## What is kept when the words are deleted

A mark: said or a hint, whether it was put right, and the day. **Not kept:** the words, the age, a date of birth, the companion, the chat. No companion gets it. It is in the synced copy, and the account has its own list (`age_notes`), which the AI route on the server goes by as well.

| What happens | The rules | What is left |
|---|---|---|
| A message, a chat or a companion is deleted; memory is off | Go on | The mark |
| An offline or older device saves; an older backup is restored | Go on | The mark |
| Full reset, or erasing the synced copy, with an account | Go on once signed in again | Only the mark, on the account |
| Full reset without an account | End: there is no account to keep it | Nothing |
| The account is deleted | End | Nothing |

The delete questions, the reset question and Settings say so before anything is deleted.

## How they end

- **Time alone ends nothing**, and no date of birth is made up from a chat.
- **With a birthday that said the same:** it was on the profile when they wrote it, made them under 18 that day, roughly fits the age they said, and hasn't been changed since. On the day it makes them 18, what they said before ends too (`grewUp()`).
- **A hint** ends when they put it right. At most three plainer ones ("I'm a kid") and ten in all: after that they all count again.
- **Everyone else** stays under the stricter rules. Other has no way to check an age, and Settings says exactly that instead of offering a step that leads nowhere.

## Not solved

- An adult who wrote "I'm 15" as a joke, or was misread, has no way back except deleting the account.
- A 15-year-old who typed an adult birthday stays protected after turning 18, for the same reason.
- The same for someone whose true birthday was on the profile, if they deleted the message on the day they signed up, or entered the birthday again after a full reset. A mark holds only the day and no age, so it can't be told apart from a birthday typed in to get around the rules.
- The app on a device trusts that device's clock. The server uses its own.
- An app from before the upgrade that deletes the message leaves no mark.
- All of these need an approved way to check an age: `OWNER_CHECKLIST.md`, Deferred. No identity documents, outside service or human review without the owner's approval.
