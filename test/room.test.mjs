// Snow Shovel room engine tests. Run: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../js/room.js';
import * as R from '../js/rules.js';

const T0 = 1_800_000_000_000;

function harness(over = {}) {
  let now = over.now ?? T0;
  const sent = [];
  let dirtyCount = 0;
  const room = new Room({
    code: over.code ?? 'TEST',
    now: () => now,
    random: over.random ?? R.mulberry32(4242),
    send: (cid, msg) => { sent.push({ cid, msg: JSON.parse(JSON.stringify(msg)) }); },
    onDirty: () => { dirtyCount += 1; },
  });
  const h = {
    room,
    sent,
    now: () => now,
    set: (n) => { now = n; },
    add: (ms) => { now += ms; },
    dirty: () => dirtyCount,
    take: () => sent.splice(0, sent.length),
    to: (cid) => sent.filter((s) => s.cid === cid).map((s) => s.msg),
    last: (cid, type) => {
      const l = sent.filter((s) => s.cid === cid && s.msg.t === type);
      return l.length ? l[l.length - 1].msg : null;
    },
    send: (cid, msg) => room.receive(cid, msg),
    join(cid, name, extra = {}) {
      room.addClient(cid);
      room.receive(cid, { t: 'hello', name, skin: 'classic', ...extra });
      return h.last(cid, 'welcome');
    },
  };
  return h;
}

function startGame(h, cid) {
  h.send(cid, { t: 'start' });
  return h.last(cid, 'session');
}

function strokeAt(h, cid, flag, extra = {}) {
  h.send(cid, {
    t: 'stroke', x0: flag.x, y0: flag.y, x1: flag.x, y1: flag.y,
    r: 120, hold: 10, kind: 'dig', ...extra,
  });
}

function cellIdx(x, y) {
  return Math.floor(y / R.CELL) * R.COLS + Math.floor(x / R.CELL);
}

test('hello/welcome: player record, name/skin sanitization, color assignment', () => {
  const h = harness();
  h.room.addClient('c1');
  h.room.receive('c1', { t: 'ping', ts: 123 });
  assert.deepEqual(h.last('c1', 'pong'), { t: 'pong', ts: 123, now: T0 });

  const welcome = h.join('c1', '<b>Alice</b>&\x01\u0002', { color: '#FF6B6B', skin: 'Classic!' });
  assert.equal(welcome.t, 'welcome');
  assert.equal(welcome.youId, 'p1');
  assert.equal(welcome.you.id, 'p1');
  assert.equal(welcome.you.name, R.sanitizeName('<b>Alice</b>&\x01\u0002'));
  assert.equal(welcome.you.name, 'bAlice/b');
  assert.equal(welcome.you.color, '#ff6b6b');
  assert.equal(welcome.you.skin, 'classic');
  assert.equal(welcome.you.score, 0);
  assert.equal(welcome.you.eff, 0);
  assert.equal(welcome.you.shovel, 0);
  assert.equal(welcome.you.streak, 0);
  assert.equal(welcome.you.finds, 0);
  assert.equal(welcome.you.golden, 0);
  assert.equal(welcome.you.bestStreak, 0);
  assert.equal(welcome.code, 'TEST');
  assert.equal(welcome.hostId, 'p1');
  assert.equal(welcome.status, 'lobby');
  assert.equal(welcome.now, T0);
  assert.equal(welcome.sessionId, 0);
  assert.equal(welcome.startedAt, 0);
  assert.equal(welcome.endsAt, 0);
  assert.equal(welcome.resultsUntil, 0);
  assert.equal(welcome.phase, null);
  assert.deepEqual(welcome.flags, []);
  assert.equal(welcome.grant, 0);
  assert.equal(welcome.players.length, 1);
  assert.deepEqual(welcome.players[0], {
    id: 'p1', name: 'bAlice/b', color: '#ff6b6b', skin: 'classic', score: 0, streak: 0,
    finds: 0, golden: 0, bestStreak: 0,
  });
  assert.equal(h.last('c1', 'roster').count, 1);

  // Duplicate hello is ignored.
  h.send('c1', { t: 'hello', name: 'Again' });
  assert.equal(h.room.playerCount, 1);

  // Missing name defaults, palette color from join order.
  const w2 = h.join('c2', '   ', { color: '#ff6b6b' }); // requested color already taken
  assert.equal(w2.you.id, 'p2');
  assert.equal(w2.you.name, 'Shoveler');
  assert.notEqual(w2.you.color, '#ff6b6b');
  assert.ok(R.PLAYER_COLORS.includes(w2.you.color));

  // Requested valid free color is honored.
  const w3 = h.join('c3', 'Carol', { color: '#5ec8ff' });
  assert.equal(w3.you.color, '#5ec8ff');

  // Invalid color falls back to palette.
  const w4 = h.join('c4', 'Dan', { color: 'red' });
  assert.ok(R.PLAYER_COLORS.includes(w4.you.color));

  // Roster broadcast reaches everyone on join.
  const roster = h.last('c1', 'roster');
  assert.equal(roster.count, 4);
  assert.equal(roster.hostId, 'p1');
  assert.equal(roster.players.length, 4);

  // Ping before hello works for a reserved socket; unknown sockets are ignored.
  h.room.addClient('c5');
  h.room.receive('c5', { t: 'ping', ts: 7 });
  assert.deepEqual(h.last('c5', 'pong'), { t: 'pong', ts: 7, now: T0 });
  h.room.receive('nobody', { t: 'ping', ts: 1 });
  assert.equal(h.last('nobody', 'pong'), null);
});

test('player cap 30: 31st hello gets error full and does not occupy a slot', () => {
  const h = harness();
  for (let i = 1; i <= 30; i++) {
    const w = h.join('c' + i, 'P' + i);
    assert.equal(w.youId, 'p' + i);
  }
  assert.equal(h.room.playerCount, 30);
  h.take();

  h.room.addClient('c31');
  h.room.receive('c31', { t: 'hello', name: 'Overflow' });
  assert.deepEqual(h.last('c31', 'welcome'), null);
  assert.deepEqual(h.to('c31'), [{ t: 'error', code: 'full' }]);
  assert.equal(h.room.playerCount, 30);
  assert.equal(h.last('c1', 'roster'), null);

  // Socket cleanup does not remove anyone else.
  h.room.removeClient('c31');
  h.room.removeClient('ghost');
  assert.equal(h.room.playerCount, 30);
  h.room.removeClient('c30');
  assert.equal(h.room.playerCount, 29);
  const w = h.join('c32', 'Late');
  assert.equal(w.you.id, 'p31');
});

test('host start: only host, only lobby/results, starts fresh session with flags', () => {
  const h = harness();
  const w1 = h.join('c1', 'Host');
  const w2 = h.join('c2', 'Guest');
  assert.equal(w1.hostId, 'p1');
  assert.equal(w2.hostId, 'p1');

  h.take();
  h.send('c2', { t: 'start' }); // not host
  assert.equal(h.room.status, 'lobby');
  assert.equal(h.take().length, 0);

  h.send('c1', { t: 'start' });
  const s = h.last('c2', 'session');
  assert.ok(s);
  assert.equal(s.status, 'running');
  assert.equal(s.sessionId, 1);
  assert.equal(s.startedAt, T0);
  assert.equal(s.endsAt, T0 + R.SESSION_SECONDS * 1000);
  assert.equal(s.resultsUntil, 0);
  assert.equal(s.phase.id, 'day');
  assert.equal(s.now, T0);
  assert.equal(s.hostId, 'p1');
  assert.equal(s.players.length, 2);
  assert.equal(s.flags.length, R.flagTarget(2, 'day'));
  assert.equal(R.flagTarget(2, 'day'), 4);
  assert.equal(h.room.status, 'running');
  assert.equal(h.room.flags.length, 4);

  // Flag object shape + unique ids.
  const ids = h.room.flags.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const f of h.room.flags) {
    assert.equal(typeof f.id, 'number');
    assert.ok(f.x >= 130 && f.x <= R.WORLD_W - 130);
    assert.ok(f.y >= 130 && f.y <= R.WORLD_H - 130);
    assert.ok(f.v >= 1 && f.v <= 3);
    assert.equal(typeof f.bonus, 'boolean');
    assert.equal(typeof f.rot, 'number');
    assert.equal(f.bonus, false);
  }

  // Start ignored while running.
  h.take();
  h.send('c1', { t: 'start' });
  assert.equal(h.room.sessionId, 1);
  assert.equal(h.take().length, 0);
});

