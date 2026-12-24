// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Snow Shovel — Caretaker's Ledger tests. Run: node --test "test/quests.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../js/quests.js';

const {
  CHAPTERS, STORY_QUESTS, STATS, HIDDEN_QUESTS, DAILY_TEMPLATES, WEEKLY_TEMPLATES,
  MILESTONES, SNOW_PASS, BOOST_COLORS, EVENTS, BIOMES, MONUMENTS, NPCS, totalStory,
} = Q;

const NOW = new Date('2026-12-23T15:30:00Z');
const BIOME_IDS = new Set(BIOMES.map((b) => b.id));
const MONUMENT_IDS = new Set(MONUMENTS.map((m) => m.id));
const NPC_IDS = new Set(NPCS.map((n) => n.id));
const GIVERS = new Set(['caretaker', 'uncle_fred', 'mayor', 'baker', 'quam', 'bonhomme']);
const GOAL_TYPES = new Set(['counter', 'distinct', 'single', 'biome', 'quest_tag']);
const REWARD_KINDS = new Set(['frost', 'cosmetic', 'boostColor', 'techTier', 'title', 'euros']);
const DISCOVER_ON = new Set(['note_found', 'odd_coin', 'monument', 'npc', 'biome']);
const BOOST_IDS = new Set(BOOST_COLORS.map((b) => b.id));

function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const v of Object.values(obj)) deepFreeze(v);
  }
  return obj;
}

function assertFiniteRewards(obj, where) {
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'unlock' || k === 'cosmetic' || k === 'title' || k === 'id' || k === 'name') {
      assert.equal(typeof v, 'string', `${where}.${k} must be a string`);
    } else {
      assert.ok(typeof v === 'number' && Number.isFinite(v), `${where}.${k} must be finite`);
      assert.ok(v >= 0, `${where}.${k} must be non-negative`);
    }
  }
}

function assertGoal(goal, where) {
  assert.ok(goal && typeof goal === 'object', `${where}: missing goal`);
  assert.ok(GOAL_TYPES.has(goal.type), `${where}: bad goal type ${goal.type}`);
  assert.ok(typeof goal.label === 'string' && goal.label.length > 2, `${where}: missing label`);
  if (goal.type === 'counter' || goal.type === 'distinct' || goal.type === 'single') {
    assert.ok(Object.hasOwn(STATS, goal.stat), `${where}: unknown stat ${goal.stat}`);
  }
  if (goal.type === 'counter' || goal.type === 'distinct') {
    assert.ok(Number.isInteger(goal.target) && goal.target > 0, `${where}: bad target`);
  }
  if (goal.type === 'single') {
    assert.ok(Number.isFinite(goal.value) && goal.value > 0, `${where}: bad single value`);
    assert.ok(goal.stat.startsWith('best'), `${where}: single goal should use a best* stat`);
  }
  if (goal.type === 'biome') assert.ok(BIOME_IDS.has(goal.biome), `${where}: unknown biome ${goal.biome}`);
  if (goal.type === 'quest_tag') assert.ok(typeof goal.tag === 'string' && goal.tag.length > 0, `${where}: bad tag`);
}

function countSentences(text) {
  return (text.match(/[.!?](?=\s|$)/g) || []).length;
}

// ── Structure & data integrity ──────────────────────────────────────────────

test('chapters: 6 numbered chapters with unique ids, titles, blurbs', () => {
  assert.equal(CHAPTERS.length, 6);
  assert.equal(new Set(CHAPTERS.map((c) => c.id)).size, 6);
  CHAPTERS.forEach((c, i) => {
    assert.equal(c.number, i + 1);
    assert.ok(typeof c.title === 'string' && c.title.length > 3);
    assert.ok(typeof c.blurb === 'string' && c.blurb.length > 60);
  });
});

test('story quests: exactly 36, 6 per chapter, order 1..6, ids s1_1..s6_6', () => {
  assert.equal(STORY_QUESTS.length, 36);
  assert.equal(totalStory, 36);
  assert.equal(Q.totalStory, 36);
  const ids = new Set();
  const counts = new Map();
  for (const q of STORY_QUESTS) {
    assert.match(q.id, /^s[1-6]_[1-6]$/);
    assert.ok(!ids.has(q.id), `duplicate quest id ${q.id}`);
    ids.add(q.id);
    assert.ok(q.chapter >= 1 && q.chapter <= 6);
    assert.ok(q.order >= 1 && q.order <= 6);
    assert.equal(q.id, `s${q.chapter}_${q.order}`);
    counts.set(q.chapter, (counts.get(q.chapter) || 0) + 1);
  }
  for (let ch = 1; ch <= 6; ch += 1) {
    assert.equal(counts.get(ch), 6, `chapter ${ch} must have 6 quests`);
    for (let order = 1; order <= 6; order += 1) {
      assert.ok(ids.has(`s${ch}_${order}`), `missing s${ch}_${order}`);
    }
  }
});

test('story quests: givers, text, goals, rewards valid and growing by chapter', () => {
  const avgEuros = new Map();
  for (const q of STORY_QUESTS) {
    const where = q.id;
    assert.ok(GIVERS.has(q.giver), `${where}: giver ${q.giver}`);
    assert.ok(typeof q.title === 'string' && q.title.length > 2, `${where}: title`);
    const sentences = countSentences(q.text);
    assert.ok(sentences >= 2 && sentences <= 4, `${where}: expected 2-4 sentences, got ${sentences}`);
    assertGoal(q.goal, where);
    assertFiniteRewards(q.rewards, `${where}.rewards`);
    assert.ok(q.rewards.euros >= 0 && q.rewards.euros <= 8000, `${where}: euros out of range`);
    assert.ok(q.rewards.frost >= 5 && q.rewards.frost <= 120, `${where}: frost out of range`);
    assert.ok(q.rewards.xp >= 20 && q.rewards.xp <= 400, `${where}: xp out of range`);
    if (q.rewards.unlock !== undefined) assert.ok(q.rewards.unlock.length > 0);
    avgEuros.set(q.chapter, (avgEuros.get(q.chapter) || 0) + q.rewards.euros);
  }
  // Chapter rewards grow: chapter 6 pays far more than chapter 1.
  assert.ok(avgEuros.get(6) > avgEuros.get(1) * 10);
  for (let ch = 2; ch <= 6; ch += 1) {
    assert.ok(avgEuros.get(ch) > avgEuros.get(ch - 1), `chapter ${ch} rewards must grow`);
  }
  // Every chapter closes on an unlock, and key unlock tags exist.
  for (let ch = 1; ch <= 6; ch += 1) {
    const finale = STORY_QUESTS.find((q) => q.id === `s${ch}_6`);
    assert.equal(typeof finale.rewards.unlock, 'string', `chapter ${ch} finale must unlock something`);
  }
  assert.ok(STORY_QUESTS.some((q) => q.rewards.unlock === 'skis'));
  assert.ok(STORY_QUESTS.filter((q) => q.chapter === 2).some((q) => /ski/.test(q.rewards.unlock || '')));
  assert.ok(STORY_QUESTS.some((q) => q.rewards.unlock === 'uncle_fred_reveal'));
  assert.ok(STORY_QUESTS.some((q) => q.rewards.unlock === 'uncle_fred_reveal_full'));
});

