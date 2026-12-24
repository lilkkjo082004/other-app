// Full reset: removes everything Other has stored in this browser, then checks
// that it is really gone. Every key the app writes starts with "other".
export const DATABASES = ['other-archive', 'other-ambiance'];

export function appKeys() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && /^other[_-]/.test(k)) out.push(k); }
  return out;
}

const dropDb = (name) => new Promise((resolve, reject) => {
  const r = indexedDB.deleteDatabase(name);
  r.onsuccess = () => resolve();
  r.onerror = () => reject(r.error);
  r.onblocked = () => reject(new Error('open in another tab'));
});

// Resolves only if everything was removed; otherwise throws naming what's left.
export async function wipeDevice() {
  const failed = [];
  for (const k of appKeys()) { try { localStorage.removeItem(k); } catch (e) { /* checked below */ } }
  failed.push(...appKeys());
  if (typeof indexedDB !== 'undefined') {
    let names = DATABASES;
    try { if (indexedDB.databases) names = [...new Set([...names, ...(await indexedDB.databases()).map((d) => d.name).filter((n) => /^other[_-]/.test(n || ''))])]; } catch (e) { /* use the known list */ }
    for (const n of names) { try { await dropDb(n); } catch (e) { failed.push(n); } }
  }
  if (failed.length) throw new Error('Some data could not be removed. Close other tabs with Other open, then try again.');
}