test('clock cadence and fields while running', () => {
  const h = harness();
  h.join('c1', 'A');
  startGame(h, 'c1');
  h.take();

  h.room.tick(T0 + 500);
  assert.equal(h.to('c1').filter((m) => m.t === 'clock').length, 0);
  h.room.tick(T0 + 1000);
  const clock = h.last('c1', 'clock');
  assert.ok(clock);
  assert.equal(clock.status, 'running');
  assert.equal(clock.now, T0 + 1000);
  assert.equal(clock.elapsed, 1);
  assert.equal(clock.remaining, R.SESSION_SECONDS - 1);
  assert.equal(clock.phase.id, 'day');
  assert.equal(clock.flagsActive, 4);
  assert.deepEqual(Object.keys(clock.players[0]).sort(), [
    'bestStreak', 'color', 'finds', 'golden', 'id', 'name', 'score', 'skin', 'streak',
  ]);

  h.take();
  h.room.tick(T0 + 1500);
  assert.equal(h.to('c1').filter((m) => m.t === 'clock').length, 0);
  h.room.tick(T0 + 2000);
  assert.equal(h.to('c1').filter((m) => m.t === 'clock').length, 1);
  assert.equal(h.last('c1', 'clock').elapsed, 2);
});

test('flag find scoring matches rules.findPoints (value, phase mult, eff, streak, trailing)', () => {
  const h = harness();
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');
  h.take();

  // --- streak + base day scoring, single find, leader not trailing ---
  const f1 = h.room.flags[0];
  h.send('c2', { t: 'upgrade', eff: 2, shovel: 3 });
  h.take();
  strokeAt(h, 'c1', f1);
  const d1 = h.last('c1', 'flagDown');
  assert.ok(d1);
  assert.equal(d1.id, f1.id);
  assert.equal(d1.by, 'p1');
  assert.equal(d1.name, 'A');
  assert.equal(d1.value, f1.v);
  assert.equal(d1.bonus, false);
  assert.equal(d1.x, f1.x);
  assert.equal(d1.y, f1.y);
  assert.equal(d1.streak, 1);
  assert.equal(d1.trailing, false);
  const exp1 = R.findPoints({ value: f1.v, phaseMult: 1, effLevel: 0, streak: 1, trailing: false });
  assert.equal(d1.points, exp1);
  assert.equal(d1.points, f1.v);

  // --- second find inside streak window by the leader: streak 2, no trailing ---
  const f2 = h.room.flags[0]; // replacement in place
  h.add(5000);
  strokeAt(h, 'c1', f2);
  const d2 = h.last('c1', 'flagDown');
  assert.equal(d2.streak, 2);
  assert.equal(d2.trailing, false);
  assert.equal(d2.points, R.findPoints({ value: f2.v, phaseMult: 1, effLevel: 0, streak: 2, trailing: false }));

  // --- trailing player with eff 2 ---
  const f3 = h.room.flags[1];
  strokeAt(h, 'c2', f3);
  const d3 = h.last('c2', 'flagDown');
  assert.equal(d3.by, 'p2');
  assert.equal(d3.streak, 1);
  assert.equal(d3.trailing, true); // p2 at 0 < median([S1, 0])
  assert.equal(d3.points, R.findPoints({ value: f3.v, phaseMult: 1, effLevel: 2, streak: 1, trailing: true }));

  // --- streak expires ---
  const f4 = h.room.flags[0];
  h.add(R.STREAK_WINDOW_MS + 1000);
  const preScores = h.room.serialize().players.map((p) => p.score);
  const preTrailing = preScores[0] < R.median(preScores);
  strokeAt(h, 'c1', f4);
  const d4 = h.last('c1', 'flagDown');
  assert.equal(d4.streak, 1);
  assert.equal(d4.trailing, preTrailing);
  assert.equal(d4.points, R.findPoints({ value: f4.v, phaseMult: 1, effLevel: 0, streak: 1, trailing: preTrailing }));

  // --- whiteout phase: 2x multiplier ---
  const jumpTo = T0 + 2100 * 1000 + 500;
  h.set(jumpTo);
  h.room.tick(jumpTo);
  assert.equal(h.last('c2', 'phase').phase.id, 'whiteout');
  assert.equal(h.room.phase.id, 'whiteout');
  const f5 = h.room.flags[1];
  strokeAt(h, 'c2', f5);
  const d5 = h.last('c2', 'flagDown');
  assert.equal(d5.points, R.findPoints({ value: f5.v, phaseMult: 2, effLevel: 2, streak: 1, trailing: d5.trailing }));
  assert.equal(d5.streak, 1);

  // --- last call: 3x multiplier, golden flag value 3 ---
  h.set(T0 + 3050 * 1000);
  h.room.tick(T0 + 3050 * 1000);
  assert.equal(h.last('c2', 'phase').phase.id, 'lastcall');
  const golden = h.room.flags.find((f) => f.bonus);
  const f6 = golden || h.room.flags[0];
  strokeAt(h, 'c2', f6);
  const d6 = h.last('c2', 'flagDown');
  assert.equal(d6.bonus, f6.bonus);
  assert.equal(d6.value, f6.v);
  assert.equal(d6.points, R.findPoints({ value: f6.v, phaseMult: 3, effLevel: 2, streak: 1, trailing: d6.trailing }));
});

test('flag replacement: flagDown.next is live, ids monotonic, no-op strokes ignored', () => {
  const h = harness();
  h.join('c1', 'A');
  startGame(h, 'c1');
  h.take();

  const before = h.room.flags.map((f) => ({ ...f }));
  const f = h.room.flags[0];
  strokeAt(h, 'c1', f);
  const d = h.last('c1', 'flagDown');
  assert.ok(d.next);
  assert.ok(d.next.id > before.reduce((m, x) => Math.max(m, x.id), 0));
  assert.deepEqual(h.room.flags[0], d.next);
  assert.equal(h.room.flags.length, before.length);
  assert.deepEqual(h.room.flags.slice(1), before.slice(1));

  // A stroke far from every flag scores nothing.
  h.take();
  h.send('c1', { t: 'stroke', x0: 5, y0: 5, x1: 5, y1: 5, r: 20, hold: 1, kind: 'dig' });
  assert.equal(h.last('c1', 'flagDown'), null);

  // Next find produces a higher id than the previous replacement.
  const prevMax = h.room.flags.reduce((m, x) => Math.max(m, x.id), 0);
  strokeAt(h, 'c1', h.room.flags[2]);
  const d2 = h.last('c1', 'flagDown');
  assert.ok(d2.next.id > prevMax);
  assert.notEqual(d2.id, d.id);
  // Sweep kind also finds.
  const f3 = h.room.flags[3];
  strokeAt(h, 'c1', f3, { kind: 'sweep' });
  const d3 = h.last('c1', 'flagDown');
  assert.equal(d3.id, f3.id);
  assert.equal(d3.streak, 3);
});

test('multiple flags uncovered by one stroke are all scored', () => {
  const h = harness({ random: () => 0.5 }); // all flags stack at one spot
  h.join('c1', 'A');
  startGame(h, 'c1');
  h.take();
  assert.equal(h.room.flags.length, 4);
  const xs = new Set(h.room.flags.map((f) => f.x + ':' + f.y));
  assert.equal(xs.size, 1);

  const first = { ...h.room.flags[0] };
  strokeAt(h, 'c1', first);
  const downs = h.to('c1').filter((m) => m.t === 'flagDown');
  assert.equal(downs.length, 4);
  const ids = downs.map((d) => d.id);
  assert.equal(new Set(ids).size, 4);
  const vals = downs.map((d) => d.value);
  let total = 0;
  downs.forEach((d, i) => {
    assert.equal(d.streak, i + 1);
    assert.equal(d.trailing, false);
    assert.equal(d.points, R.findPoints({ value: d.value, phaseMult: 1, effLevel: 0, streak: i + 1, trailing: false }));
    total += d.points;
  });
  assert.ok(vals.every((v) => v >= 1 && v <= 3));
  const me = JSON.parse(JSON.stringify(h.room.serialize())).players[0];
  assert.equal(me.score, total);
  assert.equal(me.streak, 4);
  // Replacements are all new ids, still 4 live flags.
  assert.equal(h.room.flags.length, 4);
  assert.ok(h.room.flags.every((f) => f.id > 4));
});