test('story quests: goal mix covers all five types and late-game targets are long', () => {
  const types = new Set(STORY_QUESTS.map((q) => q.goal.type));
  for (const t of GOAL_TYPES) assert.ok(types.has(t), `missing goal type ${t}`);
  const early = STORY_QUESTS.find((q) => q.id === 's1_1');
  assert.deepEqual(early.goal, { type: 'counter', stat: 'flagsDug', target: 5, label: early.goal.label });
  assert.ok(STORY_QUESTS.some((q) => q.goal.stat === 'goldenFlags' && q.goal.target === 12));
  assert.ok(STORY_QUESTS.some((q) => q.goal.stat === 'notesFound' && q.goal.target === 40));
  assert.ok(STORY_QUESTS.some((q) => q.goal.stat === 'eurosEarned' && q.goal.target === 25000));
  assert.ok(STORY_QUESTS.some((q) => q.goal.type === 'distinct' && q.goal.stat === 'buildings' && q.goal.target === 3));
  assert.ok(STORY_QUESTS.some((q) => q.goal.type === 'distinct' && q.goal.stat === 'biomes' && q.goal.target === 12));
  // Every stat referenced by a story goal is a documented STATS key.
  for (const q of STORY_QUESTS) {
    if (q.goal.stat) assert.ok(Object.hasOwn(STATS, q.goal.stat), q.id);
  }
});

test('STATS: every key is numeric or an object map, and every goal maps to a real STATS key', () => {
  for (const [k, v] of Object.entries(STATS)) {
    assert.ok(typeof v === 'number' || (v && typeof v === 'object' && !Array.isArray(v)), `STATS.${k}`);
  }
  for (const q of [...HIDDEN_QUESTS, ...DAILY_TEMPLATES, ...WEEKLY_TEMPLATES]) {
    if (q.goal.stat) assert.ok(Object.hasOwn(STATS, q.goal.stat), `${q.id}: ${q.goal.stat}`);
  }
  for (const m of MILESTONES) assert.ok(Object.hasOwn(STATS, m.stat), `${m.id}: ${m.stat}`);
});

test('hidden quests: 24 with valid discovery, goals and rewards', () => {
  assert.equal(HIDDEN_QUESTS.length, 24);
  assert.equal(new Set(HIDDEN_QUESTS.map((h) => h.id)).size, 24);
  for (const h of HIDDEN_QUESTS) {
    assert.match(h.id, /^h_/);
    assert.ok(typeof h.title === 'string' && h.title.length > 2);
    assert.ok(typeof h.hint === 'string' && h.hint.length > 10);
    assert.ok(DISCOVER_ON.has(h.discover.on), `${h.id}: bad discover.on`);
    if (h.discover.match !== undefined) {
      if (h.discover.on === 'monument') assert.ok(MONUMENT_IDS.has(h.discover.match), `${h.id}: monument match`);
      else if (h.discover.on === 'npc') assert.ok(NPC_IDS.has(h.discover.match), `${h.id}: npc match`);
      else if (h.discover.on === 'biome') assert.ok(BIOME_IDS.has(h.discover.match), `${h.id}: biome match`);
      else assert.ok(typeof h.discover.match === 'string' && h.discover.match.length > 0);
    }
    assertGoal(h.goal, h.id);
    assert.ok(h.rewards.frost >= 20 && h.rewards.frost <= 80, `${h.id}: frost`);
    assert.ok(h.rewards.xp > 0 && h.rewards.xp <= 300, `${h.id}: xp`);
    if (h.rewards.cosmetic !== undefined) assert.ok(typeof h.rewards.cosmetic === 'string' && h.rewards.cosmetic.length > 0);
  }
  // Every discovery type is represented; at least one catch-all per type where used.
  const byOn = new Map();
  for (const h of HIDDEN_QUESTS) {
    const list = byOn.get(h.discover.on) || [];
    list.push(h);
    byOn.set(h.discover.on, list);
  }
  for (const on of DISCOVER_ON) {
    assert.ok((byOn.get(on) || []).length >= 4, `expected several hidden quests on ${on}`);
  }
  assert.ok(HIDDEN_QUESTS.some((h) => h.discover.on === 'note_found' && h.discover.match === undefined));
  assert.ok(HIDDEN_QUESTS.some((h) => h.discover.on === 'monument' && h.discover.match === undefined));
});

test('daily & weekly templates: 10 each, valid goals and finite rewards', () => {
  assert.equal(DAILY_TEMPLATES.length, 10);
  assert.equal(WEEKLY_TEMPLATES.length, 10);
  const allIds = new Set();
  for (const [label, pool] of [['daily', DAILY_TEMPLATES], ['weekly', WEEKLY_TEMPLATES]]) {
    for (const t of pool) {
      assert.ok(!allIds.has(t.id), `duplicate template id ${t.id}`);
      allIds.add(t.id);
      assert.ok(t.id.startsWith(label === 'daily' ? 'd_' : 'w_'), t.id);
      assert.ok(typeof t.title === 'string' && t.title.length > 2);
      assert.ok(typeof t.text === 'string' && t.text.length > 20);
      assertGoal(t.goal, t.id);
      assertFiniteRewards(t.rewards, `${t.id}.rewards`);
      assert.ok(t.rewards.euros > 0 && t.rewards.frost > 0 && t.rewards.xp > 0);
    }
  }
  // Weekly goals are larger than daily goals on average.
  const avg = (pool) => pool.reduce((s, t) => s + (t.goal.target || 1), 0) / pool.length;
  assert.ok(avg(WEEKLY_TEMPLATES) > avg(DAILY_TEMPLATES));
});

test('dailyFor: deterministic, 3 distinct valid templates, varies by date', () => {
  const a = Q.dailyFor('2026-12-23');
  const b = Q.dailyFor('2026-12-23');
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  const ids = a.map((t) => t.id);
  assert.equal(new Set(ids).size, 3);
  assert.ok(ids.every((id) => DAILY_TEMPLATES.some((t) => t.id === id)));
  const seen = new Set();
  for (let d = 1; d <= 28; d += 1) {
    const day = `2026-02-${String(d).padStart(2, '0')}`;
    const picks = Q.dailyFor(day);
    assert.equal(picks.length, 3);
    assert.equal(new Set(picks.map((t) => t.id)).size, 3);
    seen.add(picks.map((t) => t.id).sort().join(','));
  }
  assert.ok(seen.size > 5, 'daily picks should vary across dates');
});

test('weeklyFor: deterministic, 5 distinct valid templates, keyed by ISO week', () => {
  const a = Q.weeklyFor('2026-12-21'); // Monday
  const b = Q.weeklyFor('2026-12-27'); // Sunday, same ISO week
  assert.deepEqual(a, b);
  const c = Q.weeklyFor('2026-12-28'); // next ISO week
  assert.equal(a.length, 5);
  assert.equal(new Set(a.map((t) => t.id)).size, 5);
  assert.ok(a.every((t) => WEEKLY_TEMPLATES.some((w) => w.id === t.id)));
  assert.notDeepEqual(a.map((t) => t.id), c.map((t) => t.id));
  assert.equal(c.length, 5);
});

