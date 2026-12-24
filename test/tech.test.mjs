// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Snow Shovel tech-tree tests. Run: node --test "test/tech.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import * as tech from '../js/tech.js';
import {
  TECH_BRANCHES,
  TECH_NODES,
  TECH_TOTAL_COST,
  EFF_MAX_LEVEL,
  nodeById,
  branchNodes,
  deriveEffects,
  nodeState,
  canBuy,
  buy,
  totalSpent,
} from '../js/tech.js';

const BRANCH_IDS = ['shovel', 'fortune', 'gadgets', 'travel'];
const BRANCH_NAMES = ['Shovel', 'Fortune', 'Gadgets', 'Travel'];

// [id, branch, tier, cost, effects, name]
const EXPECTED_NODES = [
  ['shovel_wider', 'shovel', 1, 40, { shovelLevel: 2 }, 'Wider Blade'],
  ['shovel_faster', 'shovel', 2, 90, { shovelLevel: 3 }, 'Faster Clearing'],
  ['shovel_slower', 'shovel', 3, 180, { shovelLevel: 3, refillBonus: 0.15 }, 'Slower Refill'],
  ['shovel_handle', 'shovel', 4, 330, { shovelLevel: 4, speedBonus: 0.04 }, 'Long Handle'],
  ['shovel_master', 'shovel', 5, 560, { shovelLevel: 4, refillBonus: 0.1 }, 'Master Shoveler'],

  ['fortune_lucky', 'fortune', 1, 50, { effLevel: 1 }, 'Lucky Finds'],
  ['fortune_lucky2', 'fortune', 2, 110, { effLevel: 2 }, 'Lucky Finds II'],
  ['fortune_eye', 'fortune', 3, 220, { effLevel: 2, crateMagnet: 1 }, 'Keen Eye'],
  ['fortune_snow', 'fortune', 4, 380, { effLevel: 3 }, 'Snow Fortune'],
  ['fortune_midas', 'fortune', 5, 620, { effLevel: 2 }, 'Midas Shovel'],

  ['gadget_sweep', 'gadgets', 1, 45, { sweepUnlock: true }, 'Shovel Sweep'],
  ['gadget_sweep_big', 'gadgets', 2, 100, { sweepRadiusBonus: 0.25, sweepHoldBonus: 6 }, 'Bigger Sweep'],
  ['gadget_uav', 'gadgets', 3, 200, { uavUnlock: true }, 'UAV Radar Ring'],
  ['gadget_plow', 'gadgets', 4, 360, { plowUnlock: true }, 'Snow Plow'],
  ['gadget_lantern', 'gadgets', 5, 600, { lanternBonus: 90, sweepCooldownCut: 0.25 }, 'Blizzard Lantern'],

  ['travel_boots', 'travel', 1, 40, { speedBonus: 0.05 }, 'Snow Boots'],
  ['travel_runners', 'travel', 2, 85, { speedBonus: 0.05 }, 'Waxed Runners'],
  ['travel_skis', 'travel', 3, 170, { speedBonus: 0.06 }, 'Cross-Country Skis'],
  ['travel_sled', 'travel', 4, 310, { speedBonus: 0.07 }, 'Pulk Sled'],
  ['travel_snowmobile', 'travel', 5, 540, { speedBonus: 0.08 }, 'Snowmobile'],
];

const ALL_IDS = EXPECTED_NODES.map(([id]) => id);
const ALLOWED_EFFECT_KEYS = new Set([
  'shovelLevel', 'effLevel', 'refillBonus', 'speedBonus', 'sweepUnlock',
  'sweepRadiusBonus', 'sweepHoldBonus', 'sweepCooldownCut', 'uavUnlock',
  'plowUnlock', 'lanternBonus', 'crateMagnet',
]);

function branchIds(branch) {
  return EXPECTED_NODES.filter(([, b]) => b === branch).map(([id]) => id);
}

function approx(actual, expected, eps = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= eps, `expected ${actual} ≈ ${expected}`);
}