test('plow/sweep stroke broadcast (sender excluded, clamped) and snow clearing', () => {
  const h = harness();
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');
  h.take();

  const base = R.baseField();
  const mid = { x: 804, y: 1000 };
  const idxClear = cellIdx(mid.x, mid.y);
  const idxPlowRing = cellIdx(804, 1068); // 68 px from line: inside plow ring (60..73.2)
  const idxOutside = cellIdx(804, 1076);  // 76 px from line: outside plow ring, inside dig ring (60..81)
  assert.ok(h.room.grid.snow[idxClear] > 0);

  h.send('c1', { t: 'stroke', x0: 604, y0: 1000, x1: 1004, y1: 1000, r: 60, hold: 7, kind: 'plow' });

  // Broadcast: c2 gets it, c1 does not.
  const got = h.to('c2').filter((m) => m.t === 'stroke');
  assert.equal(got.length, 1);
  assert.deepEqual(got[0], { t: 'stroke', from: 'p1', x0: 604, y0: 1000, x1: 1004, y1: 1000, r: 60, hold: 7, kind: 'plow' });
  assert.equal(h.to('c1').filter((m) => m.t === 'stroke').length, 0);

  // Snow cleared along the capsule, hold stored, plow ring banks 12% out to 1.22r.
  assert.equal(h.room.grid.snow[idxClear], 0);
  assert.ok(h.room.grid.fresh[idxClear] > 0 && h.room.grid.fresh[idxClear] <= 7);
  assert.ok(h.room.grid.snow[idxPlowRing] > base[idxPlowRing], 'plow banks snow into its ring');
  assert.equal(h.room.grid.snow[idxOutside], base[idxOutside], 'plow ring ends before 76 px');

  // Dig/sweep uses 1.35r ring, so 76 px gets banked snow.
  h.take();
  h.send('c2', { t: 'stroke', x0: 604, y0: 1400, x1: 1004, y1: 1400, r: 60, hold: 12, kind: 'sweep' });
  const got2 = h.to('c1').filter((m) => m.t === 'stroke');
  assert.equal(got2.length, 1);
  assert.equal(got2[0].kind, 'sweep');
  assert.equal(got2[0].from, 'p2');
  assert.equal(h.to('c2').filter((m) => m.t === 'stroke').length, 0);
  const idxDigRing = cellIdx(804, 1400 + 76);
  assert.ok(h.room.grid.snow[idxDigRing] > base[idxDigRing], 'sweep banks snow at 76 px');
  const idxSweepClear = cellIdx(804, 1400);
  assert.equal(h.room.grid.snow[idxSweepClear], 0);

  // Clamping + unknown kind normalization.
  h.take();
  h.send('c1', { t: 'stroke', x0: -100, y0: 99999, x1: 5000, y1: -5, r: 9999, hold: 999, kind: 'bogus' });
  const clamped = h.last('c2', 'stroke');
  assert.equal(clamped.x0, 0);
  assert.equal(clamped.y0, R.WORLD_H);
  assert.equal(clamped.x1, R.WORLD_W);
  assert.equal(clamped.y1, 0);
  assert.equal(clamped.r, 180);
  assert.equal(clamped.hold, 60);
  assert.equal(clamped.kind, 'dig');

  // hold 0 and r floor 8.
  h.take();
  h.send('c1', { t: 'stroke', x0: 2000, y0: 2000, x1: 2000, y1: 2000, r: 1, hold: -5, kind: 'dig' });
  const small = h.last('c2', 'stroke');
  assert.equal(small.r, 8);
  assert.equal(small.hold, 0);

  // Strokes are ignored in lobby.
  const h2 = harness();
  h2.join('c1', 'A');
  h2.join('c2', 'B');
  h2.take();
  h2.send('c1', { t: 'stroke', x0: 100, y0: 100, x1: 100, y1: 100, r: 50, hold: 5, kind: 'dig' });
  assert.equal(h2.take().length, 0);
});

test('move batching: moves broadcast every 100 ms with clamped positions and sanitized skin', () => {
  const h = harness();
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');
  h.take();

  h.send('c1', { t: 'move', x: -50, y: 1234.5, down: true, skin: 'Golden<!>' });
  assert.equal(h.to('c1').filter((m) => m.t === 'moves').length, 0);

  h.room.tick(T0 + 50); // < 100 ms since start: not yet
  assert.equal(h.to('c1').filter((m) => m.t === 'moves').length, 0);

  h.room.tick(T0 + 100);
  const m1 = h.last('c1', 'moves');
  assert.ok(m1);
  assert.equal(h.to('c2').filter((m) => m.t === 'moves').length, 1);
  const p1 = m1.players.find((p) => p.id === 'p1');
  const p2 = m1.players.find((p) => p.id === 'p2');
  assert.deepEqual(p1, { id: 'p1', x: 0, y: 1234.5, down: true, skin: 'golden' });
  assert.deepEqual(p2, { id: 'p2', x: R.WORLD_W / 2, y: R.WORLD_H / 2, down: false, skin: 'classic' });

  // No new moves -> no broadcast.
  h.take();
  h.room.tick(T0 + 200);
  assert.equal(h.take().length, 0);

  // Only p2 moves; list still contains every connected player's latest state.
  h.send('c2', { t: 'move', x: 99999, y: 10, down: false, skin: 'Classic' });
  h.send('c1', { t: 'move', x: 500, y: 600, down: false }); // skin omitted -> unchanged
  h.room.tick(T0 + 300);
  const m2 = h.last('c2', 'moves');
  assert.ok(m2);
  assert.equal(m2.players.length, 2);
  assert.equal(m2.players.find((p) => p.id === 'p2').x, R.WORLD_W);
  assert.equal(m2.players.find((p) => p.id === 'p1').skin, 'golden');
  assert.equal(m2.players.find((p) => p.id === 'p1').down, false);
});

test('phase transitions: dusk, night, whiteout, lastcall + last-call bonus flags', () => {
  const h = harness({ random: () => 0.1 }); // golden last-call flags, all stacked
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');

  assert.equal(h.room.phase.id, 'day');
  assert.equal(h.room.flags.length, 4);
  h.room.tick(T0 + 599 * 1000);
  assert.equal(h.last('c1', 'phase'), null);
  assert.equal(h.room.phase.id, 'day');

  h.room.tick(T0 + 600 * 1000);
  let p = h.last('c1', 'phase');
  assert.ok(p);
  assert.equal(p.phase.id, 'dusk');
  assert.equal(p.now, T0 + 600 * 1000);
  assert.equal(p.phase.elapsed, 600);
  assert.equal(h.room.flags.length, R.flagTarget(2, 'dusk'));
  assert.equal(h.last('c1', 'phase').phase.mult, 1);

  h.room.tick(T0 + 1320 * 1000);
  p = h.last('c1', 'phase');
  assert.equal(p.phase.id, 'night');
  assert.equal(p.phase.lantern, 250);

  h.room.tick(T0 + 2100 * 1000);
  p = h.last('c1', 'phase');
  assert.equal(p.phase.id, 'whiteout');
  assert.equal(p.phase.mult, 2);
  assert.equal(h.room.flags.length, 4);

  // lastcall: target grows by 3 and the new flags are golden bonus flags (random 0.1 < 0.3).
  h.take();
  h.room.tick(T0 + 3000 * 1000);
  p = h.last('c2', 'phase');
  assert.equal(p.phase.id, 'lastcall');
  assert.equal(p.phase.mult, 3);
  assert.equal(R.flagTarget(2, 'lastcall'), 7);
  assert.equal(h.room.flags.length, 7);
  const spawns = h.to('c1').filter((m) => m.t === 'flagSpawn');
  assert.equal(spawns.length, 3);
  assert.ok(spawns.every((m) => m.flag.bonus === true && m.flag.v === 3));
  assert.equal(h.room.flags.filter((f) => f.bonus).length, 3, 'only the 3 new last-call flags are golden');
  // Every spawned id is distinct and monotonic.
  const allIds = h.room.flags.map((f) => f.id);
  assert.equal(new Set(allIds).size, 7);
  assert.deepEqual([...allIds].sort((a, b) => a - b), allIds);
});

