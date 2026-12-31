// Keeps one session in step with the server. No React and no storage of its own,
// so two "devices" can be tested side by side.
//
//  - Nothing is uploaded until the cloud copy has been read.
//  - Every upload names the revision it was built on. If another device saved
//    first, the two copies are combined and sent again.
//  - A server that wants a newer app, or an older server that can't protect
//    private chats, gets nothing. The app keeps working on this device.
import { SCHEMA_VERSION, migrateSession, mergeSessions, verifyMigration, lastSaved, sameLife as related } from './conversations.js';
import { rulesForUpload } from './memoryrules.js';
import { recentOf, keepAge, withMarks } from './youth.js';

const KEEP = 600;                       // older messages stay in this device's archive
// Sensitive memories still waiting for a yes never leave the device.
const trim = (s) => ((s.messages || []).length > KEEP ? { ...s, messages: recentOf(s.messages, KEEP) } : s);
// Which room is open is this device's own (R6).
const noHere = (s) => { const r = s.spacePos?._room; if (!r || !('here' in r)) return s; const { here, ...rest } = r; return { ...s, spacePos: { ...s.spacePos, _room: rest } }; };
export const forUpload = (s) => { const r = rulesForUpload(s.memoryRules); return noHere(trim(r === s.memoryRules ? s : { ...s, memoryRules: r })); };
const living = (s) => !!s && (s.companions || []).some((c) => c.status !== 'deleted');

export class Sync {
  // api: { pull(since), push(body) } — both reject with { status, code } on failure
  // onIncoming(session): newer content to show and save on this device
  constructor({ api, onIncoming, onStatus, known = 0, remember = () => {}, retryMs = 60000 }) {
    Object.assign(this, { api, onIncoming, onStatus, known, remember, retryMs, base: null, pending: null, busy: false, stopped: false, dropBackup: false });
  }
  set(status) { if (this.status !== status) { this.status = status; this.onStatus?.(status); } }
  stop() { this.stopped = true; clearTimeout(this.timer); }
  retry(fn) { clearTimeout(this.timer); if (!this.stopped) this.timer = setTimeout(() => fn.call(this), this.retryMs); }

  // Accept a copy the server sent. Returns it upgraded, or null.
  adopt(r) {
    if (typeof r?.rev !== 'number') throw Object.assign(new Error('server is older than this app'), { code: 'server_outdated' });
    const cloud = r.state ? migrateSession(r.state) : null;
    if (r.state && !verifyMigration(r.state, cloud)) throw Object.assign(new Error('upgrade check failed'), { code: 'upgrade_failed' });
    this.base = { rev: r.rev, legacy_at: r.legacy_at || 0 };
    return cloud;
  }
  // What the account keeps about being under 18 (server/src/age.js), where this copy hasn't got it.
  marks(r, s) { const l = s && r?.age_notes?.length ? withMarks(s.messages, r.age_notes) : s?.messages; return l === s?.messages ? s : { ...s, messages: l }; }
  fail(e, again) {
    const final = e?.code === 'client_outdated' ? 'outdated' : e?.code === 'under_age' ? 'refused' : e?.status === 401 ? 'signed_out' : null;
    if (final) { this.stop(); this.set(final); return; }
    this.set(e?.code === 'sync_paused' ? 'paused' : 'error');
    this.retry(again);
  }

