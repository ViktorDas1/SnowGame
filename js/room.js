// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Snow Shovel shared room engine. Runs unchanged in Node 24, Cloudflare
// Workers (Durable Object) and the browser (LocalTransport solo room).
// Dependencies: only pure helpers from ./rules.js and ./tech.js.
// Contract: docs/PROTOCOL.md

import {
  WORLD_W, WORLD_H, DURATION_DEFAULT_SEC, PLAYER_COLORS,
  MAX_PLAYERS, STREAK_WINDOW_MS, CATCHUP_SHARE,
  clamp, clampDurationSec, phaseForElapsed, resultsSecondsFor, flagTarget, createSnowGrid, clearCapsule,
  advanceSnow, resetSnow, flagUncovered, pickFlagSpot, median, findPoints, findBudget,
  sanitizeName, sanitizeSkin, sanitizeRoom,
} from './rules.js';
import { EFF_MAX_LEVEL, TECH_BRANCHES, branchNodes } from './tech.js';

const FLAG_RING = 1.35;       // capsule radius multiplier used by clearCapsule
const FLAG_MARGIN = 70;       // extra reach for the flag-near-capsule precheck
const CLOCK_EVERY_MS = 1000;
const MOVES_EVERY_MS = 100;
const MAX_DT = 0.5;

// Anti-cheat limits for online rooms, with slack for lag.
const TOP_SPEED = 560 * 1.5 * 1.25;
const REACH = 300;
const GADGET_COST = {
  sweep: branchNodes('gadgets').slice(0, 1).reduce((a, n) => a + n.cost, 0),
  plow: branchNodes('gadgets').slice(0, 4).reduce((a, n) => a + n.cost, 0),
};
const STROKE_KINDS = { dig: true, sweep: true, plow: true };
const EMOTE_COOLDOWN_MS = 1000;
const LOOK_KEYS = ['skin', 'trail', 'topper', 'bladeGlow', 'lanternGlow', 'nameColor', 'title'];
const LOOK_VALUE_RE = /^[a-z0-9_]{1,24}$/;

// ── Server-authoritative upgrade pricing ────────────────────────────────────
// A legal build is a prefix of each tech branch (tier N requires tiers 1..N-1).
// Enumerate every prefix combination once and build a table of the minimum
// total ◆ cost that reaches at least (eff, shovel) levels. The room compares
// the reported levels against the player's earned budget so a client cannot
// mint upgrades without digging flags.
function buildUpgradeCostTable() {
  const branches = TECH_BRANCHES.map((b) => branchNodes(b.id));
  let maxShovel = 0;
  for (const nodes of branches) {
    for (const node of nodes) maxShovel += Math.max(0, Math.trunc(node.effects.shovelLevel || 0));
  }
  let states = [{ eff: 0, shovel: 0, cost: 0 }];
  for (const nodes of branches) {
    const next = [];
    for (const st of states) {
      next.push(st); // buy zero tiers from this branch
      let cost = 0, eff = 0, shovel = 0;
      for (const node of nodes) {
        cost += node.cost;
        eff += Math.max(0, Math.trunc(node.effects.effLevel || 0));
        shovel += Math.max(0, Math.trunc(node.effects.shovelLevel || 0));
        next.push({
          eff: Math.min(EFF_MAX_LEVEL, st.eff + eff),
          shovel: Math.min(maxShovel, st.shovel + shovel),
          cost: st.cost + cost,
        });
      }
    }
    states = next;
  }
  const table = Array.from({ length: EFF_MAX_LEVEL + 1 }, () => new Array(maxShovel + 1).fill(Infinity));
  for (const st of states) {
    if (st.cost < table[st.eff][st.shovel]) table[st.eff][st.shovel] = st.cost;
  }
  // Suffix minimum: table[e][s] = cheapest build reaching >= e eff and >= s shovel.
  for (let e = EFF_MAX_LEVEL; e >= 0; e--) {
    for (let s = maxShovel; s >= 0; s--) {
      if (e < EFF_MAX_LEVEL && table[e + 1][s] < table[e][s]) table[e][s] = table[e + 1][s];
      if (s < maxShovel && table[e][s + 1] < table[e][s]) table[e][s] = table[e][s + 1];
    }
  }
  return { table, maxEff: EFF_MAX_LEVEL, maxShovel };
}

const UPGRADE_TABLE = buildUpgradeCostTable();

/** Highest legal shovel level in the Standard tech tree (sum of shovelLevel). */
export const SHOVEL_LEVEL_MAX = UPGRADE_TABLE.maxShovel;

