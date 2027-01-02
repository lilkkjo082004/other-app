import React from 'react';
import { C } from '../theme.js';
import { highlight } from './format.jsx';

// Search results from memories, letters, shared history and jokes.
export default function HistoryHits({ searching, histHits, q, decorated }) {
  return (
    <>
      {searching && histHits.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11.5, color: C.textDim, letterSpacing: 2, textTransform: 'uppercase', margin: '2px 4px 8px' }}>From your history</div>
          {histHits.map((h, i) => {
            const tag = h.kind === 'memory' ? `${h.who} remembers` : h.kind === 'letter' ? `Letter from ${h.who}` : h.kind === 'lore' ? 'Shared history' : 'Inside joke';
            const icon = h.kind === 'memory' ? '🧠' : h.kind === 'letter' ? '✉️' : h.kind === 'lore' ? '✦' : '😄';
            return (
              <div key={'h' + i} style={{ borderLeft: `2px solid ${h.color || C.glow1}`, paddingLeft: 11, marginBottom: 10 }}>
                <div style={{ fontSize: 11.5, color: C.textDim, marginBottom: 2 }}>{icon} {tag}</div>
                <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>{highlight(h.text, q)}</div>
              </div>
            );
          })}
          {decorated.length > 0 && <div style={{ fontSize: 11.5, color: C.textDim, letterSpacing: 2, textTransform: 'uppercase', margin: '14px 4px 4px' }}>Messages</div>}
        </div>
      )}
    </>
  );
}
