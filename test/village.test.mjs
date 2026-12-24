// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Snow Shovel Free Play hub data tests. Run from repo root: node --test "test/village.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../js/village.js';

const {
  HUB_W,
  HUB_H,
  VILLAGE_CENTER,
  BIOMES,
  biomeAt,
  inHub,
  MONUMENTS,
  BUILDINGS,
  FRED,
  TRAVEL_TIERS,
  shovelSpeedMult,
  SKIS,
  SKI_TRAILS,
  VEHICLES,
  COIN_CACHES,
  HIDDEN_SPOTS,
  hiddenSpotsNear,
  hubStats,
  restorationEstimateHours,
} = V;

const BIOME_IDS = [
  'village',
  'pines',
  'lake',
  'railyard',
  'orchard',
  'mountain',
  'docks',
  'quarry',
  'maple',
  'carnaval',
  'sugar',
  'tundra',
];
const PERK_TYPES = new Set([
  'euroMult',
  'lantern',
  'travel',
  'discount',
  'vehicleSpeed',
  'nightBonus',
  'sweep',
  'frostMult',
]);

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function rectClearance(px, py, b) {
  const dx = Math.max(Math.abs(px - b.x) - b.w / 2, 0);
  const dy = Math.max(Math.abs(py - b.y) - b.h / 2, 0);
  return Math.hypot(dx, dy);
}

function nearestBiomeByFormula(x, y) {
  let bestId = null;
  let bestD = Infinity;
  for (const b of BIOMES) {
    const d = ((x - b.cx) / b.rx) ** 2 + ((y - b.cy) / b.ry) ** 2;
    if (d < bestD) {
      bestD = d;
      bestId = b.id;
    }
  }
  return bestId;
}

function trailLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += dist(points[i][0], points[i][1], points[i - 1][0], points[i - 1][1]);
  }
  return total;
}

// ---------- constants ----------

test('hub constants are exact', () => {
  assert.equal(HUB_W, 16000);
  assert.equal(HUB_H, 10000);
  assert.deepEqual(VILLAGE_CENTER, { x: 8000, y: 5000 });
});

test('export surface matches the hub contract', () => {
  for (const key of [
    'HUB_W',
    'HUB_H',
    'VILLAGE_CENTER',
    'BIOMES',
    'biomeAt',
    'inHub',
    'MONUMENTS',
    'BUILDINGS',
    'FRED',
    'TRAVEL_TIERS',
    'shovelSpeedMult',
    'SKIS',
    'SKI_TRAILS',
    'VEHICLES',
    'COIN_CACHES',
    'HIDDEN_SPOTS',
    'hiddenSpotsNear',
    'hubStats',
    'restorationEstimateHours',
  ]) {
    assert.ok(key in V, `missing export ${key}`);
  }
  assert.equal(typeof biomeAt, 'function');
  assert.equal(typeof inHub, 'function');
  assert.equal(typeof shovelSpeedMult, 'function');
  assert.equal(typeof hiddenSpotsNear, 'function');
  assert.equal(typeof hubStats, 'function');
  assert.equal(typeof restorationEstimateHours, 'function');
  assert.equal(V.default, undefined);
});

// ---------- biomes ----------

