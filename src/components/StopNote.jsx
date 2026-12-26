import React from 'react';
import { C } from '../theme.js';
import { helpFor, regionNow } from '../lib/help.js';

// Shown instead of adding something that could hurt someone (lib/actiongate.js). It
// doesn't guess what is going on: it says it wasn't added, and where help is.
export default function StopNote({ onClose }) {
  return (<div role="alert" style={{ background: C.surface, border: `1px solid ${C.borderLit}`, borderRadius: 14, padding: '12px 14px', margin: '0 0 12px', fontSize: 14, lineHeight: 1.55 }}>
    That wasn’t added. Other doesn’t save plans where someone could get hurt. If you or anyone else might be in danger, please reach a person:
    <ul style={{ margin: '8px 0', paddingLeft: 18 }}>{helpFor('self+danger', regionNow()).slice(0, 4).map((x) => <li key={x.name}>{x.href ? <a href={x.href} style={{ color: C.link }}>{x.name}</a> : x.name}: {x.detail}</li>)}</ul>
    <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', padding: 0, minHeight: 36, color: C.textSoft, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Close</button>
  </div>);
}
