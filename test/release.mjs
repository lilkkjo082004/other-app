// The release process refuses to run while a blocker is open.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
let passed = 0, failed = 0; const ok = (c, m) => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m); };
const run = (input) => spawnSync('node', ['scripts/release-blockers.mjs'], { input: typeof input === 'string' ? input : JSON.stringify(input), encoding: 'utf8' });
const real = JSON.parse(readFileSync('docs/release-blockers.json', 'utf8')), yml = readFileSync('.github/workflows/release.yml', 'utf8');
console.log('release blockers');
const shut = structuredClone(real); for (const b of Object.values(shut.blockers)) Object.assign(b, { closed: true, evidence: 'pull request 1' });
ok(run(shut).status === 0, 'a release can go ahead once every blocker is closed with evidence');
ok(Object.keys(real.blockers).every((k) => { const x = structuredClone(shut); x.blockers[k].evidence = ''; return run(x).status === 1 && run(x).stdout.includes(k); }), 'one blocker, or a missing piece of evidence, stops it and says which');
ok(run('').status === 1 && run('{"blockers":{}}').status === 1, 'so does a missing or empty list');
ok('contact_domain' in real.blockers, 'the unverified contact domain is on the list');
ok(yml.indexOf('release-blockers.mjs') > 0 && yml.indexOf('release-blockers.mjs') < yml.indexOf('sha=$sha" >>'), 'the release workflow checks the list before anything else is allowed to run');
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
