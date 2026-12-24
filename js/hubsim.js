// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Shovel Snow — Free Play hub simulation (pure helpers, no DOM/storage).
// 16,000 x 10,000 shared village: snow field, fog of war, restoration jobs,
// travel speeds (boots / skis / sleds / snowmobile), day-night cycle, perks.

import {
  HUB_W, HUB_H, BIOMES, BUILDINGS, MONUMENTS, FRED, SKI_TRAILS, SKIS,
  TRAVEL_TIERS, VEHICLES, COIN_CACHES, HIDDEN_SPOTS, VILLAGE_CENTER, biomeAt,
  shovelSpeedMult,
} from './village.js';
import { passTierFor } from './quests.js';

export const HUB_CELL = 16;
export const HUB_COLS = Math.ceil(HUB_W / HUB_CELL); // 1000
export const HUB_ROWS = Math.ceil(HUB_H / HUB_CELL); // 625
export const HUB_DAY_SECONDS = 600; // day → dusk → night → dawn, ~10 min full cycle

export const FOG_CELL = 160;
export const FOG_COLS = Math.ceil(HUB_W / FOG_CELL); // 100
export const FOG_ROWS = Math.ceil(HUB_H / FOG_CELL); // 63

export const HUB_SPAWN = { x: VILLAGE_CENTER.x, y: VILLAGE_CENTER.y + 120 };

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function fin(v, fallback = 0) { const n = Number(v); return Number.isFinite(n) ? n : fallback; }

// ── Snow field ──────────────────────────────────────────────────────────────

export function makeHubSnow() {
  const n = HUB_COLS * HUB_ROWS;
  const snow = new Float32Array(n);
  const base = new Float32Array(n);
  for (let gy = 0; gy < HUB_ROWS; gy++) {
    for (let gx = 0; gx < HUB_COLS; gx++) {
      const i = gy * HUB_COLS + gx;
      // gentle drifts, always at least 0.8 deep so nothing starts bare
      const d = 1.08 + 0.22 * Math.sin(gx * 0.071) + 0.16 * Math.cos(gy * 0.113) + 0.12 * Math.sin((gx + gy) * 0.037);
      const v = clamp(d, 0.8, 1.5);
      snow[i] = v;
      base[i] = v;
    }
  }
  return { snow, base, cols: HUB_COLS, rows: HUB_ROWS, cell: HUB_CELL };
}

export function resetHubSnow(grid) {
  if (!grid || !grid.snow || !grid.base) return grid;
  grid.snow.set(grid.base);
  return grid;
}

export function snowAt(grid, x, y) {
  if (!grid || !grid.snow) return 0;
  const gx = Math.floor(x / HUB_CELL), gy = Math.floor(y / HUB_CELL);
  if (gx < 0 || gy < 0 || gx >= grid.cols || gy >= grid.rows) return 0;
  return grid.snow[gy * grid.cols + gx];
}

// Clears a snow capsule from (x0,y0) to (x1,y1). Snow stays clear (no refill in
// the hub). Returns { cells, cleared } where cleared is total depth removed.
export function clearCapsule(grid, x0, y0, x1, y1, r) {
  if (!grid || !grid.snow) return { cells: 0, cleared: 0 };
  const snow = grid.snow;
  const r2 = r * r;
  const ringOut = r * 1.25;
  const ro2 = ringOut * ringOut;
  const minX = Math.min(x0, x1) - ringOut, maxX = Math.max(x0, x1) + ringOut;
  const minY = Math.min(y0, y1) - ringOut, maxY = Math.max(y0, y1) + ringOut;
  const ix0 = Math.max(0, Math.floor(minX / HUB_CELL));
  const ix1 = Math.min(grid.cols - 1, Math.floor(maxX / HUB_CELL));
  const iy0 = Math.max(0, Math.floor(minY / HUB_CELL));
  const iy1 = Math.min(grid.rows - 1, Math.floor(maxY / HUB_CELL));
  const vx = x1 - x0, vy = y1 - y0;
  const vl2 = vx * vx + vy * vy;
  let cells = 0, cleared = 0;
  for (let gy = iy0; gy <= iy1; gy++) {
    const py = (gy + 0.5) * HUB_CELL - y0;
    const row = gy * grid.cols;
    for (let gx = ix0; gx <= ix1; gx++) {
      const px = (gx + 0.5) * HUB_CELL - x0;
      let tt = 0;
      if (vl2 > 0) {
        tt = (px * vx + py * vy) / vl2;
        if (tt < 0) tt = 0;
        else if (tt > 1) tt = 1;
      }
      const qx = px - vx * tt, qy = py - vy * tt;
      const d2 = qx * qx + qy * qy;
      if (d2 > r2) continue;
      const idx = row + gx;
      const cur = snow[idx];
      if (cur > 0.02) {
        cleared += cur;
        snow[idx] = 0;
        cells++;
      }
    }
  }
  return { cells, cleared };
}

