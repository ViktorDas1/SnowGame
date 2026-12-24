// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Tests for the pure cosmetics catalog (js/cosmetics.js).
// Run from the repo root: node --test "test/cosmetics.test.mjs"

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RARITIES,
  SHOVEL_SKINS,
  TRAILS,
  TOPPERS,
  BLADE_GLOWS,
  LANTERN_GLOWS,
  NAME_COLORS,
  EMOTES,
  TITLES,
  BOOST_COLORS,
  CRATE_ELIGIBLE,
  DEFAULT_LOADOUT,
  galleryItems,
  itemByRef,
  duplicateFrost,
  rollCrate,
  cosmeticRefCandidates,
} from '../js/cosmetics.js';
import { STORY_QUESTS, HIDDEN_QUESTS, SNOW_PASS } from '../js/quests.js';

const RARITY_KEYS = Object.keys(RARITIES);
const BASE_UNLOCKS = ['default', 'gallery', 'quest', 'pass', 'crate', 'hidden'];
const TITLE_UNLOCKS = [...BASE_UNLOCKS, 'milestone'];
const KINDS = ['skin', 'trail', 'topper', 'bladeGlow', 'lanternGlow', 'nameColor', 'title'];
const ID_RE = /^[a-z0-9_]+$/;
const EMBLEMS = ['belt', 'star', 'snowflake', 'icing', 'fleur', 'maple'];

const isString = (v) => typeof v === 'string' && v.length > 0;
const isColorArray = (v, len) => Array.isArray(v) && v.length === len && v.every(isString);
const isPositiveInt = (v) => Number.isInteger(v) && v > 0;

// Small deterministic PRNG for the crate tests.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('rarity table matches spec', () => {
  assert.deepEqual(RARITIES, {
    common: { name: 'Common', color: '#b8c4d8', weight: 60 },
    rare: { name: 'Rare', color: '#5ec8ff', weight: 27 },
    epic: { name: 'Epic', color: '#c08bff', weight: 10 },
    legendary: { name: 'Legendary', color: '#ffd75e', weight: 2.5 },
    mythic: { name: 'Mythic', color: '#ff7bc8', weight: 0.5 },
  });
});

test('catalog counts', () => {
  assert.equal(SHOVEL_SKINS.length, 26);
  assert.equal(TRAILS.length, 13);
  assert.equal(TOPPERS.length, 16);
  assert.equal(BLADE_GLOWS.length, 8);
  assert.equal(LANTERN_GLOWS.length, 6);
  assert.equal(NAME_COLORS.length, 6);
  assert.equal(EMOTES.length, 8);
  assert.ok(TITLES.length >= 14, `expected >= 14 titles, got ${TITLES.length}`);
  assert.equal(BOOST_COLORS.length, 8);
});

test('ids are unique within each list and follow the slug pattern', () => {
  const lists = {
    skins: SHOVEL_SKINS,
    trails: TRAILS,
    toppers: TOPPERS,
    bladeGlows: BLADE_GLOWS,
    lanternGlows: LANTERN_GLOWS,
    nameColors: NAME_COLORS,
    emotes: EMOTES,
    titles: TITLES,
    boostColors: BOOST_COLORS,
  };
  for (const [label, list] of Object.entries(lists)) {
    const ids = list.map((entry) => entry.id);
    assert.equal(new Set(ids).size, ids.length, `duplicate id in ${label}`);
    for (const id of ids) assert.match(id, ID_RE, `bad id "${id}" in ${label}`);
  }
});

test('first six shovel skins keep their original ids and classic stays the default', () => {
  assert.deepEqual(
    SHOVEL_SKINS.slice(0, 6).map((s) => s.id),
    ['classic', 'santa', 'candy', 'elf', 'frost', 'ginger'],
  );
  assert.equal(SHOVEL_SKINS[0].name, 'classic');
  assert.equal(SHOVEL_SKINS[2].name, 'candy cane');
  assert.equal(SHOVEL_SKINS[5].name, 'gingerbread');
  assert.equal(SHOVEL_SKINS[0].unlock, 'default');
  assert.equal(SHOVEL_SKINS[0].price, null);
  for (const skin of SHOVEL_SKINS.slice(1, 6)) {
    assert.equal(skin.unlock, 'crate', `${skin.id} should stay a crate drop`);
    assert.equal(skin.price, null, `${skin.id} price should be null`);
  }
});

