import React, { useEffect, useState } from 'react';
import { C } from '../../theme.js';
import { SURFACES, readHex } from '../../lib/space/paint.js';

const field = { minHeight: 44, borderRadius: 12, border: `1px solid ${C.border}`, background: C.surface, color: C.text, font: "500 16px 'DM Sans',sans-serif", minWidth: 0 };
const ALL = SURFACES.map(([k]) => k);

// Colours for one wall, the floor, all three, or the piece that is selected.
export default function PaintPanel({ paint = {}, selected, onPaint }) {
  const [target, setTarget] = useState('leftWall'), [text, setText] = useState(''), [wrong, setWrong] = useState(false);
  // Choosing a piece in the room means they want to change that piece.
  useEffect(() => { setTarget((t) => (selected ? 'piece' : t === 'piece' ? 'leftWall' : t)); }, [selected?.id]);
  const on = target === 'piece' && !selected ? 'leftWall' : target, keys = on === 'room' ? ALL : [on === 'piece' ? `item:${selected.id}` : on], now = keys.every((k) => paint[k] === paint[keys[0]]) ? paint[keys[0]] || '' : '';
  useEffect(() => { setText(now); setWrong(false); }, [now, on, selected?.id]);
  const apply = () => { const c = readHex(text); setWrong(!c); if (c) { setText(c); onPaint(keys, c); } };
  return (
    <form aria-label="Paint" noValidate onSubmit={(e) => { e.preventDefault(); apply(); }} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '8px 14px', background: C.card, borderTop: `1px solid ${C.border}` }}>
      <select aria-label="What to paint" value={on} onChange={(e) => setTarget(e.target.value)} style={{ ...field, flex: '1 1 104px', maxWidth: 260, padding: '0 10px' }}>
        {SURFACES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="room">Walls and floor</option>{selected && <option value="piece">{selected.name}</option>}
      </select>
      <input type="color" aria-label="Pick a color" value={now || '#a4b8aa'} onChange={(e) => onPaint(keys, e.target.value.toLowerCase(), true)} style={{ ...field, width: 52, padding: 4, flex: 'none', cursor: 'pointer' }} />
      <input aria-label="Custom hex color" aria-invalid={wrong} aria-describedby={wrong ? 'paint-wrong' : undefined} placeholder="#a4b8aa" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={9} value={text} onChange={(e) => { setText(e.target.value); setWrong(false); }} style={{ ...field, flex: '0 0 98px', padding: '0 8px', ...(wrong ? { borderColor: C.danger } : {}) }} />
      <button className="sp-chip" style={{ minHeight: 44 }} type="submit">Apply</button>
      <button className="sp-chip" style={{ minHeight: 44 }} type="button" disabled={!keys.some((k) => paint[k])} onClick={() => onPaint(keys, null)}>Reset paint</button>
      {wrong && <div id="paint-wrong" role="alert" style={{ flex: '1 0 100%', fontSize: 13, color: C.text }}>That isn’t a color code. Try one like #a4b8aa.</div>}
    </form>);
}
