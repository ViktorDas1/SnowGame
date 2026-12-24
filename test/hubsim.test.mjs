// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Hub from '../js/hubsim.js';
import * as Village from '../js/village.js';

test('grid constants cover 16000x10000 at 16px cells', () => {
  assert.equal(Hub.HUB_CELL, 16);
  assert.equal(Hub.HUB_COLS * Hub.HUB_CELL, Village.HUB_W);
  assert.equal(Hub.HUB_ROWS * Hub.HUB_CELL, Village.HUB_H);
  assert.equal(Hub.FOG_COLS * Hub.FOG_CELL, Village.HUB_W);
});

test('makeHubSnow starts with a full snow blanket 0.8..1.5 deep everywhere sampled', () => {
  const g = Hub.makeHubSnow();
  assert.equal(g.snow.length, Hub.HUB_COLS * Hub.HUB_ROWS);
  for (const [x, y] of [[0, 0], [8000, 5000], [15990, 9990], [14200, 1200], [3333, 7777]]) {
    const d = Hub.snowAt(g, x, y);
    assert.ok(d >= 0.8 && d <= 1.5, `depth ${d} at ${x},${y}`);
  }
  assert.equal(Hub.snowAt(g, -10, 0), 0);
  assert.equal(Hub.snowAt(g, 99999, 0), 0);
});

test('clearCapsule clears cells in the capsule, reports removed snow, and stays clear', () => {
  const g = Hub.makeHubSnow();
  const before = Hub.snowClearedRatio(g, 8000, 5000, 60);
  assert.equal(before, 0);
  const res = Hub.clearCapsule(g, 8000, 5000, 8060, 5000, 44);
  assert.ok(res.cells > 10);
  assert.ok(res.cleared > 10);
  assert.equal(Hub.snowAt(g, 8030, 5000), 0);
  assert.ok(Hub.snowClearedRatio(g, 8000, 5000, 60) > 0.3);
  assert.ok(Hub.snowAt(g, 8000 + 500, 5000) > 0.5, 'far snow untouched');
  // repeated clearing the same spot removes nothing (stays clear, no refill)
  const again = Hub.clearCapsule(g, 8000, 5000, 8060, 5000, 44);
  assert.equal(again.cells, 0);
  assert.equal(again.cleared, 0);
  // temp snow => deeper than 0.25 counts as covered
  assert.ok(Hub.snowClearedRatio(g, 9000, 9000, 40) === 0);
});

test('resetHubSnow restores the original blanket', () => {
  const g = Hub.makeHubSnow();
  Hub.clearCapsule(g, 1000, 1000, 1100, 1000, 60);
  assert.equal(Hub.snowAt(g, 1050, 1000), 0);
  Hub.resetHubSnow(g);
  assert.ok(Hub.snowAt(g, 1050, 1000) > 0.8);
});

test('cycleAt walks day → dusk → night → dawn and wraps', () => {
  const day = Hub.cycleAt(0);
  const dusk = Hub.cycleAt(Hub.HUB_DAY_SECONDS * 0.55);
  const night = Hub.cycleAt(Hub.HUB_DAY_SECONDS * 0.7);
  const dawn = Hub.cycleAt(Hub.HUB_DAY_SECONDS * 0.95);
  const wrap = Hub.cycleAt(Hub.HUB_DAY_SECONDS * 1.01);
  assert.equal(day.id, 'day'); assert.equal(day.night, 0);
  assert.equal(dusk.id, 'dusk'); assert.ok(dusk.night > 0 && dusk.night < 1);
  assert.equal(night.id, 'night'); assert.equal(night.night, 1);
  assert.equal(dawn.id, 'dawn');
  assert.equal(wrap.id, 'day');
  assert.equal(Hub.cycleAt(-5).id, 'dawn');
});