// Fraction of the given radius that is dug clear (0..1).
export function snowClearedRatio(grid, x, y, r) {
  if (!grid || !grid.snow) return 0;
  const r2 = r * r;
  const ix0 = Math.max(0, Math.floor((x - r) / HUB_CELL));
  const ix1 = Math.min(grid.cols - 1, Math.floor((x + r) / HUB_CELL));
  const iy0 = Math.max(0, Math.floor((y - r) / HUB_CELL));
  const iy1 = Math.min(grid.rows - 1, Math.floor((y + r) / HUB_CELL));
  let total = 0, clear = 0;
  for (let gy = iy0; gy <= iy1; gy++) {
    const py = (gy + 0.5) * HUB_CELL - y;
    for (let gx = ix0; gx <= ix1; gx++) {
      const px = (gx + 0.5) * HUB_CELL - x;
      if (px * px + py * py > r2) continue;
      total++;
      if (grid.snow[gy * grid.cols + gx] < 0.25) clear++;
    }
  }
  return total > 0 ? clear / total : 0;
}

// ── Day / night cycle ───────────────────────────────────────────────────────

// t = seconds since the player's hub clock started (or epoch/1000 % 600).
export function cycleAt(t) {
  const s = ((fin(t) % HUB_DAY_SECONDS) + HUB_DAY_SECONDS) % HUB_DAY_SECONDS;
  const f = s / HUB_DAY_SECONDS;
  let id, name, fr, night, desc;
  if (f < 0.5) { id = 'day'; name = 'Day'; fr = 'Jour'; night = 0; desc = 'Sun on the snow — the whole village is out.'; }
  else if (f < 0.62) { id = 'dusk'; name = 'Dusk'; fr = 'Crépuscule'; night = 0.35; desc = 'Lanterns flicker on across the village.'; }
  else if (f < 0.88) { id = 'night'; name = 'Night'; fr = 'Nuit'; night = 1; desc = 'Dark — your lantern shows only so far.'; }
  else { id = 'dawn'; name = 'Dawn'; fr = 'Aube'; night = 0.25; desc = 'The sky turns maple-syrup orange.'; }
  return { id, name, fr, night, desc, progress: f, secondsLeft: HUB_DAY_SECONDS - s };
}

// ── Fog of war (coarse visited map) ─────────────────────────────────────────

export function createFog() { return new Uint8Array(FOG_COLS * FOG_ROWS); }

export function revealFog(fog, x, y, r = 460) {
  if (!fog) return 0;
  const r2 = r * r;
  const cx = Math.floor(x / FOG_CELL), cy = Math.floor(y / FOG_CELL);
  const rc = Math.ceil(r / FOG_CELL);
  let added = 0;
  for (let gy = Math.max(0, cy - rc); gy <= Math.min(FOG_ROWS - 1, cy + rc); gy++) {
    for (let gx = Math.max(0, cx - rc); gx <= Math.min(FOG_COLS - 1, cx + rc); gx++) {
      const dx = (gx + 0.5) * FOG_CELL - x, dy = (gy + 0.5) * FOG_CELL - y;
      if (dx * dx + dy * dy > r2) continue;
      const i = gy * FOG_COLS + gx;
      if (!fog[i]) { fog[i] = 1; added++; }
    }
  }
  return added;
}

export function fogAt(fog, x, y) {
  if (!fog) return true;
  const gx = Math.floor(x / FOG_CELL), gy = Math.floor(y / FOG_CELL);
  if (gx < 0 || gy < 0 || gx >= FOG_COLS || gy >= FOG_ROWS) return false;
  return !!fog[gy * FOG_COLS + gx];
}