test('flag count scales with joins/leaves while running (flagSpawn / flags)', () => {
  const h = harness();
  h.join('c1', 'A');
  startGame(h, 'c1');
  assert.equal(h.room.flags.length, 4); // 1 player -> min 4
  h.take();

  // 2nd player: still 4, no flag messages.
  const w2 = h.join('c2', 'B');
  assert.equal(w2.flags.length, 4);
  assert.equal(h.to('c1').filter((m) => m.t === 'flagSpawn' || m.t === 'flags').length, 0);

  // 3rd player: target 6, delta announced to existing clients only.
  h.take();
  const w3 = h.join('c3', 'C');
  assert.equal(w3.flags.length, 6);
  assert.equal(h.room.flags.length, 6);
  for (const cid of ['c1', 'c2']) {
    const spawns = h.to(cid).filter((m) => m.t === 'flagSpawn');
    assert.equal(spawns.length, 2);
    assert.ok(spawns.every((m) => h.room.flags.some((f) => f.id === m.flag.id)));
  }
  assert.equal(h.to('c3').filter((m) => m.t === 'flagSpawn').length, 0);
  assert.equal(h.last('c3', 'welcome').flags.length, 6);

  // 4th player: 8 flags.
  h.take();
  const w4 = h.join('c4', 'D');
  assert.equal(w4.flags.length, 8);
  assert.equal(h.to('c1').filter((m) => m.t === 'flagSpawn').length, 2);

  // Leave -> shrink with full `flags` replacement.
  h.take();
  h.room.removeClient('c4');
  assert.equal(h.room.flags.length, 6);
  const repl = h.last('c1', 'flags');
  assert.ok(repl);
  assert.equal(repl.flags.length, 6);
  assert.equal(h.last('c3', 'flags').flags.length, 6);
  assert.equal(h.last('c4', 'flags'), null);

  // Roster went out to remaining players.
  const roster = h.last('c2', 'roster');
  assert.equal(roster.count, 3);
  assert.equal(roster.hostId, 'p1');

  h.take();
  h.room.removeClient('c3');
  assert.equal(h.room.flags.length, 4);
  assert.equal(h.last('c1', 'flags').flags.length, 4);

  // Joining in lobby spawns no flags.
  const hl = harness();
  const wl = hl.join('c1', 'A');
  assert.deepEqual(wl.flags, []);
  hl.join('c2', 'B');
  assert.equal(hl.room.flags.length, 0);
});

test('results transition at endsAt, host start from results, auto-rollover at resultsUntil', () => {
  const h = harness();
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');
  h.send('c1', { t: 'bonus', amount: 77, reason: 'crate' });
  h.take();

  // Bonus adds to score, shows up on the next clock, no individual broadcast.
  assert.equal(h.take().filter((m) => m.t === 'bonus').length, 0);
  h.room.tick(T0 + 1000);
  assert.equal(h.last('c1', 'clock').players.find((p) => p.id === 'p1').score, 77);
  h.take();

  h.room.tick(T0 + R.SESSION_SECONDS * 1000 - 1);
  assert.equal(h.room.status, 'running');
  assert.equal(h.last('c1', 'session'), null);

  const endsAt = T0 + R.SESSION_SECONDS * 1000;
  h.room.tick(endsAt);
  assert.equal(h.room.status, 'results');
  const s = h.last('c1', 'session');
  assert.ok(s);
  assert.equal(s.status, 'results');
  assert.equal(s.sessionId, 1);
  assert.equal(s.resultsUntil, endsAt + R.RESULTS_SECONDS * 1000);
  assert.deepEqual(s.flags, []);
  assert.equal(s.phase, null);
  assert.equal(s.now, endsAt);
  const p1 = s.players.find((p) => p.id === 'p1');
  assert.equal(p1.score, 77);
  const c = h.last('c1', 'clock');
  assert.equal(c.status, 'results');
  assert.equal(c.flagsActive, 0);
  assert.equal(c.phase, null);
  assert.equal(h.room.flags.length, 0);

  // Strokes and bonus ignored in results.
  h.take();
  h.send('c1', { t: 'stroke', x0: 100, y0: 100, x1: 300, y1: 100, r: 100, hold: 5, kind: 'dig' });
  h.send('c1', { t: 'bonus', amount: 50, reason: 'cheat' });
  assert.equal(h.take().length, 0);

  // Host start from results: fresh session immediately, scores reset.
  h.add(5000);
  const tStart = h.now();
  h.send('c2', { t: 'start' }); // non-host
  assert.equal(h.to('c2').filter((m) => m.t === 'session').length, 0);
  h.send('c1', { t: 'start' });
  const s2 = h.last('c2', 'session');
  assert.equal(s2.status, 'running');
  assert.equal(s2.sessionId, 2);
  assert.equal(s2.startedAt, tStart);
  assert.equal(s2.endsAt, tStart + R.SESSION_SECONDS * 1000);
  assert.equal(s2.resultsUntil, 0);
  assert.equal(s2.phase.id, 'day');
  assert.equal(s2.flags.length, 4);
  assert.ok(s2.players.every((p) => p.score === 0 && p.streak === 0));

  // Run to results again, then auto-rollover at resultsUntil.
  const ends2 = tStart + R.SESSION_SECONDS * 1000;
  h.room.tick(ends2);
  assert.equal(h.room.status, 'results');
  const resUntil = ends2 + R.RESULTS_SECONDS * 1000;
  assert.equal(h.last('c1', 'session').resultsUntil, resUntil);
  h.take();
  h.room.tick(resUntil - 1);
  assert.equal(h.room.status, 'results');
  assert.equal(h.take().length, 0);

  h.room.tick(resUntil);
  assert.equal(h.room.status, 'running');
  const s3 = h.last('c1', 'session');
  assert.equal(s3.status, 'running');
  assert.equal(s3.sessionId, 3);
  assert.equal(s3.startedAt, resUntil);
  assert.equal(s3.endsAt, resUntil + R.SESSION_SECONDS * 1000);
  assert.equal(s3.resultsUntil, 0);
  assert.equal(s3.flags.length, 4);
  assert.equal(h.room.sessionId, 3);
});

test('late-join catch-up grant during running', () => {
  const h = harness();
  h.join('c1', 'A');
  startGame(h, 'c1');
  h.send('c1', { t: 'bonus', amount: 100, reason: 'crate' });
  h.take();

  // Before 3 s elapsed: no grant.
  h.set(T0 + 2000);
  const w2 = h.join('c2', 'B');
  assert.equal(w2.grant, 0);
  assert.equal(w2.you.score, 0);
  assert.equal(w2.status, 'running');
  assert.equal(w2.sessionId, 1);
  assert.equal(w2.phase.id, 'day');
  assert.equal(w2.now, T0 + 2000);

  // At/after 3 s with a leader score: grant = floor(leader * CATCHUP_SHARE).
  h.set(T0 + 3000);
  const w3 = h.join('c3', 'C');
  assert.equal(w3.grant, Math.floor(100 * R.CATCHUP_SHARE));
  assert.equal(w3.grant, 40);
  assert.equal(w3.you.score, 40);
  const pub = w3.players.find((p) => p.id === w3.youId);
  assert.equal(pub.score, 40);
  assert.equal(w3.players.length, 3);
  assert.equal(w3.flags.length, 6); // reconciled for 3 players
  assert.equal(w3.hostId, 'p1');
  assert.equal(h.last('c1', 'roster').count, 3);
  assert.equal(h.to('c3').filter((m) => m.t === 'roster').length, 1);

  // Grant included in serialized score and clock.
  h.take();
  h.room.tick(T0 + 4000);
  const clk = h.last('c3', 'clock');
  assert.equal(clk.players.find((p) => p.id === 'p3').score, 40);

  // Leader score 0 -> no grant even after 3 s.
  const h2 = harness();
  h2.join('c1', 'A');
  startGame(h2, 'c1');
  h2.set(T0 + 10000);
  const wz = h2.join('c2', 'B');
  assert.equal(wz.grant, 0);
  assert.equal(wz.you.score, 0);
});

