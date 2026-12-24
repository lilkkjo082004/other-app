// The approved Celestial Retreat artwork must stay exactly as the owner approved
// it (docs/visual/CELESTIAL_RETREAT.md).
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
let passed = 0, failed = 0; const ok = (c, m) => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m); };
const dir = new URL('../public/space/celestial-retreat/', import.meta.url), read = (f) => readFileSync(new URL(f, dir));
const approved = readFileSync(new URL('../docs/visual/celestial-retreat.sha256', import.meta.url), 'utf8').trim().split('\n').map((l) => l.split(/\s+/));
const here = readdirSync(dir).sort(), manifest = JSON.parse(read('manifest.json'));

console.log('approved visual master');
const changed = approved.filter(([h, f]) => !here.includes(f) || createHash('sha256').update(read(f)).digest('hex') !== h).map((x) => x[1]);
ok(approved.length === 21 && !changed.length, `all ${approved.length} approved files are unchanged${changed.length ? ': ' + changed : ''}`);
const listed = manifest.assets.flatMap((a) => Object.values(a.files)).sort();
ok(listed.join() === here.filter((f) => f.endsWith('.webp')).join(), 'the manifest and the folder agree');
const chunks = (b) => { const out = []; for (let i = 12; i + 8 <= b.length;) { const n = b.readUInt32LE(i + 4); out.push([b.toString('latin1', i, i + 4), i + 8]); i += 8 + n + (n & 1); } return out; };
const size = (b) => { for (const [t, p] of chunks(b)) { if (t === 'VP8X') return [1 + b.readUIntLE(p + 4, 3), 1 + b.readUIntLE(p + 7, 3)]; if (t === 'VP8L') { const v = b.readUInt32LE(p + 1); return [1 + (v & 0x3fff), 1 + ((v >>> 14) & 0x3fff)]; } if (t === 'VP8 ') return [b.readUInt16LE(p + 6) & 0x3fff, b.readUInt16LE(p + 8) & 0x3fff]; } return []; };
const off = manifest.assets.filter((a) => size(read(a.files.base)).join() !== [a.width, a.height].join()).map((a) => a.id);
ok(!off.length, `every image is the size the manifest says${off.length ? ': ' + off : ''}`);
ok(manifest.assets.every((a) => /Original work/.test(a.license) && a.anchor.length === 2 && a.anchor[0] >= 0 && a.anchor[0] <= a.width), 'every piece has a license record and an anchor');
ok(here.filter((f) => f.endsWith('.webp')).every((f) => !chunks(read(f)).some(([t]) => t === 'EXIF' || t === 'XMP ')), 'no image carries hidden metadata');
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