test('module exports the exact public surface', () => {
  assert.deepEqual(Object.keys(tech).sort(), [
    'EFF_MAX_LEVEL',
    'TECH_BRANCHES',
    'TECH_NODES',
    'TECH_TOTAL_COST',
    'branchNodes',
    'buy',
    'canBuy',
    'deriveEffects',
    'nodeById',
    'nodeState',
    'totalSpent',
  ]);
  assert.equal(EFF_MAX_LEVEL, 10);
});

test('TECH_BRANCHES: 4 branches with id, name, icon, blurb', () => {
  assert.equal(TECH_BRANCHES.length, 4);
  assert.deepEqual(TECH_BRANCHES.map((b) => b.id), BRANCH_IDS);
  assert.deepEqual(TECH_BRANCHES.map((b) => b.name), BRANCH_NAMES);
  for (const branch of TECH_BRANCHES) {
    assert.deepEqual(Object.keys(branch).sort(), ['blurb', 'icon', 'id', 'name']);
    assert.equal(typeof branch.icon, 'string');
    assert.ok(branch.icon.length > 0 && branch.icon.length <= 3, `icon for ${branch.id}`);
    assert.equal(typeof branch.blurb, 'string');
    assert.ok(branch.blurb.trim().length >= 10, `blurb for ${branch.id}`);
  }
});

test('TECH_NODES: 20 nodes, 5 per branch in tiers 1..5', () => {
  assert.equal(TECH_NODES.length, 20);
  for (const branchId of BRANCH_IDS) {
    const nodes = TECH_NODES.filter((n) => n.branch === branchId);
    assert.equal(nodes.length, 5, branchId);
    assert.deepEqual(nodes.map((n) => n.tier), [1, 2, 3, 4, 5]);
  }
  const ids = TECH_NODES.map((n) => n.id);
  assert.equal(new Set(ids).size, 20, 'node ids are unique');
});

test('every node matches the exact spec (id, branch, tier, cost, effects, name)', () => {
  for (const [id, branch, tier, cost, effects, name] of EXPECTED_NODES) {
    const node = nodeById(id);
    assert.ok(node, `missing node ${id}`);
    assert.equal(node.id, id);
    assert.equal(node.branch, branch);
    assert.equal(node.tier, tier);
    assert.equal(node.cost, cost);
    assert.equal(node.name, name);
    assert.deepEqual(node.effects, effects, `effects for ${id}`);
    assert.ok(Number.isInteger(node.cost) && node.cost > 0, `cost for ${id}`);
    assert.equal(typeof node.desc, 'string');
    assert.ok(node.desc.trim().length >= 20, `desc for ${id}`);
    assert.ok(node.desc.includes('\n') || node.desc.length <= 150, `desc length for ${id}`);
    for (const key of Object.keys(node.effects)) {
      assert.ok(ALLOWED_EFFECT_KEYS.has(key), `unexpected effect key ${key} on ${id}`);
    }
  }
  assert.equal(TECH_NODES.length, EXPECTED_NODES.length);
});

test('effects honor the allowed key types', () => {
  const intKeys = ['shovelLevel', 'effLevel', 'crateMagnet'];
  const numberKeys = ['refillBonus', 'speedBonus', 'sweepRadiusBonus', 'sweepHoldBonus', 'sweepCooldownCut', 'lanternBonus'];
  const boolKeys = ['sweepUnlock', 'uavUnlock', 'plowUnlock'];
  for (const node of TECH_NODES) {
    for (const [key, value] of Object.entries(node.effects)) {
      if (intKeys.includes(key)) assert.ok(Number.isInteger(value), `${node.id}.${key}`);
      else if (numberKeys.includes(key)) assert.equal(typeof value, 'number', `${node.id}.${key}`);
      else if (boolKeys.includes(key)) assert.equal(value, true, `${node.id}.${key}`);
      else assert.fail(`unexpected key ${key}`);
    }
  }
});

test('requires chains each tier to the previous tier in the same branch', () => {
  for (const branchId of BRANCH_IDS) {
    const ordered = branchNodes(branchId);
    assert.equal(ordered.length, 5);
    assert.equal(ordered[0].requires, null, `${ordered[0].id} requires`);
    for (let i = 1; i < ordered.length; i += 1) {
      assert.equal(ordered[i].tier, i + 1);
      assert.equal(ordered[i].requires, ordered[i - 1].id, `${ordered[i].id} requires`);
    }
  }
  // Every branch tier 1 has requires null.
  for (const node of TECH_NODES.filter((n) => n.tier === 1)) {
    assert.equal(node.requires, null);
  }
});

