import React, { useEffect, useState } from 'react';
import { C } from '../theme.js';
import * as api from '../lib/api.js';

const font = "'DM Sans',sans-serif";
// Settings > Account: confirm the email, change the password, download what the
// server holds.
export default function AccountSecurity({ card, email }) {
  const [info, setInfo] = useState(null), [open, setOpen] = useState(false), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ current: '', a: '', b: '' });
  useEffect(() => { api.accountInfo().then(setInfo).catch(() => {}); }, []);
  const run = async (fn, good) => { if (busy) return; setBusy(true); setMsg(null); try { await fn(); setMsg({ ok: true, text: good }); } catch (e) { setMsg({ text: e.message }); } setBusy(false); };
  const input = { width: '100%', boxSizing: 'border-box', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 9, padding: '10px 12px', color: C.text, fontSize: 16, fontFamily: font, marginTop: 8 };
  const row = { ...card, width: '100%', textAlign: 'left', cursor: 'pointer', color: C.text, fontFamily: font, display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
  const small = { background: `${C.glow1}22`, border: `1px solid ${C.glow1}`, borderRadius: 9, color: C.glow1, fontSize: 12.5, fontWeight: 600, padding: '8px 14px', cursor: 'pointer', fontFamily: font };
  async function save() {
    if (f.a !== f.b) { setMsg({ text: 'The new passwords don’t match.' }); return; }
    await run(async () => { await api.changePassword(f.current, f.a); setF({ current: '', a: '', b: '' }); setOpen(false); }, 'Password changed. Every other device was signed out.');
  }
  const download = () => run(async () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(await api.serverData(), null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `other-server-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'Downloaded. The file is readable, so keep it somewhere private.');
  return (<>
    {info?.email_on && !info.verified && (
      <div style={{ ...card, border: `1px solid ${C.glow1}55` }}>
        <div style={{ fontSize: 13 }}>Is {email} right?</div>
        <div style={{ fontSize: 12, color: C.textSoft, lineHeight: 1.5, margin: '2px 0 10px' }}>Confirm it so you can get back in if you forget your password. Anyone who can open that inbox could reset it.</div>
        <button disabled={busy} onClick={() => run(api.sendConfirmation, `Sent. Check ${email}, and its spam folder.`)} style={small}>Send confirmation email</button>
      </div>
    )}
    <button aria-expanded={open} onClick={() => setOpen(!open)} style={row}><div><div style={{ fontSize: 13 }}>Change password</div><div style={{ fontSize: 11, color: C.textDim }}>Signs out every other device</div></div><span style={{ color: C.textDim }}>{open ? '⌄' : '›'}</span></button>
    {open && (
      <form onSubmit={(e) => { e.preventDefault(); save(); }} style={card}>
        <input type="text" autoComplete="username" value={email} readOnly hidden />
        {[['current', 'Current password', 'current-password'], ['a', 'New password (8+ characters)', 'new-password'], ['b', 'New password again', 'new-password']].map(([k, label, ac]) => <input key={k} type="password" aria-label={label} placeholder={label} autoComplete={ac} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} style={{ ...input, marginTop: k === 'current' ? 0 : 8 }} />)}
        <button disabled={busy || !f.current || !f.a || !f.b} style={{ ...small, marginTop: 10 }}>{busy ? 'Saving…' : 'Save new password'}</button>
      </form>
    )}
    <button disabled={busy} onClick={download} style={row}><div><div style={{ fontSize: 13 }}>Download what our servers hold</div><div style={{ fontSize: 11, color: C.textDim }}>Your account, synced chats, moods and activity, as a file</div></div><span style={{ color: C.textDim }}>›</span></button>
    {msg && <div role={msg.ok ? 'status' : 'alert'} style={{ fontSize: 12.5, lineHeight: 1.5, color: msg.ok ? C.glow3 : C.danger, margin: '0 2px 10px' }}>{msg.text}</div>}
  </>);
}
