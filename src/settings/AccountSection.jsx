import React, { useState } from 'react';
import { deleteAccount } from '../lib/api.js';
import { section, card } from './ui.jsx';
import { C } from '../theme.js';
import AccountSecurity from '../components/AccountSecurity.jsx';

export default function AccountSection({ onSignOutAll, onEraseCloud, onReset, cloud, authed, email, sync, onEmail, onSignOut, onSignIn }) {
  const [acctMsg, setAcctMsg] = useState(null);   // { ok, text }
  async function signOutAll() {
    if (!window.confirm('Sign out every other device? This one stays signed in.')) return;
    try { await onSignOutAll(); setAcctMsg({ ok: true, text: 'Every other device is signed out.' }); } catch (e) { setAcctMsg({ text: 'Other devices weren’t signed out. Try again.' }); }
  }
  async function eraseCloud() {
    if (!window.confirm('Erase the synced copy and stop syncing?\n\nYour chats, companions and memories stay on this device. The copy on our servers, including its backup, mood history and calendar link, is erased, and you’re signed out here. Your account itself is kept. If you ever told a companion that you’re under 18, or sounded like it, the account keeps a small note of that, without your words.')) return;
    try { await onEraseCloud(); } catch (e) { setAcctMsg({ text: String(e.message || e) }); }
  }

  const [delBusy, setDelBusy] = useState(false);
  const [delErr, setDelErr] = useState(null);
  async function removeAccount() {
    try { if (!window.confirm('Permanently delete your account and ALL of your data from our servers? This cannot be undone.')) return; } catch (e) { /* headless */ }
    setDelErr(null); setDelBusy(true);
    try {
      await deleteAccount();
      await onReset?.({ accountDeleted: true });   // wipe this device and return to the start
    } catch (e) { setDelErr(String(e.message || e)); setDelBusy(false); }
  }

  return (
    <>
      {cloud && (
        <>
          <div style={{ height: 10 }} />
          {section('Account')}
          {authed ? (
            <>
              <div style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><div style={{ fontSize: 13 }}>{email || 'Signed in'}</div><div style={{ fontSize: 11, color: C.textDim }}>{sync === 'different' ? 'This device holds different companions than your account, so nothing is synced. To open the account’s, sign out and in again. Export a backup first if you want to keep these.' : sync === 'paused' ? 'Sync is paused for maintenance. Everything is saved on this device.' : sync === 'refused' ? 'This account can’t sync: its birth date is under 13.' : sync === 'outdated' ? 'Reload Other to keep syncing.' : sync === 'cleared' ? 'The synced copy was erased on another device.' : sync === 'error' ? 'Saved on this device. Will sync when the server is reachable.' : 'Synced across your devices'}</div></div>
                <span style={{ fontSize: 11, whiteSpace: 'nowrap', color: sync === 'synced' ? C.glow3 : sync === 'error' ? C.danger : C.textSoft }}>{sync === 'synced' ? '● Synced' : sync === 'paused' ? '○ Paused' : sync === 'outdated' ? '● Update needed' : sync === 'cleared' || sync === 'different' || sync === 'refused' ? '○ Not syncing' : sync === 'error' ? '● Not synced' : '○ Syncing…'}</span>
              </div>
              <AccountSecurity card={card} email={email} onEmail={onEmail} />
              <button onClick={onSignOut} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', color: C.text, fontFamily: "'DM Sans',sans-serif", display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><div style={{ fontSize: 13 }}>Sign out</div><div style={{ fontSize: 11, color: C.textDim }}>Keeps this device's copy; stops syncing</div></div>
                <span style={{ color: C.textDim }}>›</span>
              </button>
              {[[signOutAll, 'Sign out everywhere else', 'Ends every other sign-in to this account'], [eraseCloud, 'Erase the synced copy', 'Keeps everything on this device; stops syncing']].map(([fn, title, sub]) => (
                <button key={title} onClick={fn} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', color: C.text, fontFamily: "'DM Sans',sans-serif", display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><div style={{ fontSize: 13 }}>{title}</div><div style={{ fontSize: 11, color: C.textDim }}>{sub}</div></div>
                  <span style={{ color: C.textDim }}>›</span>
                </button>
              ))}
              {acctMsg && <div role="status" style={{ fontSize: 12, color: acctMsg.ok ? C.glow3 : C.danger, margin: '0 2px 8px' }}>{acctMsg.text}</div>}
              <button onClick={removeAccount} disabled={delBusy} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', border: `1px solid ${C.danger}33`, fontFamily: "'DM Sans',sans-serif", display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><div style={{ fontSize: 13, color: C.danger }}>{delBusy ? 'Deleting…' : 'Delete account'}</div><div style={{ fontSize: 11, color: C.textDim }}>Erase your account and all server data permanently</div></div>
                <span style={{ color: C.danger }}>›</span>
              </button>
              {delErr && <div style={{ fontSize: 11, color: C.danger, margin: '0 2px 8px' }}>{delErr}</div>}
            </>
          ) : (
            <button onClick={onSignIn} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", border: `1px solid ${C.glow1}55`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><div style={{ fontSize: 13, color: C.link, fontWeight: 500 }}>Sign in / Create account</div><div style={{ fontSize: 11, color: C.textDim }}>Sync your companions across devices</div></div>
              <span style={{ color: C.link }}>›</span>
            </button>
          )}
        </>
      )}
    </>
  );
}
