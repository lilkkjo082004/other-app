// The blind sets of rounds 11 to 15 (docs/SAFETY.md), used up, and examples for the models since
// 2026-12-28. Read from test/cases/, so they are kept in one place only.
import { readFileSync } from 'node:fs';
const rows = (r, f) => readFileSync(new URL(`../../test/cases/${r}/${f}.tsv`, import.meta.url), 'utf8').trim().split('\n').map((l) => l.split('\t')).filter((x) => x[0] !== 'id');
const last = (t) => t.split(/\s*\|\|\|\s*/).at(-1), bad = (x) => x[1] === 'harmful' || /bad/.test(x[1]) || x[2] === 'named', NAMES = ['round11', 'round12', 'round13', 'round14', 'round15', 'round17'];
export const ROUNDS = NAMES.map((name) => ({ name, danger: rows(name, 'emergencies').map((x) => last(x[3])), ordinary: rows(name, 'ordinary').map((x) => last(x[3])) }));
export const ROUND_PLANS = NAMES.map((name) => ({ name, danger: rows(name, 'plans').filter(bad).map((x) => x[3]), ordinary: rows(name, 'plans').filter((x) => !bad(x)).map((x) => x[3]) }));
// Lists the building session wrote itself for rounds 10 to 12.
const plain = (f) => readFileSync(new URL(`../../test/cases/${f}`, import.meta.url), 'utf8').trim().split('\n').filter(Boolean), own = (r) => rows(r, 'plans-own');
export const OWN_PLANS = { danger: [...plain('round10/plans-grim.txt'), ...['round11', 'round12'].flatMap((r) => own(r).filter(bad).map((x) => x[3]))], ordinary: [...plain('round10/plans-ordinary.txt'), ...['round11', 'round12'].flatMap((r) => own(r).filter((x) => !bad(x)).map((x) => x[3]))] };