test('gates: tier 4 needs pass 8, tier 5 needs pass 20, tiers 1-3 have none', () => {
  for (const node of TECH_NODES) {
    if (node.tier <= 3) {
      assert.equal(node.gate, null, `${node.id} gate`);
    } else if (node.tier === 4) {
      assert.deepEqual(node.gate, { type: 'pass', tier: 8 }, `${node.id} gate`);
    } else {
      assert.deepEqual(node.gate, { type: 'pass', tier: 20 }, `${node.id} gate`);
    }
  }
  const tier4 = TECH_NODES.filter((n) => n.tier === 4);
  const tier5 = TECH_NODES.filter((n) => n.tier === 5);
  assert.equal(tier4.length, 4);
  assert.equal(tier5.length, 4);
});

test('costs strictly ascend per branch and TECH_TOTAL_COST sums every node', () => {
  for (const branchId of BRANCH_IDS) {
    const costs = branchNodes(branchId).map((n) => n.cost);
    for (let i = 1; i < costs.length; i += 1) {
      assert.ok(costs[i] > costs[i - 1], `${branchId} tier ${i + 1} cost`);
    }
  }
  const sum = TECH_NODES.reduce((acc, n) => acc + n.cost, 0);
  assert.equal(TECH_TOTAL_COST, sum);
  assert.equal(TECH_TOTAL_COST, 5030);
  // Branch subtotals
  assert.equal(branchNodes('shovel').reduce((a, n) => a + n.cost, 0), 1200);
  assert.equal(branchNodes('fortune').reduce((a, n) => a + n.cost, 0), 1380);
  assert.equal(branchNodes('gadgets').reduce((a, n) => a + n.cost, 0), 1305);
  assert.equal(branchNodes('travel').reduce((a, n) => a + n.cost, 0), 1145);
});

test('nodeById and branchNodes handle unknown input and return safe copies', () => {
  assert.equal(nodeById('nope'), null);
  assert.equal(nodeById(''), null);
  assert.equal(nodeById(null), null);
  assert.equal(nodeById(undefined), null);
  assert.equal(nodeById(42), null);
  assert.ok(nodeById('gadget_lantern'));

  assert.deepEqual(branchNodes('nope'), []);
  assert.deepEqual(branchNodes(undefined), []);
  assert.deepEqual(branchNodes('travel').map((n) => n.id), branchIds('travel'));

  const first = branchNodes('shovel');
  first.length = 0;
  assert.equal(branchNodes('shovel').length, 5, 'mutating the returned array must not leak');
});

test('deriveEffects on an empty inventory yields neutral values', () => {
  assert.deepEqual(deriveEffects([]), {
    ownedCount: 0,
    shovelLevel: 0,
    effLevel: 0,
    areaMult: 1,
    holdMult: 1,
    speedMult: 1,
    sweepUnlocked: false,
    sweepRadiusMult: 1,
    sweepHoldBonus: 0,
    sweepCooldownMult: 1,
    uavUnlocked: false,
    plowUnlocked: false,
    lanternBonus: 0,
    crateMagnet: 0,
  });
  assert.deepEqual(deriveEffects(null), deriveEffects([]));
  assert.deepEqual(deriveEffects(undefined), deriveEffects([]));
});

test('deriveEffects: single Shovel node math', () => {
  const fx = deriveEffects(['shovel_wider']);
  assert.equal(fx.ownedCount, 1);
  assert.equal(fx.shovelLevel, 2);
  approx(fx.areaMult, 1.05 ** 2);
  approx(fx.areaMult, 1.1025);
  approx(fx.holdMult, 1.1025);
  assert.equal(fx.speedMult, 1);
});

test('deriveEffects: full Shovel branch gives shovelLevel 16 and refillBonus 0.25', () => {
  const fx = deriveEffects(branchIds('shovel'));
  assert.equal(fx.ownedCount, 5);
  assert.equal(fx.shovelLevel, 16);
  approx(fx.areaMult, 1.05 ** 16);
  approx(fx.areaMult, 2.182874588381936, 1e-12);
  approx(fx.holdMult, 1.05 ** 16 * 1.25);
  approx(fx.speedMult, 1.04);
  assert.equal(fx.effLevel, 0);
});