export function serializeFog(fog) {
  if (!fog) return '';
  let s = '';
  for (let i = 0; i < fog.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, fog.subarray(i, Math.min(fog.length, i + 0x8000)));
  }
  // 1-byte-per-cell packed string (base64 in the browser)
  if (typeof btoa === 'function') {
    try { return 'b:' + btoa(s); } catch { /* fall through */ }
  }
  return 'r:' + Array.from(fog).join('');
}

export function deserializeFog(raw) {
  const fog = createFog();
  if (typeof raw !== 'string' || !raw) return fog;
  try {
    if (raw.startsWith('b:') && typeof atob === 'function') {
      const bin = atob(raw.slice(2));
      for (let i = 0; i < Math.min(fog.length, bin.length); i++) fog[i] = bin.charCodeAt(i) ? 1 : 0;
    } else if (raw.startsWith('r:')) {
      const parts = raw.slice(2).split(',');
      for (let i = 0; i < Math.min(fog.length, parts.length); i++) fog[i] = Number(parts[i]) ? 1 : 0;
    }
  } catch { /* corrupt fog: start fresh */ }
  return fog;
}

// ── Perks from restored buildings ───────────────────────────────────────────

// Save buildings shape: { [id]: { startedAt, doneAt } } (doneAt <= now = done)
export function isBuildingDone(save, id, nowMs = Date.now()) {
  const b = save && save.buildings ? save.buildings[id] : null;
  return !!(b && Number.isFinite(b.doneAt) && nowMs >= b.doneAt);
}

export function buildingProgress(save, id, nowMs = Date.now()) {
  const b = save && save.buildings ? save.buildings[id] : null;
  if (!b) return 0;
  const def = BUILDINGS.find((x) => x.id === id);
  if (!def) return 0;
  const span = Math.max(1, b.doneAt - b.startedAt);
  return clamp((nowMs - b.startedAt) / span, 0, 1);
}

export function hubPerks(save, nowMs = Date.now()) {
  const out = {
    euroMult: 1, frostMult: 1, lanternMult: 1, sweepMult: 1, discount: 0,
    vehicleSpeedMult: 1, travelMult: 1, nightMult: 1, restored: 0, active: 0,
  };
  for (const b of BUILDINGS) {
    const st = save && save.buildings ? save.buildings[b.id] : null;
    if (!st) continue;
    const done = Number.isFinite(st.doneAt) && nowMs >= st.doneAt;
    if (!done) { out.active++; continue; }
    out.restored++;
    const p = b.perk;
    if (p.type === 'euroMult') out.euroMult += p.value;
    else if (p.type === 'frostMult') out.frostMult += p.value;
    else if (p.type === 'lantern') out.lanternMult += p.value;
    else if (p.type === 'sweep') out.sweepMult += p.value;
    else if (p.type === 'discount') out.discount += p.value;
    else if (p.type === 'vehicleSpeed') out.vehicleSpeedMult += p.value;
    else if (p.type === 'travel') out.travelMult += p.value;
    else if (p.type === 'nightBonus') out.nightMult += p.value;
  }
  return out;
}

export function applyDiscount(cost, perks) {
  const d = clamp(fin(perks && perks.discount), 0, 0.5);
  return Math.max(1, Math.round(fin(cost) * (1 - d)));
}

// ── Restoration jobs ────────────────────────────────────────────────────────

export function startRestore(save, id, nowMs = Date.now()) {
  const def = BUILDINGS.find((b) => b.id === id);
  if (!def) return { ok: false, reason: 'unknown' };
  if (!save.buildings) save.buildings = {};
  const cur = save.buildings[id];
  if (cur && Number.isFinite(cur.doneAt)) {
    return { ok: false, reason: nowMs >= cur.doneAt ? 'done' : 'building' };
  }
  if (fin(save.euros) < def.cost) return { ok: false, reason: 'euros', cost: def.cost };
  save.euros = fin(save.euros) - def.cost;
  save.buildings[id] = { startedAt: nowMs, doneAt: nowMs + def.buildSeconds * 1000 };
  return { ok: true, building: def };
}

