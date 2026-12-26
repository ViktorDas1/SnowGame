// Snow Shovel — keeps an account's saves in step across devices.
const SKIP = new Set(['snowgame.name', 'snowgame.room', 'snowgame.muted', 'snowgame.moveMode', 'snowgame.prefs', 'snowgame.cloud', 'snowgame.draft']);
export function collect(store = localStorage) { const out = {}; for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k.startsWith('snowgame.') && !SKIP.has(k)) out[k] = store.getItem(k); } return out; }
export function apply(data, store = localStorage) { for (const k of Object.keys(collect(store))) store.removeItem(k); for (const [k, v] of Object.entries(data || {})) if (k.startsWith('snowgame.') && !SKIP.has(k) && typeof v === 'string') store.setItem(k, v); }
/** What to do when a device meets its account: 'pull', 'push', 'same' or 'ask'. */
export function decide({ rev, data }, local, meta, userId) {
  const mine = JSON.stringify(sorted(local)), empty = !progress(local); if (!rev) return empty ? 'same' : 'push'; if (mine === JSON.stringify(sorted(data))) return 'same';
  if (meta && meta.user === userId && meta.rev === rev) return 'push'; if (empty) return 'pull'; if (meta && meta.user === userId && meta.hash === hash(mine)) return 'pull'; return 'ask';
}
const sorted = (o) => Object.fromEntries(Object.entries(o || {}).sort(([a], [b]) => (a < b ? -1 : 1)));
export function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
export const hashOf = (d) => hash(JSON.stringify(sorted(d)));
/** Real progress, for the "which one?" question; null when a device is fresh. */
export function progress(d) { const j = (k) => { try { return JSON.parse((d || {})[k] || 'null') || {}; } catch (_) { return {}; } }, hub = j('snowgame.hub'), learn = j('snowgame.learn'), words = Object.values(learn.words || {}).filter((w) => w && w.s > 0).length, packs = j('snowgame.packs'), o = { euros: Math.round(hub.euros || 0), houses: Object.keys(hub.buildings || {}).length, words, packs: Array.isArray(packs) ? packs.length : 0, minutes: Math.round((hub.playSeconds || 0) / 60) }; return o.euros || o.houses || o.words || o.packs || o.minutes > 1 ? o : null; }

export class Cloud {
  /** app: { ask(mine, theirs) -> 'mine' | 'theirs', status(text), flush() } */
  constructor(app) { this.app = app; this.user = null; this.rev = 0; this.busy = false; this.on = false; }
  meta() { try { return JSON.parse(localStorage.getItem('snowgame.cloud') || 'null'); } catch (_) { return null; } }
  mark(data) { this.last = hashOf(data); localStorage.setItem('snowgame.cloud', JSON.stringify({ user: this.user, rev: this.rev, hash: this.last })); this.app.status('Progress saved'); }
  async start(userId) {
    this.user = userId; try { const r = await fetch('/api/progress', { credentials: 'same-origin' }); if (!r.ok) throw 0; await this.meet(await r.json()); } catch (_) { this.app.status('Saving on this device only'); return; }
    this.on = true; setInterval(() => this.push(), 45000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this.push(true); });
  }
  async meet(remote) {
    const local = collect(); let what = decide(remote, local, this.meta(), this.user); if (what === 'ask') what = (await this.app.ask(progress(local), progress(remote.data))) === 'mine' ? 'push' : 'pull'; this.rev = remote.rev;
    if (what === 'pull') { apply(remote.data); this.mark(remote.data); this.off = true; location.reload(); } else if (what === 'same') this.mark(local); else { this.on = true; this.last = null; await this.push(); }
  }
  async push(leaving = false) {
    if (!this.on || this.busy || this.off) return; this.app.flush(); const data = collect(); if (hashOf(data) === this.last) return; this.busy = true; const body = JSON.stringify({ rev: this.rev, data });
    try { const r = await fetch('/api/progress', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body, keepalive: leaving && body.length < 60000 }); const j = await r.json(); if (r.ok) { this.rev = j.rev; this.mark(data); } else if (r.status === 409) { this.busy = false; await this.meet(j); } else this.app.status(r.status === 401 ? 'Signed out' : 'Could not save. Trying again soon.'); } catch (_) { this.app.status('Offline. Saving on this device.'); } this.busy = false;
  }
}