test('fog of war reveals around the player, reports covered spots, and round-trips', () => {
  const fog = Hub.createFog();
  assert.equal(fog.length, Hub.FOG_COLS * Hub.FOG_ROWS);
  assert.equal(Hub.fogAt(fog, 8000, 5000), false);
  const added = Hub.revealFog(fog, 8000, 5000, 460);
  assert.ok(added > 0);
  assert.equal(Hub.fogAt(fog, 8000, 5000), true);
  assert.equal(Hub.fogAt(fog, 200, 200), false);
  const raw = Hub.serializeFog(fog);
  const back = Hub.deserializeFog(raw);
  assert.equal(Hub.fogAt(back, 8000, 5000), true);
  assert.equal(Hub.fogAt(back, 200, 200), false);
  const corrupt = Hub.deserializeFog('b:!!!!');
  assert.equal(Hub.fogAt(corrupt, 8000, 5000), false);
});

test('hubPerks stacks restored building perks and skips unfinished buildings', () => {
  const save = Hub.newHubSave();
  const now = 1_000_000;
  const empty = Hub.hubPerks(save, now);
  assert.equal(empty.euroMult, 1);
  assert.equal(empty.restored, 0);
  save.euros = 999999;
  Hub.startRestore(save, 'boulangerie', now);
  Hub.startRestore(save, 'cafe', now);
  Hub.startRestore(save, 'forge', now);
  const mid = Hub.hubPerks(save, now + 1000);
  assert.equal(mid.restored, 0);
  assert.equal(mid.active, 3);
  const later = now + 300000;
  const done = Hub.hubPerks(save, later);
  assert.equal(done.restored, 3);
  assert.ok(Math.abs(done.euroMult - 1.15) < 1e-9);
  assert.ok(Math.abs(done.lanternMult - 1.2) < 1e-9);
  assert.ok(Math.abs(done.discount - 0.1) < 1e-9);
});

test('startRestore checks euros, deducts cost, runs in real time, and completes once', () => {
  const save = Hub.newHubSave();
  const now = 5_000_000;
  const poor = Hub.startRestore(save, 'cinema', now);
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'euros');
  assert.equal(poor.cost, 8500);
  save.euros = 10000;
  const started = Hub.startRestore(save, 'cinema', now);
  assert.equal(started.ok, true);
  assert.equal(save.euros, 1500);
  assert.equal(Hub.startRestore(save, 'cinema', now + 100).reason, 'building');
  const def = Village.BUILDINGS.find((b) => b.id === 'cinema');
  assert.ok(Hub.buildingProgress(save, 'cinema', now + 1000) > 0);
  assert.equal(Hub.isBuildingDone(save, 'cinema', now + def.buildSeconds * 1000 - 1), false);
  assert.equal(Hub.finishRestores(save, now + def.buildSeconds * 1000 - 1).length, 0);
  const finished = Hub.finishRestores(save, now + def.buildSeconds * 1000);
  assert.deepEqual(finished, ['cinema']);
  assert.equal(Hub.finishRestores(save, now + def.buildSeconds * 1000 + 50).length, 0);
  assert.equal(Hub.startRestore(save, 'cinema', now + def.buildSeconds * 1000 + 100).reason, 'done');
  assert.equal(Hub.startRestore(save, 'nope', now).reason, 'unknown');
});

test('ski trails: on-trail detection uses trail geometry and tolerance', () => {
  const trail = Village.SKI_TRAILS[0];
  const [ax, ay] = trail.points[0];
  const [bx, by] = trail.points[1];
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  const hit = Hub.skiTrailAt(mx, my);
  assert.ok(hit);
  assert.equal(hit.trail.id, trail.id);
  assert.ok(hit.dist < 1);
  // a point 80px perpendicular-ish from the segment is off-trail
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy);
  const off = Hub.skiTrailAt(mx - (dy / len) * 80, my + (dx / len) * 80);
  assert.equal(off, null);
});