test('every shovel skin has a complete, correctly typed palette', () => {
  for (const skin of SHOVEL_SKINS) {
    const where = `skin ${skin.id}`;
    assert.ok(isString(skin.name), `${where}: name`);
    assert.ok(RARITY_KEYS.includes(skin.rarity), `${where}: rarity`);
    assert.ok(BASE_UNLOCKS.includes(skin.unlock), `${where}: unlock`);
    assert.ok(isColorArray(skin.shaft, 4), `${where}: shaft`);
    assert.ok(isString(skin.shaftStroke), `${where}: shaftStroke`);
    assert.ok(isString(skin.shaftLines), `${where}: shaftLines`);
    assert.ok(isString(skin.grip), `${where}: grip`);
    assert.ok(isString(skin.gripStroke), `${where}: gripStroke`);
    assert.ok(isString(skin.gripHi), `${where}: gripHi`);
    assert.ok(isColorArray(skin.collar, 3), `${where}: collar`);
    assert.ok(isString(skin.collarStroke), `${where}: collarStroke`);
    assert.ok(isColorArray(skin.blade, 4), `${where}: blade`);
    assert.ok(isString(skin.bladeStroke), `${where}: bladeStroke`);
    assert.ok(isString(skin.ribHi), `${where}: ribHi`);
    assert.ok(isString(skin.ribLo), `${where}: ribLo`);
    assert.ok(isColorArray(skin.lip, 3), `${where}: lip`);
    assert.ok(isString(skin.lipStroke), `${where}: lipStroke`);
    assert.ok(isColorArray(skin.rivets, 5), `${where}: rivets`);
    assert.ok(isString(skin.rivetStroke), `${where}: rivetStroke`);
    if (skin.stripes !== undefined) assert.ok(isString(skin.stripes), `${where}: stripes`);
    if (skin.emblem !== undefined) assert.ok(EMBLEMS.includes(skin.emblem), `${where}: emblem "${skin.emblem}"`);
    if (skin.glow !== undefined) assert.ok(isString(skin.glow), `${where}: glow`);
  }
});

test('new Québec skins are a gallery/non-gallery mix with 20 additions', () => {
  const newSkins = SHOVEL_SKINS.slice(6);
  assert.equal(newSkins.length, 20);
  const gallery = newSkins.filter((s) => s.unlock === 'gallery');
  const other = newSkins.filter((s) => s.unlock !== 'gallery');
  assert.ok(gallery.length >= 10, `expected >= 10 buyable new skins, got ${gallery.length}`);
  assert.ok(other.length >= 1, 'expected some non-gallery new skins');
  for (const skin of other) assert.equal(skin.price, null, `${skin.id} non-gallery price must be null`);
  for (const skin of gallery) {
    assert.ok(Number.isInteger(skin.price) && skin.price >= 30 && skin.price <= 600, `${skin.id} price range`);
  }
  for (const id of ['fleur', 'maple', 'poutine', 'caribou', 'hockey', 'tuque', 'cabane', 'horse', 'bonhomme',
    'nordique', 'boreal', 'aero', 'milice', 'orignal', 'harfang', 'cerf', 'tempete', 'lumiere', 'carved_paddle', 'galvanized_legend']) {
    assert.ok(newSkins.some((s) => s.id === id), `missing themed skin ${id}`);
  }
});

test('every catalog entry has a valid rarity, and unlockable items have sane prices', () => {
  const catalogs = [
    ['skins', SHOVEL_SKINS, BASE_UNLOCKS],
    ['trails', TRAILS, BASE_UNLOCKS],
    ['toppers', TOPPERS, BASE_UNLOCKS],
    ['bladeGlows', BLADE_GLOWS, BASE_UNLOCKS],
    ['lanternGlows', LANTERN_GLOWS, BASE_UNLOCKS],
    ['nameColors', NAME_COLORS, BASE_UNLOCKS],
    ['titles', TITLES, TITLE_UNLOCKS],
  ];
  for (const [label, list, unlocks] of catalogs) {
    for (const entry of list) {
      assert.ok(RARITY_KEYS.includes(entry.rarity), `${label}/${entry.id}: rarity`);
      assert.ok(unlocks.includes(entry.unlock), `${label}/${entry.id}: unlock "${entry.unlock}"`);
      assert.ok(isString(entry.name), `${label}/${entry.id}: name`);
      if (entry.unlock === 'gallery') {
        assert.ok(isPositiveInt(entry.price), `${label}/${entry.id}: gallery price must be a positive int`);
        assert.ok(entry.price >= 30 && entry.price <= 600, `${label}/${entry.id}: price out of range`);
      } else {
        assert.ok(entry.price === null || entry.price === undefined, `${label}/${entry.id}: non-gallery price must be null`);
      }
    }
  }
});