test('host disconnect reassigns host; last player leaving resets to a fresh lobby', () => {
  const h = harness();
  h.join('c1', 'Host');
  h.join('c2', 'Guest');
  h.take();

  h.room.removeClient('c1');
  assert.equal(h.room.hostId, 'p2');
  const r = h.last('c2', 'roster');
  assert.equal(r.hostId, 'p2');
  assert.equal(r.count, 1);
  assert.equal(r.players.length, 1);
  h.send('c2', { t: 'start' });
  assert.equal(h.room.status, 'running');
  assert.equal(h.room.sessionId, 1);

  // Add a third while running, find a flag to dirty the grid, then host leaves.
  h.join('c3', 'Third');
  const f = h.room.flags[0];
  strokeAt(h, 'c2', f);
  assert.ok(h.last('c2', 'flagDown'));
  h.take();
  h.room.removeClient('c2'); // host leaves mid-session
  assert.equal(h.room.hostId, 'p3');
  assert.equal(h.last('c3', 'roster').hostId, 'p3');
  assert.equal(h.last('c3', 'roster').count, 1);
  assert.equal(h.room.flags.length, 4); // 1 player left -> target stays 4 (minimum)
  assert.equal(h.last('c3', 'flags'), null, 'no flag-list change when count stays 4');
  assert.equal(h.room.status, 'running');

  // A second player joins mid-session, then leaves: 4 flags stays 4 at 1 player.
  // Last player leaves while running -> fresh lobby, sessionId bumped, grid reset.
  const sidBefore = h.room.sessionId;
  h.take();
  h.room.removeClient('c3');
  assert.equal(h.room.status, 'lobby');
  assert.equal(h.room.playerCount, 0);
  assert.deepEqual(h.room.flags, []);
  assert.equal(h.room.phase, null);
  assert.equal(h.room.startedAt, 0);
  assert.equal(h.room.endsAt, 0);
  assert.equal(h.room.resultsUntil, 0);
  assert.ok(h.room.sessionId > sidBefore);
  const base = R.baseField();
  for (let i = 0; i < h.room.grid.snow.length; i += 997) {
    assert.equal(h.room.grid.snow[i], base[i]);
    assert.equal(h.room.grid.fresh[i], 0);
  }
  assert.equal(h.take().length, 0);

  // Next joiner gets a fresh lobby with a new id and bumped sessionId.
  const w = h.join('c9', 'New');
  assert.equal(w.status, 'lobby');
  assert.equal(w.sessionId, h.room.sessionId);
  assert.equal(w.youId, 'p4');
  assert.deepEqual(w.flags, []);
  assert.equal(w.you.score, 0);
  assert.equal(w.hostId, 'p4');
  h.take();
  h.send('c9', { t: 'start' });
  assert.equal(h.room.sessionId, sidBefore + 2);
  assert.equal(h.room.flags.length, 4);

  // Leaving from lobby or results also bumps and clears.
  const h2 = harness();
  h2.join('c1', 'Solo');
  startGame(h2, 'c1');
  h2.room.removeClient('c1');
  assert.equal(h2.room.status, 'lobby');
  assert.equal(h2.room.sessionId, 2);

  const h3 = harness();
  h3.join('c1', 'Solo');
  startGame(h3, 'c1');
  h3.room.tick(T0 + R.SESSION_SECONDS * 1000);
  assert.equal(h3.room.status, 'results');
  h3.room.removeClient('c1');
  assert.equal(h3.room.status, 'lobby');
  assert.equal(h3.room.sessionId, 2);
  assert.equal(h3.room.playerCount, 0);
});

test('upgrade and bonus clamping; invalid values ignored', () => {
  const h = harness();
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');

  h.send('c1', { t: 'upgrade', eff: 99, shovel: -3 });
  h.send('c2', { t: 'upgrade', eff: 2.4, shovel: 12.6 });
  let players = h.room.serialize().players;
  assert.equal(players.find((p) => p.id === 'p1').eff, 10);
  assert.equal(players.find((p) => p.id === 'p1').shovel, 0);
  assert.equal(players.find((p) => p.id === 'p2').eff, 2);
  assert.equal(players.find((p) => p.id === 'p2').shovel, 13);

  h.send('c1', { t: 'bonus', amount: 9999, reason: 'cheat' });
  h.send('c2', { t: 'bonus', amount: -50, reason: 'cheat' });
  players = h.room.serialize().players;
  assert.equal(players.find((p) => p.id === 'p1').score, 500);
  assert.equal(players.find((p) => p.id === 'p2').score, 0);

  h.send('c2', { t: 'bonus', amount: 12.9, reason: 'cheat' });
  h.send('c2', { t: 'bonus', amount: 10, reason: 'cheat' }); // only first in same tick? both accepted in running
  players = h.room.serialize().players;
  assert.equal(players.find((p) => p.id === 'p2').score, 12 + 10);
});

test('malformed input never throws and is ignored', () => {
  const h = harness();
  const { room } = h;
  const bad = [null, undefined, 5, 'hello', [], {}, { t: 7 }, { t: 'unknown' }, { t: 'stroke', x0: 1, y0: 1, x1: 2, y1: 2, r: 10, hold: 1 }];
  room.addClient('pre');
  for (const m of bad) {
    assert.doesNotThrow(() => room.receive('pre', m));
    assert.doesNotThrow(() => room.receive('nobody', m));
  }
  // Pending (no hello) client cannot start/stroke/move.
  room.receive('pre', { t: 'start' });
  room.receive('pre', { t: 'stroke', x0: 1, y0: 1, x1: 2, y1: 2, r: 10, hold: 1, kind: 'dig' });
  assert.equal(room.status, 'lobby');
  assert.equal(room.playerCount, 0);
  assert.equal(h.take().length, 0, 'unauthenticated messages produce nothing');

  // hello with missing/odd fields still yields a sanitized default player.
  const w0 = h.join('pre2', undefined, { skin: null, color: null });
  assert.equal(w0.you.name, 'Shoveler');
  assert.equal(w0.you.skin, 'classic');
  assert.ok(R.PLAYER_COLORS.includes(w0.you.color));
  // Non-string skin is stringified by sanitizeSkin (rules.js behavior).
  const w0b = h.join('pre3', 'NumSkin', { skin: 42 });
  assert.equal(w0b.you.skin, R.sanitizeSkin(42));
  room.removeClient('pre2');
  room.removeClient('pre3');
  assert.equal(room.playerCount, 0);
  h.take();

  const wA = h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');
  h.take();

  const weird = [
    { t: 'stroke' },
    { t: 'stroke', x0: '1', y0: 1, x1: 2, y1: 2, r: 10, hold: 1 },
    { t: 'stroke', x0: NaN, y0: 1, x1: 2, y1: 2, r: 10, hold: 1 },
    { t: 'stroke', x0: 1, y0: Infinity, x1: 2, y1: 2, r: 10, hold: 1 },
    { t: 'stroke', x0: 1, y0: 1, x1: 2, y1: 2, r: null, hold: 1 },
    { t: 'stroke', x0: 1, y0: 1, x1: 2, y1: 2, r: 10, hold: undefined },
    { t: 'move', x: 'a', y: NaN, down: 'yes', skin: 42 },
    { t: 'move' },
    { t: 'upgrade', eff: 'x', shovel: null },
    { t: 'upgrade', eff: Infinity, shovel: NaN },
    { t: 'bonus', amount: '100' },
    { t: 'bonus', amount: null },
    { t: 'bonus' },
    { t: 'ping' },
    { t: 'start', extra: 1 },
  ];
  for (const m of weird) assert.doesNotThrow(() => room.receive('c2', m));

  // None of the bad strokes broadcast or scored.
  assert.equal(h.take().filter((s) => s.msg.t === 'stroke').length, 0);
  assert.equal(h.sent.length, 0);

  // Bad tick args and client ids are safe.
  assert.doesNotThrow(() => { room.tick(NaN); room.tick(undefined); room.tick('abc'); });
  assert.doesNotThrow(() => { room.addClient(null); room.addClient(undefined); room.removeClient('nope'); });
  assert.equal(room.status, 'running');
  assert.equal(room.playerCount, 2);

  // Upgrade with missing fields leaves existing values untouched.
  room.receive('c1', { t: 'upgrade', eff: 0, shovel: 0 });
  const before = room.serialize().players.find((p) => p.id === wA.youId);
  room.receive('c1', { t: 'upgrade', eff: 'bad' });
  const after = room.serialize().players.find((p) => p.id === wA.youId);
  assert.ok(before && after);
  assert.equal(after.eff, before.eff);
  assert.equal(after.shovel, before.shovel);
});