test('travelInfo: boots, skis on trails, sleds, snowmobile, perks', () => {
  const save = Hub.newHubSave();
  const offTrail = { x: 100, y: 100 };
  const base = Hub.travelInfo(save, offTrail.x, offTrail.y, 0);
  assert.equal(base.mode, 'boots');
  assert.equal(base.mult, 1);
  save.travelTier = 2;
  assert.ok(Math.abs(Hub.travelInfo(save, offTrail.x, offTrail.y, 0).mult - 1.35) < 1e-9);
  save.travelTier = 5;
  assert.ok(Math.abs(Hub.travelInfo(save, offTrail.x, offTrail.y, 0).mult - 2.2) < 1e-9);

  // skis only help on a trail
  const trail = Village.SKI_TRAILS[1];
  const [ax, ay] = trail.points[0];
  const [bx, by] = trail.points[1];
  const on = { x: (ax + bx) / 2, y: (ay + by) / 2 };
  save.travelTier = 0;
  save.skis = true;
  assert.equal(Hub.travelInfo(save, on.x, on.y, 0).mode, 'skis');
  assert.ok(Math.abs(Hub.travelInfo(save, on.x, on.y, 0).mult - 1.9) < 1e-9);
  assert.equal(Hub.travelInfo(save, offTrail.x, offTrail.y, 0).mode, 'boots');

  // sled replaces boots anywhere
  save.sledId = 'racer_sled';
  const sled = Hub.travelInfo(save, offTrail.x, offTrail.y, 0);
  assert.equal(sled.mode, 'sled');
  assert.ok(Math.abs(sled.mult - 1.55) < 1e-9);

  // snowmobile only takes over once it is equipped; it overrides the sled and levels up
  save.snowmobile = true;
  save.snowmobileLevel = 2;
  assert.equal(Hub.travelInfo(save, offTrail.x, offTrail.y, 0).mode, 'sled');
  assert.equal(Hub.equipMount(save, 'snowmobile').ok, true);
  assert.equal(save.snowmobileEquipped, true);
  const sm = Hub.travelInfo(save, offTrail.x, offTrail.y, 0);
  assert.equal(sm.mode, 'snowmobile');
  assert.ok(Math.abs(sm.mult - 2.7) < 1e-9);

  // rink perk boosts vehicles, not boots
  const done = { startedAt: 0, doneAt: 0 };
  save.buildings = { rink: done, auberge: done };
  const sm2 = Hub.travelInfo(save, offTrail.x, offTrail.y, 1000);
  assert.ok(Math.abs(sm2.mult - 2.7 * 1.15 * 1.12) < 1e-9);
  // switching back to skis clears both sled and snowmobile
  assert.equal(Hub.equipMount(save, 'skis').ok, true);
  assert.equal(save.sledId, null);
  assert.equal(save.snowmobileEquipped, false);
  save.snowmobile = false; save.sledId = null; save.travelTier = 1; save.skis = false;
  const bootsPerk = Hub.travelInfo(save, offTrail.x, offTrail.y, 1000);
  assert.ok(Math.abs(bootsPerk.mult - 1.15 * 1.12) < 1e-9);
});

test('equipMount switches only to owned mounts; snowmobile blocks sled purchases', () => {
  const save = Hub.newHubSave();
  save.euros = 50000;
  assert.equal(Hub.equipMount(save, 'wooden_sled').reason, 'not-owned');
  assert.equal(Hub.equipMount(save, 'snowmobile').reason, 'not-owned');
  assert.equal(Hub.equipMount(save, 'sled_bogus').reason, 'unknown');
  assert.equal(Hub.buySled(save, 'wooden_sled', 0).ok, true);
  assert.equal(save.sledId, 'wooden_sled');
  assert.equal(Hub.travelInfo(save, 100, 100, 0).mode, 'sled');
  // owning more than one sled lets you switch for free
  assert.equal(Hub.buySled(save, 'racer_sled', 0).ok, true);
  const switchBack = Hub.buySled(save, 'wooden_sled', 0);
  assert.equal(switchBack.ok, false);
  assert.equal(switchBack.reason, 'owned');
  assert.equal(save.sledId, 'wooden_sled');
  // snowmobile equipped blocks sled purchase/switch until put away
  save.snowmobile = true;
  save.snowmobileEquipped = true;
  save.euros = 999999;
  const blocked = Hub.buySled(save, 'golden_sled', 0);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'snowmobile');
  assert.equal(save.euros, 999999);
  assert.equal(Hub.equipMount(save, 'boots').ok, true);
  assert.equal(save.snowmobileEquipped, false);
  assert.equal(save.sledId, null);
  assert.equal(Hub.buySled(save, 'golden_sled', 0).ok, true);
  assert.equal(save.snowmobileEquipped, false);
});

