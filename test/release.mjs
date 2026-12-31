// The release process refuses to run while a blocker is open.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
let passed = 0, failed = 0; const ok = (c, m) => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m); };
const run = (input, who = []) => spawnSync('node', ['scripts/release-blockers.mjs', ...who], { input: typeof input === 'string' ? input : JSON.stringify(input), encoding: 'utf8' });
const real = JSON.parse(readFileSync('docs/release-blockers.json', 'utf8')), yml = readFileSync('.github/workflows/release.yml', 'utf8');
console.log('release blockers');
const shut = structuredClone(real); for (const b of Object.values(shut.blockers)) Object.assign(b, { closed: true, evidence: 'pull request 1' });
ok(run(shut).status === 0, 'a release can go ahead once every blocker is closed with evidence');
ok(Object.keys(real.blockers).every((k) => { const x = structuredClone(shut); x.blockers[k].evidence = ''; const r = run(x, x.blockers[k].for === 'beta' ? ['beta'] : []); return r.status === 1 && r.stdout.includes(k); }), 'one blocker, or a missing piece of evidence, stops it and says which');
ok(run('').status === 1 && run('{"blockers":{}}').status === 1, 'so does a missing or empty list');
ok('contact_domain' in real.blockers, 'the unverified contact domain is on the list');
const open = (k) => { const x = structuredClone(shut); x.blockers[k].closed = false; return x; };
ok(run(open('clinician_review')).status === 1 && run(open('clinician_review'), ['public']).status === 1 && run(open('clinician_review'), ['anything']).status === 1, 'a public release waits for the clinician, also when the audience is unclear');
ok(run(open('clinician_review'), ['beta']).status === 0 && run(open('beta_access'), ['beta']).status === 1, 'a closed beta doesn’t, but it needs a way to let in only invited people');
ok(['crisis_detection', 'contact_domain', 'owner_setup', 'legal_review'].every((k) => run(open(k), ['beta']).status === 1), 'everything else stops a closed beta too');
ok(yml.indexOf('release-blockers.mjs') > 0 && yml.indexOf('release-blockers.mjs') < yml.indexOf('sha=$sha" >>'), 'the release workflow checks the list before anything else is allowed to run');
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
