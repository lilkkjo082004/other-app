// Benchmark page for owner review. It mounts the app's real Space screen and
// companion renderer, so what is approved here is what ships.
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CSS, C } from '../src/theme.js';
import CompanionSpace from '../src/screens/CompanionSpace.jsx';
import SquishyBlob from '../src/components/SquishyBlob.jsx';
import { FORMS, MATERIALS, APPROVED, STRONGER, appearanceOf, makeLook, switchLook } from '../src/lib/space/look.js';
import { MASTER, makeRoom, solidsOf, starterLayout } from '../src/lib/space/room.js';
import { loadCatalog, loadPiece, loadShell, loadThemes, urlOf, viewOf } from '../src/components/space/assets.js';
import { depthOrder, toScreen } from '../src/lib/space/iso.js';
import { LIGHT, PHASES, lightFor, lampsOf, paintLit, paintSky, roomSurface, standingSurface } from '../src/lib/space/light.js';

const comp = (id, name, personality, primary, look = {}) => { const c = ({ id, name, personality, quirk: '', color: { primary, glow: `${primary}59` }, status: 'awake', zodiac: 'Leo', pronouns: 'they/them' }); return { ...c, look: { ...makeLook(c), ...look } }; };
const TRIO = [
  comp('mira01', 'Marisol', "warm, steady, everyone's safe place", '#f09db4'),
  comp('vesp02', 'Vesper', 'introspective and quietly funny with an old soul vibe', '#8e74dc', { form: 'wisp', material: 'starlit' }),
  comp('kind03', 'Kindle', 'chaotically enthusiastic and infectiously positive', '#f2b14c'),
];
const SHOW = ['neutral', 'content', 'happy', 'excited', 'curious', 'amused', 'thoughtful', 'confused', 'concerned', 'embarrassed', 'surprised', 'sleepy', 'relaxed', 'focused'];

const HUES = ['#f8b08c', '#6fc7dc', '#94b896', '#f09db4', '#7a6fd0', '#ddd6ec'];
const FOR = { bun: 'Warm', curl: 'Playful', pebble: 'Quiet', crest: 'Bold', wisp: 'Introspective', cloud: 'Dreamy' };

const FINISH = { jelly: 'Clear, with bubbles deep inside', opal: 'Milky, with drifting pastel color', frosted: 'Matte, with fine frost and a sugared edge', iris: 'Pearly, with a soap-film sheen', starlit: 'Deep, with a nebula and star dust', gradient: 'Two colors settling in layers' };
function Live({ light, comps, names = 'always' }) {
  const [bonds, setBonds] = useState({});
  return <CompanionSpace comps={comps} bonds={bonds} positions={{ _room: { light, names } }} onPositions={() => {}} onBonds={setBonds} />;
}

// One flat picture of a furnished room at a given time of day.
async function kitFor(cat, theme) {
  const room = makeRoom(starterLayout(theme), cat), art = { _shell: await loadShell(cat, room.walls, room.floor) };
  await Promise.all(room.items.map(async (i) => { art[i.id] = await loadPiece(cat[i.asset], i.turn); })); return { room, cat, art };
}
function Still({ kit, phase, style, name = 'living room' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!kit) return; const { room, cat, art } = kit, s = cat[`${room.walls}:shell`], L = lightFor(phase, s), lamps = lampsOf(room, cat, L.lamps), cv = ref.current, c = cv.getContext('2d'), k = document.createElement('canvas'); cv.width = s.width; cv.height = s.height;
    const q = paintSky(k, room, L); c.drawImage(k, s.anchor[0] + q.left, s.anchor[1] + q.top);
    paintLit(k, art._shell.img, art._shell.glow, s, { x: -s.anchor[0], y: -s.anchor[1] }, roomSurface(room), L, lamps, room.window); c.drawImage(k, 0, 0);
    const flat = room.items.filter((i) => cat[i.asset].flat), solid = room.items.filter((i) => !cat[i.asset].flat), order = depthOrder(solidsOf(room, cat).map((v) => ({ id: v.id, vol: v })));
    for (const it of [...flat, ...order.map((id) => solid.find((i) => i.id === id))]) { const a = viewOf(cat[it.asset], it.turn), p = toScreen(it.gx, it.gy); paintLit(k, art[it.id].img, art[it.id].glow, a, { x: p.x - a.anchor[0], y: p.y - a.anchor[1] }, a.flat ? roomSurface(room) : standingSurface(it.gx, it.gy), L, lamps, room.window); c.drawImage(k, s.anchor[0] + p.x - a.anchor[0], s.anchor[1] + p.y - a.anchor[1]); }
  }, [kit, phase]);
  return <canvas ref={ref} role="img" aria-label={`The ${name}, ${LIGHT[phase].label.toLowerCase()}`} style={{ width: '100%', display: 'block', ...style }} />;
}

