// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Shared rules for Snow Shovel — imported by the browser client, the local
// solo room, the Cloudflare Durable Object, and the Node tests.
// Pure ES module, no DOM, no platform APIs.

export const WORLD_W = 4800;
export const WORLD_H = 3200;
export const CELL = 8;
export const COLS = Math.ceil(WORLD_W / CELL); // 600
export const ROWS = Math.ceil(WORLD_H / CELL); // 400
export const CELL_COUNT = COLS * ROWS;

export const MAX_PLAYERS = 30;
export const SESSION_SECONDS = 3600;
export const RESULTS_SECONDS = 45;
export const DURATION_DEFAULT_SEC = 1200;
export const DURATION_MIN_SEC = 60;
export const DURATION_MAX_SEC = 7200;
export const DURATION_STEP_SEC = 6;

export const MAX_D = 1.6;
export const REFILL_HOLD = 2;
export const REFILL_TIME = 10;
export const FOUND_COVER = 0.55;
export const FLAG_W = 88;
export const FLAG_H = FLAG_W * (500 / 720);
export const FLAG_HALF_W = FLAG_W * (300 / 720);
export const FLAG_HALF_H = FLAG_H * (195 / 500);

export const SWEEP_MULT = 3;
export const SWEEP_HOLD = 20;
export const SWEEP_COOLDOWN = 15;
export const SWEEP_COST = 20;
export const SHOVEL_AREA_GAIN = 1.05;
export const SHOVEL_COST_START = 10;
export const EFF_COST_START = 15;
export const UAV_COST = 30;
export const PLOWER_COST = 100;
export const PLOWER_COST_MULT = 10;
export const PLOWER_TIME = 20;
export const PLOWER_R = 78;
export const PLOWER_HOLD = 40;
export const PLOWER_ROWS = 8;
export const PLOWER_REGION_W = 1900;
export const PLOWER_REGION_H = 1100;
export const UAV_RING_RADIUS = 420;

export const CRATE_SPAWN_DELAY_MIN = 22;
export const CRATE_SPAWN_DELAY_MAX = 48;
export const CRATE_LIFETIME = 90;

export const TRAILING_BONUS = 1.25;
export const STREAK_WINDOW_MS = 25000;
export const STREAK_STEP = 0.15;
export const STREAK_CAP = 5;
export const CATCHUP_SHARE = 0.2;

export const BASE_POINTS = 3000;
export const EFF_STEP = 0.25;
export const EFF_MAX_LEVEL = 10;
export const MULT_SOFT_CAP = 2;
export const MULT_HARD_CAP = 8;
export const SOFT_DR_FACTOR = 0.5;

// In-place phases of the hour. start/end are seconds from the session start.
export const PHASES = [
  { id: 'day', name: 'Day', start: 0, end: 600, mult: 1, lantern: 0,
    desc: 'clear skies — find the flags' },
  { id: 'dusk', name: 'Dusk', start: 600, end: 1320, mult: 1, lantern: 0,
    desc: 'long shadows roll in' },
  { id: 'night', name: 'Night', start: 1320, end: 2100, mult: 1, lantern: 250,
    desc: 'lantern radius only' },
  { id: 'whiteout', name: 'Whiteout', start: 2100, end: 3000, mult: 2, lantern: 0,
    desc: '2× points · heavy snow' },
  { id: 'lastcall', name: 'Last Call', start: 3000, end: 3600, mult: 3, lantern: 0,
    desc: '3× points · golden bonus flags' },
];

export const PLAYER_COLORS = [
  '#ff6b6b', '#ffd75e', '#6bff9e', '#5ec8ff', '#c08bff',
  '#ff9f5e', '#5effe0', '#ff7bc8', '#b6ff5e', '#9ea7ff',
];

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function clampDurationSec(v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return DURATION_DEFAULT_SEC;
  const clamped = clamp(v, DURATION_MIN_SEC, DURATION_MAX_SEC);
  const stepped = Math.round(clamped / DURATION_STEP_SEC) * DURATION_STEP_SEC;
  return clamp(stepped, DURATION_MIN_SEC, DURATION_MAX_SEC);
}

// Base phase shares of 60: day 10, dusk 12, night 13, whiteout 15, lastcall 10.
const PHASE_SHARES = [10, 12, 13, 15, 10];
const LASTCALL_MIN_SEC = 120;