test('buyTravelTier handles euro tiers, forge discount, quest gates and xp gates', () => {
  const save = Hub.newHubSave();
  save.euros = 800;
  const poor = Hub.buyTravelTier(save, null, 0);
  assert.equal(poor.ok, false);
  assert.equal(poor.cost, 900);
  save.euros = 5000;
  const t1 = Hub.buyTravelTier(save, null, 0);
  assert.equal(t1.ok, true);
  assert.equal(save.travelTier, 1);
  assert.equal(save.euros, 4100);
  // tier 2 costs 3200; with forge discount 2880
  save.buildings = { forge: { startedAt: 0, doneAt: 0 } };
  const t2 = Hub.buyTravelTier(save, null, 1000);
  assert.equal(t2.ok, true);
  assert.equal(t2.cost, 2880);
  assert.equal(save.euros, 1220);
  // tier 3 is quest-gated by s2_3
  assert.equal(Hub.buyTravelTier(save, null, 1000).reason, 'locked');
  assert.equal(save.travelTier, 2);
  const q = Hub.buyTravelTier(save, null, 1000, new Set(['s2_3']));
  assert.equal(q.ok, true);
  assert.equal(save.travelTier, 3);
  // tier 4 is xp-gated at pass tier 15
  assert.equal(Hub.buyTravelTier(save, { passXp: 100, passTier: 2 }, 1000).reason, 'locked');
  const xp = Hub.buyTravelTier(save, { passXp: 9000, passTier: 15 }, 1000);
  assert.equal(xp.ok, true);
  assert.equal(save.travelTier, 4);
  // tier 5 quest s4_3
  assert.equal(Hub.buyTravelTier(save, { passTier: 80 }, 1000).reason, 'locked');
  assert.equal(Hub.buyTravelTier(save, { passTier: 80 }, 1000, ['s4_3']).ok, true);
  assert.equal(save.travelTier, 5);
  assert.equal(Hub.buyTravelTier(save, { passTier: 80 }, 1000, ['s4_3']).reason, 'max');
});

test('buySled and snowmobile upgrades charge euros with forge discount', () => {
  const save = Hub.newHubSave();
  save.euros = 9000;
  save.buildings = { forge: { startedAt: 0, doneAt: 0 } };
  const poor = Hub.buySled(save, 'golden_sled', 1000);
  assert.equal(poor.ok, false);
  assert.equal(poor.cost, 13500);
  const bought = Hub.buySled(save, 'wooden_sled', 1000);
  assert.equal(bought.ok, true);
  assert.equal(bought.cost, 7200);
  assert.equal(save.sledId, 'wooden_sled');
  assert.equal(save.euros, 1800);
  assert.equal(Hub.buySled(save, 'wooden_sled', 1000).reason, 'owned');
  assert.equal(Hub.buySnowmobileUpgrade(save, 1000).reason, 'locked');
  save.snowmobile = true;
  save.euros = 20000;
  const up1 = Hub.buySnowmobileUpgrade(save, 1000);
  assert.equal(up1.ok, true);
  assert.equal(up1.cost, 9000);
  assert.equal(save.snowmobileLevel, 1);
  assert.equal(Hub.snowmobileUpgradeCost(save, 1000).level, 2);
  save.euros = 999999;
  for (let i = 0; i < 4; i++) assert.equal(Hub.buySnowmobileUpgrade(save, 1000).ok, true);
  assert.equal(save.snowmobileLevel, 5);
  assert.equal(Hub.buySnowmobileUpgrade(save, 1000).reason, 'max');
  assert.equal(Hub.snowmobileUpgradeCost(save, 1000), null);
});

test('techEuroCost is 10x the ◆ cost with forge discount', () => {
  const save = Hub.newHubSave();
  const node = { cost: 40 };
  assert.equal(Hub.techEuroCost(node, 0, save), 400);
  save.buildings = { forge: { startedAt: 0, doneAt: 0 } };
  assert.equal(Hub.techEuroCost(node, 1000, save), 360);
});