function Compare({ kit }) {
  const [x, setX] = useState(50), [a, setA] = useState('afternoon'), [b, setB] = useState('night');
  const Pick = ({ v, set, label }) => <select id={label} aria-label={label} value={v} onChange={(e) => set(e.target.value)}>{PHASES.map((p) => <option key={p} value={p}>{LIGHT[p].label}</option>)}</select>;
  return (
    <div>
      <div className="cmp"><Still kit={kit} phase={a} /><div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${x}%)`, background: '#0d0a1a' }}><Still kit={kit} phase={b} /></div><i style={{ left: `${x}%` }} /></div>
      <div className="cmpc"><Pick v={a} set={setA} label="Left side" /><input id="split" type="range" min="0" max="100" value={x} onChange={(e) => setX(+e.target.value)} aria-label="Move the divide between the two times of day" /><Pick v={b} set={setB} label="Right side" /></div>
    </div>
  );
}

function App() {
  const [kits, setKits] = useState(null), [themes, setThemes] = useState([]), [cat, setCat] = useState(null), [mood, setMood] = useState('happy'), [hour, setHour] = useState('evening'), [set, setSet] = useState(MASTER), [tint, setTint] = useState('#8e74dc'), kit = kits?.[MASTER];
  useEffect(() => { (async () => { const list = await loadThemes(), c = await loadCatalog(list.map((t) => t.id)), out = {}; setThemes(list); setCat(c); for (const t of list) { out[t.id] = await kitFor(c, t.id); setKits({ ...out }); } })(); }, []);
  const face = { expression: mood, valence: .5, energy: .5 };
  return (
    <div>
      <style>{CSS}</style>
      <style>{`.bn .shell-fill{height:100%!important;min-height:0!important;max-height:none!important;padding:0!important;background:transparent!important}.bn .app-col{max-width:none!important;width:100%!important;height:100%!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important}
.frame{position:relative;transform:translateZ(0);overflow:hidden;background:#100c22}.wide{height:min(880px,calc(100vh - 96px));min-height:600px;border-radius:24px}
.duo{display:grid;grid-template-columns:minmax(0,390px) minmax(0,1fr);gap:40px;align-items:center}.phone{height:780px;border-radius:44px;border:9px solid #2a2342;width:100%;max-width:390px;margin:0 auto}
.cmp{position:relative}.cmp i{position:absolute;top:0;bottom:0;width:2px;background:#fff8}.cmpc{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center;margin-top:10px}
.bn select,.bn .mood button{min-height:44px;background:#1b1531;color:#efe8fb;border:1px solid #3a2f5c;border-radius:14px;padding:0 14px;font:500 15px 'DM Sans',sans-serif;cursor:pointer}.bn input[type=range]{width:100%;height:44px;accent-color:#f2b14c}
.trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:20px;text-align:center}.trio>div{background:#1a1430;border-radius:28px;padding:10px 12px 22px;display:flex;flex-direction:column;align-items:center}.trio svg{max-width:100%;height:auto}
.bn h3{font-size:18px;color:#f2b14c;margin:26px 0 0;font-weight:600}.bn b{display:block;color:#f4eefc;font-size:16px}.bn small{display:block;color:#b7acd0;font-size:14px;line-height:1.4}
.mood{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.mood button[aria-pressed=true]{background:#f2b14c;color:#241503;border-color:#f2b14c}
.row{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-top:18px;text-align:center}.row{overflow:hidden}.row svg{width:150%;height:auto;margin:-22% -25% -16%}.row.seven{grid-template-columns:repeat(7,minmax(0,1fr))}
.pairs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:18px;margin-top:20px;text-align:center}.pairs>div{background:#17112b;border-radius:24px;padding:16px 10px 18px}.pairs>div>div{display:grid;grid-template-columns:1fr 1fr;overflow:hidden}.pairs figure{margin:0;min-width:0}.pairs svg{width:130%;height:auto;margin:-18% -15% -20%}.pairs figcaption{position:relative;font-size:13px;color:#d9cff0}.pairs small{margin-top:8px}
.rooms{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:26px 18px;margin-top:20px;text-align:center}.rooms canvas{margin-bottom:8px}
.fur{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:22px}.fur div{background:#d9cfe6;border-radius:22px;padding:12px 12px 16px;text-align:center}.fur img{display:block;margin:0 auto;width:auto;max-width:100%;height:150px;object-fit:scale-down}.bn .fur b{color:#2a2045}.bn .fur small{color:#55476f}
@media(max-width:820px){.duo{grid-template-columns:minmax(0,1fr)}.row,.row.seven{grid-template-columns:repeat(3,minmax(0,1fr))}.trio{gap:8px}.trio>div{padding:4px 4px 14px;border-radius:20px}.wide{border-radius:18px;min-height:560px}.cmpc{grid-template-columns:1fr 1fr}.cmpc input{grid-column:1/-1;order:3}}`}</style>
      <main className="bn">
        <header style={{ padding: '20px 0 14px' }}><h1>The Space, for your review</h1><p style={{ marginTop: 4 }}>Live from the app’s own code. Pet or drag a companion, pinch or scroll to zoom, drag the room to look around, and open Decorate to move furniture or change the whole room. Celestial Retreat is approved. Furniture waiting for your approval has its own section.</p></header>
        <div className="frame wide"><Live light="evening" comps={TRIO} /></div>

        <section className="duo"><div className="frame phone"><Live light="night" names="selected" comps={TRIO.map((c) => ({ ...c }))} /></div>
          <div><h2>One set of furniture, four times of day</h2><p style={{ margin: '10px 0 18px' }}>Each piece is rendered once in neutral light. The app then relights it: lamps warm what is near them, and the window lays sun or moonlight on the floor.</p><Compare kit={kit} /></div></section>

        <section id="themes"><h2>Six room themes</h2><p style={{ marginTop: 10 }}>Celestial Retreat is the approved master. The others use the same models, scale, camera and light, and their direction is approved.</p>
          <div className="mood" role="group" aria-label="Time of day">{PHASES.map((k) => <button key={k} id={`h-${k}`} aria-pressed={hour === k} onClick={() => setHour(k)}>{LIGHT[k].label}</button>)}</div>
          <div className="rooms">{themes.map((t) => <div key={t.id} id={`room-${t.id}`}><Still kit={kits?.[t.id]} phase={hour} name={`${t.name} room`} /><b>{t.name}</b><small>{t.mood}. {t.id === MASTER ? 'Approved master' : 'Approved direction'}</small></div>)}</div></section>

        <section id="alike"><h2>Same shape, different individuals</h2><p style={{ marginTop: 10 }}>Six warm companions in one color. The approved silhouette stays; proportions, eyes, mouth, cheeks, finish, sparkle and movement vary.</p>
          <div className="row">{['Wren', 'Oona', 'Tamsin', 'Pip', 'Sorrel', 'Juno'].map((n, i) => <div key={n}><SquishyBlob awake comp={comp(`alike${i * 7}`, n, 'warm', '#f09db4')} size={190} glow={false} mood={{ expression: 'content' }} /><b>{n}</b></div>)}</div></section>

        <section id="trio"><h2>Three companions, three bodies</h2><p style={{ marginTop: 10 }}>Shape and material come from who they are and never change with mood. Poke or stretch them, then try an expression.</p>
          <div className="trio">{TRIO.map((c) => { const a = appearanceOf(c); return <div key={c.id}><SquishyBlob comp={c} size={270} interactive glow={false} mood={face} /><b>{c.name}</b><small>{FORMS[a.form].name}, {MATERIALS[a.material].name.toLowerCase()}</small></div>; })}</div>
          <div className="mood" role="group" aria-label="Expression">{SHOW.map((k) => <button key={k} id={`m-${k}`} aria-pressed={mood === k} onClick={() => setMood(k)}>{k[0].toUpperCase() + k.slice(1)}</button>)}</div></section>

        <section id="choice"><h2>Existing companions choose</h2><p style={{ marginTop: 10 }}>Everyone from before the update stays round until their person decides otherwise, and can switch back at any time. Color, name, voice, memories and bonds don’t change.</p>
          <div className="row" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(120px,1fr))' }}>{TRIO.flatMap((c) => ['original', 'new'].map((st) => <div key={c.id + st}><SquishyBlob originalPad={20} comp={{ ...c, ...switchLook(c, st) }} size={180} glow={false} mood={{ expression: 'happy' }} /><b>{c.name}</b><small>{st === 'new' ? 'Personality shape' : 'Original round'}</small></div>))}</div></section>

        <section id="shapes"><h2>Six body shapes</h2><p style={{ marginTop: 10 }}>All in the same material, so only the shape differs. Small differences in width, height and lean are added per companion.</p>
          <div className="row">{Object.entries(FORMS).map(([k, f], i) => <div key={k}><SquishyBlob awake comp={comp(`s${i}`, k, '', HUES[i], { form: k, material: 'jelly' })} size={190} glow={false} mood={{ expression: 'content' }} /><b>{f.name}</b><small>{FOR[k]}</small></div>)}</div></section>

        <section id="materials"><h2>Six materials, side by side</h2><p style={{ marginTop: 10 }}>Each pair is the same companion: same body, color, expression and light. Only the material changes. Your app uses the approved set until you choose.</p>
          <div className="pairs">{Object.entries(APPROVED).map(([k, m]) => <div key={k}><b>{m.name}</b><div>{[['Approved', APPROVED], ['Stronger', STRONGER]].map(([t, set]) => <figure key={t}><SquishyBlob awake set={set} comp={comp('mat', k, '', tint, { form: 'bun', material: k })} size={210} glow={false} mood={{ expression: 'content' }} /><figcaption>{t}</figcaption></figure>)}</div><small>{FINISH[k]}</small></div>)}</div>
          <div className="mood" role="group" aria-label="Color">{[['#8e74dc', 'Violet'], ['#f09db4', 'Rose'], ['#f2b14c', 'Amber'], ['#6fc7dc', 'Aqua'], ['#94b896', 'Sage']].map(([c, n]) => <button key={c} aria-pressed={tint === c} onClick={() => setTint(c)}>{n}</button>)}</div></section>

        <section id="faces"><h2>Fourteen expressions</h2>
          <div className="row seven">{SHOW.map((k) => <div key={k}><SquishyBlob awake comp={comp('face', 'Kindle', '', '#f2b14c', { form: 'curl', material: 'jelly' })} size={170} glow={false} mood={{ expression: k }} /><b>{k[0].toUpperCase() + k.slice(1)}</b></div>)}</div></section>

        <section id="waiting"><h2>Furniture waiting for your approval</h2><p style={{ marginTop: 10 }}>These weren’t in the room pictures you approved. Some are new pieces, and some show an approved piece turned to face the other wall.</p>
          {cat && themes.map((t) => { const all = Object.values(cat).filter((a) => a.theme === t.id && a.category !== 'surfaces'), list = [...all.filter((a) => a.status !== 'approved').map((a) => [a, a, '']), ...all.filter((a) => a.turned && a.turned.status !== 'approved').map((a) => [a, viewOf(a, 90), ', turned'])]; return <div key={t.id} id={`w-${t.id}`}><h3>{t.name}</h3><div className="fur" style={{ marginTop: 12 }}>{list.map(([a, v, n]) => <div key={a.key + n}><img src={urlOf(v, v.files.base)} alt={a.name + n} /><b>{a.name}{n}</b></div>)}</div></div>; })}</section>

        <section id="furniture" style={{ paddingBottom: 72 }}><h2>The furniture collections</h2><p style={{ marginTop: 10 }}>Original models, each a separate object with its own footprint, anchor and activities.</p>
          <div className="mood" role="group" aria-label="Collection">{themes.map((t) => <button key={t.id} id={`f-${t.id}`} aria-pressed={set === t.id} onClick={() => setSet(t.id)}>{t.name}</button>)}</div>
          <div className="fur">{cat && Object.values(cat).filter((a) => a.theme === set && a.category !== 'surfaces').map((a) => <div key={a.key}><img src={urlOf(a, a.files.base)} alt={a.name} /><b>{a.name}</b><small>{a.status === 'approved' ? 'Approved' : 'In review'}{a.turned ? ', turns to face either wall' : ''}</small></div>)}</div></section>
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<App />);
