import React from 'react';
import { C } from '../theme.js';

export default function SearchBar({ search, setSearch, searchAll, setSearchAll, searching, totalResults, dayJump, jumpTo }) {
  return (
    <>
      {search != null && (
        <div style={{ borderBottom: `1px solid ${C.border}`, background: C.bg, position: 'relative', zIndex: 10 }}>
          <div style={{ padding: '8px 12px', display: 'flex', gap: 8, alignItems: 'center' }}>
            <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search messages, memories, letters…" style={{ flex: 1, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 50, padding: '8px 14px', fontSize: 13, color: C.text, outline: 'none' }} />
            <button aria-pressed={searchAll} onClick={() => setSearchAll((v) => !v)} style={{ background: searchAll ? `${C.glow1}22` : 'none', border: `1px solid ${searchAll ? C.glow1 : C.border}`, borderRadius: 50, padding: '6px 10px', fontSize: 11, color: searchAll ? C.glow1 : C.textSoft, cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: "'DM Sans',sans-serif" }}>All chats</button>
            {searching && <span style={{ fontSize: 11, color: C.textDim, whiteSpace: 'nowrap' }}>{totalResults} result{totalResults === 1 ? '' : 's'}</span>}
            <button aria-label="Close search" onClick={() => setSearch(null)} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 18, cursor: 'pointer', lineHeight: 1 }}>×</button>
          </div>
          {!searching && dayJump.length > 0 && (
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '0 12px 9px', WebkitOverflowScrolling: 'touch' }}>
              <span style={{ fontSize: 11.5, color: C.textDim, whiteSpace: 'nowrap', alignSelf: 'center', flexShrink: 0 }}>Jump to</span>
              {dayJump.map((d, i) => (
                <button key={i} onClick={() => jumpTo(d.idx)} style={{ flexShrink: 0, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 50, padding: '4px 11px', fontSize: 11, color: C.textSoft, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", whiteSpace: 'nowrap' }}>{d.label}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
