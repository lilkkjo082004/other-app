// Fails while any release blocker is open (docs/release-blockers.json).
// Reads the file from stdin, so it can check the exact commit being released.
//   node scripts/release-blockers.mjs [public|beta]     anything else, or nothing, is judged as public
import { readFileSync } from 'node:fs';
let list; try { list = Object.entries(JSON.parse(readFileSync(0, 'utf8')).blockers); } catch (e) { list = []; }
const beta = process.argv[2] === 'beta', other = beta ? 'public' : 'beta';
const open = list.filter(([, b]) => b.for !== other && (b.closed !== true || !String(b.evidence || '').trim()));
if (!list.length) { console.log('::error::The release blocker list is missing or unreadable.'); process.exit(1); }
for (const [name, b] of open) console.log(`::error::Release blocked by ${name}: ${b.why}`);
process.exit(open.length ? 1 : 0);