/** Minimum ◆ cost of any legal tech build reaching at least (eff, shovel). */
export function minUpgradeCost(eff, shovel) {
  const e = clamp(Math.trunc(fin(eff) ?? 0), 0, UPGRADE_TABLE.maxEff);
  const s = clamp(Math.trunc(fin(shovel) ?? 0), 0, UPGRADE_TABLE.maxShovel);
  return UPGRADE_TABLE.table[e][s];
}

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

function emptyLook() {
  return {
    skin: null, trail: null, topper: null, bladeGlow: null, lanternGlow: null,
    nameColor: null, title: null,
  };
}

function sanitizeLookValue(v) {
  return typeof v === 'string' && LOOK_VALUE_RE.test(v) ? v : null;
}

function sanitizeLook(raw) {
  const look = emptyLook();
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const key of LOOK_KEYS) look[key] = sanitizeLookValue(raw[key]);
  }
  return look;
}

function cloneLook(look) {
  const out = emptyLook();
  if (look && typeof look === 'object') {
    for (const key of LOOK_KEYS) out[key] = sanitizeLookValue(look[key]);
  }
  return out;
}

function normalizeEmoteKey(key) {
  if (typeof key === 'number') {
    return Number.isInteger(key) && key >= 1 && key <= 8 ? String(key) : null;
  }
  if (typeof key === 'string' && /^[1-8]$/.test(key)) return key;
  return null;
}

function publicPlayer(p) {
  return {
    id: p.id, name: p.name, color: p.color, skin: p.skin, score: p.score, streak: p.streak,
    finds: p.finds, golden: p.golden, bestStreak: p.bestStreak, plowed: p.plowed,
    look: cloneLook(p.look),
  };
}