function splitWholeSeconds(total, shares) {
  const n = shares.length;
  const sum = shares.reduce((a, b) => a + b, 0);
  const exact = shares.map((s) => (total * s) / sum);
  const out = exact.map((x) => Math.floor(x));
  const rem = total - out.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < rem; k++) out[order[k % n].i] += 1;
  // Every phase keeps at least one second (never needed for clamped durations,
  // but keeps the invariant unconditional).
  for (let i = 0; i < n; i++) {
    if (out[i] < 1) {
      let need = 1 - out[i];
      out[i] = 1;
      for (let j = 0; j < n && need > 0; j++) {
        if (j === i) continue;
        const take = Math.min(need, out[j] - 1);
        if (take > 0) { out[j] -= take; need -= take; }
      }
    }
  }
  return out;
}

// Phase table scaled to the room's typed duration. Durations >= 12 min keep
// Last Call at >= 120 s; shorter rounds split purely proportionally.
export function phasesForDuration(durationSec) {
  const dur = clampDurationSec(durationSec);
  let lengths;
  if (dur >= 720) {
    const prop = Math.round((dur * PHASE_SHARES[4]) / 60);
    const lastcall = Math.max(prop, LASTCALL_MIN_SEC);
    const rest = dur - lastcall;
    lengths = [...splitWholeSeconds(rest, PHASE_SHARES.slice(0, 4)), lastcall];
  } else {
    lengths = splitWholeSeconds(dur, PHASE_SHARES);
  }
  let cursor = 0;
  return PHASES.map((p, i) => {
    const start = cursor;
    const end = cursor + lengths[i];
    cursor = end;
    return {
      id: p.id,
      name: p.name,
      start,
      end,
      mult: p.mult,
      lantern: p.lantern,
      desc: p.desc,
    };
  });
}

export function phaseForElapsed(elapsedSec, durationSec = SESSION_SECONDS) {
  const dur = clampDurationSec(durationSec);
  const e = typeof elapsedSec === 'number' && Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const t = clamp(e, 0, dur);
  const phases = phasesForDuration(dur);
  for (const p of phases) {
    if (t < p.end) {
      return { ...p, elapsed: t, remaining: Math.max(0, p.end - t) };
    }
  }
  const last = phases[phases.length - 1];
  return { ...last, elapsed: t, remaining: 0 };
}

export function phaseForRemaining(remainingSec, durationSec = SESSION_SECONDS) {
  const dur = clampDurationSec(durationSec);
  return phaseForElapsed(dur - remainingSec, dur);
}

// Results screen length: linear 15 -> 30 s over 1..60 minutes, then clamped.
export function resultsSecondsFor(durationSec) {
  const durSec = clampDurationSec(durationSec);
  return Math.round(clamp(15 + ((durSec - DURATION_MIN_SEC) / (SESSION_SECONDS - DURATION_MIN_SEC)) * 15, 15, 30));
}

// how many flags should be live for a given player count (+ phase tweaks)
export function flagTarget(players, phaseId) {
  const base = clamp(players * 2, 4, 60);
  const bonus = phaseId === 'lastcall' ? 3 : 0;
  return Math.min(63, base + bonus);
}

// ---------- deterministic world base (snow thickness before anyone digs) ----------

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(ix, iy) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function noise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  const top = a + (b - a) * u;
  const bot = c + (d - c) * u;
  return top + (bot - top) * v;
}

let cachedBase = null;
let cachedTex = null;

// Full snow thickness everywhere. Minimum 1.0 so buried flags never show
// through, maximum 1.45 for relief. Same numbers on every machine.
export function baseField() {
  if (cachedBase) return cachedBase;
  const n = COLS * ROWS;
  const b = new Float32Array(n);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const n1 = noise2(x * 0.09 + 11.3, y * 0.09 + 4.7);
      const n2 = noise2(x * 0.35 + 2.1, y * 0.35 + 9.2);
      b[i] = clamp(1.04 + (n1 - 0.5) * 0.55 + (n2 - 0.5) * 0.2, 1.0, 1.45);
    }
  }
  cachedBase = b;
  return b;
}

export function textureField() {
  if (cachedTex) return cachedTex;
  const n = COLS * ROWS;
  const t = new Float32Array(n);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      t[y * COLS + x] = 0.88 + 0.12 * hash2(x + 91, y + 17);
    }
  }
  cachedTex = t;
  return t;
}

