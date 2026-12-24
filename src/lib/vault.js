// Private vault — encrypted notes and letters-to-self. Device-local only: never
// synced, never sent to the AI, never in an export.
//
// Notes are encrypted with AES-256-GCM. The key is derived from the user's
// passphrase with PBKDF2-HMAC-SHA-256 (random 16-byte salt) and lives only in
// memory while the vault is open; it is non-extractable and never stored. All
// of it is the browser's own Web Crypto. A wrong passphrase simply fails GCM
// authentication, so no passphrase hash is kept.
//
// Limits (also in docs/SECURITY_AND_PRIVACY.md): a short PIN can be guessed
// offline by someone holding a copy of the device's data, there is no recovery
// if the passphrase is forgotten, and an unlocked vault is readable by anything
// that can already run code in the page.
const KEY = 'other_vault_v2';
const OLD_PIN = 'other_vault_pin_v1', OLD_DATA = 'other_vault_entries_v1';
export const ITERATIONS = 600000;
export const MIN_PASSPHRASE = 8;
export const AUTO_LOCK_MS = 2 * 60 * 1000;

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u8) => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

async function deriveKey(passphrase, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// 'none' | 'legacy' (old PIN gate, notes still unencrypted) | 'encrypted'
export function vaultState() {
  if (read(KEY)?.v === 2) return 'encrypted';
  try { if (localStorage.getItem(OLD_PIN) || localStorage.getItem(OLD_DATA)) return 'legacy'; } catch (e) { /* storage blocked */ }
  return 'none';
}

// Encrypt and store. Throws if the write fails, so the UI never claims a note
// was saved when it wasn't. A fresh IV every time, as GCM requires.
async function write(session, entries) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, session.key, enc.encode(JSON.stringify(entries)));
  localStorage.setItem(KEY, JSON.stringify({ v: 2, kdf: 'PBKDF2-SHA256', iterations: session.iterations, salt: session.salt, iv: b64(iv), ct: b64(new Uint8Array(ct)) }));
}

export async function createVault(passphrase, entries = []) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const session = { key: await deriveKey(passphrase, salt, ITERATIONS), salt: b64(salt), iterations: ITERATIONS };
  await write(session, entries);
  return { session, entries };
}

// Returns { session, entries }, or null if the passphrase is wrong.
export async function unlockVault(passphrase) {
  const rec = read(KEY);
  if (!rec) return null;
  const session = { key: await deriveKey(passphrase, unb64(rec.salt), rec.iterations), salt: rec.salt, iterations: rec.iterations };
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(rec.iv) }, session.key, unb64(rec.ct));
    return { session, entries: JSON.parse(dec.decode(pt)) };
  } catch (e) { return null; }
}

export async function addEntry(session, list, text, ts = Date.now()) {
  const t = (text || '').trim();
  if (!t) return list;
  const next = [{ id: 'v' + crypto.randomUUID(), text: t, ts }, ...list];
  await write(session, next);
  return next;
}
export async function removeEntry(session, list, id) {
  const next = list.filter((e) => e.id !== id);
  await write(session, next);
  return next;
}
export const changePassphrase = (passphrase, entries) => createVault(passphrase, entries);

// Upgrade from the old vault: check the old PIN, encrypt under a new
// passphrase, prove the result can be read back, and only then erase the
// unencrypted notes.
export async function verifyOldPin(pin) {
  const rec = read(OLD_PIN);
  if (!rec) return true;                     // notes without a PIN record
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(rec.salt + pin));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('') === rec.hash;
}
export async function upgradeVault(passphrase) {
  const old = read(OLD_DATA);
  const entries = Array.isArray(old) ? old : [];
  await createVault(passphrase, entries);
  const check = await unlockVault(passphrase);
  if (!check || JSON.stringify(check.entries) !== JSON.stringify(entries)) { localStorage.removeItem(KEY); throw new Error('verification failed'); }
  localStorage.removeItem(OLD_DATA); localStorage.removeItem(OLD_PIN);
  return check;
}

export function resetVault() { for (const k of [KEY, OLD_PIN, OLD_DATA]) localStorage.removeItem(k); }