test('dateKey & weekKey: local calendar date and ISO week math', () => {
  assert.equal(Q.dateKey(new Date(2026, 11, 23, 23, 59, 59)), '2026-12-23');
  assert.equal(Q.dateKey(new Date(2026, 0, 1, 0, 0, 0)), '2026-01-01');
  assert.equal(Q.dateKey('2026-03-05'), '2026-03-05');
  assert.equal(Q.weekKey(new Date(2026, 0, 1, 12, 0, 0)), '2026-W01');
  assert.equal(Q.weekKey('2025-12-29'), '2026-W01'); // Monday belongs to ISO 2026
  assert.equal(Q.weekKey('2026-12-23'), '2026-W52');
  assert.equal(Q.weekKey('2026-12-28'), '2026-W53');
  assert.equal(Q.weekKey('2026-01-04'), '2026-W01');
  assert.equal(Q.weekKey('2026-01-05'), '2026-W02');
});

test('milestones: 24 unique, valid stats/targets/rewards', () => {
  assert.equal(MILESTONES.length, 24);
  assert.equal(new Set(MILESTONES.map((m) => m.id)).size, 24);
  for (const m of MILESTONES) {
    assert.ok(Object.hasOwn(STATS, m.stat), m.id);
    assert.ok(typeof STATS[m.stat] === 'number', `${m.id}: milestone stat should be numeric`);
    assert.ok(m.target > 0);
    assert.ok(typeof m.title === 'string' && m.title.length > 2);
    assert.ok(typeof m.desc === 'string' && m.desc.length > 5);
    assert.ok(m.reward.frost > 0 && m.reward.frost <= 120, `${m.id}: frost`);
    assert.ok(m.reward.xp > 0 && m.reward.xp <= 400, `${m.id}: xp`);
    if (m.reward.title !== undefined) assert.ok(typeof m.reward.title === 'string' && m.reward.title.length > 0);
  }
  const has = (stat, target) => MILESTONES.some((m) => m.stat === stat && m.target === target);
  for (const t of [100, 1000, 10000]) assert.ok(has('flagsDug', t), `flagsDug ${t}`);
  for (const t of [1000, 100000]) assert.ok(has('eurosEarned', t), `eurosEarned ${t}`);
  for (const t of [1, 5, 12]) assert.ok(has('buildingsRestored', t), `buildingsRestored ${t}`);
  for (const t of [5, 24]) assert.ok(has('hiddenQuestsDone', t), `hiddenQuestsDone ${t}`);
  for (const t of [2, 4, 6]) assert.ok(has('bestMultiplier', t), `bestMultiplier ${t}`);
  for (const t of [10, 100]) assert.ok(has('goldenFlags', t), `goldenFlags ${t}`);
  assert.ok(has('cratesOpened', 25));
});

test('snow pass: 80 tiers, strictly increasing xp, every tier has a valid reward', () => {
  assert.equal(SNOW_PASS.length, 80);
  assert.equal(SNOW_PASS[0].tier, 1);
  assert.equal(SNOW_PASS[0].xp, 100);
  assert.equal(SNOW_PASS[79].tier, 80);
  assert.ok(SNOW_PASS[79].xp >= 47000 && SNOW_PASS[79].xp <= 49000, `tier 80 xp ${SNOW_PASS[79].xp}`);
  for (let i = 0; i < SNOW_PASS.length; i += 1) {
    const t = SNOW_PASS[i];
    assert.equal(t.tier, i + 1);
    assert.ok(Number.isInteger(t.xp) && t.xp > 0);
    if (i > 0) {
      assert.ok(t.xp > SNOW_PASS[i - 1].xp, `xp not strictly increasing at tier ${t.tier}`);
      assert.ok(t.xp - SNOW_PASS[i - 1].xp <= SNOW_PASS[i - 1].xp - (SNOW_PASS[i - 2]?.xp ?? 0) + 40, 'curve jumps');
    }
    assert.ok(t.reward && REWARD_KINDS.has(t.reward.kind), `tier ${t.tier} bad reward kind`);
    assert.ok(typeof t.reward.name === 'string' && t.reward.name.length > 1, `tier ${t.tier} name`);
    if (t.reward.kind === 'boostColor') {
      assert.ok(BOOST_IDS.has(t.reward.id), `tier ${t.tier} boost id ${t.reward.id}`);
      assert.equal(typeof t.reward.name, 'string');
    }
    if (t.reward.kind === 'techTier') {
      assert.ok(t.reward.amount >= 100 && t.reward.amount <= 400, `tier ${t.tier} techTier amount`);
    }
    if (t.reward.kind === 'frost' || t.reward.kind === 'euros') {
      assert.ok(t.reward.amount > 0, `tier ${t.tier} amount`);
    }
    if (t.reward.kind === 'title' || t.reward.kind === 'cosmetic') {
      assert.ok(typeof t.reward.id === 'string' && t.reward.id.length > 0, `tier ${t.tier} id`);
    }
  }
  // All 8 boost themes appear as pass rewards; several techTier drops exist.
  const boosts = SNOW_PASS.filter((t) => t.reward.kind === 'boostColor').map((t) => t.reward.id);
  assert.deepEqual([...boosts].sort(), [...BOOST_IDS].sort());
  assert.ok(SNOW_PASS.filter((t) => t.reward.kind === 'techTier').length >= 6);
  for (const kind of REWARD_KINDS) {
    assert.ok(SNOW_PASS.some((t) => t.reward.kind === kind), `pass missing reward kind ${kind}`);
  }
});