test('deriveEffects: Fortune branch clamps effLevel to EFF_MAX_LEVEL (10) and grants crateMagnet', () => {
  const fx = deriveEffects(branchIds('fortune'));
  assert.equal(fx.ownedCount, 5);
  // Raw sum is 1 + 2 + 2 + 3 + 2 = 10 -> capped at EFF_MAX_LEVEL.
  assert.equal(fx.effLevel, EFF_MAX_LEVEL);
  assert.equal(fx.effLevel, 10);
  assert.equal(fx.crateMagnet, 1);
  // Duplicates do not double-count past the clamp.
  const dupes = deriveEffects([...branchIds('fortune'), ...branchIds('fortune')]);
  assert.equal(dupes.ownedCount, 5);
  assert.equal(dupes.effLevel, 10);
  assert.equal(dupes.crateMagnet, 1);
});

test('deriveEffects: Gadgets branch flags and sweep math', () => {
  assert.equal(deriveEffects(['gadget_sweep']).sweepUnlocked, true);
  assert.equal(deriveEffects([]).sweepUnlocked, false);

  const fx = deriveEffects(branchIds('gadgets'));
  assert.equal(fx.ownedCount, 5);
  assert.equal(fx.sweepUnlocked, true);
  approx(fx.sweepRadiusMult, 1.25);
  assert.equal(fx.sweepHoldBonus, 6);
  approx(fx.sweepCooldownMult, 0.75);
  assert.equal(fx.uavUnlocked, true);
  assert.equal(fx.plowUnlocked, true);
  assert.equal(fx.lanternBonus, 90);

  const two = deriveEffects(['gadget_sweep', 'gadget_sweep_big']);
  assert.equal(two.sweepUnlocked, true);
  assert.equal(two.uavUnlocked, false);
  assert.equal(two.plowUnlocked, false);
  assert.equal(two.lanternBonus, 0);
  approx(two.sweepCooldownMult, 1);
});

test('deriveEffects: Travel branch alone gives speedMult ≈ 1.31', () => {
  const fx = deriveEffects(branchIds('travel'));
  assert.equal(fx.ownedCount, 5);
  approx(fx.speedMult, 1.31);
  approx(fx.speedMult, 1 + 0.05 + 0.05 + 0.06 + 0.07 + 0.08);
});

test('deriveEffects: full tree aggregates all 20 nodes', () => {
  const fx = deriveEffects(ALL_IDS);
  assert.equal(fx.ownedCount, 20);
  assert.equal(fx.shovelLevel, 16);
  assert.equal(fx.effLevel, 10);
  approx(fx.areaMult, 1.05 ** 16);
  approx(fx.holdMult, 1.05 ** 16 * 1.25);
  // Travel (.31) + Long Handle (.04) = .35 -> 1.35 (the spec's "1.31" is travel-only).
  approx(fx.speedMult, 1.35);
  assert.equal(fx.sweepUnlocked, true);
  approx(fx.sweepRadiusMult, 1.25);
  assert.equal(fx.sweepHoldBonus, 6);
  approx(fx.sweepCooldownMult, 0.75);
  assert.equal(fx.uavUnlocked, true);
  assert.equal(fx.plowUnlocked, true);
  assert.equal(fx.lanternBonus, 90);
  assert.equal(fx.crateMagnet, 1);
});

test('deriveEffects: unknown ids are ignored and duplicates count once', () => {
  const single = deriveEffects(['shovel_wider']);
  const noisy = deriveEffects(['ghost', 'shovel_wider', 'shovel_wider', 'still_nope']);
  assert.deepEqual(noisy, single);
  assert.equal(noisy.ownedCount, 1);
  const fx = deriveEffects(['ghost', 'travel_boots', 'travel_boots']);
  assert.equal(fx.ownedCount, 1);
  approx(fx.speedMult, 1.05);
});

