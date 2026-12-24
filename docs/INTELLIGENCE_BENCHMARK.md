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
| Respectful disagreement | 100 | 13 |
| Response repetition | 100 | 4 |
| User boundaries | 100 | 10 |
| No emotional manipulation | 100 | 64 |
| AI cost per conversation | 100 | 4 |

**How to read a score.** It is the share of fixed checks that pass, not a measure of how good conversations feel. The checks were written alongside the code, so 100 means "does what it was designed to do". Each area has a minimum, and dropping below it fails the build.

10 private messages cost about $0.024; 10 group messages about $0.038 (14 replies). $2.50 a day covers roughly 106 private conversations of that length.

The first run found five real faults, now fixed: a blocked name could return through the "don't open with…" hint, a goodbye to everyone drew three replies, two ordinary messages were misread, and some companions shared both mannerisms.

## Live: how replies actually read

**Not run yet. No results and no claims until it is.** 25 invented scenarios: telling companions apart, listening, disagreement, honest memory, boundaries, goodbyes, group replies, no manipulation, and life in the app.

```bash
cd server
node evals/compare.mjs --suite companion --dry-run     # shows the plan and cost, sends nothing
node evals/compare.mjs --suite companion --spent-today 0.00 --spent-month 0.00
```

About $0.15 on Haiku 4.5, inside the approved $2.00. It doesn't change the production model. Read the replies yourself as well: patterns catch clear failures only.