// Returns ids of buildings that finished since last call (and marks them paid).
export function finishRestores(save, nowMs = Date.now()) {
  const done = [];
  if (!save || !save.buildings) return done;
  for (const b of BUILDINGS) {
    const st = save.buildings[b.id];
    if (!st || st.seenDone) continue;
    if (Number.isFinite(st.doneAt) && nowMs >= st.doneAt) {
      st.seenDone = true;
      done.push(b.id);
    }
  }
  return done;
}

// ── Travel: boots tiers, skis on trails, sleds, snowmobile ───────────────────

function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const l2 = vx * vx + vy * vy;
  let t = l2 > 0 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  const dx = px - (ax + vx * t), dy = py - (ay + vy * t);
  return Math.sqrt(dx * dx + dy * dy);
}

export function skiTrailAt(x, y, tolerance = 54) {
  let best = null, bestD = Infinity;
  for (const trail of SKI_TRAILS) {
    const pts = trail.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      const d = segDist(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < bestD) { bestD = d; best = trail; }
    }
  }
  if (best && bestD <= tolerance) return { trail: best, dist: bestD };
  return null;
}

export function bootsMult(tier, perks) {
  const t = clamp(Math.round(fin(tier)), 0, TRAVEL_TIERS.length);
  const base = t > 0 ? TRAVEL_TIERS[t - 1].mult : 1;
  return base * (perks ? perks.travelMult : 1);
}

// Full travel state for a player at (x, y).
export function travelInfo(save, x, y, nowMs = Date.now()) {
  const perks = hubPerks(save, nowMs);
  const trail = skiTrailAt(x, y);
  const onTrail = !!trail;
  const trailId = trail ? trail.trail.id : null;
  const boot = bootsMult(save.travelTier, perks);

  if (save.snowmobile && save.snowmobileEquipped !== false) {
    const lvl = clamp(Math.round(fin(save.snowmobileLevel)), 0, 5);
    const vm = VEHICLES.snowmobile;
    const mult = (vm.baseSpeedMult + lvl * 0.15) * perks.vehicleSpeedMult * perks.travelMult;
    return { mult, mode: 'snowmobile', onTrail, trailId, vehicle: vm.id };
  }
  if (save.sledId) {
    const sled = VEHICLES.sleds.find((s) => s.id === save.sledId);
    if (sled) {
      const mult = sled.speedMult * perks.vehicleSpeedMult * perks.travelMult;
      return { mult, mode: 'sled', onTrail, trailId, vehicle: sled.id };
    }
  }
  if (save.skis && onTrail) {
    return { mult: SKIS.trailSpeedMult * perks.travelMult, mode: 'skis', onTrail, trailId };
  }
  return { mult: boot, mode: 'boots', onTrail, trailId };
}

// ── Purchases ───────────────────────────────────────────────────────────────

// Travel tier is bought with euros (tiers 1-2) or unlocked by quest/xp (3-5).
export function nextTravelTier(save) {
  const cur = clamp(Math.round(fin(save && save.travelTier)), 0, TRAVEL_TIERS.length);
  return cur < TRAVEL_TIERS.length ? TRAVEL_TIERS[cur] : null;
}

export function buyTravelTier(save, questsState, nowMs = Date.now(), questCompleted = null) {
  const tier = nextTravelTier(save);
  if (!tier) return { ok: false, reason: 'max' };
  const perks = hubPerks(save, nowMs);
  if (tier.cost != null) {
    const cost = applyDiscount(tier.cost, perks);
    if (fin(save.euros) < cost) return { ok: false, reason: 'euros', cost };
    save.euros = fin(save.euros) - cost;
    save.travelTier = tier.tier;
    return { ok: true, tier, cost };
  }
  const u = tier.unlock || {};
  let unlocked = false;
  if (u.type === 'quest') {
    if (questCompleted) {
      unlocked = typeof questCompleted.has === 'function'
        ? questCompleted.has(u.id)
        : typeof questCompleted.includes === 'function' ? questCompleted.includes(u.id) : false;
    }
  } else if (u.type === 'xp') {
    const xp = questsState ? fin(questsState.passXp) : 0;
    const needed = fin(u.level, 15);
    const tierNum = questsState && questsState.passTier != null ? fin(questsState.passTier) : passTierFor(xp);
    unlocked = tierNum >= needed;
  }
  if (!unlocked) return { ok: false, reason: 'locked', unlock: u };
  save.travelTier = tier.tier;
  return { ok: true, tier, cost: 0 };
}