test('BIOMES has the 12 required biome ids, unique, with full metadata', () => {
  assert.equal(BIOMES.length, 12);
  assert.equal(new Set(BIOMES.map((b) => b.id)).size, 12);
  assert.deepEqual(BIOMES.map((b) => b.id).sort(), [...BIOME_IDS].sort());
  for (const b of BIOMES) {
    assert.equal(typeof b.name, 'string');
    assert.ok(b.name.length > 2, `${b.id} name`);
    assert.equal(typeof b.fr, 'string');
    assert.ok(b.fr.length > 2, `${b.id} fr`);
    assert.equal(typeof b.desc, 'string');
    assert.ok(b.desc.length > 10, `${b.id} desc`);
    for (const key of ['ground', 'snow', 'accent', 'tree']) {
      assert.match(b.palette[key], /^#[0-9a-f]{6}$/i, `${b.id} palette.${key}`);
    }
    assert.ok(b.rx > 0 && b.ry > 0, `${b.id} radii positive`);
  }
  if (BIOMES.some((b) => b.music !== undefined)) {
    for (const b of BIOMES.filter((x) => x.music !== undefined)) {
      assert.equal(typeof b.music, 'string');
      assert.ok(b.music.length > 0);
    }
  }
});

test('Village Centre biome sits on the village centre with ellipse 1500x1200', () => {
  const village = BIOMES.find((b) => b.id === 'village');
  assert.equal(village.cx, 8000);
  assert.equal(village.cy, 5000);
  assert.equal(village.rx, 1500);
  assert.equal(village.ry, 1200);
  assert.equal(village.name, 'Village Centre');
});

test('every biome ellipse fits entirely inside the hub bounds', () => {
  for (const b of BIOMES) {
    assert.ok(b.cx - b.rx >= 0, `${b.id} left edge inside`);
    assert.ok(b.cy - b.ry >= 0, `${b.id} top edge inside`);
    assert.ok(b.cx + b.rx <= HUB_W, `${b.id} right edge inside`);
    assert.ok(b.cy + b.ry <= HUB_H, `${b.id} bottom edge inside`);
    for (const [x, y] of [
      [b.cx - b.rx, b.cy],
      [b.cx + b.rx, b.cy],
      [b.cx, b.cy - b.ry],
      [b.cx, b.cy + b.ry],
    ]) {
      assert.ok(inHub(x, y), `${b.id} ellipse extent in hub`);
    }
  }
});

test('biomes spread across all four quadrants', () => {
  const quads = { tl: 0, tr: 0, bl: 0, br: 0 };
  for (const b of BIOMES) {
    const q = `${b.cy < VILLAGE_CENTER.y ? 't' : 'b'}${b.cx < VILLAGE_CENTER.x ? 'l' : 'r'}`;
    quads[q] += 1;
  }
  for (const [q, n] of Object.entries(quads)) assert.ok(n >= 1, `quadrant ${q} has biomes`);

  const samples = [
    [4000, 2500],
    [12000, 2500],
    [4000, 7500],
    [12000, 7500],
  ].map(([x, y]) => biomeAt(x, y));
  assert.equal(new Set(samples).size, 4, 'quadrant sample points land in four distinct biomes');
  for (const id of samples) assert.ok(BIOME_IDS.includes(id));
});

test('biomeAt: centre is village, corners and edges resolve to valid ids', () => {
  assert.equal(biomeAt(VILLAGE_CENTER.x, VILLAGE_CENTER.y), 'village');
  const corners = [
    [0, 0],
    [HUB_W, 0],
    [0, HUB_H],
    [HUB_W, HUB_H],
    [HUB_W / 2, 0],
    [HUB_W / 2, HUB_H],
    [0, HUB_H / 2],
    [HUB_W, HUB_H / 2],
  ];
  const hits = corners.map(([x, y]) => biomeAt(x, y));
  hits.forEach((id, i) => {
    assert.ok(BIOME_IDS.includes(id), `corner ${corners[i]} -> ${id}`);
  });
  assert.equal(hits[0], 'pines');
  assert.equal(hits[1], 'tundra');
  assert.equal(hits[2], 'sugar');
  assert.equal(hits[3], 'mountain');
  assert.equal(hits[6], 'maple');
});

test('biomeAt returns a valid id everywhere and matches the normalized-ellipse formula', () => {
  for (let y = -1000; y <= HUB_H + 1000; y += 1000) {
    for (let x = -1000; x <= HUB_W + 1000; x += 1000) {
      const got = biomeAt(x, y);
      assert.ok(BIOME_IDS.includes(got), `valid id at ${x},${y}`);
      assert.equal(got, nearestBiomeByFormula(x, y), `formula match at ${x},${y}`);
      assert.equal(biomeAt(x, y), got, `repeatable at ${x},${y}`);
    }
  }
  // Every biome wins at its own centre.
  for (const b of BIOMES) {
    assert.equal(biomeAt(b.cx, b.cy), b.id, `${b.id} centre wins`);
  }
});

test('inHub bounds check', () => {
  assert.equal(inHub(0, 0), true);
  assert.equal(inHub(HUB_W, HUB_H), true);
  assert.equal(inHub(HUB_W / 2, HUB_H / 2), true);
  assert.equal(inHub(-1, 500), false);
  assert.equal(inHub(HUB_W + 1, 500), false);
  assert.equal(inHub(500, -1), false);
  assert.equal(inHub(500, HUB_H + 1), false);
  assert.equal(inHub(NaN, 500), false);
  assert.equal(inHub(500, Infinity), false);
});

// ---------- monuments ----------

test('MONUMENTS: 14 unique, fully described, 500px from edges, valid radii', () => {
  assert.equal(MONUMENTS.length, 14);
  assert.equal(new Set(MONUMENTS.map((m) => m.id)).size, 14);
  for (const m of MONUMENTS) {
    assert.ok(BIOME_IDS.includes(m.biome), `${m.id} biome id`);
    assert.ok(m.name.length > 3 && m.fr.length > 3, `${m.id} names`);
    assert.ok(m.desc.length > 15, `${m.id} desc`);
    assert.ok(m.note.length > 5, `${m.id} plaque note`);
    assert.equal(inHub(m.x, m.y), true, `${m.id} in hub`);
    assert.ok(m.x >= 500 && m.x <= HUB_W - 500, `${m.id} x edge margin`);
    assert.ok(m.y >= 500 && m.y <= HUB_H - 500, `${m.id} y edge margin`);
    assert.ok(m.r >= 90 && m.r <= 160, `${m.id} radius ${m.r}`);
  }
  // Required landmarks exist by theme.
  const ids = new Set(MONUMENTS.map((m) => m.id));
  for (const id of ['poutine_bowl', 'bonhomme', 'taffy_fountain', 'great_snowblower', 'largest_tuque', 'frozen_carousel', 'hockey_stick', 'eternal_cone', 'snowplow_hall']) {
    assert.ok(ids.has(id), `landmark ${id}`);
  }
});

test('MONUMENTS each sit inside their declared biome', () => {
  for (const m of MONUMENTS) {
    assert.equal(biomeAt(m.x, m.y), m.biome, `${m.id} @ ${m.x},${m.y} should be ${m.biome}`);
  }
});

test('MONUMENTS are at least 700px apart from each other', () => {
  for (let i = 0; i < MONUMENTS.length; i++) {
    for (let j = i + 1; j < MONUMENTS.length; j++) {
      const a = MONUMENTS[i];
      const b = MONUMENTS[j];
      const d = dist(a.x, a.y, b.x, b.y);
      assert.ok(d >= 700, `${a.id} vs ${b.id} only ${d.toFixed(1)}px apart`);
    }
  }
});

// ---------- buildings ----------

test('BUILDINGS: 14 unique, fully described, in bounds, costs and times in range', () => {
  assert.ok(BUILDINGS.length >= 12 && BUILDINGS.length <= 16);
  assert.equal(BUILDINGS.length, 14);
  assert.equal(new Set(BUILDINGS.map((b) => b.id)).size, BUILDINGS.length);
  for (const b of BUILDINGS) {
    assert.ok(BIOME_IDS.includes(b.biome), `${b.id} biome id`);
    assert.equal(biomeAt(b.x, b.y), b.biome, `${b.id} sits in its biome`);
    assert.equal(inHub(b.x, b.y), true, `${b.id} in hub`);
    assert.ok(b.x >= 450 && b.x <= HUB_W - 450, `${b.id} x edge margin`);
    assert.ok(b.y >= 450 && b.y <= HUB_H - 450, `${b.id} y edge margin`);
    assert.ok(b.w > 0 && b.h > 0, `${b.id} footprint`);
    assert.equal(typeof b.cost, 'number');
    assert.ok(b.cost >= 400 && b.cost <= 9000, `${b.id} cost ${b.cost}`);
    assert.ok(Number.isInteger(b.buildSeconds) && b.buildSeconds >= 90 && b.buildSeconds <= 420, `${b.id} buildSeconds`);
    assert.ok(Number.isInteger(b.workers) && b.workers >= 2 && b.workers <= 4, `${b.id} workers`);
    assert.ok(b.name.length > 2 && b.fr.length > 2, `${b.id} names`);
    assert.ok(b.desc.length > 15, `${b.id} desc`);
    assert.equal(typeof b.workerHome.x, 'number');
    assert.equal(typeof b.workerHome.y, 'number');
    // Perk shape + allowed types.
    assert.ok(PERK_TYPES.has(b.perk.type), `${b.id} perk type ${b.perk.type}`);
    assert.ok(typeof b.perk.value === 'number' && b.perk.value > 0, `${b.id} perk value`);
    assert.ok(b.perk.name.length > 2 && b.perk.desc.length > 8, `${b.id} perk text`);
    // One worker job per building, spaced apart by unique id.
    assert.equal(typeof b.job, 'string');
    assert.ok(b.job.includes(b.id), `${b.id} job id names its building`);
  }
});

test('BUILDINGS include the six required ids with their exact perk types', () => {
  const byId = new Map(BUILDINGS.map((b) => [b.id, b]));
  const required = {
    boulangerie: 'euroMult',
    cafe: 'lantern',
    auberge: 'travel',
    forge: 'discount',
    rink: 'vehicleSpeed',
    clocktower: 'nightBonus',
  };
  for (const [id, type] of Object.entries(required)) {
    const b = byId.get(id);
    assert.ok(b, `required building ${id}`);
    assert.equal(b.perk.type, type, `${id} perk type`);
  }
  const jobs = new Set(BUILDINGS.map((b) => b.job));
  assert.equal(jobs.size, BUILDINGS.length, 'one unique worker job per building');
});

test('BUILDINGS are at least 520px apart centre-to-centre', () => {
  for (let i = 0; i < BUILDINGS.length; i++) {
    for (let j = i + 1; j < BUILDINGS.length; j++) {
      const a = BUILDINGS[i];
      const b = BUILDINGS[j];
      const d = dist(a.x, a.y, b.x, b.y);
      assert.ok(d >= 520, `${a.id} vs ${b.id} only ${d.toFixed(1)}px apart`);
    }
  }
});

test('workerHome sits 180–320px away and clears every building footprint', () => {
  for (const b of BUILDINGS) {
    const d = dist(b.workerHome.x, b.workerHome.y, b.x, b.y);
    assert.ok(d >= 180, `${b.id} workerHome too close (${d.toFixed(1)})`);
    assert.ok(d <= 320, `${b.id} workerHome too far (${d.toFixed(1)})`);
    assert.ok(d <= 340, `${b.id} workerHome within 340 of building`);
    assert.equal(inHub(b.workerHome.x, b.workerHome.y), true, `${b.id} workerHome in hub`);
    for (const other of BUILDINGS) {
      const clear = rectClearance(b.workerHome.x, b.workerHome.y, other);
      assert.ok(clear > 20, `${b.id} workerHome overlaps/grabs ${other.id} (clear ${clear.toFixed(1)})`);
    }
  }
});

test('total building cost lands in the designed 45000–65000 euro band', () => {
  const total = BUILDINGS.reduce((sum, b) => sum + b.cost, 0);
  assert.ok(total >= 45000 && total <= 65000, `total building cost ${total}`);
  assert.equal(hubStats().totalBuildingCost, total);
});

// ---------- Uncle Fred ----------

test('FRED is far out in the tundra, well away from the village centre', () => {
  assert.equal(FRED.id, 'uncle_fred');
  assert.equal(FRED.name, 'Uncle Fred');
  assert.equal(FRED.fr, 'Mononcle Fred');
  assert.ok(BIOME_IDS.includes(FRED.biome));
  assert.notEqual(FRED.biome, 'village');
  assert.equal(inHub(FRED.x, FRED.y), true);
  assert.ok(FRED.x >= 500 && FRED.x <= HUB_W - 500, 'FRED x edge margin');
  assert.ok(FRED.y >= 500 && FRED.y <= HUB_H - 500, 'FRED y edge margin');
  assert.equal(biomeAt(FRED.x, FRED.y), FRED.biome);
  const d = dist(FRED.x, FRED.y, VILLAGE_CENTER.x, VILLAGE_CENTER.y);
  assert.ok(d >= 5000, `FRED only ${d.toFixed(0)}px from village centre`);
  assert.match(FRED.revealQuest, /^s3_\d+$/);
  assert.equal(FRED.revealQuest, 's3_4');
  assert.ok(FRED.desc.length > 20);
  assert.ok(Array.isArray(FRED.lines));
  assert.ok(FRED.lines.length >= 4 && FRED.lines.length <= 6, `FRED lines ${FRED.lines.length}`);
  for (const line of FRED.lines) {
    assert.equal(typeof line, 'string');
    assert.ok(line.length > 20, 'FRED line has meat');
  }
});

// ---------- travel tiers ----------

test('TRAVEL_TIERS: 5 tiers, exact multipliers, final tier 2.2x, euro/quest/xp mix', () => {
  assert.equal(TRAVEL_TIERS.length, 5);
  assert.deepEqual(TRAVEL_TIERS.map((t) => t.tier), [1, 2, 3, 4, 5]);
  assert.deepEqual(TRAVEL_TIERS.map((t) => t.mult), [1.15, 1.35, 1.6, 1.9, 2.2]);
  assert.equal(TRAVEL_TIERS[4].mult, 2.2);
  let euroTiers = 0;
  let questTiers = 0;
  let xpTiers = 0;
  for (const t of TRAVEL_TIERS) {
    assert.ok(t.name.length > 2, `tier ${t.tier} name`);
    assert.ok(t.desc.length > 10, `tier ${t.tier} desc`);
    const hasCost = typeof t.cost === 'number';
    const hasUnlock = t.unlock !== null && typeof t.unlock === 'object';
    assert.ok(hasCost !== hasUnlock, `tier ${t.tier} is either euro-bought or gated, never both/neither`);
    if (hasCost) {
      assert.ok(t.cost > 0, `tier ${t.tier} cost positive`);
      assert.equal(t.unlock, null);
      euroTiers += 1;
    } else {
      assert.equal(t.cost, null);
      assert.ok(['quest', 'xp'].includes(t.unlock.type), `tier ${t.tier} unlock type`);
      if (t.unlock.type === 'quest') {
        assert.match(t.unlock.id, /^s\d+_\d+$/);
        questTiers += 1;
      } else {
        assert.ok(Number.isInteger(t.unlock.level) && t.unlock.level > 0);
        xpTiers += 1;
      }
    }
  }
  assert.ok(euroTiers >= 2, 'some tiers bought with euros');
  assert.ok(questTiers >= 1, 'some tiers quest-gated');
  assert.ok(xpTiers >= 1, 'some tiers XP-gated');
});

test('shovelSpeedMult returns the tier multiplier or 1 when unknown', () => {
  for (const t of TRAVEL_TIERS) {
    assert.equal(shovelSpeedMult(t.tier), t.mult);
    assert.equal(shovelSpeedMult(t), t.mult);
  }
  assert.equal(shovelSpeedMult(0), 1);
  assert.equal(shovelSpeedMult(6), 1);
  assert.equal(shovelSpeedMult(99), 1);
  assert.equal(shovelSpeedMult(undefined), 1);
  assert.equal(shovelSpeedMult(null), 1);
  assert.equal(shovelSpeedMult('nope'), 1);
});

// ---------- skis & trails ----------

test('SKIS unlocks on s2_4 and gives a 1.9x trail multiplier', () => {
  assert.equal(SKIS.id, 'skis');
  assert.equal(SKIS.unlockQuest, 's2_4');
  assert.equal(SKIS.trailSpeedMult, 1.9);
  assert.ok(SKIS.name.length > 2 && SKIS.desc.length > 15);
});

test('SKI_TRAILS: 6 well-formed trails, in bounds, steps <= 900px, lengths positive', () => {
  assert.equal(SKI_TRAILS.length, 6);
  assert.equal(new Set(SKI_TRAILS.map((t) => t.id)).size, 6);
  for (const trail of SKI_TRAILS) {
    assert.ok(trail.name.length > 2, `${trail.id} name`);
    assert.ok(BIOME_IDS.includes(trail.biome), `${trail.id} biome`);
    assert.ok(Array.isArray(trail.points));
    assert.ok(trail.points.length >= 8 && trail.points.length <= 16, `${trail.id} has ${trail.points.length} points`);
    for (const [x, y] of trail.points) {
      assert.equal(typeof x, 'number');
      assert.equal(typeof y, 'number');
      assert.equal(inHub(x, y), true, `${trail.id} point ${x},${y} in hub`);
    }
    for (let i = 1; i < trail.points.length; i++) {
      const [ax, ay] = trail.points[i - 1];
      const [bx, by] = trail.points[i];
      const step = dist(ax, ay, bx, by);
      assert.ok(step > 0, `${trail.id} step ${i} not zero-length`);
      assert.ok(step <= 900, `${trail.id} step ${i} is ${step.toFixed(1)}px (> 900)`);
    }
    const computed = trailLength(trail.points);
    assert.ok(trail.length > 0, `${trail.id} length positive`);
    assert.ok(Math.abs(trail.length - computed) < 0.11, `${trail.id} stored length ${trail.length} vs ${computed.toFixed(1)}`);
  }
});

test('at least two ski trails cross the village biome', () => {
  const crossers = SKI_TRAILS.filter((trail) => {
    const inVillage = trail.points.filter(([x, y]) => biomeAt(x, y) === 'village').length;
    return inVillage >= 2;
  });
  assert.ok(crossers.length >= 2, `only ${crossers.length} trails cross the village biome`);
  assert.ok(crossers.some((t) => t.id === 'traverse_du_village'));
  assert.ok(crossers.some((t) => t.id === 'route_des_erables'));
});

// ---------- vehicles ----------

test('VEHICLES: exactly 3 sleds with the exact price and speed ladder', () => {
  assert.equal(VEHICLES.sleds.length, 3);
  assert.deepEqual(VEHICLES.sleds.map((s) => s.price), [8000, 12000, 15000]);
  assert.deepEqual(VEHICLES.sleds.map((s) => s.speedMult), [1.35, 1.55, 1.8]);
  assert.equal(new Set(VEHICLES.sleds.map((s) => s.id)).size, 3);
  for (const s of VEHICLES.sleds) {
    assert.ok(s.name.length > 2 && s.desc.length > 10, `${s.id} text`);
  }
});

test('VEHICLES: old snowmobile unlocks at s3_4 with 5 upgrades and +0.15 each', () => {
  const sm = VEHICLES.snowmobile;
  assert.equal(sm.id, 'old_snowmobile');
  assert.equal(sm.baseSpeedMult, 2.4);
  assert.equal(sm.unlockQuest, 's3_4');
  assert.ok(sm.name.length > 2 && sm.desc.length > 10);
  assert.equal(sm.upgrades.length, 5);
  assert.deepEqual(sm.upgrades.map((u) => u.cost), [10000, 18000, 28000, 38000, 50000]);
  sm.upgrades.forEach((u, i) => {
    assert.equal(u.level, i + 1);
    assert.equal(u.speedMult, 0.15);
    const expectedTotal = sm.baseSpeedMult + 0.15 * (i + 1);
    assert.ok(Math.abs(u.totalSpeedMult - expectedTotal) < 1e-9, `upgrade ${i + 1} total ${u.totalSpeedMult} vs ${expectedTotal}`);
    assert.ok(u.desc.length > 8);
  });
});

// ---------- coin caches ----------

test('COIN_CACHES: 3 tiers with 1-in-10k/100k/1M odds and huge scaling rewards', () => {
  assert.equal(COIN_CACHES.length, 3);
  assert.deepEqual(COIN_CACHES.map((c) => c.oneIn), [10000, 100000, 1000000]);
  assert.equal(new Set(COIN_CACHES.map((c) => c.id)).size, 3);
  COIN_CACHES.forEach((c, i) => {
    assert.ok(c.name.length > 2 && c.desc.length > 10, `${c.id} text`);
    assert.equal(c.chanceText, `1 in ${c.oneIn.toLocaleString('en-US')}`);
    assert.ok(Number.isFinite(c.euros) && c.euros > 0);
    assert.ok(Number.isFinite(c.frost) && c.frost > 0);
    if (i > 0) {
      assert.ok(c.euros >= COIN_CACHES[i - 1].euros * 9, 'euro reward scales hugely per tier');
      assert.ok(c.frost > COIN_CACHES[i - 1].frost, 'frost reward grows per tier');
    }
  });
  assert.deepEqual(COIN_CACHES.map((c) => c.euros), [5000, 50000, 500000]);
});

// ---------- hidden spots ----------

test('HIDDEN_SPOTS: 72 unique buried spots, 48 notes + 24 odd coins', () => {
  assert.equal(HIDDEN_SPOTS.length, 72);
  assert.equal(new Set(HIDDEN_SPOTS.map((s) => s.id)).size, 72);
  const notes = HIDDEN_SPOTS.filter((s) => s.kind === 'note');
  const coins = HIDDEN_SPOTS.filter((s) => s.kind === 'coin');
  assert.equal(notes.length, 48);
  assert.equal(coins.length, 24);
  assert.deepEqual(notes.map((s) => s.id).sort((a, b) => Number(a.slice(5)) - Number(b.slice(5))), Array.from({ length: 48 }, (_, i) => `note_${i + 1}`));
  assert.deepEqual(coins.map((s) => s.id).sort((a, b) => Number(a.slice(5)) - Number(b.slice(5))), Array.from({ length: 24 }, (_, i) => `coin_${i + 1}`));
  for (const s of HIDDEN_SPOTS) {
    assert.ok(s.kind === 'note' || s.kind === 'coin');
    assert.ok(s.id.startsWith(`${s.kind}_`));
  }
});

test('HIDDEN_SPOTS are in bounds (300px margin), 350px apart, and carry the right biome', () => {
  for (const s of HIDDEN_SPOTS) {
    assert.ok(s.x >= 300 && s.x <= HUB_W - 300, `${s.id} x margin`);
    assert.ok(s.y >= 300 && s.y <= HUB_H - 300, `${s.id} y margin`);
    assert.equal(inHub(s.x, s.y), true);
    assert.ok(BIOME_IDS.includes(s.biome), `${s.id} biome`);
    assert.equal(s.biome, biomeAt(s.x, s.y), `${s.id} biome matches biomeAt`);
  }
  for (let i = 0; i < HIDDEN_SPOTS.length; i++) {
    for (let j = i + 1; j < HIDDEN_SPOTS.length; j++) {
      const a = HIDDEN_SPOTS[i];
      const b = HIDDEN_SPOTS[j];
      const d = dist(a.x, a.y, b.x, b.y);
      assert.ok(d >= 350, `${a.id} vs ${b.id} only ${d.toFixed(1)}px apart`);
    }
  }
});

test('HIDDEN_SPOTS clear every building footprint by more than 120px', () => {
  for (const s of HIDDEN_SPOTS) {
    for (const b of BUILDINGS) {
      const clear = rectClearance(s.x, s.y, b);
      assert.ok(clear > 120, `${s.id} too close to ${b.id} (clear ${clear.toFixed(1)})`);
    }
  }
});

test('hidden spots cover the whole hub — every biome gets at least one', () => {
  const seen = new Set(HIDDEN_SPOTS.map((s) => s.biome));
  for (const id of BIOME_IDS) assert.ok(seen.has(id), `biome ${id} has a hidden spot`);
});

test('hiddenSpotsNear returns spots inside the radius, nearest first', () => {
  const centre = HIDDEN_SPOTS[0];
  const near = hiddenSpotsNear(centre.x, centre.y, 400);
  assert.ok(near.includes(centre));
  for (const s of near) {
    assert.ok(dist(s.x, s.y, centre.x, centre.y) <= 400);
    assert.ok(HIDDEN_SPOTS.includes(s));
  }
  for (let i = 1; i < near.length; i++) {
    assert.ok(
      dist(near[i - 1].x, near[i - 1].y, centre.x, centre.y) <= dist(near[i].x, near[i].y, centre.x, centre.y),
      'sorted nearest first',
    );
  }
  assert.deepEqual(hiddenSpotsNear(centre.x, centre.y, 0), [centre]);
  assert.deepEqual(hiddenSpotsNear(-9999, -9999, 500), []);
  const all = hiddenSpotsNear(HUB_W / 2, HUB_H / 2, 100000);
  assert.equal(all.length, HIDDEN_SPOTS.length);
});

// ---------- determinism ----------

test('deterministic across two independent module instances', async () => {
  const urlA = new URL('../js/village.js', import.meta.url);
  urlA.searchParams.set('copy', 'a');
  const urlB = new URL('../js/village.js', import.meta.url);
  urlB.searchParams.set('copy', 'b');
  const [a, b] = await Promise.all([import(urlA.href), import(urlB.href)]);
  assert.notEqual(a, V);
  assert.notEqual(a, b);
  assert.deepEqual(a.HIDDEN_SPOTS, V.HIDDEN_SPOTS);
  assert.deepEqual(b.HIDDEN_SPOTS, V.HIDDEN_SPOTS);
  assert.deepEqual(a.BIOMES, V.BIOMES);
  assert.deepEqual(a.MONUMENTS, V.MONUMENTS);
  assert.deepEqual(a.BUILDINGS, V.BUILDINGS);
  assert.deepEqual(a.TRAVEL_TIERS, V.TRAVEL_TIERS);
  assert.deepEqual(a.SKI_TRAILS, V.SKI_TRAILS);
  assert.deepEqual(a.VEHICLES, V.VEHICLES);
  assert.deepEqual(a.COIN_CACHES, V.COIN_CACHES);
  assert.deepEqual(a.FRED, V.FRED);
  assert.deepEqual(a.hubStats(), V.hubStats());
  assert.equal(a.restorationEstimateHours(), V.restorationEstimateHours());

  const samples = [
    [0, 0],
    [HUB_W, 0],
    [0, HUB_H],
    [HUB_W, HUB_H],
    [8000, 5000],
    [6500, 5000],
    [9500, 5000],
    [8000, 3800],
    [8000, 6200],
    [123, 9876],
    [15999, 1],
    [4321, 8765],
  ];
  for (const [x, y] of samples) {
    assert.equal(a.biomeAt(x, y), V.biomeAt(x, y), `biomeAt determinism at ${x},${y}`);
    assert.equal(b.biomeAt(x, y), V.biomeAt(x, y), `biomeAt determinism at ${x},${y}`);
  }
});

// ---------- stats & estimate ----------

test('hubStats reports the designed counts and totals', () => {
  const stats = hubStats();
  assert.equal(stats.biomes, 12);
  assert.equal(stats.monuments, 14);
  assert.equal(stats.buildings, 14);
  assert.equal(stats.hiddenSpots, 72);
  assert.equal(stats.totalBuildingCost, BUILDINGS.reduce((s, b) => s + b.cost, 0));
  const trailSum = SKI_TRAILS.reduce((s, t) => s + t.length, 0);
  assert.ok(Math.abs(stats.skiTrailLength - trailSum) < 0.6);
  assert.ok(stats.skiTrailLength > 5000, `skiTrailLength ${stats.skiTrailLength}`);
});

test('restorationEstimateHours lands between 5 and 8 hours and follows the documented formula', () => {
  const hours = restorationEstimateHours();
  assert.equal(typeof hours, 'number');
  assert.ok(Number.isFinite(hours));
  assert.ok(hours >= 5 && hours <= 8, `estimate ${hours}h outside 5–8h`);
  const buildHours = BUILDINGS.reduce((s, b) => s + b.buildSeconds, 0) / 3600 / 2.5;
  const grindHours = BUILDINGS.reduce((s, b) => s + b.cost, 0) / 9500;
  assert.ok(Math.abs(hours - (buildHours + grindHours)) < 0.02, `estimate ${hours} vs formula ${(buildHours + grindHours).toFixed(3)}`);
});