test('serialize/restore: running session resumes with saved players, flags, scores, counters', () => {
  const h = harness({ random: R.mulberry32(99) });
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');
  h.send('c1', { t: 'upgrade', eff: 1, shovel: 4 });
  const f = h.room.flags[0];
  strokeAt(h, 'c1', f);
  const down = h.last('c1', 'flagDown');
  assert.ok(down);
  const score1 = h.room.serialize().players.find((p) => p.id === 'p1').score;

  const tSnap = T0 + 30_000;
  h.set(tSnap);
  const snapshot = JSON.parse(JSON.stringify(h.room.serialize()));
  assert.equal(snapshot.status, 'running');
  assert.equal(snapshot.sessionId, 1);
  assert.equal(snapshot.players.length, 2);
  assert.equal(snapshot.flags.length, 4);
  assert.equal('grid' in snapshot, false);
  assert.ok(h.dirty() > 0);

  const sent = [];
  let now = tSnap;
  const room2 = new Room({
    code: 'TEST',
    now: () => now,
    random: R.mulberry32(7),
    snapshot,
    send: (cid, msg) => sent.push({ cid, msg: JSON.parse(JSON.stringify(msg)) }),
  });
  assert.equal(room2.status, 'running');
  assert.equal(room2.sessionId, 1);
  assert.equal(room2.startedAt, T0);
  assert.equal(room2.endsAt, T0 + R.SESSION_SECONDS * 1000);
  assert.equal(room2.flags.length, 4);
  assert.deepEqual(room2.flags.map((x) => x.id), snapshot.flags.map((x) => x.id));
  assert.equal(room2.phase.id, 'day');
  assert.equal(room2.phase.elapsed, 30);

  const restored = room2.serialize();
  assert.equal(restored.players.find((p) => p.id === 'p1').score, score1);
  assert.equal(restored.players.find((p) => p.id === 'p1').eff, 1);
  assert.equal(restored.players.find((p) => p.id === 'p1').shovel, 4);
  assert.equal(restored.nextFlagId, snapshot.nextFlagId);
  assert.equal(restored.nextPlayerNum, 3);
  assert.equal(room2.playerCount, 2);
  assert.equal(room2.hostId, null, 'restored ghosts are disconnected; no host until someone connects');

  // New joiner gets a non-colliding id and the catch-up grant from the restored leader.
  room2.addClient('n1');
  room2.receive('n1', { t: 'hello', name: 'C', skin: 'classic' });
  const welcome = sent.filter((s) => s.cid === 'n1').map((s) => s.msg).find((m) => m.t === 'welcome');
  assert.ok(welcome);
  assert.equal(welcome.youId, 'p3');
  assert.equal(welcome.status, 'running');
  assert.equal(welcome.sessionId, 1);
  assert.equal(welcome.phase.id, 'day');
  assert.equal(welcome.grant, Math.floor(score1 * R.CATCHUP_SHARE));
  assert.equal(welcome.you.score, welcome.grant);
  assert.equal(welcome.flags.length, 6); // 3 players -> target 6
  assert.equal(welcome.hostId, 'p3');
  assert.equal(room2.flags.length, 6);
  const maxBefore = Math.max(...snapshot.flags.map((x) => x.id));
  assert.ok(room2.flags.slice(4).every((x) => x.id > maxBefore && x.id >= snapshot.nextFlagId));

  // Tick after restore emits clock / advances without error; scores persist.
  sent.length = 0;
  now = tSnap + 1000;
  room2.tick(now);
  const clk = sent.filter((s) => s.cid === 'n1' && s.msg.t === 'clock').map((s) => s.msg)[0];
  assert.ok(clk);
  assert.equal(clk.players.find((p) => p.id === 'p1').score, score1);

  // Finding a flag after restore uses fresh, higher ids.
  const target = room2.flags[0];
  room2.receive('n1', { t: 'stroke', x0: target.x, y0: target.y, x1: target.x, y1: target.y, r: 140, hold: 10, kind: 'dig' });
  const nd = sent.filter((s) => s.cid === 'n1' && s.msg.t === 'flagDown').map((s) => s.msg)[0];
  assert.ok(nd);
  assert.ok(nd.next.id > maxBefore + 2);
});

test('serialize/restore: expired running snapshot, results snapshot, lobby snapshot, garbage', () => {
  const h = harness();
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');
  h.send('c1', { t: 'bonus', amount: 30, reason: 'crate' });
  const snap = JSON.parse(JSON.stringify(h.room.serialize()));
  const endsAt = T0 + R.SESSION_SECONDS * 1000;
  const resUntil = endsAt + R.RESULTS_SECONDS * 1000;

  // Running snapshot restored after endsAt but before resultsUntil -> results.
  let now = endsAt + 5000;
  const r1 = new Room({ now: () => now, random: R.mulberry32(1), snapshot: snap });
  assert.equal(r1.status, 'results');
  assert.equal(r1.resultsUntil, resUntil);
  assert.equal(r1.sessionId, 1);
  assert.deepEqual(r1.flags, []);
  assert.equal(r1.phase, null);
  assert.equal(r1.playerCount, 2);
  assert.equal(r1.serialize().players.find((p) => p.id === 'p1').score, 30);

  // Restoring results snapshot before resultsUntil keeps results, then auto-rolls over.
  const snapResults = JSON.parse(JSON.stringify(r1.serialize()));
  assert.equal(snapResults.status, 'results');
  now = resUntil - 1000;
  const sent = [];
  const r2 = new Room({
    now: () => now, random: R.mulberry32(2), snapshot: snapResults,
    send: (cid, msg) => sent.push({ cid, msg }),
  });
  assert.equal(r2.status, 'results');
  assert.equal(r2.resultsUntil, resUntil);
  assert.equal(r2.playerCount, 2);
  now = resUntil;
  r2.tick(now);
  assert.equal(r2.status, 'running');
  assert.equal(r2.sessionId, 2);
  assert.equal(r2.startedAt, resUntil);
  assert.equal(r2.flags.length, 4);

  // Running snapshot restored after resultsUntil -> fresh lobby, session bumped.
  now = resUntil + 1;
  const r3 = new Room({ now: () => now, random: R.mulberry32(3), snapshot: snap });
  assert.equal(r3.status, 'lobby');
  assert.equal(r3.playerCount, 0);
  assert.deepEqual(r3.flags, []);
  assert.equal(r3.sessionId, 2);
  assert.equal(r3.hostId, null);
  const sent3 = [];
  r3._sendFn = (cid, msg) => sent3.push({ cid, msg });
  r3.addClient('x');
  r3.receive('x', { t: 'hello', name: 'Fresh', skin: 'classic' });
  const w3 = sent3.map((s) => s.msg).find((m) => m.t === 'welcome');
  assert.ok(w3);
  assert.equal(w3.sessionId, 2);
  assert.equal(w3.youId, 'p3');
  assert.equal(w3.status, 'lobby');
  assert.equal(r3.playerCount, 1);
  assert.equal([...r3.players.keys()][0], 'p3', 'player counter continues after restore');

  // Lobby snapshot restores empty lobby and keeps sessionId.
  const hl = harness();
  hl.join('c1', 'A');
  hl.join('c2', 'B');
  const lobbySnap = JSON.parse(JSON.stringify(hl.room.serialize()));
  assert.equal(lobbySnap.sessionId, 0);
  const rl = new Room({ now: () => T0, snapshot: lobbySnap });
  assert.equal(rl.status, 'lobby');
  assert.equal(rl.playerCount, 0);
  assert.deepEqual(rl.flags, []);
  assert.equal(rl.sessionId, 0);
  assert.equal(rl.serialize().nextPlayerNum, 3, 'restored counters avoid id collisions');

  // Garbage snapshots never throw.
  for (const bad of ['x', 42, [], { status: 'running' }, { status: 'running', endsAt: 'soon' }, { players: 'no', flags: [null, 1, {}] }]) {
    assert.doesNotThrow(() => new Room({ code: 'X', snapshot: bad }));
  }
  const rEmpty = new Room({ snapshot: { status: 'running', endsAt: 'soon' } });
  assert.equal(rEmpty.status, 'lobby');

  // resetToLobby (DO host helper) bumps sessionId and clears players.
  const rReset = new Room({ now: () => now, snapshot: r2.serialize() });
  const sid = rReset.sessionId;
  rReset.resetToLobby();
  assert.equal(rReset.status, 'lobby');
  assert.equal(rReset.sessionId, sid + 1);
  assert.equal(rReset.playerCount, 0);
});

