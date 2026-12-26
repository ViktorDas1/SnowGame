// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Shared tech-tree definition and pure logic for the in-round ◆ Budget upgrade
// tree (Shovel · Fortune · Gadgets · Travel). Imported by the browser client and
// the Node tests. Pure ES module: no DOM, no platform APIs, no rules.js import.

/** Effect cap for Fortune nodes (effLevel is clamped to 0..EFF_MAX_LEVEL). */
export const EFF_MAX_LEVEL = 10;

/** Shovel levels multiply clearing area (and hold time) by 1.05 per level. */
const SHOVEL_AREA_GAIN = 1.05;
/** Movement-speed bonus is clamped to 0..0.5 (+0%..+50%). */
const SPEED_BONUS_MAX = 0.5;
/** Sweep cooldown multiplier never drops below 0.5 (half cooldown). */
const SWEEP_COOLDOWN_FLOOR = 0.5;

// Compact authoring table. Each branch holds exactly 5 nodes, ordered tier 1..5.
// Row shape: [id, name, cost, effects, desc].
// requires / gate / branch / tier are derived by buildTree() below.
const BRANCH_DEFS = [
  {
    id: 'shovel',
    name: 'Shovel',
    icon: '⛏️',
    blurb: 'Plus de neige par pelletée — la blade fait le cardio, pas toi.',
    nodes: [
      [
        'shovel_wider',
        'Wider Blade',
        40,
        { shovelLevel: 2 },
        'Wider blade. +2 shovel levels: ×1.1025 clearing area (1.05²). Same lazy arms, pas pire.',
      ],
      [
        'shovel_faster',
        'Faster Clearing',
        90,
        { shovelLevel: 3 },
        'Faster clearing. +3 shovel levels: ×1.1576 clearing area (1.05³). Zero cardio, ça va ben.',
      ],
      [
        'shovel_slower',
        'Slower Refill',
        180,
        { shovelLevel: 3, refillBonus: 0.15 },
        'Slower refill. +3 shovel levels (×1.1576 area) and snow refills 15% slower. Prends ton temps, la neige attend.',
      ],
      [
        'shovel_handle',
        'Long Handle',
        330,
        { shovelLevel: 4, speedBonus: 0.04 },
        'Long handle. +4 shovel levels (×1.2155 area) and +4% movement speed. Long handle, short walk — c’est gratuit.',
      ],
      [
        'shovel_master',
        'Master Shoveler',
        560,
        { shovelLevel: 4, refillBonus: 0.1 },
        'Master shoveler. +4 shovel levels (×1.2155 area) and snow refills another 10% slower. La neige knows your name.',
      ],
    ],
  },
  {
    id: 'fortune',
    name: 'Fortune',
    icon: '🍀',
    blurb: 'La chance sourit aux pelletueurs bien équipés.',
    nodes: [
      [
        'fortune_lucky',
        'Lucky Finds',
        50,
        { effLevel: 1 },
        'Lucky finds. +1 effect level: better snow-effect rolls, up to level 10. La chance aime le monde qui pelle.',
      ],
      [
        'fortune_lucky2',
        'Lucky Finds II',
        110,
        { effLevel: 2 },
        'Lucky finds II. +2 effect levels (cap 10): richer snow finds. Double la mise, même pelle.',
      ],
      [
        'fortune_eye',
        'Keen Eye',
        220,
        { effLevel: 2, crateMagnet: 1 },
        'Keen eye. +2 effect levels (cap 10) and crates are magnetised 1 tile farther. Tu les spot avant les autres.',
      ],
      [
        'fortune_snow',
        'Snow Fortune',
        380,
        { effLevel: 3 },
        'Snow fortune. +3 effect levels (cap 10): the snow pays out more. La neige est de ton bord.',
      ],
      [
        'fortune_midas',
        'Midas Shovel',
        620,
        { effLevel: 2 },
        'Midas shovel. +2 effect levels (cap 10): everything you dig turns to profit. Touche à la neige, ça vaut cher.',
      ],
    ],
  },
  {
    id: 'gadgets',
    name: 'Gadgets',
    icon: '🛰️',
    blurb: 'Du gros stock : sweep, radar pis chasse-neige pour ton shack.',
    nodes: [
      [
        'gadget_sweep',
        'Shovel Sweep',
        45,
        { sweepUnlock: true },
        'Shovel sweep. Unlocks the sweep: clear a big circle around you. Du gros ménage, tabarnouche.',
      ],
      [
        'gadget_sweep_big',
        'Bigger Sweep',
        100,
        { sweepRadiusBonus: 0.25, sweepHoldBonus: 6 },
        'Bigger sweep. Sweep radius +25% and swept snow holds 6 s longer. Plus de neige, moins de bras.',
      ],
      [
        'gadget_uav',
        'UAV Radar Ring',
        200,
        { uavUnlock: true },
        'UAV radar ring. Unlocks the 420 px radar ring reveal. Le radar voit toute, même ta cachette.',
      ],
      [
        'gadget_plow',
        'Snow Plow',
        360,
        { plowUnlock: true },
        'Snow plow. Unlocks the plow: 20 s of pushing snow aside. Le chasse-neige, mautadine que ça avance.',
      ],
      [
        'gadget_lantern',
        'Blizzard Lantern',
        600,
        { lanternBonus: 90, sweepCooldownCut: 0.25 },
        'Blizzard lantern. Lantern reach +90 px and sweep cooldown −25% (×0.75). Y fait clair icitte, mon chum.',
      ],
    ],
  },
  {
    id: 'travel',
    name: 'Travel',
    icon: '🏃',
    blurb: 'Des bottes aux skis — mets tes runners, on s’en va pelleter.',
    nodes: [
      [
        'travel_boots',
        'Snow Boots',
        40,
        { speedBonus: 0.05 },
        'Snow boots. +5% movement speed. Tes pieds te disent merci.',
      ],
      [
        'travel_runners',
        'Waxed Runners',
        85,
        { speedBonus: 0.05 },
        'Waxed runners. +5% movement speed, stacks with the boots. Glisse, glisse, mon chum.',
      ],
      [
        'travel_skis',
        'Cross-Country Skis',
        170,
        { speedBonus: 0.06 },
        'Cross-country skis. +6% movement speed, stacks. Pas pire pour aller pelleter.',
      ],
      [
        'travel_sled',
        'Pulk Sled',
        310,
        { speedBonus: 0.07 },
        'Pulk sled. +7% movement speed, stacks. Tu traînes ton stock, pas tes pieds.',
      ],
      [
        'travel_snowmobile',
        'Snowmobile',
        540,
        { speedBonus: 0.08 },
        'Snowmobile. +8% movement speed, stacks (max +50%). Vite en tabarnouche.',
      ],
    ],
  },
];