test('nodeState: unknown / owned / locked / gated / available', () => {
  assert.equal(nodeState([], 'not_a_node'), 'unknown');
  assert.equal(nodeState([], null), 'unknown');

  // Tier 1 is always available with nothing owned.
  assert.equal(nodeState([], 'shovel_wider'), 'available');
  assert.equal(nodeState([], 'shovel_wider', { passTier: 0 }), 'available');

  // Tier 2 locked until tier 1 is owned.
  assert.equal(nodeState([], 'shovel_faster'), 'locked');
  assert.equal(nodeState(['fortune_lucky'], 'shovel_faster'), 'locked');
  assert.equal(nodeState(['shovel_wider'], 'shovel_faster'), 'available');

  // Owned beats everything else.
  assert.equal(nodeState(['shovel_faster'], 'shovel_faster'), 'owned');
  assert.equal(nodeState(['shovel_master'], 'shovel_master'), 'owned');
  assert.equal(nodeState(['shovel_master'], 'shovel_master', { passTier: 0 }), 'owned');

  // Tier 4: requires tier 3, then gated on passTier 8.
  const t3 = branchIds('shovel').slice(0, 3);
  assert.equal(nodeState(t3, 'shovel_handle'), 'gated');
  assert.equal(nodeState(t3, 'shovel_handle', {}), 'gated');
  assert.equal(nodeState(t3, 'shovel_handle', { passTier: 0 }), 'gated');
  assert.equal(nodeState(t3, 'shovel_handle', { passTier: 7 }), 'gated');
  assert.equal(nodeState(t3, 'shovel_handle', { passTier: 8 }), 'available');
  assert.equal(nodeState(t3, 'shovel_handle', { passTier: 19 }), 'available');

  // Tier 5: requires tier 4, then gated on passTier 20.
  const t4 = branchIds('shovel').slice(0, 4);
  assert.equal(nodeState(t3, 'shovel_master', { passTier: 20 }), 'locked');
  assert.equal(nodeState(t4, 'shovel_master', { passTier: 8 }), 'gated');
  assert.equal(nodeState(t4, 'shovel_master', { passTier: 19 }), 'gated');
  assert.equal(nodeState(t4, 'shovel_master', { passTier: 20 }), 'available');

  // Missing / null ctx counts as passTier 0, non-numeric passTier too.
  assert.equal(nodeState(t3, 'shovel_handle', null), 'gated');
  assert.equal(nodeState(t4, 'shovel_master', { passTier: 'abc' }), 'gated');
  assert.equal(nodeState(t4, 'shovel_master', { passTier: NaN }), 'gated');
});

test('canBuy: reason ordering unknown -> owned -> locked -> gate -> budget -> ok', () => {
  // unknown wins even with terrible budget.
  assert.deepEqual(canBuy([], 'ghost', NaN), { ok: false, reason: 'unknown' });

  // owned wins over missing prereqs, missing pass, and zero budget.
  assert.deepEqual(canBuy(['shovel_master'], 'shovel_master', 0, { passTier: 0 }), { ok: false, reason: 'owned' });
  assert.deepEqual(canBuy(['shovel_wider'], 'shovel_wider', -5), { ok: false, reason: 'owned' });

  // locked wins over gate and budget.
  assert.deepEqual(canBuy([], 'shovel_handle', 0, { passTier: 0 }), { ok: false, reason: 'locked' });
  assert.deepEqual(canBuy([], 'shovel_master', 10_000, { passTier: 20 }), { ok: false, reason: 'locked' });
  assert.deepEqual(canBuy(['gadget_sweep'], 'gadget_uav', 0), { ok: false, reason: 'locked' });

  // gate wins over budget.
  const t3 = branchIds('shovel').slice(0, 3);
  assert.deepEqual(canBuy(t3, 'shovel_handle', 0, { passTier: 0 }), { ok: false, reason: 'gate' });
  assert.deepEqual(canBuy(t3, 'shovel_handle', 10_000, { passTier: 7 }), { ok: false, reason: 'gate' });
  const t4 = branchIds('shovel').slice(0, 4);
  assert.deepEqual(canBuy(t4, 'shovel_master', 10_000, { passTier: 19 }), { ok: false, reason: 'gate' });

  // budget next.
  assert.deepEqual(canBuy([], 'shovel_wider', 39.99), { ok: false, reason: 'budget' });
  assert.deepEqual(canBuy([], 'shovel_wider', 0), { ok: false, reason: 'budget' });
  assert.deepEqual(canBuy([], 'shovel_wider', -100), { ok: false, reason: 'budget' });
  assert.deepEqual(canBuy([], 'shovel_wider', NaN), { ok: false, reason: 'budget' });
  assert.deepEqual(canBuy([], 'shovel_wider', Infinity), { ok: false, reason: 'budget' });
  assert.deepEqual(canBuy([], 'shovel_wider', undefined), { ok: false, reason: 'budget' });
  assert.deepEqual(canBuy([], 'shovel_wider', '40'), { ok: false, reason: 'budget' });

  // ok, including exact-budget edge.
  assert.deepEqual(canBuy([], 'shovel_wider', 40), { ok: true, reason: 'ok' });
  assert.deepEqual(canBuy([], 'shovel_wider', 40.5), { ok: true, reason: 'ok' });
  assert.deepEqual(canBuy(t3, 'shovel_handle', 330, { passTier: 8 }), { ok: true, reason: 'ok' });
  assert.deepEqual(canBuy(t4, 'shovel_master', 560, { passTier: 20 }), { ok: true, reason: 'ok' });
});