test('snow advances in tick with dt capped at 0.5 s', () => {
  const h = harness();
  h.join('c1', 'A');
  startGame(h, 'c1');
  h.send('c1', { t: 'stroke', x0: 2400, y0: 1600, x1: 2400, y1: 1600, r: 60, hold: 2, kind: 'dig' });
  const idx = cellIdx(2400, 1600);
  assert.equal(h.room.grid.snow[idx], 0);
  const fresh0 = h.room.grid.fresh[idx];
  assert.ok(fresh0 > 1.9 && fresh0 <= 2);
  // First tick after start initializes dt from lastTickAt (start time).
  h.room.tick(T0 + 100);
  assert.ok(Math.abs(h.room.grid.fresh[idx] - (fresh0 - 0.1)) < 1e-4);
  // Huge gap: dt is capped at 0.5 s.
  h.room.tick(T0 + 60_000);
  assert.ok(Math.abs(h.room.grid.fresh[idx] - (fresh0 - 0.6)) < 1e-4);
  assert.ok(h.room.grid.fresh[idx] > 0);
  // After hold expires, snow refills toward base.
  h.room.tick(T0 + 61_000);
  h.room.tick(T0 + 70_000);
  h.room.tick(T0 + 71_000);
  assert.equal(h.room.grid.snow[idx], 0, 'still held / refill not started yet');
  h.room.tick(T0 + 72_000);
  assert.ok(h.room.grid.snow[idx] > 0, 'refill begins once the hold expires');
});

test('host end: ends a running hour early into results; non-host and non-running end ignored', () => {
  const h = harness();
  h.join('c1', 'Host');
  h.join('c2', 'Guest');
  startGame(h, 'c1');
  h.take();

  // Non-host end is ignored while running.
  h.add(60_000);
  h.send('c2', { t: 'end' });
  assert.equal(h.room.status, 'running');
  assert.equal(h.take().length, 0);

  // Host end ends the hour at the current time.
  h.add(30_000);
  const tEnd = h.now();
  h.send('c1', { t: 'end' });
  assert.equal(h.room.status, 'results');
  assert.equal(R.RESULTS_SECONDS, 45);
  assert.equal(h.room.resultsUntil, tEnd + R.RESULTS_SECONDS * 1000);
  assert.equal(h.room.flags.length, 0);
  assert.equal(h.room.phase, null);

  const s = h.last('c2', 'session');
  assert.ok(s);
  assert.equal(s.status, 'results');
  assert.equal(s.sessionId, 1);
  assert.equal(s.now, tEnd);
  assert.equal(s.resultsUntil, tEnd + R.RESULTS_SECONDS * 1000);
  assert.deepEqual(s.flags, []);
  assert.equal(s.phase, null);
  assert.equal(s.players.length, 2);
  for (const p of s.players) {
    assert.equal(p.finds, 0);
    assert.equal(p.golden, 0);
    assert.equal(p.bestStreak, 0);
  }
  const c = h.last('c2', 'clock');
  assert.ok(c);
  assert.equal(c.status, 'results');
  assert.equal(c.flagsActive, 0);

  // End during results is ignored (no extra broadcast).
  h.take();
  h.send('c1', { t: 'end' });
  assert.equal(h.room.status, 'results');
  assert.equal(h.take().length, 0);

  // Results window auto-rolls into the next session at resultsUntil.
  h.room.tick(h.room.resultsUntil - 1);
  assert.equal(h.room.status, 'results');
  h.room.tick(h.room.resultsUntil);
  assert.equal(h.room.status, 'running');
  assert.equal(h.room.sessionId, 2);
  assert.equal(h.last('c1', 'session').status, 'running');

  // End in lobby is ignored.
  const hl = harness();
  hl.join('c1', 'Host');
  hl.take();
  hl.send('c1', { t: 'end' });
  assert.equal(hl.room.status, 'lobby');
  assert.equal(hl.take().length, 0);

  // Host who took over after the old host left can end the hour.
  const h2 = harness();
  h2.join('c1', 'Host');
  h2.join('c2', 'Guest');
  startGame(h2, 'c1');
  h2.room.removeClient('c1');
  h2.take();
  h2.add(5000);
  h2.send('c2', { t: 'end' });
  assert.equal(h2.room.status, 'results');
  assert.equal(h2.last('c2', 'session').status, 'results');
});