/**
 * Expand BRANCH_DEFS into the public branch list and the flat node list,
 * deriving requires (previous tier id), gate ({ type: 'pass', tier }) and
 * copying effects so node objects never share nested state.
 * @returns {{ branches: Array<object>, nodes: Array<object> }}
 */
function buildTree() {
  const branches = [];
  const nodes = [];
  for (const def of BRANCH_DEFS) {
    branches.push({ id: def.id, name: def.name, icon: def.icon, blurb: def.blurb });
    let previousId = null;
    for (let index = 0; index < def.nodes.length; index += 1) {
      const [id, name, cost, effects, desc] = def.nodes[index];
      const tier = index + 1;
      let gate = null;
      if (tier === 4) gate = { type: 'pass', tier: 8 };
      else if (tier === 5) gate = { type: 'pass', tier: 20 };
      nodes.push({
        id,
        branch: def.id,
        tier,
        name,
        desc,
        cost,
        requires: previousId,
        gate,
        effects: { ...effects },
      });
      previousId = id;
    }
  }
  return { branches, nodes };
}

const TREE = buildTree();

/** The 4 tech branches: `{ id, name, icon, blurb }`. */
export const TECH_BRANCHES = TREE.branches;

/** All 20 tech nodes: `{ id, branch, tier, name, desc, cost, requires, gate, effects }`. */
export const TECH_NODES = TREE.nodes;

const NODE_BY_ID = new Map(TECH_NODES.map((node) => [node.id, node]));

const NODES_BY_BRANCH = new Map(
  TECH_BRANCHES.map((branch) => [
    branch.id,
    TECH_NODES.filter((node) => node.branch === branch.id).sort((a, b) => a.tier - b.tier),
  ]),
);