test('BOOST_COLORS: 8 themes with required ids and hex colours', () => {
  const expected = ['maple', 'aurora', 'frost', 'candy', 'gold', 'hydro', 'emerald', 'violet'];
  assert.equal(BOOST_COLORS.length, 8);
  assert.deepEqual(BOOST_COLORS.map((b) => b.id).sort(), [...expected].sort());
  for (const b of BOOST_COLORS) {
    assert.match(b.color, /^#[0-9a-f]{6}$/i, b.id);
    assert.match(b.color2, /^#[0-9a-f]{6}$/i, b.id);
    assert.ok(typeof b.name === 'string' && b.name.length > 2);
  }
});

test('EVENTS helpers produce valid raw events', () => {
  assert.deepEqual(EVENTS.flagDug(3), { type: 'stat', stat: 'flagsDug', add: 3 });
  assert.deepEqual(EVENTS.flagDug(), { type: 'stat', stat: 'flagsDug', add: 1 });
  assert.deepEqual(EVENTS.goldenFlag(2), { type: 'stat', stat: 'goldenFlags', add: 2 });
  assert.deepEqual(EVENTS.eurosEarned(40), { type: 'stat', stat: 'eurosEarned', add: 40 });
  assert.deepEqual(EVENTS.buildingRestored('bakery'), { type: 'stat', stat: 'buildingsRestored', distinct: 'bakery' });
  assert.deepEqual(EVENTS.bestMultiplier(4), { type: 'stat', stat: 'bestMultiplier', value: 4 });
  assert.deepEqual(EVENTS.noteFound('note_x', 'village'), { type: 'note_found', id: 'note_x', biome: 'village' });
  assert.deepEqual(EVENTS.noteFound(), { type: 'note_found' });
  assert.deepEqual(EVENTS.monumentSeen('ice_palace'), { type: 'monument', ref: 'ice_palace' });
  assert.deepEqual(EVENTS.questTag('cartel_meeting'), { type: 'quest_tag', tag: 'cartel_meeting' });
  for (const fn of Object.values(EVENTS)) {
    const e = fn.length > 0 ? fn('x') : fn();
    assert.ok(typeof e.type === 'string');
  }
});

// ── State & pure transitions ────────────────────────────────────────────────

test('makeState: correct shape and fresh objects every call', () => {
  const a = Q.makeState(NOW);
  const b = Q.makeState(NOW);
  assert.equal(a.version, 1);
  assert.deepEqual(a.storyDone, []);
  assert.equal(a.storyActive, null);
  assert.deepEqual(a.side, {});
  assert.equal(a.daily.key, '2026-12-23');
  assert.equal(a.weekly.key, '2026-W52');
  assert.equal(a.daily.entries.length, 3);
  assert.equal(a.weekly.entries.length, 5);
  assert.ok(a.daily.entries.every((e) => e.progress === 0 && e.done === false));
  assert.ok(a.weekly.entries.every((e) => e.progress === 0 && e.done === false));
  assert.deepEqual(a.hiddenFound, []);
  assert.deepEqual(a.hiddenDone, []);
  assert.deepEqual(a.hiddenProgress, {});
  assert.deepEqual(a.stats, STATS);
  assert.notEqual(a.stats, STATS, 'stats must be a clone of STATS');
  assert.notEqual(a.stats, b.stats);
  assert.notEqual(a.stats.biomes, b.stats.biomes);
  assert.notEqual(a.stats.questTags, b.stats.questTags);
  assert.notEqual(a.daily, b.daily);
  assert.notEqual(a.daily.entries, b.daily.entries);
  assert.notEqual(a.daily.entries[0], b.daily.entries[0]);
  assert.deepEqual(a.claimedMilestones, []);
  assert.equal(a.passXp, 0);
  assert.deepEqual(a.passClaimed, []);
  // Mutating one state never leaks into STATS or another state.
  a.stats.flagsDug = 999;
  a.stats.biomes.village = 1;
  a.storyDone.push('s1_1');
  a.daily.entries[0].progress = 7;
  assert.equal(STATS.flagsDug, 0);
  assert.deepEqual(STATS.biomes, {});
  assert.equal(b.stats.flagsDug, 0);
  assert.deepEqual(b.stats.biomes, {});
  assert.deepEqual(b.storyDone, []);
  assert.equal(b.daily.entries[0].progress, 0);
});

test('activateStory & nextStoryQuestId: sequential activation, no-op when active', () => {
  const fresh = Q.makeState(NOW);
  assert.equal(Q.nextStoryQuestId(fresh), 's1_1');
  const active = Q.activateStory(fresh);
  assert.equal(active.storyActive, 's1_1');
  assert.equal(fresh.storyActive, null, 'activateStory must not mutate input');
  // Already active -> unchanged (still a new object).
  const again = Q.activateStory(active);
  assert.notEqual(again, active);
  assert.deepEqual(again, active);
  // All 36 done -> null.
  const done = Q.makeState(NOW);
  for (const q of STORY_QUESTS) done.storyDone.push(q.id);
  assert.equal(Q.nextStoryQuestId(done), null);
  assert.equal(Q.activateStory(done).storyActive, null);
  assert.equal(Q.storyProgress(done), 36);
  // Partial progress picks the first missing quest in order.
  const partial = Q.makeState(NOW);
  partial.storyDone.push('s1_1', 's1_2');
  assert.equal(Q.nextStoryQuestId(partial), 's1_3');
});

test('storyProgress & chapterUnlocked: chapter 1 always, later chapters gate on previous', () => {
  const s = Q.makeState(NOW);
  assert.equal(Q.storyProgress(s), 0);
  assert.equal(Q.chapterUnlocked(s, 1), true);
  assert.equal(Q.chapterUnlocked(s, 2), false);
  assert.equal(Q.chapterUnlocked(s, 6), false);
  const t = Q.makeState(NOW);
  for (const q of STORY_QUESTS.filter((x) => x.chapter === 1)) t.storyDone.push(q.id);
  assert.equal(Q.storyProgress(t), 6);
  assert.equal(Q.chapterUnlocked(t, 2), true);
  assert.equal(Q.chapterUnlocked(t, 3), false);
});

test('applyEvent: pure — does not mutate input state even when frozen', () => {
  const s = deepFreeze(Q.makeState(NOW));
  const before = JSON.stringify(s);
  const r = Q.applyEvent(s, EVENTS.flagDug(3));
  assert.equal(JSON.stringify(s), before);
  assert.notEqual(r.state, s);
  assert.equal(r.state.stats.flagsDug, 3);
  assert.equal(r.state.storyActive, 's1_1');
  // Frozen nested state through discovery/pass too.
  const s2 = deepFreeze(Q.activateStory(Q.makeState(NOW)));
  const before2 = JSON.stringify(s2);
  const r2 = Q.applyEvent(s2, EVENTS.noteFound('note_fred_iou', 'village'));
  assert.equal(JSON.stringify(s2), before2);
  assert.ok(r2.state.hiddenFound.includes('h_margin_notes'));
  // Garbage events are tolerated.
  assert.deepEqual(Q.applyEvent(s, null).completed, []);
  assert.deepEqual(Q.applyEvent(s, { type: 'unknown_thing' }).completed, []);
});

test('full flow: first story quest completes, auto-activates next, daily progress ticks', () => {
  // Find a date whose daily picks include d_morning_pickup (flagsDug 15).
  let day = null;
  for (let d = 1; d <= 365 && !day; d += 1) {
    const date = new Date(Date.UTC(2026, 0, 1 + d));
    const dk = Q.dateKey(date);
    if (Q.dailyFor(dk).some((t) => t.id === 'd_morning_pickup')) day = date;
  }
  assert.ok(day, 'expected d_morning_pickup to appear on some date');
  const start = Q.makeState(day);
  assert.equal(start.storyActive, null);
  const active = Q.activateStory(start);
  assert.equal(active.storyActive, 's1_1');

  // Feed 4 flags: progress climbs, nothing completes yet.
  let state = active;
  let last = { completed: [] };
  for (let i = 0; i < 4; i += 1) {
    last = Q.applyEvent(state, EVENTS.flagDug(1));
    state = last.state;
    assert.equal(last.completed.length, 0);
  }
  assert.equal(state.stats.flagsDug, 4);
  assert.equal(state.storyActive, 's1_1');
  assert.deepEqual(state.storyDone, []);
  const dailyPick = state.daily.entries.find((e) => e.id === 'd_morning_pickup');
  assert.equal(dailyPick.progress, 4);
  assert.equal(dailyPick.done, false);

  // 5th flag completes s1_1 and auto-activates s1_2.
  last = Q.applyEvent(state, EVENTS.flagDug(1));
  state = last.state;
  const storyEvents = last.completed.filter((c) => c.scope === 'story');
  assert.equal(storyEvents.length, 1);
  assert.equal(storyEvents[0].id, 's1_1');
  assert.deepEqual(storyEvents[0].rewards, { euros: 25, frost: 5, xp: 20 });
  assert.deepEqual(state.storyDone, ['s1_1']);
  assert.equal(state.storyActive, 's1_2');
  assert.equal(state.stats.questsDone, 1);
  assert.equal(Q.storyProgress(state), 1);
  assert.equal(state.daily.entries.find((e) => e.id === 'd_morning_pickup').progress, 5);

  // Complete s1_2 (3 odd coins) -> s1_3 active; coinsFound/odd_coin hidden not triggered yet.
  state = Q.applyEvent(state, EVENTS.oddCoin()).state;
  state = Q.applyEvent(state, EVENTS.oddCoin()).state;
  last = Q.applyEvent(state, EVENTS.oddCoin());
  state = last.state;
  assert.ok(last.completed.some((c) => c.scope === 'story' && c.id === 's1_2'));
  assert.equal(state.storyActive, 's1_3');
  assert.deepEqual(state.storyDone, ['s1_1', 's1_2']);
  assert.equal(state.stats.questsDone, 2);

  // s1_3: dig 12 flags total (5 already dug): 6 more reach 11, the 7th completes it.
  for (let i = 0; i < 6; i += 1) state = Q.applyEvent(state, EVENTS.flagDug(1)).state;
  assert.equal(state.storyActive, 's1_3');
  state = Q.applyEvent(state, EVENTS.flagDug(1)).state;
  assert.equal(state.storyActive, 's1_4');
  // s1_4: 2 notes.
  state = Q.applyEvent(state, EVENTS.noteFound()).state;
  last = Q.applyEvent(state, EVENTS.noteFound());
  state = last.state;
  assert.ok(last.completed.some((c) => c.scope === 'story' && c.id === 's1_4'));
  assert.equal(state.storyActive, 's1_5');
  // s1_5: earn 150 euros total (currently 0). Completing s1_5 bumps questsDone
  // to 5, which satisfies s1_6 (questsDone 5) in the same event: chained finish.
  last = Q.applyEvent(state, EVENTS.eurosEarned(150));
  state = last.state;
  const chained = last.completed.filter((c) => c.scope === 'story').map((c) => c.id);
  assert.deepEqual(chained, ['s1_5', 's1_6']);
  assert.ok(last.completed.some((c) => c.scope === 'story' && c.id === 's1_6' && c.rewards.unlock === 'skis_questline'));
  assert.deepEqual(state.storyDone, ['s1_1', 's1_2', 's1_3', 's1_4', 's1_5', 's1_6']);
  assert.equal(state.storyActive, 's2_1');
  assert.equal(state.stats.questsDone, 6);
  assert.equal(Q.storyProgress(state), 6);
  assert.equal(Q.chapterUnlocked(state, 2), true);
  assert.equal(Q.chapterUnlocked(state, 3), false);
});

test('applyEvent: hidden discovery by note_found (catch-all vs matched), completion, no double discovery', () => {
  let state = Q.activateStory(Q.makeState(NOW));
  // First note with an unmatched id: catch-all note quests discover, matched ones do not.
  let r = Q.applyEvent(state, EVENTS.noteFound('note_random', 'village'));
  assert.ok(r.discovered.includes('h_margin_notes'));
  assert.ok(r.discovered.includes('h_archive_rat'));
  assert.ok(!r.discovered.includes('h_freds_math'));
  assert.ok(!r.discovered.includes('h_ledger_pages'));
  assert.ok(r.state.hiddenProgress.h_margin_notes === 1);
  assert.equal(r.state.stats.notesFound, 1);
  assert.equal(r.state.stats.biomes.village, 1);
  state = r.state;

  // Matching id discovers the right quest.
  r = Q.applyEvent(state, EVENTS.noteFound('note_fred_iou'));
  assert.ok(r.discovered.includes('h_freds_math'));
  assert.ok(!r.discovered.includes('h_margin_notes'));
  state = r.state;
  assert.equal(state.hiddenProgress.h_freds_math, 2);

  // Third note completes h_margin_notes (goal notesFound 3).
  r = Q.applyEvent(state, EVENTS.noteFound());
  state = r.state;
  const hiddenDone = r.completed.filter((c) => c.scope === 'hidden');
  assert.ok(hiddenDone.some((c) => c.id === 'h_margin_notes' && c.rewards.frost === 20 && c.rewards.xp === 40));
  assert.ok(state.hiddenDone.includes('h_margin_notes'));
  assert.ok(!state.hiddenDone.includes('h_archive_rat'));
  assert.equal(state.stats.hiddenQuestsDone, hiddenDone.length);
  assert.ok(state.hiddenFound.filter((id) => id === 'h_margin_notes').length === 1);

  // Repeat note does not re-discover or re-complete h_margin_notes.
  r = Q.applyEvent(state, EVENTS.noteFound());
  assert.ok(!r.discovered.includes('h_margin_notes'));
  assert.ok(!r.completed.some((c) => c.scope === 'hidden' && c.id === 'h_margin_notes'));
});

test('applyEvent: monument discovery, distinct counting, and hidden completion', () => {
  let state = Q.activateStory(Q.makeState(NOW));
  let r = Q.applyEvent(state, EVENTS.monumentSeen('ice_palace'));
  state = r.state;
  assert.ok(r.discovered.includes('h_ice_palace'));
  assert.ok(r.discovered.includes('h_all_monuments'));
  assert.ok(!r.discovered.includes('h_giant_poutine'));
  assert.equal(state.stats.monumentsSeen, 1);
  assert.equal(state.stats.monuments.ice_palace, 1);
  assert.equal(state.hiddenProgress.h_ice_palace, 1);

  // Same monument again: idempotent counter, no duplicate discovery.
  r = Q.applyEvent(state, EVENTS.monumentSeen('ice_palace'));
  state = r.state;
  assert.equal(state.stats.monumentsSeen, 1);
  assert.deepEqual(r.discovered, []);

  // Two more distinct monuments: h_ice_palace (goal 3 monuments) completes.
  state = Q.applyEvent(state, EVENTS.monumentSeen('giant_poutine')).state;
  r = Q.applyEvent(state, EVENTS.monumentSeen('maple_statue'));
  state = r.state;
  assert.equal(state.stats.monumentsSeen, 3);
  assert.ok(r.completed.some((c) => c.scope === 'hidden' && c.id === 'h_ice_palace'));
  assert.ok(state.hiddenDone.includes('h_ice_palace'));
  assert.ok(state.hiddenFound.includes('h_giant_poutine'));
});

test('applyEvent: npc, biome, quest_tag and generic stat events', () => {
  let state = Q.applyEvent(Q.makeState(NOW), { type: 'biome', biome: 'village' }).state;
  assert.equal(state.stats.biomes.village, 1);
  state = Q.applyEvent(state, { type: 'biome', biome: 'maple_grove' }).state;
  state = Q.applyEvent(state, { type: 'biome', biome: 'frozen_lake' }).state;
  state = Q.applyEvent(state, { type: 'biome', biome: 'sugar_shack' }).state;
  assert.equal(Object.keys(state.stats.biomes).length, 4);
  assert.ok(state.hiddenFound.includes('h_off_the_map'));
  assert.ok(state.hiddenDone.includes('h_off_the_map'));
  assert.ok(state.hiddenFound.includes('h_frozen_lake'));
  assert.ok(state.hiddenFound.includes('h_sugar_shack'));

  // NPC events: distinct npcsMet, discovery, idempotent.
  state = Q.applyEvent(state, EVENTS.npcMet('uncle_fred')).state;
  assert.equal(state.stats.npcs.uncle_fred, 1);
  assert.equal(state.stats.npcsMet, 1);
  assert.ok(state.hiddenFound.includes('h_fred_handshake'));
  const again = Q.applyEvent(state, EVENTS.npcMet('uncle_fred')).state;
  assert.equal(again.stats.npcsMet, 1);
  state = Q.applyEvent(state, EVENTS.npcMet('bonhomme')).state;
  assert.equal(state.stats.npcsMet, 2);
  assert.ok(state.hiddenFound.includes('h_bonhomme_speaks'));

  // quest_tag sets map entry and satisfies tag goals.
  const qs = Q.activateStory(Q.makeState(NOW));
  for (const q of STORY_QUESTS) if (q.chapter < 3) qs.storyDone.push(q.id);
  qs.storyDone.push('s3_1', 's3_2', 's3_3');
  qs.storyActive = 's3_4';
  const tagged = Q.applyEvent(qs, EVENTS.questTag('cartel_meeting'));
  assert.equal(tagged.state.stats.questTags.cartel_meeting, 1);
  assert.ok(tagged.completed.some((c) => c.scope === 'story' && c.id === 's3_4'));
  assert.equal(tagged.state.storyActive, 's3_5');

  // Generic stat: best* uses max with `value`, others add.
  let s = Q.makeState(NOW);
  s = Q.applyEvent(s, EVENTS.bestMultiplier(3)).state;
  s = Q.applyEvent(s, EVENTS.bestMultiplier(2)).state;
  assert.equal(s.stats.bestMultiplier, 3);
  s = Q.applyEvent(s, EVENTS.bestMultiplier(4.5)).state;
  assert.equal(s.stats.bestMultiplier, 4.5);
  s = Q.applyEvent(s, { type: 'stat', stat: 'cratesOpened', add: 2 }).state;
  s = Q.applyEvent(s, { type: 'stat', stat: 'cratesOpened' }).state;
  s = Q.applyEvent(s, { type: 'stat', stat: 'cratesOpened', value: 4 }).state;
  assert.equal(s.stats.cratesOpened, 7);
  // Unknown stat key is ignored safely.
  const ignored = Q.applyEvent(s, { type: 'stat', stat: 'notAStat', add: 5 });
  assert.equal(ignored.state.stats.notAStat, undefined);

  // Distinct building restores: companion map + idempotent numeric counter.
  let b = Q.makeState(NOW);
  b = Q.applyEvent(b, EVENTS.buildingRestored('bakery')).state;
  b = Q.applyEvent(b, EVENTS.buildingRestored('bakery')).state;
  assert.equal(b.stats.buildingsRestored, 1);
  assert.deepEqual(b.stats.buildings, { bakery: 1 });
  b = Q.applyEvent(b, EVENTS.buildingRestored('town_hall')).state;
  assert.equal(b.stats.buildingsRestored, 2);
  assert.equal(Object.keys(b.stats.buildings).length, 2);
  // Vehicles distinct.
  let v = Q.makeState(NOW);
  v = Q.applyEvent(v, EVENTS.vehicleOwned('skidoo')).state;
  v = Q.applyEvent(v, EVENTS.vehicleOwned('pulk')).state;
  v = Q.applyEvent(v, EVENTS.vehicleOwned('pulk')).state;
  assert.equal(v.stats.vehiclesOwned, 2);
  assert.equal(Object.keys(v.stats.vehicles).length, 2);
});

test('applyEvent: daily, weekly and side entries progress and pay out once', () => {
  let day = null;
  for (let d = 1; d <= 365 && !day; d += 1) {
    const date = new Date(Date.UTC(2026, 0, 1 + d));
    const dk = Q.dateKey(date);
    if (Q.dailyFor(dk).some((t) => t.id === 'd_morning_pickup')) day = date;
  }
  let state = Q.makeState(day);
  // Daily d_morning_pickup: 15 flags.
  state = Q.applyEvent(state, EVENTS.flagDug(10)).state;
  let entry = state.daily.entries.find((e) => e.id === 'd_morning_pickup');
  assert.equal(entry.progress, 10);
  assert.equal(entry.done, false);
  let r = Q.applyEvent(state, EVENTS.flagDug(5));
  state = r.state;
  entry = state.daily.entries.find((e) => e.id === 'd_morning_pickup');
  assert.equal(entry.progress, 15);
  assert.equal(entry.done, true);
  const dailyDone = r.completed.filter((c) => c.scope === 'daily' && c.id === 'd_morning_pickup');
  assert.equal(dailyDone.length, 1);
  assert.deepEqual(dailyDone[0].rewards, { euros: 60, frost: 10, xp: 40 });
  assert.ok(state.stats.questsDone >= 1);
  // Another flag does not re-complete it.
  r = Q.applyEvent(state, EVENTS.flagDug(1));
  assert.ok(!r.completed.some((c) => c.scope === 'daily' && c.id === 'd_morning_pickup'));

  // Side quest from a weekly template, started via startSide.
  let side = Q.startSide(Q.makeState(day), 'w_restoration_crew', '2026-W52');
  assert.deepEqual(side.side.w_restoration_crew, { progress: 0, done: false, cycleKey: '2026-W52' });
  r = Q.applyEvent(side, EVENTS.buildingRestored('bakery'));
  side = r.state;
  assert.ok(r.completed.some((c) => c.scope === 'side' && c.id === 'w_restoration_crew'));
  assert.equal(side.side.w_restoration_crew.done, true);
  assert.deepEqual(side.side.w_restoration_crew.cycleKey, '2026-W52');
  assert.deepEqual(side.side.w_restoration_crew.progress, 1);

  // Weekly entries exist with 5 entries and progress from matching events.
  const w = Q.makeState(day);
  const weeklyIds = new Set(w.weekly.entries.map((e) => e.id));
  assert.equal(weeklyIds.size, 5);
  assert.deepEqual([...weeklyIds], Q.weeklyFor(Q.dateKey(day)).map((t) => t.id));
});

test('claimMilestones: claims each milestone once, pure, ignores unmet', () => {
  const fresh = Q.makeState(NOW);
  let r = Q.claimMilestones(fresh);
  assert.deepEqual(r.claimed, []);
  assert.deepEqual(r.state.claimedMilestones, []);
  assert.deepEqual(fresh.claimedMilestones, []);

  let state = Q.applyEvent(fresh, EVENTS.flagDug(25)).state; // also completes s1_1, s1_3
  const frozen = deepFreeze(state);
  r = Q.claimMilestones(frozen);
  const ids = r.claimed.map((c) => c.id);
  assert.ok(ids.includes('m_snow_starter'));
  const starter = r.claimed.find((c) => c.id === 'm_snow_starter');
  assert.deepEqual(starter.reward, { frost: 10, xp: 30 });
  assert.ok(!ids.includes('m_century_flags'));
  assert.deepEqual(state.claimedMilestones, [], 'input untouched');
  state = r.state;
  assert.ok(state.claimedMilestones.includes('m_snow_starter'));

  // Second call claims nothing.
  const r2 = Q.claimMilestones(state);
  assert.deepEqual(r2.claimed, []);
  assert.deepEqual(r2.state.claimedMilestones, state.claimedMilestones);

  // Pushing stats further claims the next tier exactly once.
  state = Q.applyEvent(state, EVENTS.flagDug(75)).state;
  const r3 = Q.claimMilestones(state);
  assert.ok(r3.claimed.some((c) => c.id === 'm_century_flags'));
  assert.ok(!r3.claimed.some((c) => c.id === 'm_snow_starter'));
  assert.ok(r3.state.claimedMilestones.includes('m_century_flags'));
  assert.equal(new Set(r3.state.claimedMilestones).size, r3.state.claimedMilestones.length);
});

test('passTierFor & claimPass: threshold math and claim-once behaviour', () => {
  assert.equal(Q.passTierFor(0), 0);
  assert.equal(Q.passTierFor(-50), 0);
  assert.equal(Q.passTierFor(99), 0);
  assert.equal(Q.passTierFor(100), 1);
  assert.equal(Q.passTierFor(SNOW_PASS[1].xp - 1), 1);
  assert.equal(Q.passTierFor(SNOW_PASS[1].xp), 2);
  assert.equal(Q.passTierFor(SNOW_PASS[9].xp), 10);
  assert.equal(Q.passTierFor(SNOW_PASS[79].xp - 1), 79);
  assert.equal(Q.passTierFor(SNOW_PASS[79].xp), 80);
  assert.equal(Q.passTierFor(1e9), 80);
  assert.equal(Q.passTierFor(NaN), 0);
  for (let i = 0; i < SNOW_PASS.length; i += 1) {
    assert.equal(Q.passTierFor(SNOW_PASS[i].xp), i + 1, `tier at threshold ${i + 1}`);
  }

  let state = Q.addPassXp(Q.makeState(NOW), 400);
  assert.equal(state.passXp, 400);
  const threshold = SNOW_PASS.find((t) => t.xp > 400).xp;
  const expectedTiers = SNOW_PASS.filter((t) => t.xp <= 400).map((t) => t.tier);
  assert.deepEqual(expectedTiers, [1, 2, 3]);
  const frozen = deepFreeze(state);
  let r = Q.claimPass(frozen);
  assert.deepEqual(r.claimed.map((c) => c.tier), expectedTiers);
  assert.deepEqual(r.claimed[0].reward, SNOW_PASS[0].reward);
  assert.deepEqual(state.passClaimed, [], 'input untouched');
  state = r.state;
  assert.deepEqual(state.passClaimed, expectedTiers);
  assert.ok(threshold > 400);

  // Claiming again yields nothing.
  r = Q.claimPass(state);
  assert.deepEqual(r.claimed, []);
  // More XP claims only the newly unlocked tiers.
  state = Q.addPassXp(state, 5000 - state.passXp);
  r = Q.claimPass(state);
  const want = Q.passTierFor(5000);
  assert.deepEqual(r.state.passClaimed, Array.from({ length: want }, (_, i) => i + 1));
  assert.deepEqual(r.claimed.map((c) => c.tier), expectedTiers.length ? Array.from({ length: want - expectedTiers.length }, (_, i) => i + 4) : []);
  // addPassXp is pure and ignores junk.
  const before = JSON.stringify(state);
  const after = Q.addPassXp(state, -10);
  assert.equal(JSON.stringify(state), before);
  assert.equal(after.passXp, state.passXp);
  // claimPass never auto-claims milestones.
  assert.deepEqual(state.claimedMilestones, []);
});

test('ensureCycles: rolls daily on new date, weekly on new ISO week, keeps progress state', () => {
  let state = Q.makeState(NOW);
  // Build up stats/history.
  for (let i = 0; i < 20; i += 1) state = Q.applyEvent(state, EVENTS.flagDug(1)).state;
  state = Q.applyEvent(state, EVENTS.noteFound('note_fred_iou', 'village')).state;
  state = Q.applyEvent(state, EVENTS.monumentSeen('ice_palace')).state;
  state = Q.applyEvent(state, EVENTS.buildingRestored('bakery')).state;
  state = Q.addPassXp(state, 640);
  state = Q.applyEvent(state, { type: 'stat', stat: 'eurosEarned', add: 200 }).state;
  const snapshot = deepClone(state);
  const frozen = deepFreeze(state);

  // Same day -> nothing rolls.
  const same = Q.ensureCycles(frozen, new Date('2026-12-23T23:59:00Z'));
  assert.deepEqual(same.daily, snapshot.daily);
  assert.deepEqual(same.weekly, snapshot.weekly);
  assert.notEqual(same, state);

  // Next day within the same ISO week -> daily rolls, weekly stays.
  const nextDay = new Date('2026-12-24T08:00:00Z');
  const rolled = Q.ensureCycles(frozen, nextDay);
  assert.equal(JSON.stringify(state), JSON.stringify(snapshot), 'input untouched');
  assert.equal(rolled.daily.key, '2026-12-24');
  assert.deepEqual(rolled.daily.entries.map((e) => e.id), Q.dailyFor('2026-12-24').map((t) => t.id));
  assert.ok(rolled.daily.entries.every((e) => e.progress === 0 && e.done === false));
  assert.equal(rolled.weekly.key, snapshot.weekly.key);
  assert.deepEqual(rolled.weekly, snapshot.weekly);
  // Stats/story/hidden/pass survive the roll.
  assert.deepEqual(rolled.stats, snapshot.stats);
  assert.deepEqual(rolled.storyDone, snapshot.storyDone);
  assert.equal(rolled.storyActive, snapshot.storyActive);
  assert.deepEqual(rolled.hiddenFound, snapshot.hiddenFound);
  assert.deepEqual(rolled.hiddenDone, snapshot.hiddenDone);
  assert.deepEqual(rolled.hiddenProgress, snapshot.hiddenProgress);
  assert.equal(rolled.passXp, 640);

  // A date in the next ISO week -> both roll.
  const nextWeek = new Date('2026-12-28T09:00:00Z');
  const rolled2 = Q.ensureCycles(rolled, nextWeek);
  assert.equal(rolled2.daily.key, '2026-12-28');
  assert.equal(rolled2.weekly.key, '2026-W53');
  assert.equal(rolled2.weekly.entries.length, 5);
  assert.ok(rolled2.weekly.entries.every((e) => e.progress === 0 && e.done === false));
  assert.deepEqual(rolled2.weekly.entries.map((e) => e.id), Q.weeklyFor('2026-12-28').map((t) => t.id));
  assert.deepEqual(rolled2.stats, snapshot.stats);
  assert.equal(rolled2.storyActive, snapshot.storyActive);
  assert.equal(Q.dateKey('2026-12-28'), '2026-12-28');
});

test('sanitizeState: corrupt/partial/legacy saves normalise safely', () => {
  const bad = [
    null, undefined, 42, 'nope', [],
    { stats: null },
    { stats: 'broken', storyDone: 's1_1', passClaimed: [1, 1, 999, 'x'], claimedMilestones: ['nope', 'm_first_hammer'], hiddenFound: ['h_lucky_loonie', 'fake', 5], hiddenDone: ['h_lucky_loonie', 'fake'], passXp: Infinity, daily: { key: 'bad', entries: 'x' }, weekly: null, side: { d_morning_pickup: { progress: 999 }, nope: {} } },
  ];
  for (const raw of bad) {
    const s = Q.sanitizeState(raw, NOW);
    assert.ok(Array.isArray(s.storyDone) && Array.isArray(s.hiddenFound) && Array.isArray(s.hiddenDone));
    assert.ok(Array.isArray(s.passClaimed) && Array.isArray(s.claimedMilestones));
    assert.equal(typeof s.stats.flagsDug, 'number');
    assert.ok(Number.isFinite(s.passXp) && s.passXp >= 0);
    assert.ok(Array.isArray(s.daily.entries) && s.daily.entries.length === 3);
    assert.ok(Array.isArray(s.weekly.entries) && s.weekly.entries.length === 5);
    assert.ok(s.daily.entries.every((e) => e.progress === 0 && e.done === false));
    // sanitised state must survive applyEvent and remain in-bounds
    const r = Q.applyEvent(s, EVENTS.flagDug(1));
    assert.equal(r.state.stats.flagsDug, 1);
  }
  const legacy = Q.sanitizeState({ stats: { flagsDug: 500, eurosEarned: 9000 }, daily: { key: Q.dateKey(NOW), entries: [{ id: 'd_morning_pickup', progress: 15, done: true }] }, weekly: { key: Q.weekKey(NOW), entries: [] } }, NOW);
  assert.deepEqual(legacy.daily.counts.flagsDug, 500);
  assert.deepEqual(legacy.weekly.counts.flagsDug, 500);
  // unknown/corrupt ids were dropped and duplicates collapsed
  const clean = Q.sanitizeState({ storyDone: ['s1_1', 's1_1', 'zzz'], passClaimed: [3, 3, 3.5, 999], claimedMilestones: ['m_first_hammer', 'm_first_hammer', 'nope'], hiddenFound: ['h_lucky_loonie', 'h_lucky_loonie', 'fake'], hiddenDone: ['fake'], passXp: -50 }, NOW);
  assert.deepEqual(clean.storyDone, ['s1_1']);
  assert.deepEqual(clean.passClaimed, [3]);
  assert.deepEqual(clean.claimedMilestones, ['m_first_hammer']);
  assert.deepEqual(clean.hiddenFound, ['h_lucky_loonie']);
  assert.deepEqual(clean.hiddenDone, []);
  assert.equal(clean.passXp, 0);
  // applyEvent on a state whose stats were hollowed out hydrates STATS instead of crashing
  const hollow = Q.makeState(NOW);
  delete hollow.stats;
  const r = Q.applyEvent(JSON.parse(JSON.stringify(hollow)), EVENTS.flagDug(1));
  assert.equal(r.state.stats.flagsDug, 1);
  assert.equal(typeof r.state.stats.eurosEarned, 'number');
});

test('daily/weekly goals only count progress made since the cycle began', () => {
  // A veteran with huge lifetime totals: dailies must not auto-complete.
  let state = Q.makeState(NOW);
  for (let i = 0; i < 500; i += 1) state = Q.applyEvent(state, EVENTS.flagDug(1)).state;
  state = Q.applyEvent(state, EVENTS.biomeVisited('village')).state;
  state = Q.applyEvent(state, EVENTS.biomeVisited('pines')).state;
  const rolled = Q.ensureCycles(state, NOW);
  const before = JSON.stringify(rolled.daily.entries);
  // A no-op event must not flip dailies/weeklies complete from lifetime totals.
  const noop = Q.applyEvent(rolled, { type: 'noop' });
  assert.equal(JSON.stringify(noop.state.daily.entries), before);
  assert.ok(noop.state.daily.entries.every((e) => e.done === false && e.progress === 0));

  // New flags this cycle count toward counter dailies.
  let cur = rolled;
  for (let i = 0; i < 15; i += 1) cur = Q.applyEvent(cur, EVENTS.flagDug(1)).state;
  // Daily pool for NOW may or may not include d_morning_pickup; check generically.
  const flagsDaily = cur.daily.entries.find((e) => e.id === 'd_morning_pickup');
  if (flagsDaily) assert.equal(flagsDaily.done, true);
  // Two-Biome Commute only counts biomes visited in this cycle, not historical ones.
  const commute = cur.daily.entries.find((e) => e.id === 'd_two_biome_commute');
  if (commute) {
    assert.equal(commute.done, false);
    cur = Q.applyEvent(cur, EVENTS.biomeVisited('lake')).state;
    cur = Q.applyEvent(cur, EVENTS.biomeVisited('maple')).state;
    assert.equal(cur.daily.entries.find((e) => e.id === 'd_two_biome_commute').done, true);
  }
  // Rolling to a fresh day resets baselines to current totals again.
  const next = Q.ensureCycles(cur, new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() + 1, 9));
  assert.ok(next.daily.entries.every((e) => e.progress === 0 && !e.done));
  assert.equal(next.daily.counts.flagsDug, 515);
});

test('content budgets: hidden/milestone targets fit what exists in the village', () => {
  const hiddenById = Object.fromEntries(Q.HIDDEN_QUESTS.map((h) => [h.id, h]));
  // 48 notes and 24 odd coins exist in the hub.
  assert.ok(hiddenById.h_archive_rat.goal.target <= 48);
  assert.ok(hiddenById.h_cartel_change.goal.target <= 24);
  assert.ok(hiddenById.h_sacred_toonie.goal.target <= 24);
  // 14 monuments, 12 biomes, 14 buildings exist.
  assert.ok(hiddenById.h_all_monuments.goal.target <= 14);
  assert.ok(hiddenById.h_world_tour.goal.target <= 12);
  const hiddenGoals = new Set(Q.HIDDEN_QUESTS.map((h) => h.goal.stat || (h.goal.type === 'biome' ? 'biomes' : h.goal.type === 'quest_tag' ? 'questTags' : '')));
  // every player-action stat referenced by hidden quests is a real STATS key
  for (const stat of hiddenGoals) if (stat) assert.ok(Object.hasOwn(STATS, stat), `unknown hidden stat ${stat}`);
  // hidden quests must cover every discovery type (all wired in the client)
  const on = new Set(Q.HIDDEN_QUESTS.map((h) => h.discover.on));
  for (const kind of ['note_found', 'odd_coin', 'monument', 'npc', 'biome']) assert.ok(on.has(kind), `no hidden quest discovers on ${kind}`);
  // Every story "single" multiplier target is reachable under the 8x scoring cap.
  for (const q of STORY_QUESTS) if (q.goal.type === 'single' && q.goal.stat === 'bestMultiplier') assert.ok(q.goal.value <= 8);
});

function deepClone(x) {
  return JSON.parse(JSON.stringify(x));
}