test('canBuy: returns only ok and reason keys', () => {
  assert.deepEqual(Object.keys(canBuy(['shovel_wider'], 'shovel_faster', 90)).sort(), ['ok', 'reason']);
  assert.deepEqual(Object.keys(canBuy([], 'ghost', 0)).sort(), ['ok', 'reason']);
});

test('canBuy: gate blocking without passTier and passing with it', () => {
  const t3 = branchIds('shovel').slice(0, 3);
  const t4 = branchIds('shovel').slice(0, 4);
  assert.equal(canBuy(t3, 'shovel_handle', 10_000).reason, 'gate');
  assert.equal(canBuy(t3, 'shovel_handle', 10_000, { passTier: 8 }).reason, 'ok');
  assert.equal(canBuy(t4, 'shovel_master', 10_000, { passTier: 8 }).reason, 'gate');
  assert.equal(canBuy(t4, 'shovel_master', 10_000, { passTier: 20 }).reason, 'ok');
  // Every tier-4/5 node across branches obeys its gate.
  for (const node of TECH_NODES.filter((n) => n.tier === 4)) {
    const prereqs = branchIds(node.branch).slice(0, 3);
    assert.equal(canBuy(prereqs, node.id, 10_000, { passTier: 7 }).reason, 'gate');
    assert.equal(canBuy(prereqs, node.id, 10_000, { passTier: 8 }).reason, 'ok');
  }
  for (const node of TECH_NODES.filter((n) => n.tier === 5)) {
    const prereqs = branchIds(node.branch).slice(0, 4);
    assert.equal(canBuy(prereqs, node.id, 10_000, { passTier: 19 }).reason, 'gate');
    assert.equal(canBuy(prereqs, node.id, 10_000, { passTier: 20 }).reason, 'ok');
  }
});

test('buy: success returns new owned array, exact budget arithmetic, spent cost', () => {
  const owned = Object.freeze(['shovel_wider']);
  const res = buy(owned, 'shovel_faster', 100);
  assert.deepEqual(res, {
    ok: true,
    reason: 'ok',
    owned: ['shovel_wider', 'shovel_faster'],
    budget: 10,
    spent: 90,
  });
  assert.notEqual(res.owned, owned);
  assert.deepEqual(owned, ['shovel_wider'], 'input array untouched');

  // Exact budget leaves 0.
  const exact = buy([], 'travel_boots', 40);
  assert.equal(exact.ok, true);
  assert.equal(exact.budget, 0);
  assert.equal(exact.spent, 40);
  assert.deepEqual(exact.owned, ['travel_boots']);

  // Gated node succeeds only with passTier.
  const t3 = branchIds('shovel').slice(0, 3);
  const blocked = buy(t3, 'shovel_handle', 1000, { passTier: 7 });
  assert.deepEqual(blocked, { ok: false, reason: 'gate', owned: t3, budget: 1000, spent: 0 });
  const passed = buy(t3, 'shovel_handle', 1000, { passTier: 8 });
  assert.equal(passed.ok, true);
  assert.deepEqual(passed.owned, [...t3, 'shovel_handle']);
  assert.equal(passed.budget, 670);
  assert.equal(passed.spent, 330);
});