export class Room {
  // opts: { code, now=()=>Date.now(), random=Math.random, send=(clientId,msg)=>{} ,
  //         snapshot=null (from serialize()), onDirty=()=>{} }
  constructor(opts = {}) {
    const o = opts && typeof opts === 'object' ? opts : {};
    this._nowFn = typeof o.now === 'function' ? o.now : () => Date.now();
    this._randomFn = typeof o.random === 'function' ? o.random : Math.random;
    this._guard = !!o.guard; // online rooms: check that digging is physically possible
    this._sendFn = typeof o.send === 'function' ? o.send : () => {};
    this._dirtyFn = typeof o.onDirty === 'function' ? o.onDirty : () => {};
    this._rand = () => this._random();

    this.code = sanitizeRoom(o.code);
    this.grid = createSnowGrid();

    // Persistent room state.
    this.sessionId = 0;
    this.status = 'lobby'; // 'lobby' | 'running' | 'results'
    this.durationSec = DURATION_DEFAULT_SEC;
    this.lateJoin = true;
    this.catchup = false;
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
    this._votes = new Map(); // playerId -> durationSec
    this._lastTickAt = null;
    this._lastClockAt = 0;
    this._lastMovesAt = 0;
    this._movesDirty = false;
    this._emoteAt = new Map(); // playerId -> last emote now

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
      this._votes.delete(pid);
      this._emoteAt.delete(pid);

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
        case 'plow': this._handlePlow(player); break;
        case 'emote': this._handleEmote(player, msgObj, now); break;
        case 'move': this._handleMove(player, msgObj); break;
        case 'upgrade': this._handleUpgrade(player, msgObj); break;
        case 'bonus': this._handleBonus(player, msgObj); break;
        case 'start': this._handleStart(player, now); break;
        case 'end': this._handleEnd(player, now); break;
        case 'duration': this._handleDuration(player, msgObj); break;
        case 'vote': this._handleVote(player, msgObj); break;
        case 'settings': this._handleSettings(player, msgObj); break;
        case 'lobby': this._handleLobby(player, now); break;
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
        const ph = phaseForElapsed(elapsedSec, this.durationSec);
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
      }
      // Results persist until the host sends `lobby` or `start`.
    } catch { /* tick must never throw */ }
  }

  serialize() {
    const players = [];
    for (const p of this.players.values()) {
      players.push({
        id: p.id, name: p.name, color: p.color, skin: p.skin, look: cloneLook(p.look), score: p.score,
        eff: p.eff, shovel: p.shovel, bank: p.bank, streak: p.streak, lastFindAt: p.lastFindAt,
        finds: p.finds, golden: p.golden, bestStreak: p.bestStreak, plowed: p.plowed,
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
      durationSec: this.durationSec,
      lateJoin: this.lateJoin,
      catchup: this.catchup,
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
    this._votes.clear();
    this._emoteAt.clear();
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
    if (this.status === 'running' && !this.lateJoin) {
      this._send(cid, { t: 'error', code: 'late' });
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
    const skin = sanitizeSkin(msg.skin);
    const look = sanitizeLook(msg.look);
    if (!look.skin) look.skin = skin;
    const player = {
      id,
      name: sanitizeName(msg.name),
      color,
      skin,
      look,
      score: 0,
      eff: 0,
      shovel: 0,
      bank: 0,
      streak: 0,
      lastFindAt: 0,
      finds: 0,
      golden: 0,
      bestStreak: 0,
      plowed: 0,
      joins: 1,
      x: Math.round(WORLD_W / 2),
      y: Math.round(WORLD_H / 2),
      down: false,
      connected: true,
    };

    let grant = 0;
    if (this.status === 'running' && this.catchup) {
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

    const phaseNow = this.status === 'running'
      ? phaseForElapsed((now - this.startedAt) / 1000, this.durationSec)
      : null;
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
      durationSec: this.durationSec,
      lateJoin: this.lateJoin,
      catchup: this.catchup,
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

  _voteTallies() {
    const tally = new Map();
    for (const p of this.players.values()) {
      if (!p.connected) continue;
      const sec = this._votes.get(p.id);
      if (sec === undefined) continue;
      tally.set(sec, (tally.get(sec) || 0) + 1);
    }
    return [...tally.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([seconds, count]) => ({ seconds, count }));
  }

  _broadcastRoom() {
    this._broadcast({
      t: 'room',
      hostId: this.hostId,
      durationSec: this.durationSec,
      lateJoin: this.lateJoin,
      catchup: this.catchup,
      votes: this._voteTallies(),
    });
  }

  _broadcastClock(now) {
    const elapsed = this._elapsedMs(now) / 1000;
    const remaining = this._remainingMs(now) / 1000;
    const phase = this.status === 'running' ? phaseForElapsed(elapsed, this.durationSec) : null;
    this._broadcast({
      t: 'clock',
      now,
      status: this.status,
      durationSec: this.durationSec,
      lateJoin: this.lateJoin,
      catchup: this.catchup,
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
      durationSec: this.durationSec,
      lateJoin: this.lateJoin,
      catchup: this.catchup,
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
    this.endsAt = now + this.durationSec * 1000;
    this.resultsUntil = 0;
    this.phase = phaseForElapsed(0, this.durationSec);
    this._votes.clear();
    for (const p of this.players.values()) {
      p.score = 0;
      p.streak = 0;
      p.lastFindAt = 0;
      p.finds = 0;
      p.golden = 0;
      p.bestStreak = 0;
      p.plowed = 0;
      p.eff = 0;
      p.shovel = 0;
      p.bank = 0;
      p.moveAt = p.strokeAt = p.sweepAt = p.plowAt = 0;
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
    this.resultsUntil = now + resultsSecondsFor(this.durationSec) * 1000;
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

  _handleDuration(player, msg) {
    if (player.id !== this.hostId) return;
    if (this.status !== 'lobby') return;
    this.durationSec = clampDurationSec(msg.seconds);
    this._votes.clear();
    this._broadcastRoom();
    this._dirty();
  }

  _handleVote(player, msg) {
    if (this.status !== 'lobby') return;
    this._votes.set(player.id, clampDurationSec(msg.seconds));
    const connected = this._connectedPlayers();
    const tally = new Map();
    for (const p of connected) {
      const sec = this._votes.get(p.id);
      if (sec === undefined) continue;
      tally.set(sec, (tally.get(sec) || 0) + 1);
    }
    let majority = null;
    for (const [sec, count] of tally) {
      if (count > connected.length / 2) { majority = sec; break; }
    }
    if (majority !== null && majority !== this.durationSec) {
      this.durationSec = majority;
      this._dirty();
      // Keep the ballots so the room can see who voted for what; they clear
      // when the host sets a length manually, a round starts, or the lobby resets.
    }
    this._broadcastRoom();
  }

  _handleSettings(player, msg) {
    if (player.id !== this.hostId) return;
    if (this.status !== 'lobby') return;
    let changed = false;
    let valid = false;
    if (typeof msg.lateJoin === 'boolean') {
      valid = true;
      if (this.lateJoin !== msg.lateJoin) {
        this.lateJoin = msg.lateJoin;
        changed = true;
      }
    }
    if (typeof msg.catchup === 'boolean') {
      valid = true;
      if (this.catchup !== msg.catchup) {
        this.catchup = msg.catchup;
        changed = true;
      }
    }
    if (!valid) return;
    if (changed) this._dirty();
    this._broadcastRoom();
  }

  _handleLobby(player, now) {
    if (player.id !== this.hostId) return;
    if (this.status !== 'results') return;
    this.status = 'lobby';
    this.startedAt = 0;
    this.endsAt = 0;
    this.resultsUntil = 0;
    this.phase = null;
    this.flags = [];
    resetSnow(this.grid);
    for (const p of this.players.values()) {
      p.score = 0;
      p.streak = 0;
      p.lastFindAt = 0;
      p.finds = 0;
      p.golden = 0;
      p.bestStreak = 0;
      p.plowed = 0;
      p.eff = 0;
      p.shovel = 0;
      p.bank = 0;
    }
    this._votes.clear();
    this._broadcastSession(now);
    this._broadcastClock(now);
    this._dirty();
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
    if (this._guard && !this._possible(player, kind, x0, y0, x1, y1, r, now)) return;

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

  // A stroke must start near where the server last saw the shovel, be no longer or
  // wider than this player's gear allows, and use gadgets they could have paid for.
  _possible(p, kind, x0, y0, x1, y1, r, now) {
    const area = Math.pow(1.05, p.shovel || 0), dig = 52 * Math.sqrt(area) + 2, bank = Number(p.bank) || 0, len = Math.hypot(x1 - x0, y1 - y0);
    const from = Math.hypot(x0 - p.x, y0 - p.y), dt = Math.min(1.5, Math.max(0, (now - (p.strokeAt || 0)) / 1000));
    if (kind === 'plow') { if (bank < GADGET_COST.plow || !p.plowAt || now - p.plowAt > 26000 || from > 1500 || len > 420 || r > 80) return false; return true; }
    if (kind === 'sweep') { if (bank < GADGET_COST.sweep || from > REACH || len > 40 || r > dig * Math.sqrt(3) * 1.25 + 4) return false; if (p.sweepAt && now - p.sweepAt < 10000) return false; p.sweepAt = now; return true; }
    if (r > dig || from > REACH || len > TOP_SPEED * dt + 90) return false;
    p.strokeAt = now; p.x = x1; p.y = y1; return true;
  }

  _clientOf(playerId) {
    for (const [cid, pid] of this.clients) if (pid === playerId) return cid;
    return null;
  }

  _scoreFlag(player, flag, index, now) {
    const elapsedSec = (now - this.startedAt) / 1000;
    const phase = phaseForElapsed(elapsedSec, this.durationSec);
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
    player.bank = (Number(player.bank) || 0) + findBudget(points);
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
    let x = fin(msg.x), y = fin(msg.y);
    if (this._guard && x !== null && y !== null) {
      // the first report places the shovel; after that it can only travel, not teleport
      const now = this._now(), dt = Math.min(3, Math.max(0, (now - (player.moveAt || 0)) / 1000)), d = Math.hypot(x - player.x, y - player.y), max = TOP_SPEED * dt + 60;
      if (player.moveAt && d > max) { const k = max / d; x = player.x + (x - player.x) * k; y = player.y + (y - player.y) * k; }
      player.moveAt = now;
    }
    if (x !== null) player.x = clamp(x, 0, WORLD_W);
    if (y !== null) player.y = clamp(y, 0, WORLD_H);
    if (msg.down !== undefined) player.down = !!msg.down;
    const prevSkin = player.skin;
    if (typeof msg.skin === 'string') player.skin = sanitizeSkin(msg.skin);
    if (msg.look !== undefined) {
      const look = sanitizeLook(msg.look);
      if (!look.skin) look.skin = player.skin;
      player.look = look;
    } else if (player.skin !== prevSkin && player.look && player.look.skin === prevSkin) {
      // Keep the default mirrored look.skin in step when only legacy `skin` moves.
      player.look = { ...player.look, skin: player.skin };
    }
    this._movesDirty = true;
  }

  _handlePlow(player) {
    if (this.status !== 'running') return;
    if (player.plowed >= 1) return; // one plow run per round
    player.plowed = 1;
    player.plowAt = this._now();
    this._dirty();
  }

  _handleEmote(player, msg, now) {
    const key = normalizeEmoteKey(msg.key);
    if (!key) return;
    const last = this._emoteAt.get(player.id);
    if (last !== undefined && now - last < EMOTE_COOLDOWN_MS) return;
    this._emoteAt.set(player.id, now);
    this._broadcast({ t: 'emote', from: player.id, key });
  }

  _flushMoves(now) {
    this._movesDirty = false;
    this._lastMovesAt = now;
    const list = [];
    for (const p of this.players.values()) {
      if (!p.connected) continue;
      list.push({ id: p.id, x: p.x, y: p.y, down: p.down, skin: p.skin, look: cloneLook(p.look) });
    }
    if (!list.length) return;
    const msg = { t: 'moves', players: list };
    for (const [cid, pid] of this.clients) {
      if (pid && this.players.has(pid)) this._send(cid, msg);
    }
  }

  _handleUpgrade(player, msg) {
    if (this.status !== 'running') return;
    const rawEff = fin(msg.eff), rawShovel = fin(msg.shovel);
    const eff = rawEff !== null ? clamp(Math.round(rawEff), 0, EFF_MAX_LEVEL) : player.eff;
    const shovel = rawShovel !== null ? clamp(Math.round(rawShovel), 0, SHOVEL_LEVEL_MAX) : player.shovel;
    if (eff === player.eff && shovel === player.shovel) return;
    if (eff < player.eff || shovel < player.shovel) return; // no respec during a round
    // Levels must be reachable by a legal tech build within the ◆ budget the
    // server awarded this player for flag finds (never the client's claim).
    if (minUpgradeCost(eff, shovel) > (Number(player.bank) || 0)) return;
    player.eff = eff;
    player.shovel = shovel;
    this._dirty();
  }

  _handleBonus() {
    // Standard bonus points are server-awarded only (flag finds, catch-up grant).
    // The legacy client `bonus` message is ignored so no score can be injected.
  }

  // ------------------------------------------------------------ restore

  _restore(snap) {
    if (!snap || typeof snap !== 'object') { this._freshLobby(false); return; }
    const now = this._now();
    this.code = sanitizeRoom(snap.code || this.code);
    this.sessionId = intOr(snap.sessionId, 0, 0, 1e9);
    this.durationSec = clampDurationSec(snap.durationSec);
    this.lateJoin = typeof snap.lateJoin === 'boolean' ? snap.lateJoin : true;
    this.catchup = typeof snap.catchup === 'boolean' ? snap.catchup : false;
    this.nextFlagId = intOr(snap.nextFlagId, 1, 1, 1e12);
    this.nextPlayerNum = intOr(snap.nextPlayerNum, 1, 1, 1e12);
    this.joinCounter = intOr(snap.joinCounter, 0, 0, 1e12);
    this._votes.clear();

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
          look: sanitizeLook(raw.look),
          score: Math.max(0, Math.round(fin(raw.score) ?? 0)),
          eff: intOr(raw.eff, 0, 0, EFF_MAX_LEVEL),
          shovel: intOr(raw.shovel, 0, 0, SHOVEL_LEVEL_MAX),
          bank: intOr(raw.bank, 0, 0, 1e12),
          streak: intOr(raw.streak, 0, 0, 1e6),
          lastFindAt: fin(raw.lastFindAt) ?? 0,
          finds: intOr(raw.finds, 0, 0, 1e9),
          golden: intOr(raw.golden, 0, 0, 1e9),
          bestStreak: intOr(raw.bestStreak, 0, 0, 1e9),
          plowed: intOr(raw.plowed, 0, 0, 1),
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
      // Resume the session with saved players/flags/scores; snow starts fresh.
      this.status = 'running';
      this.startedAt = startedAt;
      this.endsAt = endedAt;
      this.phase = phaseForElapsed((now - startedAt) / 1000, this.durationSec);
      this._lastTickAt = now;
      this._lastClockAt = now;
      this._reconcileFlagsSilent(this.phase.id);
      return;
    }

    if (status === 'results') {
      // Results snapshots never expire; keep them while players remain.
      if (this.players.size > 0) {
        this.status = 'results';
        this.startedAt = startedAt;
        this.endsAt = endedAt;
        this.resultsUntil = wasResultsUntil > 0
          ? wasResultsUntil
          : (endedAt > 0 ? endedAt + resultsSecondsFor(this.durationSec) * 1000 : 0);
        this.flags = [];
        this.phase = null;
        return;
      }
      this._freshLobby(true);
      return;
    }

    if (status === 'running') {
      // Snapshot ended while the room was gone: show results with players,
      // otherwise fall back to a fresh lobby.
      if (endedAt > 0 && this.players.size > 0) {
        this.status = 'results';
        this.startedAt = startedAt;
        this.endsAt = endedAt;
        this.resultsUntil = endedAt + resultsSecondsFor(this.durationSec) * 1000;
        this.flags = [];
        this.phase = null;
        return;
      }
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