test('hidden spots and coin cache rolls', () => {
  const spot = Village.HIDDEN_SPOTS[0];
  assert.equal(Hub.hiddenSpotAt(spot.x + 2, spot.y - 2).id, spot.id);
  assert.equal(Hub.hiddenSpotAt(spot.x + 200, spot.y + 200), null);
  assert.equal(Hub.rollCoinCache(() => 0).id, 'aurora_treasury');
  assert.equal(Hub.rollCoinCache(() => 0.5 / 100000).id, 'bonhomme_vault');
  assert.equal(Hub.rollCoinCache(() => 0.5 / 10000).id, 'lucky_loonie');
  assert.equal(Hub.rollCoinCache(() => 0.99), null);
  // deterministic distribution sanity: ~1/10000 loonies with 100k rolls
  let loonies = 0, vaults = 0;
  let seed = 12345;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 100000; i++) {
    const c = Hub.rollCoinCache(rand);
    if (c && c.id === 'lucky_loonie') loonies++;
    if (c && c.id === 'bonhomme_vault') vaults++;
  }
  assert.ok(loonies > 3 && loonies < 25, `loonies ${loonies}`);
  assert.ok(vaults <= 3, `vaults ${vaults}`);
});

test('daily board resets on a new day and records totals', () => {
  const save = Hub.newHubSave();
  const d1 = new Date(2026, 11, 23, 12, 0, 0);
  assert.equal(Hub.dayKeyOf(d1), '2026-12-23');
  Hub.recordDaily(save, 'euros', 120, d1);
  Hub.recordDaily(save, 'flags', 3, d1);
  Hub.recordDaily(save, 'quests', 1, d1);
  const b = Hub.dailyBoard(save, d1);
  assert.deepEqual(b, { key: '2026-12-23', euros: 120, flags: 3, quests: 1 });
  const d2 = new Date(2026, 11, 24, 0, 1, 0);
  assert.deepEqual(Hub.dailyBoard(save, d2), { key: '2026-12-24', euros: 0, flags: 0, quests: 0 });
  Hub.recordDaily(save, 'euros', 50, d2);
  assert.equal(save.daily.euros, 50);
  assert.equal(save.daily.flags, 0);
});

test('dailyLeaderboard: deterministic per day, includes you, sorted, modest regulars, tracks live daily totals', () => {
  const save = Hub.newHubSave();
  const day = new Date(2026, 11, 23, 15, 0, 0);
  const first = Hub.dailyLeaderboard(save, 'dj', day);
  assert.equal(first.key, '2026-12-23');
  assert.equal(first.rows.length, 9);
  assert.equal(first.rows.filter((r) => r.you).length, 1);
  const you = first.rows.find((r) => r.you);
  assert.deepEqual([you.name, you.euros, you.flags, you.quests], ['dj', 0, 0, 0]);
  assert.equal(first.rank, first.rows.findIndex((r) => r.you) + 1);
  for (let i = 1; i < first.rows.length; i++) {
    assert.ok(first.rows[i - 1].score >= first.rows[i].score, 'rows must be sorted by score');
    assert.equal(first.rows[i].score, first.rows[i].euros + first.rows[i].flags * 15 + first.rows[i].quests * 80);
  }
  // Regulars are modest: catchable in a short session, never zero/negative.
  for (const r of first.rows.filter((x) => !x.you)) {
    assert.equal(r.you, false);
    assert.ok(r.euros >= 35 && r.euros <= 354, `regular euros ${r.euros}`);
    assert.ok(r.flags >= 1 && r.flags <= 13, `regular flags ${r.flags}`);
    assert.ok(r.quests >= 0 && r.quests <= 2, `regular quests ${r.quests}`);
    assert.ok(r.score >= 35 + 15, 'regular score has a floor');
  }
  // Same day + same save → identical board; next day → different regular draws.
  assert.deepEqual(Hub.dailyLeaderboard(save, 'dj', day), first);
  const nextDay = Hub.dailyLeaderboard(save, 'dj', new Date(2026, 11, 24, 15, 0, 0));
  assert.equal(nextDay.key, '2026-12-24');
  assert.notDeepEqual(nextDay.rows.map((r) => r.score), first.rows.map((r) => r.score));
  // Recording daily activity moves your row and rank without touching the regulars.
  Hub.recordDaily(save, 'euros', 900, day);
  Hub.recordDaily(save, 'flags', 12, day);
  Hub.recordDaily(save, 'quests', 2, day);
  const later = Hub.dailyLeaderboard(save, 'dj', day);
  assert.equal(later.rank, 1, '900 euros + 12 flags + 2 quests should top the soft board');
  assert.equal(later.rows[0].you, true);
  assert.deepEqual([later.rows[0].euros, later.rows[0].flags, later.rows[0].quests], [900, 12, 2]);
  // Ties put you above the regular; missing name falls back to "You".
  const blank = Hub.dailyLeaderboard(save, '', day);
  assert.equal(blank.rows.find((r) => r.you).name, 'You');
});