// A mutable snow simulation grid. `snow` is live depth, `base` is where it
// returns to, `fresh` counts down "stay clear" seconds, `refill` is 0..1
// progress of the re-cover, `fromD` is the depth when that re-cover started.
export function createSnowGrid(withBaseCopy = true) {
  const base = baseField();
  return {
    snow: withBaseCopy ? new Float32Array(base) : new Float32Array(COLS * ROWS),
    base: withBaseCopy ? new Float32Array(base) : new Float32Array(COLS * ROWS),
    fresh: new Float32Array(COLS * ROWS),
    refill: new Float32Array(COLS * ROWS).fill(1),
    fromD: new Float32Array(COLS * ROWS),
  };
}

// Clear a capsule from (x0,y0) to (x1,y1) with radius r. Snow inside r is
// scooped to zero and stays bare for `hold` seconds; part of it (bankFactor)
// is pushed into the ring out to r * ringMul. Returns snow removed.
export function clearCapsule(grid, x0, y0, x1, y1, r, hold, bankFactor = 0.15, ringMul = 1.35) {
  const { snow, base, fresh, refill } = grid;
  const r2 = r * r;
  const ringOut = r * ringMul;
  const ro2 = ringOut * ringOut;
  const minX = Math.min(x0, x1) - ringOut;
  const maxX = Math.max(x0, x1) + ringOut;
  const minY = Math.min(y0, y1) - ringOut;
  const maxY = Math.max(y0, y1) + ringOut;
  const ix0 = Math.max(0, Math.floor(minX / CELL));
  const ix1 = Math.min(COLS - 1, Math.floor(maxX / CELL));
  const iy0 = Math.max(0, Math.floor(minY / CELL));
  const iy1 = Math.min(ROWS - 1, Math.floor(maxY / CELL));
  const vx = x1 - x0;
  const vy = y1 - y0;
  const vl2 = vx * vx + vy * vy;
  let removed = 0;
  const ring = [];

  for (let gy = iy0; gy <= iy1; gy++) {
    const py = (gy + 0.5) * CELL - y0;
    const row = gy * COLS;
    for (let gx = ix0; gx <= ix1; gx++) {
      const px = (gx + 0.5) * CELL - x0;
      let tt = 0;
      if (vl2 > 0) {
        tt = (px * vx + py * vy) / vl2;
        if (tt < 0) tt = 0;
        else if (tt > 1) tt = 1;
      }
      const qx = px - vx * tt;
      const qy = py - vy * tt;
      const d2 = qx * qx + qy * qy;
      if (d2 > ro2) continue;
      const idx = row + gx;
      if (d2 <= r2) {
        const cur = snow[idx];
        if (cur > 0) removed += cur;
        snow[idx] = 0;
        fresh[idx] = hold;
        refill[idx] = 0;
      } else {
        ring.push(idx);
      }
    }
  }

  if (removed > 0 && ring.length) {
    const len = Math.sqrt(vl2);
    const ringArea = Math.PI * (ro2 - r2) + 2 * len * (ringOut - r);
    const ringCount = Math.max(1, ringArea / (CELL * CELL));
    const bank = (removed * bankFactor) / ringCount;
    for (let i = 0; i < ring.length; i++) {
      const idx = ring[i];
      if (fresh[idx] > 0) continue;
      const next = snow[idx] + bank;
      snow[idx] = next > MAX_D ? MAX_D : next;
      if (snow[idx] > base[idx]) base[idx] = snow[idx];
    }
  }
  return removed;
}

// Advance hold timers and gradual re-cover by dt seconds. Identical on client
// and server so their grids stay close.
export function advanceSnow(grid, dt) {
  if (!(dt > 0)) return;
  const { snow, base, fresh, refill, fromD } = grid;
  const n = snow.length;
  for (let i = 0; i < n; i++) {
    if (fresh[i] > 0) {
      fresh[i] -= dt;
      continue;
    }
    if (refill[i] < 1) {
      if (refill[i] <= 0) fromD[i] = snow[i];
      let t = refill[i] + dt / REFILL_TIME;
      if (t > 1) t = 1;
      refill[i] = t;
      const e = t * t * (3 - 2 * t);
      snow[i] = fromD[i] + (base[i] - fromD[i]) * e;
    }
  }
}

// Reset the whole grid to fresh full snow (new hour, or resync).
export function resetSnow(grid) {
  const base = baseField();
  grid.snow.set(base);
  grid.base.set(base);
  grid.fresh.fill(0);
  grid.refill.fill(1);
  grid.fromD.fill(0);
  return grid;
}