test('trails, toppers, glows and name colors carry their required fields', () => {
  for (const list of [TRAILS, TOPPERS]) {
    for (const entry of list) {
      assert.ok(isString(entry.desc), `${entry.id}: desc`);
      assert.equal(entry.color, undefined);
    }
  }
  for (const list of [BLADE_GLOWS, LANTERN_GLOWS, NAME_COLORS]) {
    for (const entry of list) {
      assert.ok(isString(entry.color), `${entry.id}: color`);
      assert.equal(entry.desc, undefined);
    }
  }
  for (const list of [BLADE_GLOWS, LANTERN_GLOWS, NAME_COLORS]) {
    const ids = list.map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length);
  }
  assert.ok(TRAILS.some((t) => t.id === 'ice' && t.unlock === 'crate'));
  assert.ok(TRAILS.some((t) => t.id === 'candy' && t.unlock === 'crate'));
  for (const id of ['maple', 'gold', 'flurries']) {
    assert.ok(TRAILS.some((t) => t.id === id && t.unlock === 'gallery'), `missing gallery trail ${id}`);
  }
  for (const entry of TOPPERS) {
    assert.ok(['gallery', 'crate', 'pass', 'hidden'].includes(entry.unlock), `${entry.id}: unlock ${entry.unlock}`);
    assert.notEqual(entry.id, 'none');
  }
});

test('titles have descriptions and the gallery ones are priced', () => {
  for (const title of TITLES) {
    assert.ok(isString(title.desc), `${title.id}: desc`);
    assert.ok(isString(title.name), `${title.id}: name`);
  }
  const galleryTitles = TITLES.filter((t) => t.unlock === 'gallery');
  assert.ok(galleryTitles.length >= 1);
  for (const t of galleryTitles) assert.ok(isPositiveInt(t.price));
  const nonGallery = TITLES.filter((t) => t.unlock !== 'gallery');
  assert.ok(nonGallery.length >= 10);
});

test('emotes: keys 1..8, short labels and texts', () => {
  assert.deepEqual(EMOTES.map((e) => e.key), ['1', '2', '3', '4', '5', '6', '7', '8']);
  for (const emote of EMOTES) {
    assert.ok(isString(emote.label), `${emote.id}: label`);
    assert.ok(isString(emote.text), `${emote.id}: text`);
    assert.ok(emote.label.length <= 16, `${emote.id}: label too long (${emote.label.length})`);
    assert.ok(emote.text.length <= 28, `${emote.id}: text too long (${emote.text.length})`);
  }
});

test('boost colors have two colors each and unique names', () => {
  for (const boost of BOOST_COLORS) {
    assert.ok(isString(boost.name), `${boost.id}: name`);
    assert.ok(isString(boost.color), `${boost.id}: color`);
    assert.ok(isString(boost.color2), `${boost.id}: color2`);
  }
  for (const id of ['maple', 'aurora', 'frost', 'candy', 'gold', 'hydro', 'emerald', 'violet']) {
    assert.ok(BOOST_COLORS.some((b) => b.id === id), `missing boost color ${id}`);
  }
});

test('galleryItems: valid, priced, existing in catalogs, unique refs, sorted', () => {
  const items = galleryItems();
  assert.ok(items.length > 0);
  const seen = new Set();
  const kindOrder = KINDS.slice().sort();
  let lastKindIndex = -1;
  let lastPrice = -1;
  for (const item of items) {
    const ref = `${item.kind}:${item.id}`;
    assert.ok(KINDS.includes(item.kind), `bad kind ${item.kind}`);
    assert.ok(!seen.has(ref), `duplicate gallery ref ${ref}`);
    seen.add(ref);
    assert.ok(isPositiveInt(item.price), `${ref}: price must be a positive int`);
    assert.ok(RARITY_KEYS.includes(item.rarity), `${ref}: rarity`);
    assert.ok(isString(item.name), `${ref}: name`);
    const entry = itemByRef(item.kind, item.id);
    assert.ok(entry, `${ref}: not in catalog`);
    assert.equal(entry.unlock, 'gallery', `${ref}: catalog entry is not gallery`);
    assert.equal(entry.price, item.price, `${ref}: price mismatch`);
    if (['bladeGlow', 'lanternGlow', 'nameColor'].includes(item.kind)) {
      assert.equal(item.color, entry.color, `${ref}: color mismatch`);
    } else {
      assert.equal(item.color, undefined, `${ref}: unexpected color`);
    }
    const kindIndex = kindOrder.indexOf(item.kind);
    assert.ok(kindIndex >= lastKindIndex, `not sorted by kind at ${ref}`);
    if (kindIndex === lastKindIndex) {
      assert.ok(item.price >= lastPrice, `not sorted by price inside ${item.kind} at ${ref}`);
    }
    lastKindIndex = kindIndex;
    lastPrice = item.price;
  }
  // Every gallery-tagged item in every catalog must be present.
  const totalGallery = [...SHOVEL_SKINS, ...TRAILS, ...TOPPERS, ...BLADE_GLOWS, ...LANTERN_GLOWS, ...NAME_COLORS, ...TITLES]
    .filter((entry) => entry.unlock === 'gallery').length;
  assert.equal(items.length, totalGallery);
});

