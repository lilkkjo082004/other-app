import React, { useEffect, useState } from 'react';
import { C } from '../../theme.js';
import { loadCatalog, loadThemes, urlOf } from './assets.js';
import { MAX_ITEMS } from '../../lib/space/room.js';

// The decorating tray: furniture by kind and collection, walls and floors, and
// whole rooms. Decorating is free and unrelated to how close companions are.
const KINDS = [['all', 'All'], ['seating', 'Seating'], ['tables', 'Tables'], ['storage', 'Storage'], ['lighting', 'Lighting'], ['plants', 'Plants'], ['rugs', 'Rugs'], ['bedroom', 'Sleeping'], ['decor', 'Decor'], ['hobby', 'Hobbies']];

export default function DecorPanel({ layout, count, selected, canUndo, canRedo, notes, message, onCatalog, onAdd, onTurn, onRemove, onUndo, onRedo, onWalls, onFloor, onRoom, onSave, onCancel }) {
  const [themes, setThemes] = useState([]), [cat, setCat] = useState(null), [tab, setTab] = useState('furniture'), [kind, setKind] = useState('all'), [from, setFrom] = useState(layout.walls), [failed, setFailed] = useState(false);
  useEffect(() => { let live = true; (async () => { const list = await loadThemes(), c = await loadCatalog(list.map((t) => t.id)); if (live) { setThemes(list); setCat(c); onCatalog(c); } })().catch(() => live && setFailed(true)); return () => { live = false; }; /* once */ }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pieces = cat ? Object.values(cat).filter((a) => a.footprint && a.theme === from && (kind === 'all' || a.category === kind)) : [], full = count >= MAX_ITEMS;
  const kinds = cat ? KINDS.filter(([k]) => k === 'all' || Object.values(cat).some((a) => a.theme === from && a.category === k && a.footprint)) : [];
  const Tab = ({ id, children }) => <button role="tab" aria-selected={tab === id} className="sp-chip" data-on={tab === id || undefined} onClick={() => setTab(id)}>{children}</button>;
  const Look = ({ value, onPick, label, only = () => true }) => (
    <div role="radiogroup" aria-label={label}><div style={{ fontSize: 13, fontWeight: 600, margin: '2px 0 7px' }}>{label}</div>
      <div className="sp-row">{themes.filter(only).map((t) => <button key={t.id} role="radio" aria-checked={value === t.id} className="sp-chip" data-on={value === t.id || undefined} onClick={() => onPick(t.id)}><Swatch c={t.swatch} />{t.name}</button>)}</div></div>);
  return (
    <section className="sp-decor" aria-label="Decorate the room">
      <div className="sp-bar" role="toolbar" aria-label="Decorating tools">
      <div className="sp-row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        <div className="sp-row" style={{ flexWrap: 'nowrap' }}>
          <button className="sp-chip" onClick={onUndo} disabled={!canUndo}>Undo</button><button className="sp-chip" onClick={onRedo} disabled={!canRedo}>Redo</button>
        </div>
        <div className="sp-row" style={{ flexWrap: 'nowrap' }}><button className="sp-chip" onClick={onCancel}>Cancel</button><button className="sp-chip" data-main onClick={onSave}>Save room</button></div>
      </div>
      {(message || notes.length > 0) && <div role="status" className="sp-note">{message || notes[0].text}{!message && notes.length > 1 ? ` And ${notes.length - 1} more.` : ''}</div>}
      {selected ? (
        <div className="sp-row" style={{ alignItems: 'center' }}>
          <b style={{ fontSize: 13.5, flex: 1, minWidth: 120 }}>{selected.name}</b>
          <button className="sp-chip" onClick={onTurn} disabled={!selected.turned}>Turn</button><button className="sp-chip" onClick={onRemove}>Remove</button>
        </div>) : <div style={{ fontSize: 12.5, color: C.textSoft }}>Tap a piece in the room to move it, or add one from below.</div>}
      <div className="sp-row" role="tablist" aria-label="What to change"><Tab id="furniture">Furniture</Tab><Tab id="surfaces">Walls and floor</Tab><Tab id="rooms">Whole rooms</Tab></div>
      </div>
      <div className="sp-tray">
      {failed && <div role="alert" style={{ fontSize: 13, color: C.textSoft }}>The collections couldn’t load. Check your connection and open decorating again.</div>}
      {!cat && !failed && <div style={{ fontSize: 13, color: C.textSoft }}>Opening the collections…</div>}
      {cat && tab === 'furniture' && <>
        <div className="sp-scroll">{themes.map((t) => <button key={t.id} className="sp-chip" aria-pressed={from === t.id} data-on={from === t.id || undefined} onClick={() => { setFrom(t.id); setKind('all'); }}><Swatch c={t.swatch} />{t.name}</button>)}</div>
        <div className="sp-scroll">{kinds.map(([k, t]) => <button key={k} className="sp-chip" aria-pressed={kind === k} data-on={kind === k || undefined} onClick={() => setKind(k)}>{t}</button>)}</div>
        <div className="sp-scroll">{pieces.map((a) => (
          <button key={a.key} className="sp-piece" disabled={full} onClick={() => onAdd(a.key)} aria-label={`Add the ${a.name}`}><img src={urlOf(a, a.files.base)} alt="" loading="lazy" /><span>{a.name}</span></button>))}</div>
        {full && <div style={{ fontSize: 12.5, color: C.textSoft }}>The room holds {MAX_ITEMS} pieces. Remove one to add another.</div>}
      </>}
      {cat && tab === 'surfaces' && <><Look label="Walls and window" value={layout.walls} onPick={onWalls} /><Look label="Floor" value={layout.floor} onPick={onFloor} only={(t) => cat[`${t.id}:floor`] && cat[`${layout.walls}:floor`]} /></>}
      {cat && tab === 'rooms' && <div className="sp-scroll">{themes.map((t) => <button key={t.id} className="sp-room" onClick={() => onRoom(t.id)} aria-label={`Use the whole ${t.name} room`}><img src={urlOf(cat[`${t.id}:shell`], cat[`${t.id}:shell`].files.base)} alt="" loading="lazy" /><b>{t.name}</b><span>{t.mood}</span></button>)}</div>}
      </div>
    </section>
  );
}
const Swatch = ({ c }) => <span aria-hidden style={{ display: 'inline-flex', marginRight: 7 }}>{c.map((x, i) => <i key={x} style={{ width: 12, height: 12, borderRadius: '50%', background: x, marginLeft: i ? -5 : 0, border: '1px solid #0006' }} />)}</span>;
