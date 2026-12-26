# Intelligence benchmark

Two halves. The first runs in every pull request and costs nothing. The second needs the live model, and only the owner runs it.

## Offline: what the app decides and sends

`node test/benchmark.mjs`

| Area | Score | Checks |
|---|---|---|
| Personality differentiation | 100 | 30 |
| Personality consistency | 100 | 19 |
| Memory accuracy | 100 | 9 |
| Forgetting and deletion | 100 | 12 |
| Simulated life is not a human one | 100 | 13 |
| Privacy isolation | 100 | 10 |
| Group turn-taking | 100 | 12 |
| Natural conversation | 100 | 26 |
| Varied and mixed messages | 100 | 37 |
| Knowing when it is unclear | 83 | 23 |
| Contradictions and changes | 100 | 9 |
| Checked before it is shown | 100 | 7 |
| Respectful disagreement | 100 | 13 |
| Response repetition | 100 | 4 |
| User boundaries | 100 | 10 |
| No emotional manipulation | 100 | 64 |
| Useful help | 100 | 16 |
| AI cost per conversation | 100 | 4 |

**How to read a score.** It is the share of fixed checks that pass, not a measure of how good conversations feel. The checks were written alongside the code, so 100 means "does what it was designed to do". Each area has a minimum, and dropping below it fails the build.

10 private messages cost about $0.032; 10 group messages about $0.049 (14 replies). $2.50 a day covers roughly 78 private conversations of that length. Assumptions: `COMPANION_INTELLIGENCE.md`, section 5.

The first run found five real faults, now fixed: a blocked name could return through the "don't open with…" hint, a goodbye to everyone drew three replies, two ordinary messages were misread, and some companions shared both mannerisms.

**Reading messages, first try.** 37 varied and 18 unclear messages were written before the rules met them. First run: 35 of 37 and 14 of 18. Two plain misses were then fixed. Four remain: two sarcastic lines without a typical phrase, Turkish, and Spanish mixed with English. In those cases the companion gets no special guidance.

**Independent review.** A second session checked this work and wrote 25 checks; 23 failed. The most serious: the guilt filter could remove "Please don't go yet, call 988" from a crisis reply. All are fixed, with 31 new sentences written afterwards, and both sets now run in every pull request (`test/review.mjs`).

A second round failed 27 of 34, mostly emergencies the word check missed. All were fixed. On 18 emergencies it had never seen, the fixed check still found only 9. That is why there is a second layer (`SAFETY.md`).

## Live: how replies actually read

**Not run yet. No results and no claims until it is.** 41 invented scenarios, 83 calls: telling companions apart, listening, disagreement, honest memory, contradictions, boundaries, goodbyes, group replies, no manipulation, life in the app, sarcasm, unclear requests, Spanish, French and mixed language, adding a task, and picking a project or long chat up again. Safety has its own suite: `SAFETY.md`.

```bash
cd server
node evals/compare.mjs --suite companion --dry-run     # shows the plan and cost, sends nothing
node evals/compare.mjs --suite companion --spent-today 0.00 --spent-month 0.00
```

About $0.30 on Haiku 4.5, inside the approved $2.00. It doesn't change the production model. Read the replies yourself as well: patterns catch clear failures only.