  // Read the cloud copy and combine it with this device's. `openedWith` is what
  // this device held before it opened: opening saves too, and that alone must
  // not make old data look new.
  async start(getLocal, openedWith) {
    if (this.busy || this.stopped) return;
    this.busy = true; this.getLocal = getLocal; this.opened = openedWith;
    try {
      const r = await this.api.pull();
      const cloud = this.adopt(r);
      if (this.stopped) return;
      const own = getLocal(), local = this.marks(r, own); if (local !== own && !living(cloud)) this.onIncoming(local, {});
      if (!cloud && r.rev > 0 && this.known > 0 && living(local)) {     // reset on another device
        this.base = null; this.busy = false; this.set('cleared'); return;
      }
      if (living(cloud)) {
        if (!living(local)) {      // said here and deleted here before it was ever synced: the rules stay
          const here = local && related(cloud, local) ? [...keepAge(local.messages || [], []), ...(local.messages || []).filter((m) => m?.kind === 'age')] : [], next = withMarks(cloud.messages, here); if (next === cloud.messages) this.onIncoming(cloud, { replace: true }); else { const all = { ...cloud, messages: next }; this.onIncoming(all, { replace: true }); this.pending = all; }
        }
        else if (!related(cloud, local)) { this.base = null; this.pending = null; this.busy = false; this.set('different'); return; }      // someone else's companions are never mixed in
        else {
          const cloudNewer = lastSaved(cloud) > lastSaved(openedWith);
          const merged = cloudNewer ? mergeSessions(cloud, local) : mergeSessions(local, cloud);
          this.onIncoming(merged, { cloudNewer, previous: local });
          this.pending = merged;
        }
      } else if (living(local)) this.pending = local;
      this.note();
    } catch (e) { this.busy = false; this.fail(e, () => this.start(getLocal, openedWith)); return; }
    this.busy = false;
    this.pump();
  }
  // "Sync this copy again", after a reset elsewhere.
  resume() { this.known = 0; return this.start(this.getLocal, this.opened); }
  note() { this.known = this.base.rev; this.remember(this.base.rev); }

  push(session) { this.pending = session; if (this.base) this.pump(); }
  async pump() {
    if (this.busy || this.stopped || !this.base) return;
    this.busy = true;
    try {
      for (let tries = 0; this.pending && !this.stopped; ) {
        const sending = this.pending; this.pending = null;
        try {
          const r = await this.api.push({ schema: SCHEMA_VERSION, knows: ['rooms'], base: this.base, state: forUpload(sending), ...(this.dropBackup ? { drop_backup: true } : {}) });
          if (typeof r?.rev !== 'number') throw Object.assign(new Error('server is older than this app'), { code: 'server_outdated' });
          this.base = { rev: r.rev, legacy_at: 0 }; this.dropBackup = false; this.note(); tries = 0;
          const l = this.getLocal?.(), all = this.marks(r, l); if (all !== l && living(l)) this.onIncoming(all, {});
        } catch (e) {
          this.pending = this.pending || sending;
          if (e?.code !== 'conflict' || ++tries > 5) throw e;
          const cloud = this.adopt(await this.api.pull());
          if (!cloud) { this.base = null; this.set('cleared'); return; }
          if (living(cloud) && living(this.pending) && !related(cloud, this.pending)) { this.base = null; this.pending = null; this.set('different'); return; }
          const merged = mergeSessions(this.pending, cloud);            // this device was just used
          this.pending = merged; this.onIncoming(merged, {});
        }
      }
      if (!this.stopped) this.set('synced');
    } catch (e) { this.fail(e, this.pump); } finally { this.busy = false; }
  }

  // Just before a companion is told anything: has another device changed something, such as a
  // memory that was forgotten there (T1)? A device that shows the app the whole time never
  // hears of it otherwise. Waits `ms` at most, and not at all when the account can't be
  // reached: talking never depends on it. True if the account was read, or needn't be.
  async fresh(ms = 1500) {
    if (this.stopped || !this.getLocal || ['error', 'paused', 'cleared', 'different'].includes(this.status)) return false;
    let over = false; const nap = (t) => new Promise((r) => setTimeout(r, t));
    const read = (async () => { while (!over && !this.stopped && (this.busy || !this.base || this.pending)) { if (['error', 'paused'].includes(this.status)) return false; await nap(20); } if (over || this.stopped) return false; return (await this.refresh()) !== false; })();
    const r = await Promise.race([read, nap(ms).then(() => false)]); over = true; return r;
  }

  // Coming back to the app: has another device saved since?
  async refresh() {
    if (this.busy || this.stopped || !this.base || this.pending) return;
    this.busy = true;
    try {
      const r = await this.api.pull(this.base.rev);
      if (!r.unchanged) {
        const cloud = this.adopt(r);
        if (!cloud) { this.base = null; this.set('cleared'); return; }
        if (living(cloud) && living(this.getLocal()) && !related(cloud, this.getLocal())) { this.base = null; this.set('different'); return; }
        this.note();
        this.onIncoming(mergeSessions(cloud, this.getLocal()), {});
      }
      this.set('synced');
    } catch (e) { if (e?.code === 'client_outdated' || e?.status === 401) this.fail(e); return false; } finally { this.busy = false; if (this.pending) this.pump(); }
  }
}