/** Sum of the costs of all 20 tech nodes in the tree. */
export const TECH_TOTAL_COST = TECH_NODES.reduce((sum, node) => sum + node.cost, 0);

/**
 * Look up a tech node by id.
 * @param {string} id
 * @returns {object|null} The node, or null when the id is unknown.
 */
export function nodeById(id) {
  if (typeof id !== 'string') return null;
  return NODE_BY_ID.get(id) ?? null;
}

/**
 * List the nodes of one branch ordered by tier (1..5).
 * @param {string} branchId
 * @returns {Array<object>} A fresh array; empty for an unknown branch.
 */
export function branchNodes(branchId) {
  const nodes = NODES_BY_BRANCH.get(branchId);
  return nodes ? nodes.slice() : [];
}

/**
 * Normalise an owned-ids iterable to an array copy (never mutates the input).
 * @param {Iterable<string>|null|undefined} ownedIds
 * @returns {Array<string>}
 */
function toOwnedArray(ownedIds) {
  if (Array.isArray(ownedIds)) return ownedIds.slice();
  if (ownedIds == null || typeof ownedIds === 'string' || typeof ownedIds[Symbol.iterator] !== 'function') {
    return [];
  }
  return Array.from(ownedIds);
}

/**
 * Build the set of known, owned node ids (duplicates collapse, unknown ids drop).
 * @param {Iterable<string>|null|undefined} ownedIds
 * @returns {Set<string>}
 */
function ownedIdSet(ownedIds) {
  const set = new Set();
  if (ownedIds == null || typeof ownedIds === 'string' || typeof ownedIds[Symbol.iterator] !== 'function') {
    return set;
  }
  for (const id of ownedIds) {
    if (typeof id === 'string' && NODE_BY_ID.has(id)) set.add(id);
  }
  return set;
}

/**
 * Known owned nodes in first-seen order (deduplicated, unknown ids ignored).
 * @param {Iterable<string>|null|undefined} ownedIds
 * @returns {Array<object>}
 */
function ownedNodeList(ownedIds) {
  return [...ownedIdSet(ownedIds)].map((id) => NODE_BY_ID.get(id));
}

/**
 * Read the season-pass tier from a context object.
 * @param {{ passTier?: number }|null|undefined} ctx
 * @returns {number}
 */
function passTierOf(ctx) {
  const tier = Number(ctx?.passTier);
  return Number.isFinite(tier) ? tier : 0;
}

/**
 * Aggregate every effect granted by the owned tech nodes.
 * Unknown ids are ignored; duplicate ids are counted once.
 * @param {Iterable<string>} ownedIds
 * @returns {{
 *   ownedCount: number,
 *   shovelLevel: number,
 *   effLevel: number,
 *   areaMult: number,
 *   holdMult: number,
 *   speedMult: number,
 *   sweepUnlocked: boolean,
 *   sweepRadiusMult: number,
 *   sweepHoldBonus: number,
 *   sweepCooldownMult: number,
 *   uavUnlocked: boolean,
 *   plowUnlocked: boolean,
 *   lanternBonus: number,
 *   crateMagnet: number,
 * }}
 */