test('hubSummary lists content counts and the spawn biome', () => {
  const s = Hub.hubSummary();
  assert.equal(s.biomes, 12);
  assert.equal(s.monuments, 14);
  assert.equal(s.buildings, 14);
  assert.equal(s.hiddenSpots, 72);
  assert.equal(s.fred.id, 'uncle_fred');
  assert.equal(s.biomeAt, 'village');
});

test('buySled keeps previously bought sleds and equipSled switches for free', () => {
  const save = Hub.newHubSave();
  save.euros = 100000;
  assert.equal(Hub.buySled(save, 'wooden_sled', 0).ok, true);
  assert.deepEqual(save.sledsOwned, ['wooden_sled']);
  // buying a second sled keeps the first owned instead of destroying it
  const second = Hub.buySled(save, 'racer_sled', 0);
  assert.equal(second.ok, true);
  assert.equal(save.sledId, 'racer_sled');
  assert.deepEqual(save.sledsOwned, ['wooden_sled', 'racer_sled']);
  const before = save.euros;
  // re-selecting an owned sled is free
  const back = Hub.buySled(save, 'wooden_sled', 0);
  assert.equal(back.ok, false);
  assert.equal(back.reason, 'owned');
  assert.equal(save.sledId, 'wooden_sled');
  assert.equal(save.euros, before);
  assert.equal(Hub.equipSled(save, 'racer_sled').ok, true);
  assert.equal(save.sledId, 'racer_sled');
  assert.equal(Hub.equipSled(save, 'golden_sled').reason, 'not-owned');
  assert.equal(Hub.equipSled(save, null).ok, true);
  assert.equal(save.sledId, null);
  assert.equal(Hub.travelInfo(save, 100, 100, 0).mode, 'boots');
});

test('techEuroCost applies the 20% deep-tier Free Play rebate; xp gate uses pass tiers', () => {
  const save = Hub.newHubSave();
  assert.equal(Hub.techEuroCost({ cost: 40, tier: 1 }, 0, save), 400);
  assert.equal(Hub.techEuroCost({ cost: 330, tier: 4 }, 0, save), 2640);
  assert.equal(Hub.techEuroCost({ cost: 560, tier: 5 }, 0, save), 4480);
  const s = Hub.newHubSave();
  s.travelTier = 3;
  // passXp alone is converted through passTierFor (tier 15 = 2999 xp, tier 14 below)
  assert.equal(Hub.buyTravelTier(s, { passXp: 2500 }, 0).reason, 'locked');
  assert.equal(Hub.buyTravelTier(s, { passXp: 3000 }, 0).ok, true);
  assert.equal(s.travelTier, 4);
});

test('dailyLeaderboard trims whitespace-only names to You', () => {
  const save = Hub.newHubSave();
  const day = new Date(2026, 11, 23, 15, 0, 0);
  for (const name of ['   ', '', null, '\t\n']) {
    const board = Hub.dailyLeaderboard(save, name, day);
    assert.equal(board.rows.find((r) => r.you).name, 'You');
  }
  assert.equal(Hub.dailyLeaderboard(save, '  dj  ', day).rows.find((r) => r.you).name, 'dj');
});

test('applyDiscount is bounded and rounds', () => {
  assert.equal(Hub.applyDiscount(100, { discount: 0 }), 100);
  assert.equal(Hub.applyDiscount(100, { discount: 0.1 }), 90);
  assert.equal(Hub.applyDiscount(8500, { discount: 0.25 }), 6375);
  assert.equal(Hub.applyDiscount(10, { discount: 0.99 }), 5);
});