test('itemByRef returns entries or null', () => {
  assert.equal(itemByRef('skin', 'classic').id, 'classic');
  assert.equal(itemByRef('skin', 'fleur').rarity, 'legendary');
  assert.equal(itemByRef('trail', 'ice').name, 'Ice Shavings');
  assert.equal(itemByRef('topper', 'beaver').id, 'beaver');
  assert.equal(itemByRef('bladeGlow', 'aurora').color, '#7dffb2');
  assert.equal(itemByRef('lanternGlow', 'teal').unlock, 'crate');
  assert.equal(itemByRef('nameColor', 'gold').name, 'Gold');
  assert.equal(itemByRef('title', 'maple_baron').name, 'Maple Baron');
  assert.equal(itemByRef('skin', 'nope'), null);
  assert.equal(itemByRef('trail', 'nope'), null);
  assert.equal(itemByRef('hat', 'classic'), null);
  assert.equal(itemByRef('title', 'toString'), null);
});

test('duplicateFrost refunds by rarity with common fallback', () => {
  assert.equal(duplicateFrost('common'), 15);
  assert.equal(duplicateFrost('rare'), 35);
  assert.equal(duplicateFrost('epic'), 90);
  assert.equal(duplicateFrost('legendary'), 220);
  assert.equal(duplicateFrost('mythic'), 600);
  assert.equal(duplicateFrost('unknown'), 15);
  assert.equal(duplicateFrost(undefined), 15);
});

test('CRATE_ELIGIBLE only contains real crate items across the right kinds', () => {
  assert.ok(CRATE_ELIGIBLE.length > 0);
  const seen = new Set();
  const rarities = new Set();
  for (const entry of CRATE_ELIGIBLE) {
    const ref = `${entry.kind}:${entry.id}`;
    assert.ok(!seen.has(ref), `duplicate crate entry ${ref}`);
    seen.add(ref);
    assert.ok(KINDS.includes(entry.kind) && entry.kind !== 'title', `bad crate kind ${entry.kind}`);
    const item = itemByRef(entry.kind, entry.id);
    assert.ok(item, `${ref}: missing from catalog`);
    assert.equal(item.unlock, 'crate', `${ref}: not tagged crate`);
    assert.equal(item.rarity, entry.rarity, `${ref}: rarity mismatch`);
    rarities.add(entry.rarity);
  }
  assert.ok(rarities.has('common'), 'need at least one common crate item');
  assert.ok(rarities.has('rare'), 'need at least one rare crate item');
  assert.ok(rarities.has('epic'), 'need at least one epic crate item');
  for (const id of ['santa', 'candy', 'elf', 'frost', 'ginger']) {
    assert.ok(seen.has(`skin:${id}`), `existing crate skin ${id} missing from CRATE_ELIGIBLE`);
  }
});

test('rollCrate is deterministic with a seeded PRNG and always returns a valid drop', () => {
  for (const seed of [1, 7, 42, 1337, 20261223]) {
    const first = Array.from({ length: 400 }, rollCrate.bind(null, mulberry32(seed)));
    const rand = mulberry32(seed);
    const second = Array.from({ length: 400 }, () => rollCrate(rand));
    assert.deepEqual(second, first, `sequence for seed ${seed} not deterministic`);
    const rarities = new Set();
    const kinds = new Set();
    for (const drop of first) {
      const item = itemByRef(drop.kind, drop.id);
      assert.ok(item, `drop ${drop.kind}:${drop.id} does not exist`);
      assert.equal(item.rarity, drop.rarity, `drop ${drop.id} rarity mismatch`);
      assert.equal(item.unlock, 'crate', `drop ${drop.id} is not a crate item`);
      assert.ok(CRATE_ELIGIBLE.some((e) => e.kind === drop.kind && e.id === drop.id), 'drop missing from CRATE_ELIGIBLE');
      rarities.add(drop.rarity);
      kinds.add(drop.kind);
    }
    assert.ok(rarities.has('common') && rarities.has('rare') && rarities.has('epic'), 'expected common/rare/epic hits');
    assert.ok(kinds.size >= 2, 'expected drops across multiple kinds');
  }
});

