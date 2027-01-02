import React, { useEffect, useRef, useState } from 'react';
import { C } from '../../theme.js';
import { HOME, MAX_ROOMS, NAME_MAX, cleanName } from '../../lib/space/rooms.js';

const field = { minHeight: 44, borderRadius: 50, border: `1px solid ${C.border}`, background: C.surface, color: C.text, padding: '0 14px', font: "500 16px 'DM Sans',sans-serif", minWidth: 0 };
const row = { display: 'flex', alignItems: 'center', gap: 8 };

// Which room, its name, and one more. The name's box opens only when it is needed,
// so a phone keeps the room itself in view. While a room loads, the controls stay where
// they are and keep the keyboard's place: switched off, they would lose it (R3).
export default function RoomBar({ rooms, busy, onChoose, onRename, onAdd, onToday, onCheckIn, onChat }) {
  const here = rooms.list.find((r) => r.id === rooms.here), [naming, setNaming] = useState(false), [name, setName] = useState(''), button = useRef(null), was = useRef(false), ok = cleanName(name);
  useEffect(() => { setNaming(false); }, [rooms.here]);
  useEffect(() => { if (was.current && !naming) button.current?.focus(); was.current = naming; }, [naming]);
  const full = rooms.list.length >= MAX_ROOMS, off = busy || full;
  // Two devices can each add a "Sunroom 2": told apart here, both names stay as they were given.
  const label = (r) => { const same = rooms.list.filter((x) => x.name === r.name); return same.length > 1 ? `${r.name} (${same.indexOf(r) + 1})` : r.name; };
  return (
    <div style={{ padding: '0 14px 8px', display: 'flex', flexDirection: 'column', gap: 8, position: 'relative', zIndex: 5 }}>
      {naming
        ? <form aria-label="Rename room" style={row} onSubmit={(e) => { e.preventDefault(); if (ok) { onRename(ok); setNaming(false); } }} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setNaming(false); } }}>
          <input aria-label="Room name" autoFocus value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} style={{ ...field, flex: 1 }} />
          <button className="sp-chip" style={{ minHeight: 44 }} type="submit" data-main="" disabled={!ok}>Save name</button>
          <button className="sp-chip" style={{ minHeight: 44 }} type="button" onClick={() => setNaming(false)}>Cancel</button>
        </form>
        : <div style={row}>
          <select aria-label="Room" value={rooms.here} aria-busy={busy} onChange={(e) => onChoose(e.target.value)} style={{ ...field, flex: '1 1 0', maxWidth: 320, textOverflow: 'ellipsis' }}>{rooms.list.map((r) => <option key={r.id} value={r.id}>{label(r)}</option>)}</select>
          <button className="sp-chip" ref={button} style={{ minHeight: 44 }} onClick={() => { setName(here.name); setNaming(true); }}>Rename</button>
          <button className="sp-chip" style={{ minHeight: 44 }} data-off={off || undefined} aria-disabled={off} aria-describedby={full ? 'rooms-full' : undefined} onClick={() => !off && onAdd()}>Add Sunroom</button>
        </div>}
      {full && !naming && <div id="rooms-full" style={{ fontSize: 13, color: C.textSoft }}>The Space holds {MAX_ROOMS} rooms.</div>}
      {rooms.here !== HOME && !naming && <div role="group" aria-label="Room shortcuts" style={{ ...row, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {onToday && <button className="sp-chip" style={{ minHeight: 44 }} onClick={onToday}>Today’s tasks</button>}
        {onCheckIn && <button className="sp-chip" style={{ minHeight: 44 }} onClick={onCheckIn}>Check in</button>}
        {onChat && <button className="sp-chip" style={{ minHeight: 44 }} onClick={onChat}>Open Chat</button>}
      </div>}
    </div>);
}
