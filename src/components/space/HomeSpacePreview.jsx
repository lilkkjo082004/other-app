import React, { useEffect, useRef, useState } from 'react';
import { C } from '../../theme.js';
import Avatar from '../Avatar.jsx';
import { NEW_VISUALS } from '../../lib/visuals.js';
import { readRooms } from '../../lib/space/rooms.js';
import { currentActivity } from '../../lib/presence.js';
import { makeRoom, solidsOf, themesIn } from '../../lib/space/room.js';
import { depthOrder, toScreen } from '../../lib/space/iso.js';
import { loadCatalog, loadPiece, loadRoomShell, viewOf } from './assets.js';

// Read only: draw the saved room at thumbnail resolution using the same art,
// paint colors, coordinates, and depth order as The Space. No simulation loop,
// audio, network AI, companion memory, or room writes occur here.
async function drawPreview(canvas, layout, stillHere) {
  const cat = await loadCatalog(themesIn(layout));
  const room = makeRoom(layout, cat);
  const shell = cat[`${room.walls}:shell`];
  const [base, pieces] = await Promise.all([
    loadRoomShell(cat, room),
    Promise.all(room.items.map(async (it) => ({
      it, view: viewOf(cat[it.asset], it.turn),
      art: await loadPiece(cat[it.asset], it.turn, room.paint[`item:${it.id}`]),
    }))),
  ]);
  if (!stillHere()) return;
  const scale = Math.min(1, 640 / shell.width), ctx = canvas.getContext('2d');
  canvas.width = Math.max(1, Math.round(shell.width * scale));
  canvas.height = Math.max(1, Math.round(shell.height * scale));
  ctx.scale(scale, scale);
  ctx.drawImage(base.img, 0, 0, shell.width, shell.height);
  const sorted = depthOrder(solidsOf(room, cat).map((s) => ({ id: s.id, vol: s })));
  const byId = new Map(pieces.map((p) => [p.it.id, p]));
  for (const { it, view, art } of [...pieces.filter((p) => p.view.flat), ...sorted.map((id) => byId.get(id)).filter(Boolean)]) {
    const p = toScreen(it.gx, it.gy);
    ctx.drawImage(art.img, shell.anchor[0] + p.x - view.anchor[0], shell.anchor[1] + p.y - view.anchor[1], view.width, view.height);
  }
}

export default function HomeSpacePreview({ comps = [], positions, onOpen }) {
  const living = comps.filter((c) => c && c.status !== 'deleted');
  const rooms = NEW_VISUALS ? readRooms(positions?._room) : null;
  const room = rooms?.list.find((r) => r.id === rooms.here);
  const key = room ? JSON.stringify(room.layout) : '';
  const canvas = useRef(null);
  const [readyKey, setReadyKey] = useState(null);
  const [failedKey, setFailedKey] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!key || !canvas.current) return;
    let live = true;
    setReadyKey(null); setFailedKey(null);
    drawPreview(canvas.current, JSON.parse(key), () => live)
      .then(() => { if (live) setReadyKey(key); })
      .catch(() => { if (live) setFailedKey(key); });
    return () => { live = false; };
  }, [key]);

  return (
    <section aria-label="Companion space" style={{ border: `1px solid ${C.borderLit}`, borderRadius: 18, overflow: 'hidden', background: `linear-gradient(130deg, ${C.glow1}22, ${C.surface} 55%)`, marginBottom: 14 }}>
      <button type="button" onClick={onOpen} aria-label="The Space" style={{ display: 'block', width: '100%', border: 0, color: C.text, background: 'transparent', textAlign: 'left', fontFamily: "'DM Sans',sans-serif", cursor: 'pointer', padding: '14px 16px 10px', minHeight: 44 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26, fontWeight: 700 }}>The Space</div>
            <div style={{ color: C.textSoft, fontSize: 13, overflowWrap: 'anywhere' }}>{room ? room.name : 'Your companion world'}</div>
          </div>
          <span aria-hidden="true" style={{ color: C.link, fontSize: 14, whiteSpace: 'nowrap' }}>Enter ›</span>
        </div>
        {room && (
          <div style={{ position: 'relative', display: 'grid', placeItems: 'center', minHeight: 92, marginTop: 8 }}>
            <canvas ref={canvas} data-room-preview="true" data-preview-ready={readyKey === key ? 'true' : 'false'} aria-hidden="true" style={{ display: readyKey === key ? 'block' : 'none', width: '100%', maxWidth: 420, height: 'auto', maxHeight: 220, objectFit: 'contain' }} />
            {readyKey !== key && <span style={{ color: C.textSoft, fontSize: 13 }}>{failedKey === key ? 'Room preview unavailable. Open The Space to explore.' : 'Loading your room…'}</span>}
          </div>
        )}
      </button>
      <div style={{ padding: '2px 16px 14px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {living.slice(0, 3).map((c) => (
            <div key={c.id} style={{ flex: '1 1 125px', minWidth: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar comp={c} size={35} glow={false} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, overflowWrap: 'anywhere' }}>{c.name}</div>
                <div style={{ fontSize: 12, color: C.textSoft, overflowWrap: 'anywhere' }}>{currentActivity(c, now)}</div>
              </div>
            </div>
          ))}
        </div>
        {living.length > 0 && <div style={{ fontSize: 11.5, color: C.textSoft, marginTop: 8 }}>Simulated activities{living.length > 3 ? ` · +${living.length - 3} more in The Space` : ''}</div>}
        {!living.length && <div style={{ color: C.textSoft, fontSize: 13 }}>Explore your space at your own pace.</div>}
      </div>
    </section>
  );
}