test('crateOdds normalises only rarities that have crate drops', async () => {
  const C = await import('../js/cosmetics.js');
  const odds = C.crateOdds();
  assert.deepEqual(Object.keys(odds).sort(), ['common', 'epic', 'rare']);
  const sum = Object.values(odds).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 1) < 1e-12);
  assert.ok(odds.common > 0.6 && odds.rare > 0.25 && odds.epic > 0.09 && odds.epic < 0.12);
  // 400 seeded drops land in the expected proportions (epic ~10%, not inflated)
  let epic = 0;
  const rand = (() => { let seed = 99; return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; })();
  for (let i = 0; i < 2000; i++) if (C.rollCrate(rand).rarity === 'epic') epic++;
  assert.ok(epic > 140 && epic < 280, `epic ${epic}`);
});

test('rollCrate falls back to a lower rarity when the rolled one has no crate drops', () => {
  // 0.9999 lands in the mythic slice; crate drops top out at epic.
  const top = rollCrate(() => 0.9999);
  assert.equal(top.rarity, 'epic');
  assert.ok(itemByRef(top.kind, top.id));
  // rand() === 0 picks the first common crate entry.
  const bottom = rollCrate(() => 0);
  assert.deepEqual(bottom, { kind: 'skin', id: 'elf', rarity: 'common' });
  // Non-default PRNG is accepted and uniform within the pool.
  const results = new Set();
  for (let i = 0; i < 40; i++) {
    const drop = rollCrate(() => i / 40);
    assert.ok(itemByRef(drop.kind, drop.id));
    results.add(`${drop.kind}:${drop.id}`);
  }
  assert.ok(results.size >= 3);
});

test('DEFAULT_LOADOUT shape', () => {
  assert.deepEqual(DEFAULT_LOADOUT, {
    skin: 'classic',
    trail: null,
    topper: null,
    bladeGlow: null,
    lanternGlow: null,
    nameColor: null,
    title: null,
  });
  assert.ok(itemByRef('skin', DEFAULT_LOADOUT.skin));
});

test('every quest and Snow Pass cosmetic reward ref resolves to a real catalog item', () => {
  const refs = [];
  for (const q of STORY_QUESTS) if (q.rewards && q.rewards.cosmetic) refs.push(['story ' + q.id, q.rewards.cosmetic]);
  for (const q of HIDDEN_QUESTS) if (q.rewards && q.rewards.cosmetic) refs.push(['hidden ' + q.id, q.rewards.cosmetic]);
  for (const t of SNOW_PASS) if (t.reward && t.reward.kind === 'cosmetic') refs.push(['pass ' + t.tier, t.reward.id]);
  const seen = new Map();
  for (const [src, ref] of refs) {
    const candidates = cosmeticRefCandidates(ref);
    assert.ok(candidates.length >= 1, `${src}: cosmetic ref "${ref}" has no catalog entry`);
    for (const c of candidates) {
      assert.ok(['pass', 'hidden', 'quest'].includes(c.item.unlock), `${src}: ${c.kind}:${c.id} should be an unlockable reward, not ${c.item.unlock}`);
    }
    const target = candidates[0].kind + ':' + candidates[0].id;
    if (seen.has(target)) {
      // The same item may be offered twice (e.g. hidden quest + pass tier); otherwise refs must be distinct.
      assert.equal(ref, seen.get(target), `${src}: ${ref} collides with ${seen.get(target)} on ${target}`);
    } else {
      seen.set(target, ref);
    }
  }
  // The specific items players see named in the pass / hidden quests must exist.
  for (const [ref, kind, id] of [
    ['trail_northern_lights', 'trail', 'northern_lights'],
    ['topper_ledger_book', 'topper', 'ledger_book'],
    ['topper_bonhomme_sash', 'topper', 'bonhomme_sash'],
    ['glow_copper', 'bladeGlow', 'copper'],
    ['glow_lantern_red', 'lanternGlow', 'red'],
    ['glow_aurora_edge', 'bladeGlow', 'aurora_edge'],
    ['glow_frozen_heart', 'bladeGlow', 'frozen_heart'],
    ['skin_carved_paddle', 'skin', 'carved_paddle'],
    ['skin_galvanized_legend', 'skin', 'galvanized_legend'],
  ]) {
    const c = cosmeticRefCandidates(ref)[0];
    assert.ok(c, `${ref} should resolve`);
    assert.equal(c.kind + ':' + c.id, kind + ':' + id, `${ref} should resolve to ${kind}:${id}`);
  }
});