export function deriveEffects(ownedIds) {
  const owned = ownedNodeList(ownedIds);
  let shovelLevel = 0;
  let effLevel = 0;
  let refillBonus = 0;
  let speedBonus = 0;
  let sweepUnlocked = false;
  let sweepRadiusBonus = 0;
  let sweepHoldBonus = 0;
  let sweepCooldownCut = 0;
  let uavUnlocked = false;
  let plowUnlocked = false;
  let lanternBonus = 0;
  let crateMagnet = 0;

  for (const node of owned) {
    const fx = node.effects;
    if (fx.shovelLevel) shovelLevel += fx.shovelLevel;
    if (fx.effLevel) effLevel += fx.effLevel;
    if (fx.refillBonus) refillBonus += fx.refillBonus;
    if (fx.speedBonus) speedBonus += fx.speedBonus;
    if (fx.sweepUnlock === true) sweepUnlocked = true;
    if (fx.sweepRadiusBonus) sweepRadiusBonus += fx.sweepRadiusBonus;
    if (fx.sweepHoldBonus) sweepHoldBonus += fx.sweepHoldBonus;
    if (fx.sweepCooldownCut) sweepCooldownCut += fx.sweepCooldownCut;
    if (fx.uavUnlock === true) uavUnlocked = true;
    if (fx.plowUnlock === true) plowUnlocked = true;
    if (fx.lanternBonus) lanternBonus += fx.lanternBonus;
    if (fx.crateMagnet) crateMagnet += fx.crateMagnet;
  }

  effLevel = Math.min(EFF_MAX_LEVEL, Math.max(0, effLevel));
  const speedBonusClamped = Math.min(SPEED_BONUS_MAX, Math.max(0, speedBonus));
  const areaMult = SHOVEL_AREA_GAIN ** Math.max(0, Math.trunc(shovelLevel));

  return {
    ownedCount: owned.length,
    shovelLevel: Math.max(0, Math.trunc(shovelLevel)),
    effLevel,
    areaMult,
    holdMult: areaMult * (1 + refillBonus),
    speedMult: 1 + speedBonusClamped,
    sweepUnlocked,
    sweepRadiusMult: 1 + sweepRadiusBonus,
    sweepHoldBonus,
    sweepCooldownMult: Math.max(SWEEP_COOLDOWN_FLOOR, 1 - sweepCooldownCut),
    uavUnlocked,
    plowUnlocked,
    lanternBonus,
    crateMagnet,
  };
}

/**
 * Determine a node's current state for the given owned ids and context.
 * @param {Iterable<string>} ownedIds
 * @param {string} id
 * @param {{ passTier?: number }} [ctx]
 * @returns {'owned'|'available'|'locked'|'gated'|'unknown'}
 */
export function nodeState(ownedIds, id, ctx = {}) {
  const node = nodeById(id);
  if (!node) return 'unknown';
  const owned = ownedIdSet(ownedIds);
  if (owned.has(id)) return 'owned';
  if (node.requires !== null && !owned.has(node.requires)) return 'locked';
  if (node.gate !== null && passTierOf(ctx) < node.gate.tier) return 'gated';
  return 'available';
}

/**
 * Check whether a node can be purchased right now.
 * Order: unknown -> owned -> locked -> gate -> budget.
 * @param {Iterable<string>} ownedIds
 * @param {string} id
 * @param {number} budget
 * @param {{ passTier?: number }} [ctx]
 * @returns {{ ok: boolean, reason: 'ok'|'owned'|'unknown'|'locked'|'gate'|'budget' }}
 */
export function canBuy(ownedIds, id, budget, ctx = {}) {
  const node = nodeById(id);
  if (!node) return { ok: false, reason: 'unknown' };
  const owned = ownedIdSet(ownedIds);
  if (owned.has(id)) return { ok: false, reason: 'owned' };
  if (node.requires !== null && !owned.has(node.requires)) return { ok: false, reason: 'locked' };
  if (node.gate !== null && passTierOf(ctx) < node.gate.tier) return { ok: false, reason: 'gate' };
  if (!Number.isFinite(budget) || budget < node.cost) return { ok: false, reason: 'budget' };
  return { ok: true, reason: 'ok' };
}

/**
 * Attempt to buy a node. Inputs are never mutated.
 * @param {Iterable<string>} ownedIds
 * @param {string} id
 * @param {number} budget
 * @param {{ passTier?: number }} [ctx]
 * @returns {{ ok: boolean, reason: string, owned: Array<string>, budget: number, spent: number }}
 */
export function buy(ownedIds, id, budget, ctx = {}) {
  const base = toOwnedArray(ownedIds);
  const verdict = canBuy(ownedIds, id, budget, ctx);
  const node = nodeById(id);
  if (!verdict.ok || !node) {
    return { ok: false, reason: verdict.reason, owned: base, budget, spent: 0 };
  }
  return {
    ok: true,
    reason: 'ok',
    owned: [...base, id],
    budget: budget - node.cost,
    spent: node.cost,
  };
}

/**
 * Total budget spent on known owned nodes (unknown ids ignored, duplicates once).
 * @param {Iterable<string>} ownedIds
 * @returns {number}
 */
export function totalSpent(ownedIds) {
  let total = 0;
  for (const node of ownedNodeList(ownedIds)) total += node.cost;
  return total;
}