export function buySled(save, sledId, nowMs = Date.now()) {
  const sled = VEHICLES.sleds.find((s) => s.id === sledId);
  if (!sled) return { ok: false, reason: 'unknown' };
  if (!Array.isArray(save.sledsOwned)) save.sledsOwned = [];
  // While the snowmobile is equipped, don't charge for a sled that cannot be ridden.
  if (save.snowmobile && save.snowmobileEquipped !== false) {
    return { ok: false, reason: save.sledsOwned.includes(sledId) ? 'snowmobile' : 'snowmobile', sled };
  }
  if (save.sledsOwned.includes(sledId)) {
    save.sledId = sledId; // already owned: switch to it for free
    return { ok: false, reason: 'owned', sled };
  }
  const perks = hubPerks(save, nowMs);
  const cost = applyDiscount(sled.price, perks);
  if (fin(save.euros) < cost) return { ok: false, reason: 'euros', cost };
  save.euros = fin(save.euros) - cost;
  save.sledsOwned.push(sledId);
  save.sledId = sledId;
  save.snowmobileEquipped = false;
  return { ok: true, sled, cost };
}

// Equip a previously bought sled (or null to put the sled away).
export function equipSled(save, sledId) {
  if (!save) return { ok: false, reason: 'unknown' };
  if (sledId == null) { save.sledId = null; return { ok: true, sled: null }; }
  const sled = VEHICLES.sleds.find((s) => s.id === sledId);
  if (!sled) return { ok: false, reason: 'unknown' };
  const owned = Array.isArray(save.sledsOwned) ? save.sledsOwned : [];
  if (!owned.includes(sledId) && save.sledId !== sledId) return { ok: false, reason: 'not-owned' };
  save.sledId = sledId;
  save.snowmobileEquipped = false;
  return { ok: true, sled };
}

// Pick the active mount: 'boots' (foot/skis), 'snowmobile' (if owned), or an owned sled id.
export function equipMount(save, mountId) {
  if (!save) return { ok: false, reason: 'unknown' };
  if (mountId === 'boots' || mountId === 'skis') {
    save.sledId = null;
    save.snowmobileEquipped = false;
    return { ok: true, mode: 'boots' };
  }
  if (mountId === 'snowmobile') {
    if (!save.snowmobile) return { ok: false, reason: 'not-owned' };
    save.snowmobileEquipped = true;
    return { ok: true, mode: 'snowmobile' };
  }
  const res = equipSled(save, mountId);
  return res.ok ? { ok: true, mode: 'sled' } : res;
}

export function snowmobileUpgradeCost(save, nowMs = Date.now()) {
  const lvl = clamp(Math.round(fin(save.snowmobileLevel)), 0, 5);
  if (lvl >= 5) return null;
  const up = VEHICLES.snowmobile.upgrades[lvl];
  return { level: up.level, cost: applyDiscount(up.cost, hubPerks(save, nowMs)), raw: up.cost, desc: up.desc };
}

export function buySnowmobileUpgrade(save, nowMs = Date.now()) {
  if (!save.snowmobile) return { ok: false, reason: 'locked' };
  const next = snowmobileUpgradeCost(save, nowMs);
  if (!next) return { ok: false, reason: 'max' };
  if (fin(save.euros) < next.cost) return { ok: false, reason: 'euros', cost: next.cost };
  save.euros = fin(save.euros) - next.cost;
  save.snowmobileLevel = next.level;
  return { ok: true, level: next.level, cost: next.cost };
}

// Free Play tech tree nodes cost euros (10x the standard ◆ cost), keep discount.
// Deep tiers get a 20% Free Play rebate so the workshop sink fits the village.
export function techEuroCost(node, nowMs, save) {
  const raw = (node && node.cost ? node.cost : 0) * 10;
  const tierFactor = node && node.tier >= 4 ? 0.8 : 1;
  return applyDiscount(Math.round(raw * tierFactor), hubPerks(save, nowMs));
}