test('buy: failures mirror reason, return a fresh owned copy, budget unchanged, spent 0', () => {
  const owned = Object.freeze([]);
  const unknown = buy(owned, 'ghost', 100);
  assert.deepEqual(unknown, { ok: false, reason: 'unknown', owned: [], budget: 100, spent: 0 });
  assert.notEqual(unknown.owned, owned);

  assert.deepEqual(buy([], 'shovel_faster', 500), {
    ok: false, reason: 'locked', owned: [], budget: 500, spent: 0,
  });
  assert.deepEqual(buy(['shovel_wider'], 'shovel_wider', 500), {
    ok: false, reason: 'owned', owned: ['shovel_wider'], budget: 500, spent: 0,
  });
  assert.deepEqual(buy(branchIds('shovel').slice(0, 3), 'shovel_handle', 500), {
    ok: false, reason: 'gate', owned: branchIds('shovel').slice(0, 3), budget: 500, spent: 0,
  });
  const poor = buy([], 'shovel_wider', 39);
  assert.deepEqual(poor, { ok: false, reason: 'budget', owned: [], budget: 39, spent: 0 });
  const nan = buy([], 'shovel_wider', NaN);
  assert.equal(nan.ok, false);
  assert.equal(nan.reason, 'budget');
  assert.equal(nan.spent, 0);
  assert.ok(Number.isNaN(nan.budget));
});

test('buy: sequential purchase of the full tree spends exactly TECH_TOTAL_COST', () => {
  let owned = Object.freeze([]);
  let budget = TECH_TOTAL_COST;
  let spentTotal = 0;
  for (const id of ALL_IDS) {
    const res = buy(owned, id, budget, { passTier: 20 });
    assert.equal(res.ok, true, `buying ${id}`);
    assert.equal(res.reason, 'ok');
    assert.equal(res.spent, nodeById(id).cost);
    assert.equal(res.budget, budget - nodeById(id).cost);
    assert.notEqual(res.owned, owned);
    owned = Object.freeze(res.owned);
    budget = res.budget;
    spentTotal += res.spent;
  }
  assert.equal(owned.length, 20);
  assert.equal(spentTotal, TECH_TOTAL_COST);
  assert.equal(budget, 0);
  assert.equal(totalSpent(owned), TECH_TOTAL_COST);
  for (const id of ALL_IDS) assert.equal(nodeState(owned, id, { passTier: 0 }), 'owned');
  assert.deepEqual(deriveEffects(owned), deriveEffects(ALL_IDS));
});

test('buy: purchase preserves unrelated input entries without mutating the input', () => {
  const input = ['ghost_node', 'shovel_wider'];
  const snapshot = [...input];
  const res = buy(input, 'shovel_faster', 200);
  assert.equal(res.ok, true);
  assert.deepEqual(res.owned, ['ghost_node', 'shovel_wider', 'shovel_faster']);
  assert.deepEqual(input, snapshot);
  assert.equal(res.budget, 110);
  // Unknown entry is ignored by spent accounting and effects.
  assert.equal(totalSpent(res.owned), 40 + 90);
  assert.equal(deriveEffects(res.owned).ownedCount, 2);
});

test('totalSpent: known costs only, duplicates once, empty and unknown are 0', () => {
  assert.equal(totalSpent([]), 0);
  assert.equal(totalSpent(null), 0);
  assert.equal(totalSpent(['ghost']), 0);
  assert.equal(totalSpent(['shovel_wider']), 40);
  assert.equal(totalSpent(['shovel_wider', 'fortune_lucky', 'gadget_sweep']), 40 + 50 + 45);
  assert.equal(totalSpent(['shovel_wider', 'ghost', 'shovel_wider']), 40);
  assert.equal(totalSpent(ALL_IDS), TECH_TOTAL_COST);
  assert.equal(totalSpent(ALL_IDS) + 1, 5031);
});