// True once enough of the snow lying over a flag has been cleared away.
export function flagUncovered(grid, flag) {
  const snow = grid.snow || grid;
  const fc = Math.cos(flag.rot);
  const fs = Math.sin(flag.rot);
  const ex = FLAG_HALF_W * Math.abs(fc) + FLAG_HALF_H * Math.abs(fs);
  const ey = FLAG_HALF_W * Math.abs(fs) + FLAG_HALF_H * Math.abs(fc);
  const x0 = Math.max(0, Math.floor((flag.x - ex) / CELL));
  const x1 = Math.min(COLS - 1, Math.floor((flag.x + ex) / CELL));
  const y0 = Math.max(0, Math.floor((flag.y - ey) / CELL));
  const y1 = Math.min(ROWS - 1, Math.floor((flag.y + ey) / CELL));
  let total = 0;
  let clear = 0;
  for (let y = y0; y <= y1; y++) {
    const wy = (y + 0.5) * CELL - flag.y;
    for (let x = x0; x <= x1; x++) {
      const wx = (x + 0.5) * CELL - flag.x;
      const lx = wx * fc + wy * fs;
      const ly = -wx * fs + wy * fc;
      if (lx < -FLAG_HALF_W || lx > FLAG_HALF_W || ly < -FLAG_HALF_H || ly > FLAG_HALF_H) continue;
      total++;
      if (snow[y * COLS + x] < 0.3) clear++;
    }
  }
  return total > 0 && clear >= total * FOUND_COVER;
}

// ---------- districts & flag spots ----------

// 3-point core, 2-point middle ring, 1-point outskirts.
export function districtValue(x, y) {
  const dx = (x - WORLD_W / 2) / (WORLD_W / 2);
  const dy = (y - WORLD_H / 2) / (WORLD_H / 2);
  const r = Math.hypot(dx, dy);
  if (r < 0.36) return 3;
  if (r < 0.7) return 2;
  return 1;
}

export function pickFlagSpot(random, existingFlags, phaseId) {
  const margin = 130;
  let best = null;
  let bestNearest = -1;
  for (let tries = 0; tries < 40; tries++) {
    const x = margin + random() * (WORLD_W - margin * 2);
    const y = margin + random() * (WORLD_H - margin * 2);
    let nearest = Infinity;
    for (const f of existingFlags) {
      if (!f) continue;
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < nearest) nearest = d;
    }
    if (nearest > bestNearest) {
      bestNearest = nearest;
      best = { x: Math.round(x), y: Math.round(y) };
    }
    if (nearest >= 300) break;
  }
  const v = districtValue(best.x, best.y);
  const bonus = phaseId === 'lastcall' && random() < 0.3;
  return {
    x: best.x,
    y: best.y,
    rot: (random() - 0.5) * 0.9,
    v: bonus ? 3 : v,
    bonus,
  };
}

// ---------- scoring ----------

export function streakMultiplier(streak) {
  return 1 + STREAK_STEP * Math.min(Math.max(streak, 0), STREAK_CAP);
}

export function median(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Points for one find. `streak` is the count of consecutive quick finds
// *including* this one. trailing=true when the finder is below the lobby
// median before this award. Effort levels are additive (+0.25 each, max 3.5x);
// combined multipliers past 2x get soft diminishing returns (half slope) and
// are hard-capped at 8x.
export function findPoints({ value, phaseMult, effLevel, streak, trailing }) {
  const v = clamp(Math.round(value) || 1, 1, 3);
  const base = v * BASE_POINTS;
  const effMult = 1 + EFF_STEP * clamp(effLevel | 0, 0, EFF_MAX_LEVEL);
  const raw = phaseMult * effMult * streakMultiplier(streak) * (trailing ? TRAILING_BONUS : 1);
  const dr = raw > MULT_SOFT_CAP
    ? MULT_SOFT_CAP + (raw - MULT_SOFT_CAP) * SOFT_DR_FACTOR
    : raw;
  const finalMult = Math.min(dr, MULT_HARD_CAP);
  return Math.max(1, Math.round(base * finalMult));
}

// Round budget (◆) granted per find for a point award.
export function findBudget(points) {
  return Math.max(1, Math.round(points / 1000));
}

// ---------- names & rooms ----------

export function sanitizeRoom(code) {
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 8);
  return c || 'MAIN';
}

export function sanitizeName(name) {
  const n = String(name || '').replace(/[\u0000-\u001f<>&]/g, '').trim().slice(0, 16);
  return n || 'Shoveler';
}

export function sanitizeSkin(skin) {
  const s = String(skin || 'classic').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 16);
  return s || 'classic';
}

export function makeRoomCode(random = Math.random) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i++) out += chars[(random() * chars.length) | 0];
  return out;
}

export function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