// ── Hidden spots, coin caches, daily board ──────────────────────────────────

export function hiddenSpotAt(x, y, radius = 46) {
  return HIDDEN_SPOTS.find((s) => Math.hypot(s.x - x, s.y - y) <= radius) || null;
}

// Roll a golden coin cache per dig. `rand` = Math.random (or deterministic).
export function rollCoinCache(rand = Math.random) {
  // Cumulative thresholds so each cache has exactly its advertised 1/oneIn odds.
  const r = rand();
  const p2 = 1 / COIN_CACHES[2].oneIn;
  const p1 = 1 / COIN_CACHES[1].oneIn;
  const p0 = 1 / COIN_CACHES[0].oneIn;
  if (r < p2) return COIN_CACHES[2];
  if (r < p2 + p1) return COIN_CACHES[1];
  if (r < p2 + p1 + p0) return COIN_CACHES[0];
  return null;
}

export function dayKeyOf(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function dailyBoard(save, now = new Date()) {
  const key = dayKeyOf(now);
  const d = save && save.daily && save.daily.key === key ? save.daily : { key, euros: 0, flags: 0, quests: 0 };
  return { key, euros: fin(d.euros), flags: fin(d.flags), quests: fin(d.quests) };
}

export function recordDaily(save, field, amount, now = new Date()) {
  const key = dayKeyOf(now);
  if (!save.daily || save.daily.key !== key) save.daily = { key, euros: 0, flags: 0, quests: 0 };
  if (field in save.daily) save.daily[field] = fin(save.daily[field]) + fin(amount);
  return save.daily;
}

// Deterministic village regulars on the soft daily board. Their numbers are
// seeded from the date so the board is stable for the whole day, modest enough
// to catch up with in one short session, and purely for flavour — no rewards.
const DAILY_REGULARS = ['Madame Thibodeau', 'Ti-Guy', 'Rosalie', 'Jean-Guy', 'Sylvie', 'Ti-Paul', 'Josée', 'Marcel'];

function hashString(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function dailyLeaderboard(save, name = 'You', now = new Date()) {
  const key = dayKeyOf(now);
  const mine = dailyBoard(save, now);
  const rows = [];
  for (let i = 0; i < DAILY_REGULARS.length; i++) {
    const euros = 35 + (hashString(key + '|e|' + i) % 320);
    const flags = 1 + (hashString(key + '|f|' + i) % 13);
    const quests = hashString(key + '|q|' + i) % 3;
    rows.push({ name: DAILY_REGULARS[i], euros, flags, quests, score: euros + flags * 15 + quests * 80, you: false });
  }
  rows.push({
    name: String(name || 'You').trim().slice(0, 24) || 'You',
    euros: mine.euros,
    flags: mine.flags,
    quests: mine.quests,
    score: mine.euros + mine.flags * 15 + mine.quests * 80,
    you: true,
  });
  rows.sort((a, b) => b.score - a.score || (a.you === b.you ? a.name.localeCompare(b.name) : (a.you ? -1 : 1)));
  return { key, rows, rank: rows.findIndex((r) => r.you) + 1 };
}

// ── Hub save default ────────────────────────────────────────────────────────

export function newHubSave() {
  return {
    v: 1,
    x: HUB_SPAWN.x,
    y: HUB_SPAWN.y,
    euros: 40,
    travelTier: 0,
    skis: false,
    sledId: null,
    sledsOwned: [],
    snowmobile: false,
    snowmobileEquipped: false,
    snowmobileLevel: 0,
    techOwned: [],
    buildings: {},
    monumentsSeen: {},
    hiddenFound: [],
    notesFound: 0,
    coinsFound: 0,
    flagsDug: 0,
    cratesOpened: 0,
    playSeconds: 0,
    daily: { key: '', euros: 0, flags: 0, quests: 0 },
    fog: '',
  };
}

export function hubSummary() {
  return {
    biomes: BIOMES.length,
    monuments: MONUMENTS.length,
    buildings: BUILDINGS.length,
    hiddenSpots: HIDDEN_SPOTS.length,
    skiTrails: SKI_TRAILS.length,
    fred: { ...FRED },
    biomeAt: biomeAt(HUB_SPAWN.x, HUB_SPAWN.y),
  };
}
