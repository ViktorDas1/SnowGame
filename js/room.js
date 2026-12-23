// Snow Shovel shared room engine. Runs unchanged in Node 24, Cloudflare
// Workers (Durable Object) and the browser (LocalTransport solo room).
// Dependency-free: imports only pure helpers from ./rules.js.
// Contract: docs/PROTOCOL.md

import {
  WORLD_W, WORLD_H, SESSION_SECONDS, RESULTS_SECONDS, PLAYER_COLORS,
  MAX_PLAYERS, STREAK_WINDOW_MS, CATCHUP_SHARE,
  clamp, phaseForElapsed, flagTarget, createSnowGrid, clearCapsule,
  advanceSnow, resetSnow, flagUncovered, pickFlagSpot, median, findPoints,
  sanitizeName, sanitizeSkin, sanitizeRoom,
} from './rules.js';

const FLAG_RING = 1.35;       // capsule radius multiplier used by clearCapsule
const FLAG_MARGIN = 70;       // extra reach for the flag-near-capsule precheck
const CLOCK_EVERY_MS = 1000;
const MOVES_EVERY_MS = 100;
const MAX_DT = 0.5;

const STROKE_KINDS = { dig: true, sweep: true, plow: true };

function fin(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function intOr(v, fallback, lo, hi) {
  const n = fin(v);
  if (n === null) return fallback;
  const i = Math.trunc(n);
  return clamp(i, lo, hi);
}

function distPointSegment(px, py, x0, y0, x1, y1) {
  const vx = x1 - x0;
  const vy = y1 - y0;
  const l2 = vx * vx + vy * vy;
  let t = 0;
  if (l2 > 0) {
    t = ((px - x0) * vx + (py - y0) * vy) / l2;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  const dx = px - (x0 + vx * t);
  const dy = py - (y0 + vy * t);
  return Math.sqrt(dx * dx + dy * dy);
}

function cloneFlag(f) {
  return { id: f.id, x: f.x, y: f.y, rot: f.rot, v: f.v, bonus: !!f.bonus };
}

function publicPlayer(p) {
  return {
    id: p.id, name: p.name, color: p.color, skin: p.skin, score: p.score, streak: p.streak,
    finds: p.finds, golden: p.golden, bestStreak: p.bestStreak,
  };
}

export class Room {
  // opts: { code, now=()=>Date.now(), random=Math.random, send=(clientId,msg)=>{} ,
  //         snapshot=null (from serialize()), onDirty=()=>{} }
  constructor(opts = {}) {
    const o = opts && typeof opts === 'object' ? opts : {};
    this._nowFn = typeof o.now === 'function' ? o.now : () => Date.now();
    this._randomFn = typeof o.random === 'function' ? o.random : Math.random;
    this._sendFn = typeof o.send === 'function' ? o.send : () => {};
    this._dirtyFn = typeof o.onDirty === 'function' ? o.onDirty : () => {};
    this._rand = () => this._random();

    this.code = sanitizeRoom(o.code);
    this.grid = createSnowGrid();

    // Persistent room state.
    this.sessionId = 0;
    this.status = 'lobby'; // 'lobby' | 'running' | 'results'
    this.startedAt = 0;
    this.endsAt = 0;
    this.resultsUntil = 0;
    this.phase = null;
    this.flags = [];
    this.nextFlagId = 1;
    this.nextPlayerNum = 1;
    this.joinCounter = 0;
    this.players = new Map(); // playerId -> player record
    this.clients = new Map(); // clientId -> playerId | null (pending hello)

    // Ephemeral runtime state.
    this._lastTickAt = null;
    this._lastClockAt = 0;
    this._lastMovesAt = 0;
    this._movesDirty = false;

    if (o.snapshot && typeof o.snapshot === 'object') {
      try { this._restore(o.snapshot); } catch { this._freshLobby(false); }
    }
  }

  // ---------------------------------------------------------------- helpers

  _now() {
    let n;
    try { n = Number(this._nowFn()); } catch { n = NaN; }
    return Number.isFinite(n) ? n : Date.now();
  }

  _random() {
    try {
      const r = Number(this._randomFn());
      return Number.isFinite(r) ? clamp(r, 0, 0.999999999) : 0.5;
    } catch {
      return 0.5;
    }
  }

  _send(clientId, msg) {
    try { this._sendFn(clientId, msg); } catch { /* transport errors are not ours */ }
  }

  _dirty() {
    try { this._dirtyFn(); } catch { /* persistence hook errors are swallowed */ }
  }

  get playerCount() {
    return this.players.size;
  }

  get hostId() {
    for (const p of this.players.values()) {
      if (p.connected) return p.id;
    }
    return null;
  }

  _connectedPlayers() {
    const out = [];
    for (const p of this.players.values()) if (p.connected) out.push(p);
    return out;
  }

  _publicPlayers() {
    const out = [];
    for (const p of this.players.values()) out.push(publicPlayer(p));
    return out;
  }

  _copyFlags() {
    return this.flags.map(cloneFlag);
  }

  _elapsedMs(now) {
    return this.status === 'running' ? Math.max(0, now - this.startedAt) : 0;
  }

  _remainingMs(now) {
    return this.status === 'running' ? Math.max(0, this.endsAt - now) : 0;
  }

  // Send to every connected client. `excludeClientId` skips one socket.
  _broadcast(msg, excludeClientId = null) {
    for (const [cid, pid] of this.clients) {
      if (cid === excludeClientId) continue;
      if (pid && this.players.has(pid)) this._send(cid, msg);
    }
  }

  _cleanupClient(clientId) {
    this.clients.delete(clientId);
  }

  // ------------------------------------------------------------ public API

  addClient(clientId) {
    try {
      if (clientId === null || clientId === undefined) return false;
      const cid = String(clientId);
      if (!this.clients.has(cid)) this.clients.set(cid, null);
      return true;
    } catch {
      return false;
    }
  }

  removeClient(clientId) {
    try {
      if (clientId === null || clientId === undefined) return;
      const cid = String(clientId);
      if (!this.clients.has(cid)) return;
      const pid = this.clients.get(cid);
      this.clients.delete(cid);
      if (!pid) return; // pending socket that never said hello
      const p = this.players.get(pid);
      if (!p) return;
      p.connected = false;
      this.players.delete(pid);

      if (this.players.size === 0) {
        // Last player gone: fresh lobby, bump sessionId so the next joiner
        // never inherits stale state.
        this._freshLobby(true);
        return;
      }

      if (this.status === 'running') this._reconcileFlags(this.phase ? this.phase.id : 'day');
      this._broadcastRoster();
      this._dirty();
    } catch { /* never throw on bad input */ }
  }

  receive(clientId, msgObj) {
    try {
      if (clientId === null || clientId === undefined) return;
      const cid = String(clientId);
      if (!this.clients.has(cid)) return;
      if (!msgObj || typeof msgObj !== 'object' || Array.isArray(msgObj)) return;
      const t = msgObj.t;
      if (typeof t !== 'string') return;
      const now = this._now();

      // ping is allowed for any known socket (even before hello)
      if (t === 'ping') {
        this._send(cid, { t: 'pong', ts: msgObj.ts === undefined ? null : msgObj.ts, now });
        return;
      }

      const pid = this.clients.get(cid);
      const player = pid ? this.players.get(pid) : null;

      if (t === 'hello') {
        if (player) return; // already greeted
        this._handleHello(cid, msgObj, now);
        return;
      }

      if (!player) return; // everything else requires a player

      switch (t) {
        case 'stroke': this._handleStroke(player, msgObj, now); break;
        case 'move': this._handleMove(player, msgObj); break;
        case 'upgrade': this._handleUpgrade(player, msgObj); break;
        case 'bonus': this._handleBonus(player, msgObj); break;
        case 'start': this._handleStart(player, now); break;
        case 'end': this._handleEnd(player, now); break;
        default: break; // unknown types ignored silently
      }
    } catch { /* malformed input is ignored silently */ }
  }

  tick(nowMs) {
    try {
      const arg = fin(nowMs);
      const now = arg !== null ? arg : this._now();
      let dt = 0;
      if (this._lastTickAt !== null) dt = clamp((now - this._lastTickAt) / 1000, 0, MAX_DT);
      this._lastTickAt = now;

      if (dt > 0) advanceSnow(this.grid, dt);

      if (this._movesDirty && now - this._lastMovesAt >= MOVES_EVERY_MS) {
        this._flushMoves(now);
      }

      if (this.status === 'running') {
        if (now >= this.endsAt) {
          this._endSession(now);
          return;
        }
        const elapsedSec = Math.max(0, (now - this.startedAt) / 1000);
        const ph = phaseForElapsed(elapsedSec);
        const prevId = this.phase ? this.phase.id : null;
        this.phase = ph;
        if (ph.id !== prevId) {
          this._broadcast({ t: 'phase', phase: { ...ph }, now });
          this._reconcileFlags(ph.id);
          this._dirty();
        } else if (flagTarget(this.players.size, ph.id) !== this.flags.length) {
          this._reconcileFlags(ph.id);
        }
        if (now - this._lastClockAt >= CLOCK_EVERY_MS) {
          this._lastClockAt = now;
          this._broadcastClock(now);
        }
      } else if (this.status === 'results') {
        if (now >= this.resultsUntil) {
          this._startSession(now);
        }
      }
    } catch { /* tick must never throw */ }
  }

  serialize() {
    const players = [];
    for (const p of this.players.values()) {
      players.push({
        id: p.id, name: p.name, color: p.color, skin: p.skin, score: p.score,
        eff: p.eff, shovel: p.shovel, streak: p.streak, lastFindAt: p.lastFindAt,
        finds: p.finds, golden: p.golden, bestStreak: p.bestStreak,
        joins: p.joins, x: p.x, y: p.y, down: p.down, connected: !!p.connected,
      });
    }
    return {
      v: 1,
      code: this.code,
      sessionId: this.sessionId,
      status: this.status,
      startedAt: this.startedAt,
      endsAt: this.endsAt,
      resultsUntil: this.resultsUntil,
      phaseId: this.phase ? this.phase.id : null,
      flags: this._copyFlags(),
      players,
      nextFlagId: this.nextFlagId,
      nextPlayerNum: this.nextPlayerNum,
      joinCounter: this.joinCounter,
    };
  }

  // Reset to a fresh empty lobby. Used when the last player leaves and by
  // the Durable Object host when a restored room has no reachable sockets.
  resetToLobby() {
    this._freshLobby(true);
  }

  // ------------------------------------------------------------ internals

  _freshLobby(bumpSession) {
    if (bumpSession) this.sessionId += 1;
    this.status = 'lobby';
    this.startedAt = 0;
    this.endsAt = 0;
    this.resultsUntil = 0;
    this.phase = null;
    this.flags = [];
    this.players.clear();
    this.clients.clear();
    if (this.grid) resetSnow(this.grid);
    this._lastTickAt = null;
    this._lastClockAt = 0;
    this._lastMovesAt = 0;
    this._movesDirty = false;
    this._dirty();
  }

  _handleHello(cid, msg, now) {
    if (this.players.size >= MAX_PLAYERS) {
      this._send(cid, { t: 'error', code: 'full' });
      this.clients.delete(cid);
      return;
    }

    const requestedColor = typeof msg.color === 'string' ? msg.color.trim().toLowerCase() : '';
    const taken = new Set();
    for (const p of this.players.values()) if (p.connected) taken.add(String(p.color).toLowerCase());

    let color = null;
    if (requestedColor) {
      for (const c of PLAYER_COLORS) {
        if (c.toLowerCase() === requestedColor && !taken.has(c.toLowerCase())) { color = c; break; }
      }
    }
    if (!color) {
      const start = this.joinCounter % PLAYER_COLORS.length;
      for (let i = 0; i < PLAYER_COLORS.length; i++) {
        const c = PLAYER_COLORS[(start + i) % PLAYER_COLORS.length];
        if (!taken.has(c.toLowerCase())) { color = c; break; }
      }
      if (!color) color = PLAYER_COLORS[start];
    }

    const usedNums = new Set();
    for (const p of this.players.values()) {
      const m = /^p(\d+)$/.exec(p.id);
      if (m) usedNums.add(Number(m[1]));
    }
    let num = this.nextPlayerNum;
    while (usedNums.has(num)) num++;
    this.nextPlayerNum = num + 1;

    const id = 'p' + num;
    const player = {
      id,
      name: sanitizeName(msg.name),
      color,
      skin: sanitizeSkin(msg.skin),
      score: 0,
      eff: 0,
      shovel: 0,
      streak: 0,
      lastFindAt: 0,
      finds: 0,
      golden: 0,
      bestStreak: 0,
      joins: 1,
      x: Math.round(WORLD_W / 2),
      y: Math.round(WORLD_H / 2),
      down: false,
      connected: true,
    };

    let grant = 0;
    if (this.status === 'running') {
      const elapsedSec = (now - this.startedAt) / 1000;
      let leader = 0;
      for (const p of this.players.values()) if (p.score > leader) leader = p.score;
      if (elapsedSec >= 3 && leader > 0) {
        grant = Math.floor(leader * CATCHUP_SHARE);
        if (grant > 0) player.score = grant;
      }
    }

    this.joinCounter += 1;
    this.players.set(id, player);
    this.clients.set(cid, id);

    const phaseNow = this.status === 'running' ? phaseForElapsed((now - this.startedAt) / 1000) : null;
    if (phaseNow) this.phase = phaseNow;

    // Reconcile flag count for the new player count before greeting, so the
    // welcome already carries the full list; existing clients get the delta.
    if (this.status === 'running') {
      this._reconcileFlags(this.phase ? this.phase.id : 'day', cid);
    }

    this._send(cid, {
      t: 'welcome',
      you: { ...player },
      youId: id,
      code: this.code,
      hostId: this.hostId,
      status: this.status,
      now,
      sessionId: this.sessionId,
      startedAt: this.startedAt,
      endsAt: this.endsAt,
      resultsUntil: this.resultsUntil,
      phase: phaseNow ? { ...phaseNow } : null,
      players: this._publicPlayers(),
      flags: this._copyFlags(),
      grant,
    });

    this._broadcastRoster();
    this._dirty();
  }

  _broadcastRoster() {
    const players = this._publicPlayers();
    this._broadcast({ t: 'roster', players, hostId: this.hostId, count: this.players.size });
  }

  _broadcastClock(now) {
    const elapsed = this._elapsedMs(now) / 1000;
    const remaining = this._remainingMs(now) / 1000;
    const phase = this.status === 'running' ? phaseForElapsed(elapsed) : null;
    this._broadcast({
      t: 'clock',
      now,
      status: this.status,
      elapsed,
      remaining,
      phase: phase ? { ...phase } : null,
      players: this._publicPlayers(),
      flagsActive: this.flags.length,
    });
  }

  _broadcastSession(now) {
    this._broadcast({
      t: 'session',
      status: this.status,
      sessionId: this.sessionId,
      startedAt: this.startedAt,
      endsAt: this.endsAt,
      resultsUntil: this.resultsUntil,
      phase: this.phase ? { ...this.phase } : null,
      flags: this._copyFlags(),
      now,
      hostId: this.hostId,
      players: this._publicPlayers(),
    });
  }

  _newFlag(phaseId) {
    const spot = pickFlagSpot(this._rand, this.flags, phaseId);
    const id = this.nextFlagId;
    this.nextFlagId += 1;
    return { id, x: spot.x, y: spot.y, rot: spot.rot, v: spot.v, bonus: !!spot.bonus };
  }

  // Bring the live flag count in line with flagTarget(players, phaseId).
  _reconcileFlags(phaseId, excludeClientId = null) {
    const target = flagTarget(this.players.size, phaseId || 'day');
    let changed = false;
    let removed = false;
    const added = [];
    if (this.flags.length > target) {
      this.flags.splice(target);
      changed = true;
      removed = true;
    }
    while (this.flags.length < target) {
      const flag = this._newFlag(phaseId || 'day');
      this.flags.push(flag);
      added.push(flag);
      changed = true;
    }
    if (!changed) return;
    if (added.length && !removed) {
      // Additions only: announce each new flag.
      for (const flag of added) {
        this._broadcast({ t: 'flagSpawn', flag: cloneFlag(flag) }, excludeClientId);
      }
    } else {
      this._broadcast({ t: 'flags', flags: this._copyFlags() }, excludeClientId);
    }
  }

  _startSession(now) {
    this.sessionId += 1;
    this.status = 'running';
    this.startedAt = now;
    this.endsAt = now + SESSION_SECONDS * 1000;
    this.resultsUntil = 0;
    this.phase = phaseForElapsed(0);
    for (const p of this.players.values()) {
      p.score = 0;
      p.streak = 0;
      p.lastFindAt = 0;
      p.finds = 0;
      p.golden = 0;
      p.bestStreak = 0;
      p.eff = 0;
      p.shovel = 0;
    }
    resetSnow(this.grid);
    this.flags = [];
    const target = flagTarget(this.players.size, this.phase.id);
    for (let i = 0; i < target; i++) this.flags.push(this._newFlag(this.phase.id));
    this._lastClockAt = now;
    this._lastTickAt = now;
    this._movesDirty = false;
    this._lastMovesAt = now;
    this._broadcastSession(now);
    this._dirty();
  }

  _endSession(now) {
    this.status = 'results';
    this.resultsUntil = now + RESULTS_SECONDS * 1000;
    this.flags = [];
    this.phase = null;
    this._broadcastSession(now);
    this._broadcastClock(now);
    this._dirty();
  }

  _handleStart(player, now) {
    if (player.id !== this.hostId) return;
    if (this.status !== 'lobby' && this.status !== 'results') return;
    this._startSession(now);
  }

  _handleEnd(player, now) {
    if (player.id !== this.hostId) return;
    if (this.status !== 'running') return;
    this._endSession(now);
  }

  _handleStroke(player, msg, now) {
    if (this.status !== 'running') return;
    const nx0 = fin(msg.x0), ny0 = fin(msg.y0), nx1 = fin(msg.x1), ny1 = fin(msg.y1);
    const nr = fin(msg.r), nhold = fin(msg.hold);
    if (nx0 === null || ny0 === null || nx1 === null || ny1 === null || nr === null || nhold === null) return;
    const x0 = clamp(nx0, 0, WORLD_W);
    const y0 = clamp(ny0, 0, WORLD_H);
    const x1 = clamp(nx1, 0, WORLD_W);
    const y1 = clamp(ny1, 0, WORLD_H);
    const r = clamp(nr, 8, 180);
    const hold = clamp(nhold, 0, 60);
    const kind = typeof msg.kind === 'string' && STROKE_KINDS[msg.kind] ? msg.kind : 'dig';

    // Broadcast the sweep to everyone else first.
    this._broadcast({ t: 'stroke', from: player.id, x0, y0, x1, y1, r, hold, kind }, this._clientOf(player.id));

    const bank = kind === 'plow' ? 0.12 : 0.15;
    const ringMul = kind === 'plow' ? 1.22 : 1.35;
    clearCapsule(this.grid, x0, y0, x1, y1, r, hold, bank, ringMul);

    const reach = r * FLAG_RING + FLAG_MARGIN;
    const candidates = [];
    for (const f of this.flags) {
      if (distPointSegment(f.x, f.y, x0, y0, x1, y1) <= reach) candidates.push(f);
    }
    let scored = false;
    for (const f of candidates) {
      const idx = this.flags.indexOf(f);
      if (idx < 0) continue;
      if (!flagUncovered(this.grid, f)) continue;
      this._scoreFlag(player, f, idx, now);
      scored = true;
    }
    if (scored) this._dirty();
  }

  _clientOf(playerId) {
    for (const [cid, pid] of this.clients) if (pid === playerId) return cid;
    return null;
  }

  _scoreFlag(player, flag, index, now) {
    const elapsedSec = (now - this.startedAt) / 1000;
    const phase = phaseForElapsed(elapsedSec);
    const streak = (player.streak > 0 && player.lastFindAt > 0 && now - player.lastFindAt <= STREAK_WINDOW_MS)
      ? player.streak + 1 : 1;
    const scores = [];
    for (const p of this.players.values()) scores.push(p.score);
    const trailing = this.players.size >= 2 && player.score < median(scores);
    const points = findPoints({
      value: flag.v,
      phaseMult: phase.mult,
      effLevel: player.eff,
      streak,
      trailing,
    });
    player.score += points;
    player.streak = streak;
    player.lastFindAt = now;
    player.finds += 1;
    if (flag.bonus) player.golden += 1;
    if (streak > player.bestStreak) player.bestStreak = streak;

    // Replacement flag: exclude the flag being replaced from spacing checks.
    const others = this.flags.filter((_, i) => i !== index);
    const spot = pickFlagSpot(this._rand, others, phase.id);
    const repId = this.nextFlagId;
    this.nextFlagId += 1;
    const next = { id: repId, x: spot.x, y: spot.y, rot: spot.rot, v: spot.v, bonus: !!spot.bonus };
    if (index >= 0 && index < this.flags.length) this.flags[index] = next;

    this._broadcast({
      t: 'flagDown',
      id: flag.id,
      by: player.id,
      name: player.name,
      points,
      value: flag.v,
      bonus: !!flag.bonus,
      x: flag.x,
      y: flag.y,
      streak,
      trailing,
      next: cloneFlag(next),
    });
  }

  _handleMove(player, msg) {
    const x = fin(msg.x), y = fin(msg.y);
    if (x !== null) player.x = clamp(x, 0, WORLD_W);
    if (y !== null) player.y = clamp(y, 0, WORLD_H);
    if (msg.down !== undefined) player.down = !!msg.down;
    if (typeof msg.skin === 'string') player.skin = sanitizeSkin(msg.skin);
    this._movesDirty = true;
  }

  _flushMoves(now) {
    this._movesDirty = false;
    this._lastMovesAt = now;
    const list = [];
    for (const p of this.players.values()) {
      if (!p.connected) continue;
      list.push({ id: p.id, x: p.x, y: p.y, down: p.down, skin: p.skin });
    }
    if (!list.length) return;
    const msg = { t: 'moves', players: list };
    for (const [cid, pid] of this.clients) {
      if (pid && this.players.has(pid)) this._send(cid, msg);
    }
  }

  _handleUpgrade(player, msg) {
    const eff = fin(msg.eff), shovel = fin(msg.shovel);
    let changed = false;
    if (eff !== null) { player.eff = clamp(Math.round(eff), 0, 10); changed = true; }
    if (shovel !== null) { player.shovel = clamp(Math.round(shovel), 0, 50); changed = true; }
    if (changed) this._dirty();
  }

  _handleBonus(player, msg) {
    const amt = fin(msg.amount);
    if (amt === null) return;
    const amount = clamp(Math.trunc(amt), 0, 500);
    if (amount <= 0) return;
    if (this.status !== 'running') return;
    player.score += amount;
    this._dirty();
  }

  // ------------------------------------------------------------ restore

  _restore(snap) {
    if (!snap || typeof snap !== 'object') { this._freshLobby(false); return; }
    const now = this._now();
    this.code = sanitizeRoom(snap.code || this.code);
    this.sessionId = intOr(snap.sessionId, 0, 0, 1e9);
    this.nextFlagId = intOr(snap.nextFlagId, 1, 1, 1e12);
    this.nextPlayerNum = intOr(snap.nextPlayerNum, 1, 1, 1e12);
    this.joinCounter = intOr(snap.joinCounter, 0, 0, 1e12);

    // Restore players as disconnected ghosts (sockets are gone).
    this.players.clear();
    if (Array.isArray(snap.players)) {
      for (const raw of snap.players) {
        if (!raw || typeof raw !== 'object') continue;
        const id = typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 24) : null;
        if (!id || this.players.has(id)) continue;
        const color = PLAYER_COLORS.includes(raw.color) ? raw.color : PLAYER_COLORS[this.players.size % PLAYER_COLORS.length];
        this.players.set(id, {
          id,
          name: sanitizeName(raw.name),
          color,
          skin: sanitizeSkin(raw.skin),
          score: Math.max(0, Math.round(fin(raw.score) ?? 0)),
          eff: intOr(raw.eff, 0, 0, 10),
          shovel: intOr(raw.shovel, 0, 0, 50),
          streak: intOr(raw.streak, 0, 0, 1e6),
          lastFindAt: fin(raw.lastFindAt) ?? 0,
          finds: intOr(raw.finds, 0, 0, 1e9),
          golden: intOr(raw.golden, 0, 0, 1e9),
          bestStreak: intOr(raw.bestStreak, 0, 0, 1e9),
          joins: intOr(raw.joins, 1, 0, 1e6),
          x: clamp(fin(raw.x) ?? WORLD_W / 2, 0, WORLD_W),
          y: clamp(fin(raw.y) ?? WORLD_H / 2, 0, WORLD_H),
          down: !!raw.down,
          connected: false,
        });
        const m = /^p(\d+)$/.exec(id);
        if (m && Number(m[1]) >= this.nextPlayerNum) this.nextPlayerNum = Number(m[1]) + 1;
      }
    }
    this.joinCounter = Math.max(this.joinCounter, this.players.size);

    this.flags = [];
    if (Array.isArray(snap.flags)) {
      for (const raw of snap.flags) {
        if (!raw || typeof raw !== 'object') continue;
        const fid = fin(raw.id);
        const x = fin(raw.x), y = fin(raw.y);
        if (fid === null || x === null || y === null) continue;
        if (fid >= this.nextFlagId) this.nextFlagId = Math.floor(fid) + 1;
        this.flags.push({
          id: fid,
          x: clamp(x, 0, WORLD_W),
          y: clamp(y, 0, WORLD_H),
          rot: fin(raw.rot) ?? 0,
          v: clamp(intOr(raw.v, 1, 1, 3), 1, 3),
          bonus: !!raw.bonus,
        });
      }
    }

    this.resultsUntil = 0;
    this.startedAt = 0;
    this.endsAt = 0;
    this.phase = null;
    resetSnow(this.grid);
    this._lastTickAt = null;
    this._lastClockAt = 0;
    this._lastMovesAt = 0;
    this._movesDirty = false;
    this.clients.clear();

    const startedAt = fin(snap.startedAt) ?? 0;
    const endedAt = fin(snap.endsAt) ?? 0;
    const wasResultsUntil = fin(snap.resultsUntil) ?? 0;
    const status = snap.status;

    if (status === 'running' && endedAt > 0 && startedAt > 0 && now < endedAt) {
      // Resume the hour with saved players/flags/scores; snow starts fresh.
      this.status = 'running';
      this.startedAt = startedAt;
      this.endsAt = endedAt;
      this.phase = phaseForElapsed((now - startedAt) / 1000);
      this._lastTickAt = now;
      this._lastClockAt = now;
      this._reconcileFlagsSilent(this.phase.id);
      return;
    }

    if (status === 'running' || status === 'results') {
      let until = status === 'results' && wasResultsUntil > 0
        ? wasResultsUntil
        : (endedAt > 0 ? endedAt + RESULTS_SECONDS * 1000 : 0);
      if (now < until && this.players.size > 0) {
        this.status = 'results';
        this.startedAt = startedAt;
        this.endsAt = endedAt;
        this.resultsUntil = until;
        this.flags = [];
        this.phase = null;
        return;
      }
      // Expired: fresh lobby, bumped session id.
      this._freshLobby(true);
      return;
    }

    // Snapshot was a lobby: empty lobby, no players, keep sessionId.
    this._freshLobby(false);
  }

  // Reconcile flags during restore without broadcasting.
  _reconcileFlagsSilent(phaseId) {
    const target = flagTarget(this.players.size, phaseId || 'day');
    if (this.flags.length > target) this.flags.splice(target);
    while (this.flags.length < target) this.flags.push(this._newFlag(phaseId || 'day'));
  }
}