test('session stats: finds, golden, bestStreak per player; reset on new session', () => {
  const h = harness();
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');
  h.take();

  const stats = (id) => h.room.serialize().players.find((p) => p.id === id);

  // Normal flag: finds +1, streak +1, bestStreak tracks the peak.
  strokeAt(h, 'c1', h.room.flags[0]);
  let p1 = stats('p1');
  assert.equal(p1.finds, 1);
  assert.equal(p1.golden, 0);
  assert.equal(p1.streak, 1);
  assert.equal(p1.bestStreak, 1);

  // Second quick find: streak 2 -> bestStreak 2.
  h.add(5000);
  strokeAt(h, 'c1', h.room.flags[0]); // replacement in place
  p1 = stats('p1');
  assert.equal(p1.finds, 2);
  assert.equal(p1.golden, 0);
  assert.equal(p1.streak, 2);
  assert.equal(p1.bestStreak, 2);

  // Streak lapses: streak resets to 1 but bestStreak holds at 2.
  h.add(R.STREAK_WINDOW_MS + 1000);
  strokeAt(h, 'c1', h.room.flags[0]);
  p1 = stats('p1');
  assert.equal(p1.finds, 3);
  assert.equal(p1.streak, 1);
  assert.equal(p1.bestStreak, 2);

  // Bonus flag: golden +1 and it still counts as a find.
  h.add(R.STREAK_WINDOW_MS + 1000);
  const bonusFlag = h.room.flags[1];
  bonusFlag.bonus = true;
  bonusFlag.v = 3;
  strokeAt(h, 'c1', bonusFlag);
  assert.equal(h.last('c1', 'flagDown').bonus, true);
  p1 = stats('p1');
  assert.equal(p1.finds, 4);
  assert.equal(p1.golden, 1);
  assert.equal(p1.streak, 1);
  assert.equal(p1.bestStreak, 2);

  // Other players' stats are independent.
  h.add(1000);
  const plain = h.room.flags.find((f) => !f.bonus);
  strokeAt(h, 'c2', plain);
  const p2 = stats('p2');
  assert.equal(p2.finds, 1);
  assert.equal(p2.golden, 0);
  assert.equal(p2.streak, 1);
  assert.equal(p2.bestStreak, 1);
  assert.equal(stats('p1').finds, 4);

  // Clock carries the stats.
  h.take();
  h.add(1000);
  h.room.tick(h.now());
  const clk = h.last('c1', 'clock');
  assert.ok(clk);
  const cp1 = clk.players.find((p) => p.id === 'p1');
  const cp2 = clk.players.find((p) => p.id === 'p2');
  assert.equal(cp1.finds, 4);
  assert.equal(cp1.golden, 1);
  assert.equal(cp1.bestStreak, 2);
  assert.equal(cp2.finds, 1);
  assert.equal(cp2.golden, 0);
  assert.equal(cp2.bestStreak, 1);

  // Late joiner's welcome and the roster carry everyone's stats.
  const w3 = h.join('c3', 'C');
  assert.equal(w3.you.finds, 0);
  assert.equal(w3.you.golden, 0);
  assert.equal(w3.you.bestStreak, 0);
  const wp1 = w3.players.find((p) => p.id === 'p1');
  assert.equal(wp1.finds, 4);
  assert.equal(wp1.golden, 1);
  assert.equal(wp1.bestStreak, 2);
  const roster = h.last('c1', 'roster');
  assert.equal(roster.players.find((p) => p.id === 'p1').finds, 4);
  assert.equal(roster.players.find((p) => p.id === 'p1').golden, 1);
  assert.equal(roster.players.find((p) => p.id === 'p2').bestStreak, 1);

  // Results session broadcast carries the final stats.
  h.take();
  h.add(10_000);
  h.send('c1', { t: 'end' });
  const res = h.last('c1', 'session');
  assert.equal(res.status, 'results');
  assert.equal(res.players.find((p) => p.id === 'p1').finds, 4);
  assert.equal(res.players.find((p) => p.id === 'p1').golden, 1);
  assert.equal(res.players.find((p) => p.id === 'p1').bestStreak, 2);
  assert.equal(res.players.find((p) => p.id === 'p2').finds, 1);

  // New session resets all three stats for every player.
  h.send('c1', { t: 'start' });
  const s2 = h.last('c1', 'session');
  assert.equal(s2.status, 'running');
  assert.equal(s2.sessionId, 2);
  for (const p of s2.players) {
    assert.equal(p.finds, 0);
    assert.equal(p.golden, 0);
    assert.equal(p.bestStreak, 0);
  }
  p1 = stats('p1');
  assert.equal(p1.finds, 0);
  assert.equal(p1.golden, 0);
  assert.equal(p1.bestStreak, 0);
  const p2After = stats('p2');
  assert.equal(p2After.finds, 0);
  assert.equal(p2After.golden, 0);
  assert.equal(p2After.bestStreak, 0);
});

test('stats survive serialize/restore as ghosts and show in reconnect welcome/clock', () => {
  const h = harness({ random: R.mulberry32(99) });
  h.join('c1', 'A');
  h.join('c2', 'B');
  startGame(h, 'c1');
  h.take();

  // p1: two quick finds (bestStreak 2). p2: one golden bonus flag.
  strokeAt(h, 'c1', h.room.flags[0]);
  h.add(2000);
  strokeAt(h, 'c1', h.room.flags[0]);
  const gf = h.room.flags[1];
  gf.bonus = true;
  gf.v = 3;
  strokeAt(h, 'c2', gf);
  assert.equal(h.last('c2', 'flagDown').bonus, true);

  const tSnap = T0 + 30_000;
  h.set(tSnap);
  const snapshot = JSON.parse(JSON.stringify(h.room.serialize()));
  const sp1 = snapshot.players.find((p) => p.id === 'p1');
  const sp2 = snapshot.players.find((p) => p.id === 'p2');
  assert.equal(sp1.finds, 2);
  assert.equal(sp1.golden, 0);
  assert.equal(sp1.bestStreak, 2);
  assert.equal(sp2.finds, 1);
  assert.equal(sp2.golden, 1);
  assert.equal(sp2.bestStreak, 1);

  const sent = [];
  let now = tSnap;
  const room2 = new Room({
    code: 'TEST',
    now: () => now,
    random: R.mulberry32(7),
    snapshot,
    send: (cid, msg) => sent.push({ cid, msg: JSON.parse(JSON.stringify(msg)) }),
  });
  assert.equal(room2.status, 'running');
  // Restored ghosts keep their stats in the serialized state.
  const rp1 = room2.serialize().players.find((p) => p.id === 'p1');
  const rp2 = room2.serialize().players.find((p) => p.id === 'p2');
  assert.equal(rp1.finds, 2);
  assert.equal(rp1.golden, 0);
  assert.equal(rp1.bestStreak, 2);
  assert.equal(rp2.finds, 1);
  assert.equal(rp2.golden, 1);
  assert.equal(rp2.bestStreak, 1);

  // A fresh joiner (becomes the new host) sees the ghosts' stats in welcome.
  room2.addClient('n1');
  room2.receive('n1', { t: 'hello', name: 'C', skin: 'classic' });
  const welcome = sent.find((s) => s.cid === 'n1' && s.msg.t === 'welcome').msg;
  assert.equal(welcome.you.finds, 0);
  assert.equal(welcome.you.golden, 0);
  assert.equal(welcome.you.bestStreak, 0);
  const wp1 = welcome.players.find((p) => p.id === 'p1');
  const wp2 = welcome.players.find((p) => p.id === 'p2');
  assert.equal(wp1.finds, 2);
  assert.equal(wp1.golden, 0);
  assert.equal(wp1.bestStreak, 2);
  assert.equal(wp2.finds, 1);
  assert.equal(wp2.golden, 1);
  assert.equal(wp2.bestStreak, 1);

  // Clock after restore carries ghost stats too.
  sent.length = 0;
  now = tSnap + 1000;
  room2.tick(now);
  const clk = sent.find((s) => s.cid === 'n1' && s.msg.t === 'clock').msg;
  assert.equal(clk.players.find((p) => p.id === 'p1').finds, 2);
  assert.equal(clk.players.find((p) => p.id === 'p1').bestStreak, 2);
  assert.equal(clk.players.find((p) => p.id === 'p2').golden, 1);

  // The new joiner's own stats start from zero and count from there.
  const target = room2.flags[0];
  room2.receive('n1', { t: 'stroke', x0: target.x, y0: target.y, x1: target.x, y1: target.y, r: 140, hold: 10, kind: 'dig' });
  const np3 = room2.serialize().players.find((p) => p.id === 'p3');
  assert.equal(np3.finds, 1);
  assert.equal(np3.golden, 0);
  assert.equal(np3.bestStreak, 1);

  // Early end by the new host -> results snapshot -> restore keeps ghost stats.
  room2.receive('n1', { t: 'end' });
  const resSnap = JSON.parse(JSON.stringify(room2.serialize()));
  assert.equal(resSnap.status, 'results');
  const rNow = tSnap + 2000;
  const room3 = new Room({ now: () => rNow, random: R.mulberry32(11), snapshot: resSnap });
  assert.equal(room3.status, 'results');
  assert.equal(room3.serialize().players.find((p) => p.id === 'p1').finds, 2);
  assert.equal(room3.serialize().players.find((p) => p.id === 'p2').golden, 1);
  assert.equal(room3.serialize().players.find((p) => p.id === 'p3').finds, 1);

  // Missing or garbage stat fields restore to clamped defaults.
  const dirty = JSON.parse(JSON.stringify(snapshot));
  dirty.players[0].finds = -5;
  dirty.players[0].golden = 'nope';
  dirty.players[0].bestStreak = 1e12;
  delete dirty.players[1].finds;
  delete dirty.players[1].golden;
  delete dirty.players[1].bestStreak;
  const room4 = new Room({ now: () => tSnap, random: R.mulberry32(5), snapshot: dirty });
  const dp1 = room4.serialize().players.find((p) => p.id === 'p1');
  const dp2 = room4.serialize().players.find((p) => p.id === 'p2');
  assert.equal(dp1.finds, 0);
  assert.equal(dp1.golden, 0);
  assert.equal(dp1.bestStreak, 1e9);
  assert.equal(dp2.finds, 0);
  assert.equal(dp2.golden, 0);
  assert.equal(dp2.bestStreak, 0);
});
