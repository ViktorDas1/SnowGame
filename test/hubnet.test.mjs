// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Tests for Free Play hub networking (js/hubnet.js): pure HubCluster relay
// logic used by the Cloudflare HubDO, sanitizers, URL resolution and HubNet.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HUB_ROOM_CAP,
  HUB_MAX_ROOMS,
  HUB_EMOTE_COOLDOWN_MS,
  HUB_STATE_BURST_MS,
  HUB_LOOK_COOLDOWN_MS,
  HUB_PING_COOLDOWN_MS,
  sanitizeHubName,
  sanitizeHubColor,
  sanitizeHubLook,
  sanitizeHubTravel,
  HubCluster,
  resolveHubUrl,
  HubNet,
} from '../js/hubnet.js';
import { HUB_W, HUB_H, VEHICLES } from '../js/village.js';
import { EMOTES } from '../js/cosmetics.js';

const hello = (over = {}) => ({
  t: 'hello', name: 'Corbin', color: '#5ec8ff', skin: 'classic',
  look: { skin: 'classic', topper: 'beaver' }, x: 8000, y: 5100, mode: 'boots', vehicle: null, ...over,
});

test('hub constants: 20 players per room, overflow rooms, cooldowns', () => {
  assert.equal(HUB_ROOM_CAP, 20);
  assert.ok(HUB_MAX_ROOMS >= 8);
  assert.equal(HUB_EMOTE_COOLDOWN_MS, 1000);
  assert.ok(HUB_STATE_BURST_MS > 0 && HUB_STATE_BURST_MS < 100);
});

test('resolveHubUrl mirrors Standard net rules and maps to /hub-ws', () => {
  assert.equal(resolveHubUrl(null), '');
  assert.equal(resolveHubUrl({ protocol: 'file:', hostname: '', search: '', href: 'file:///x/index.html' }), '');
  assert.equal(resolveHubUrl({ protocol: 'https:', hostname: 'viktorDas1.github.io', search: '', href: 'https://viktorDas1.github.io/SnowGame/' }), '');
  assert.equal(resolveHubUrl({ protocol: 'http:', hostname: '127.0.0.1:8765', search: '', href: 'http://127.0.0.1:8765/' }), 'ws://127.0.0.1:8765/hub-ws');
  assert.equal(resolveHubUrl({ protocol: 'https:', hostname: 'snow.example', search: '', href: 'https://snow.example/' }), 'wss://snow.example/hub-ws');
  assert.equal(resolveHubUrl({ protocol: 'http:', hostname: '127.0.0.1:8765', search: '?solo=1', href: 'http://127.0.0.1:8765/?solo=1' }), '');
  assert.equal(resolveHubUrl({ protocol: 'http:', hostname: '127.0.0.1:8765', search: '?hubserver=ws://127.0.0.1:9999/ws', href: 'http://127.0.0.1:8765/?hubserver=ws://127.0.0.1:9999/ws' }), 'ws://127.0.0.1:9999/hub-ws');
  assert.equal(resolveHubUrl({ protocol: 'http:', hostname: '127.0.0.1:8765', search: '?server=wss://game.example/ws', href: 'http://127.0.0.1:8765/?server=wss://game.example/ws' }), 'wss://game.example/hub-ws');
  assert.equal(resolveHubUrl({ protocol: 'http:', hostname: '127.0.0.1:8765', search: '?hubserver=http://bad', href: 'http://127.0.0.1:8765/?hubserver=http://bad' }), '');
  // github.io checks use hostname, so lookalike hosts and ports behave correctly
  assert.equal(resolveHubUrl({ protocol: 'https:', hostname: 'notgithub.io', host: 'notgithub.io', search: '', href: 'https://notgithub.io/' }), 'wss://notgithub.io/hub-ws');
  assert.equal(resolveHubUrl({ protocol: 'https:', hostname: 'dj.github.io', host: 'dj.github.io:8080', search: '', href: 'https://dj.github.io:8080/' }), '');
  assert.equal(resolveHubUrl({ protocol: 'https:', hostname: 'github.io', host: 'github.io', search: '', href: 'https://github.io/' }), '');
});

test('sanitizers: names, colours, looks and travel modes are clamped/validated', () => {
  assert.equal(sanitizeHubName('  Corbin  '), 'Corbin');
  assert.equal(sanitizeHubName(''), 'Shoveler');
  assert.equal(sanitizeHubName(null), 'Shoveler');
  assert.ok(sanitizeHubName('x'.repeat(80)).length <= 20);
  assert.equal(sanitizeHubColor('#5ec8ff'), '#5ec8ff');
  assert.notEqual(sanitizeHubColor('#123456', 0), '#123456');
  assert.ok(sanitizeHubColor(null, 3).startsWith('#'));

  const look = sanitizeHubLook({
    skin: 'fleur', trail: 'northern_lights', topper: 'BAD VALUE', bladeGlow: 'aurora_edge',
    lanternGlow: 'red', nameColor: 'gold', title: 'chief_snow_officer', extra: 'ignored', emote: 9,
  }, 'classic');
  assert.deepEqual(look, {
    skin: 'fleur', trail: 'northern_lights', topper: null, bladeGlow: 'aurora_edge',
    lanternGlow: 'red', nameColor: 'gold', title: 'chief_snow_officer',
  });
  assert.deepEqual(Object.keys(look).sort(), ['bladeGlow', 'lanternGlow', 'nameColor', 'skin', 'title', 'topper', 'trail']);
  // invalid/missing skin falls back to skinFallback
  assert.equal(sanitizeHubLook({ skin: 'bad id!' }, 'tempete').skin, 'tempete');
  assert.equal(sanitizeHubLook(null, 'bad!').skin, null);
  assert.equal(sanitizeHubLook({ skin: 'classic' }, 'canard').skin, 'classic');

  assert.deepEqual(sanitizeHubTravel('boots', 'anything'), { mode: 'boots', vehicle: null });
  assert.deepEqual(sanitizeHubTravel('skis', null), { mode: 'skis', vehicle: 'skis' });
  assert.deepEqual(sanitizeHubTravel('sled', 'wooden_sled'), { mode: 'sled', vehicle: 'wooden_sled' });
  assert.deepEqual(sanitizeHubTravel('sled', 'spaceship'), { mode: 'boots', vehicle: null });
  assert.deepEqual(sanitizeHubTravel('sled', null), { mode: 'boots', vehicle: null });
  assert.deepEqual(sanitizeHubTravel('snowmobile', null), { mode: 'snowmobile', vehicle: 'old_snowmobile' });
  assert.deepEqual(sanitizeHubTravel('hovercraft', 'x'), { mode: 'boots', vehicle: null });
});

test('HubCluster: fills room 1 to 20, overflows into room 2, and cleans up empty rooms', () => {
  const c = new HubCluster({ cap: 4, maxRooms: 3, now: () => 1000 });
  for (let i = 0; i < 4; i++) {
    const res = c.addClient('c' + i, hello({ name: 'P' + i, x: 100 + i }));
    assert.equal(res.ok, true);
    assert.equal(res.room, 1, 'first 4 players share room 1');
    assert.equal(res.deliveries[0].cid, 'c' + i);
    assert.equal(res.deliveries[0].msg.t, 'welcome');
  }
  const fifth = c.addClient('c4', hello({ name: 'Overflow' }));
  assert.equal(fifth.ok, true);
  assert.equal(fifth.room, 2, 'fifth player lands in overflow room 2');
  assert.equal(fifth.deliveries[0].msg.room, 2);
  assert.equal(fifth.deliveries[0].msg.online, 1);
  assert.equal(fifth.deliveries[0].msg.total, 5, 'total counts the whole village cluster');
  assert.equal(fifth.deliveries.filter((d) => d.msg.t === 'join').length, 0, 'room 2 is empty before join');
  // room 1 players never see room 2 joins
  assert.equal(c.stats().online, 5);
  assert.equal(c.stats().rooms, 2);
  // duplicate cid / duplicate hello ignored
  assert.equal(c.addClient('c4', hello()).ok, false);
  // remove everyone in room 1 → room 1 disappears; next joiner gets a fresh overflow room
  for (let i = 0; i < 4; i++) c.removeClient('c' + i);
  assert.equal(c.stats().rooms, 1);
  assert.equal(c.stats().online, 1);
  const sixth = c.addClient('c5', hello());
  assert.equal(sixth.ok, true);
  assert.equal(sixth.room, 2, 'the new joiner fills the overflow room that still has space');
  assert.equal(sixth.deliveries.filter((d) => d.msg.t === 'join').length, 1, 'existing overflow player is told');
  // emptying that room too lets the cluster drop to zero rooms, then reopen fresh
  c.removeClient('c4'); c.removeClient('c5');
  assert.equal(c.stats().rooms, 0);
  const seventh = c.addClient('c6', hello());
  assert.equal(seventh.ok, true);
  assert.equal(seventh.room, 3, 'room numbers keep increasing for fresh rooms');
});

test('HubCluster: welcome/join/leave carry sanitized public player records', () => {
  let now = 5000;
  const c = new HubCluster({ cap: 20, now: () => now });
  const a = c.addClient('a', hello({ name: 'Alice', color: '#ff6b6b', skin: 'fleur', look: { skin: 'fleur', trail: 'ink_streak', topper: 'bad!' }, x: -50, y: 999999, mode: 'snowmobile' }));
  assert.equal(a.ok, true);
  const wa = a.deliveries[0].msg;
  assert.equal(wa.t, 'welcome');
  assert.equal(wa.id, 'h1');
  assert.equal(wa.online, 1);
  assert.equal(wa.total, 1);
  assert.equal(wa.cap, 20);
  assert.deepEqual(wa.players, []);
  const b = c.addClient('b', hello({ name: 'Bob', color: 'nope', mode: 'sled', vehicle: 'racer_sled' }));
  const wb = b.deliveries[0].msg;
  assert.equal(wb.id, 'h2');
  assert.equal(wb.players.length, 1);
  assert.deepEqual(wb.players[0], {
    id: 'h1', name: 'Alice', color: '#ff6b6b', skin: 'fleur',
    look: { skin: 'fleur', trail: 'ink_streak', topper: null, bladeGlow: null, lanternGlow: null, nameColor: null, title: null },
    x: 0, y: HUB_H, mode: 'snowmobile', vehicle: 'old_snowmobile', down: false,
  });
  assert.ok(VEHICLES.sleds.some((s) => s.id === 'racer_sled'));
  const joinToA = b.deliveries.find((d) => d.cid === 'a' && d.msg.t === 'join');
  assert.ok(joinToA, 'existing player receives join broadcast');
  assert.equal(joinToA.msg.player.id, 'h2');
  assert.equal(joinToA.msg.player.mode, 'sled');
  assert.equal(joinToA.msg.player.vehicle, 'racer_sled');
  assert.equal(joinToA.msg.online, 2);
  assert.equal(joinToA.msg.total, 2);
  assert.equal(wb.total, 2);
  now += 50;
  const leave = c.removeClient('b');
  assert.equal(leave.length, 1);
  assert.deepEqual([leave[0].cid, leave[0].msg.t, leave[0].msg.id, leave[0].msg.online, leave[0].msg.total], ['a', 'leave', 'h2', 1, 1]);
  assert.deepEqual(c.removeClient('b'), []);
});

test('HubCluster: maxRooms cap returns error full; removing a player frees a slot', () => {
  const c = new HubCluster({ cap: 2, maxRooms: 2, now: () => 1 });
  c.addClient('c1', hello()); c.addClient('c2', hello());
  c.addClient('c3', hello()); c.addClient('c4', hello());
  assert.equal(c.stats().rooms, 2);
  const blocked = c.addClient('c5', hello());
  assert.deepEqual(blocked, { ok: false, error: 'full' });
  assert.equal(c.hasClient('c5'), false);
  c.removeClient('c1');
  const ok = c.addClient('c5', hello());
  assert.equal(ok.ok, true);
  assert.equal(ok.room, 1, 'reuses the slot opened in room 1');
});

test('HubCluster: state updates are clamped, flood-guarded and batched into one moves broadcast per tick', () => {
  let now = 10000;
  const c = new HubCluster({ now: () => now });
  c.addClient('a', hello({ x: 8000, y: 5000 }));
  c.addClient('b', hello({ x: 100, y: 100 }));
  // first state immediately after join is allowed (lastStateAt = -Infinity)
  c.receive('a', { t: 'state', x: 8300, y: 5200, mode: 'skis', vehicle: null, down: false });
  // next one inside the burst window is dropped
  now += 10;
  c.receive('a', { t: 'state', x: 9999, y: 9999, mode: 'sled', vehicle: 'wooden_sled', down: true });
  let tick = c.tick();
  assert.equal(tick.length, 2, 'moves goes to both players in the room');
  assert.equal(tick[0].msg.t, 'moves');
  assert.deepEqual(tick[0].msg.players, [{ id: 'h1', x: 8300, y: 5200, mode: 'skis', vehicle: 'skis', down: false }]);
  assert.deepEqual(tick[1].msg, tick[0].msg);
  assert.deepEqual(c.tick(), [], 'clean players produce no moves broadcast');
  // after the burst window a new state goes through, clamped to the hub map
  now += HUB_STATE_BURST_MS + 1;
  c.receive('a', { t: 'state', x: -999, y: HUB_H + 5000, mode: 'sled', vehicle: 'golden_sled', down: true });
  tick = c.tick();
  assert.deepEqual(tick[0].msg.players[0], { id: 'h1', x: 0, y: HUB_H, mode: 'sled', vehicle: 'golden_sled', down: true });
  // unchanged state does not mark dirty
  now += HUB_STATE_BURST_MS + 1;
  c.receive('a', { t: 'state', x: 0, y: HUB_H, mode: 'sled', vehicle: 'golden_sled', down: true });
  assert.deepEqual(c.tick(), []);
  // non-finite / wrong-typed coords keep the last position and never dirty
  now += HUB_STATE_BURST_MS + 1;
  c.receive('a', { t: 'state', x: 'abc', y: null, mode: 'sled', vehicle: 'golden_sled', down: true });
  assert.deepEqual(c.tick(), [], 'invalid state coords are ignored');
  // a valid partial update still moves: x invalid keeps x, y valid moves
  now += HUB_STATE_BURST_MS + 1;
  c.receive('a', { t: 'state', x: NaN, y: 900, mode: 'sled', vehicle: 'golden_sled', down: true });
  tick = c.tick();
  assert.deepEqual(tick[0].msg.players[0], { id: 'h1', x: 0, y: 900, mode: 'sled', vehicle: 'golden_sled', down: true });
  // invalid sled falls back to boots (and coords back to the clamped edges)
  now += HUB_STATE_BURST_MS + 1;
  c.receive('a', { t: 'state', x: 0, y: HUB_H, mode: 'sled', vehicle: 'rocket', down: false });
  tick = c.tick();
  assert.deepEqual(tick[0].msg.players[0], { id: 'h1', x: 0, y: HUB_H, mode: 'boots', vehicle: null, down: false });
  assert.equal(HUB_W, 16000);
});

test('HubCluster: hello coordinates require real finite numbers (no snap to 0 or centre)', () => {
  const c = new HubCluster({ now: () => 1 });
  const a = c.addClient('a', hello({ name: 'Bad', x: 'abc', y: null }));
  const wa = a.deliveries[0].msg;
  assert.equal(wa.players.length, 0);
  const b = c.addClient('b', hello({ name: 'Good', x: 100, y: 200 }));
  const pa = b.deliveries[0].msg.players.find((p) => p.name === 'Bad');
  assert.equal(pa.x, HUB_W / 2);
  assert.equal(pa.y, HUB_H / 2);
  const pb = c.addClient('c', hello({ name: 'Third' })).deliveries[0].msg.players.find((p) => p.name === 'Good');
  assert.equal(pb.x, 100);
  assert.equal(pb.y, 200);
});

test('HubCluster: look updates sanitize and broadcast to sender plus peers; skin mirrors look', () => {
  let now = 1;
  const c = new HubCluster({ now: () => now });
  c.addClient('a', hello({ skin: 'classic' }));
  c.addClient('b', hello());
  const out = c.receive('a', { t: 'look', skin: 'tempete', look: { trail: 'snow_angel', topper: 'northern_throne', bogus: 'x', title: 'bad title!' } });
  assert.equal(out.length, 2);
  const mine = out.find((d) => d.cid === 'a');
  const peer = out.find((d) => d.cid === 'b');
  assert.ok(mine && peer);
  assert.deepEqual(mine.msg, peer.msg);
  assert.equal(mine.msg.t, 'look');
  assert.equal(mine.msg.id, 'h1');
  assert.equal(mine.msg.skin, 'tempete');
  assert.deepEqual(mine.msg.look, {
    skin: 'tempete', trail: 'snow_angel', topper: 'northern_throne', bladeGlow: null, lanternGlow: null, nameColor: null, title: null,
  });
  assert.equal(c.client('a').player.skin, 'tempete');
  assert.equal(c.client('a').player.look.trail, 'snow_angel');
  // a second look inside the cooldown window is dropped
  assert.equal(c.receive('a', { t: 'look', skin: 'tempete', look: { trail: 'gold' } }).length, 0);
  now += HUB_LOOK_COOLDOWN_MS;
  // identical payload after the cooldown is deduped (no broadcast)
  assert.equal(c.receive('a', { t: 'look', skin: 'tempete', look: { trail: 'snow_angel', topper: 'northern_throne' } }).length, 0);
  now += HUB_LOOK_COOLDOWN_MS;
  // look without a valid skin keeps the current skin
  const out2 = c.receive('a', { t: 'look', skin: 'tempete', look: { trail: 'gold' } });
  assert.equal(c.client('a').player.skin, 'tempete');
  assert.equal(c.client('a').player.look.trail, 'gold');
  assert.equal(out2.length, 2);
  // look without args is harmless once the cooldown has passed
  now += HUB_LOOK_COOLDOWN_MS;
  assert.equal(c.receive('a', { t: 'look' }).length, 2);
  assert.equal(c.client('a').player.skin, 'tempete', 'missing skin never clears the player skin');
  assert.equal(c.client('a').player.look.trail, null);
  assert.equal(c.receive('unknown', { t: 'look' }).length, 0);
});

test('HubCluster: emotes validate key, enforce the 1 s cooldown and broadcast text', () => {
  let now = 1000;
  const c = new HubCluster({ now: () => now });
  c.addClient('a', hello());
  c.addClient('b', hello());
  assert.equal(c.receive('a', { t: 'emote', key: '9' }).length, 0);
  assert.equal(c.receive('a', { t: 'emote', key: 'bonjour' }).length, 0);
  assert.equal(c.receive('a', { t: 'emote' }).length, 0);
  const first = c.receive('a', { t: 'emote', key: 1 });
  assert.equal(first.length, 2);
  const em = EMOTES.find((e) => e.key === '1');
  assert.deepEqual(first[0].msg, { t: 'emote', id: 'h1', key: '1', text: em.text, now });
  assert.equal(first[1].msg.id, 'h1');
  // inside cooldown → dropped, even for a different key
  now += HUB_EMOTE_COOLDOWN_MS - 1;
  assert.equal(c.receive('a', { t: 'emote', key: '5' }).length, 0);
  now += 1;
  const second = c.receive('a', { t: 'emote', key: '5' });
  assert.equal(second.length, 2);
  assert.equal(second[0].msg.key, '5');
  assert.equal(second[0].msg.text, EMOTES.find((e) => e.key === '5').text);
  // cooldown is per player
  const fromB = c.receive('b', { t: 'emote', key: '8' });
  assert.equal(fromB.length, 2);
  assert.equal(fromB[0].msg.id, 'h2');
});

test('HubCluster: ping/pong cooldown, unknown messages and pre-hello clients are ignored quietly', () => {
  let now = 4242;
  const c = new HubCluster({ now: () => now });
  assert.deepEqual(c.receive('ghost', { t: 'ping', ts: 1 }), []);
  c.addClient('a', hello());
  assert.deepEqual(c.receive('a', { t: 'ping', ts: 123 }), [{ cid: 'a', msg: { t: 'pong', ts: 123, now: 4242 } }]);
  // pings are throttled to one per second per client
  assert.deepEqual(c.receive('a', { t: 'ping', ts: 124 }), []);
  now += HUB_PING_COOLDOWN_MS;
  assert.deepEqual(c.receive('a', { t: 'ping', ts: 125 }), [{ cid: 'a', msg: { t: 'pong', ts: 125, now: 4242 + HUB_PING_COOLDOWN_MS } }]);
  assert.deepEqual(c.receive('a', { t: 'nope' }), []);
  assert.deepEqual(c.receive('a', null), []);
  assert.deepEqual(c.receive('a', { t: 'state', x: 'NaN', y: undefined }), []);
  assert.deepEqual(c.tick(), [], 'garbage coords keep the join position and do not dirty');
  now += HUB_STATE_BURST_MS + 1;
  c.receive('a', { t: 'state', x: null, y: 'abc', mode: 'boots' });
  assert.deepEqual(c.tick(), []);
  now += HUB_STATE_BURST_MS + 1;
  c.receive('a', { t: 'state', x: 123, y: 456, mode: 'boots' });
  const tick = c.tick();
  assert.equal(tick[0].msg.players[0].x, 123);
  assert.equal(tick[0].msg.players[0].y, 456);
});

// ── HubNet browser client with a fake WebSocket ──────────────────────────────

class FakeWS {
  constructor(url) { this.url = url; this.readyState = 0; this.sent = []; FakeWS.instances.push(this); }
  send(data) { this.sent.push(JSON.parse(data)); }
  close() { this.readyState = 3; if (this.onclose) this.onclose({ code: 1000 }); }
  serverClose(code = 1006) { this.readyState = 3; if (this.onclose) this.onclose({ code }); }
  open() { this.readyState = 1; if (this.onopen) this.onopen(); }
  deliver(obj) { if (this.onmessage) this.onmessage({ data: JSON.stringify(obj) }); }
}
FakeWS.instances = [];

test('HubNet: connects, sends hello profile, tracks welcome, throttles state, dedupes look, cools down emotes', () => {
  FakeWS.instances = [];
  const realNow = Date.now;
  let fakeNow = 50000;
  Date.now = () => fakeNow;
  try {
    const statuses = [];
    const msgs = [];
    let profile = { name: 'Corbin', color: '#5ec8ff', skin: 'classic', look: { skin: 'classic' }, x: 8000, y: 5100, mode: 'boots', vehicle: null };
    const net = new HubNet({
      url: 'ws://test.local/hub-ws',
      profile: () => profile,
      onMessage: (m) => msgs.push(m),
      onStatus: (s) => statuses.push(s),
      WebSocketImpl: FakeWS,
    });
    assert.equal(net.status, 'idle');
    net.start();
    assert.deepEqual(statuses, ['connecting']);
    assert.equal(FakeWS.instances.length, 1);
    const ws = FakeWS.instances[0];
    assert.equal(ws.url, 'ws://test.local/hub-ws');
    assert.equal(net.connected, false);
    assert.equal(net.sendState({ x: 1, y: 2, mode: 'boots' }), false, 'cannot send before open');
    ws.open();
    assert.deepEqual(statuses, ['connecting', 'online']);
    assert.deepEqual(ws.sent[0], { t: 'hello', ...profile });
    // welcome
    // malformed welcome frames are rejected (string id, finite room, clamped cap)
    ws.deliver({ t: 'welcome', id: 42, room: 'x', cap: null, now: 50005 });
    assert.equal(net.id, null);
    assert.equal(net.lastError, 'bad welcome');
    assert.equal(msgs.length, 0);
    ws.deliver({ t: 'welcome', id: 'h7', room: 2, cap: 99, online: 3, total: 22, players: [], now: 50010 });
    assert.equal(net.id, 'h7');
    assert.equal(net.room, 2);
    assert.equal(net.cap, 20, 'cap clamps to HUB_ROOM_CAP');
    assert.equal(net.online, 3);
    assert.equal(net.total, 22);
    assert.equal(net.reconnectAttempts, 0);
    assert.equal(net.clockOffset, 10);
    assert.equal(msgs[msgs.length - 1].t, 'welcome');
    ws.deliver({ t: 'join', player: { id: 'h8' }, online: 4, total: 23, now: 50020 });
    assert.equal(net.online, 4);
    assert.equal(net.total, 23);
    // state throttled to ~12 Hz (80 ms)
    assert.equal(net.sendState({ x: 8010.4, y: 5110.6, mode: 'skis', vehicle: 'skis', down: false }), true);
    assert.deepEqual(ws.sent[ws.sent.length - 1], { t: 'state', x: 8010, y: 5111, mode: 'skis', vehicle: 'skis', down: false });
    fakeNow += 10;
    assert.equal(net.sendState({ x: 9999, y: 9999, mode: 'boots' }), false, 'state inside 80 ms is dropped');
    fakeNow += 80;
    assert.equal(net.sendState({ x: 8200, y: 5200, mode: 'snowmobile', vehicle: null, down: true }), true);
    assert.deepEqual(ws.sent[ws.sent.length - 1], { t: 'state', x: 8200, y: 5200, mode: 'snowmobile', vehicle: null, down: true });
    // look dedupe
    assert.equal(net.sendLook('fleur', { skin: 'fleur' }), true);
    assert.equal(net.sendLook('fleur', { skin: 'fleur' }), false, 'identical look is not resent');
    assert.equal(net.sendLook('maple', { skin: 'maple' }), true);
    // emote cooldown
    assert.equal(net.sendEmote('1'), true);
    assert.equal(net.sendEmote('2'), false);
    fakeNow += 1000;
    assert.equal(net.sendEmote(2), true);
    assert.equal(ws.sent[ws.sent.length - 1].key, '2');
    // server drop → reconnecting + schedules retry; live counts drop to zero
    ws.serverClose();
    assert.equal(net.status, 'reconnecting');
    assert.equal(net.connected, false);
    assert.equal(net.online, 0);
    assert.equal(net.total, 0);
    assert.equal(net.id, null);
    assert.equal(net.room, 2, 'room stays until the next welcome');
    clearTimeout(net.reconnectTimer);
    // close by user is final
    net.close();
    assert.equal(net.status, 'closed');
    assert.equal(net.lastLookJson, '');
    void profile;
  } finally {
    Date.now = realNow;
  }
});

test('HubNet: error full is fatal (no reconnect loop) and attempts reset only on welcome', () => {
  FakeWS.instances = [];
  const statuses = [];
  const infos = [];
  const msgs = [];
  const net = new HubNet({
    url: 'ws://test.local/hub-ws',
    profile: () => ({ name: 'Corbin' }),
    onMessage: (m) => msgs.push(m),
    onStatus: (s, info) => { statuses.push(s); infos.push(info); },
    WebSocketImpl: FakeWS,
  });
  try {
    net.start();
    const ws = FakeWS.instances[0];
    net.reconnectAttempts = 4;
    ws.open();
    assert.equal(net.reconnectAttempts, 4, 'opening the socket does not reset attempts');
    ws.deliver({ t: 'welcome', id: 'h1', room: 1, cap: 20, online: 1, total: 1, players: [], now: 1000 });
    assert.equal(net.reconnectAttempts, 0, 'welcome resets attempts');
    ws.deliver({ t: 'error', code: 'full' });
    assert.equal(net.fatal, true);
    assert.equal(net.status, 'closed');
    assert.equal(net.lastError, 'full');
    assert.equal(net.connected, false);
    assert.equal(ws.readyState, 3, 'socket is closed after a fatal error');
    assert.equal(net.reconnectTimer, null, 'no reconnect is scheduled after a fatal error');
    assert.equal(msgs[msgs.length - 1].t, 'error');
    assert.deepEqual(statuses, ['connecting', 'online', 'closed']);
    assert.equal(infos[infos.length - 1].error, 'full');
  } finally {
    net.close();
  }
});

test('HubNet: transient drops retry six times then go closed; constructor throw is terminal', () => {
  FakeWS.instances = [];
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  const timers = [];
  const statuses = [];
  globalThis.setTimeout = (fn, ms) => { const t = { fn, ms, cleared: false }; timers.push(t); return t; };
  globalThis.clearTimeout = (t) => { if (t && typeof t === 'object') t.cleared = true; };
  let net = null;
  try {
    net = new HubNet({
      url: 'ws://test.local/hub-ws',
      profile: () => ({ name: 'Corbin' }),
      onStatus: (s, info) => statuses.push([s, info]),
      WebSocketImpl: FakeWS,
    });
    net.start();
    const ws1 = FakeWS.instances[0];
    ws1.open();
    ws1.serverClose();
    assert.equal(net.status, 'reconnecting');
    assert.equal(net.reconnectAttempts, 1);
    assert.equal(timers.length, 1);
    assert.equal(timers[0].ms, 800);
    // fire the retry; the socket opens without ever receiving welcome, then drops
    timers[0].fn();
    const ws2 = FakeWS.instances[1];
    ws2.open();
    ws2.serverClose();
    assert.equal(net.reconnectAttempts, 2, 'attempts only reset after welcome');
    assert.equal(timers[1].ms, 1600);
    // keep failing until the retry budget (6) is exhausted
    for (let i = 1; i < 6; i++) {
      timers[i].fn();
      const ws = FakeWS.instances[i + 1];
      assert.ok(ws, 'retry ' + i + ' opens a socket');
      ws.open();
      ws.serverClose();
    }
    assert.equal(FakeWS.instances.length, 7);
    assert.equal(net.reconnectAttempts, 6);
    assert.equal(net.status, 'closed');
    assert.equal(timers.length, 6, 'no seventh retry is scheduled');
    const lastStatus = statuses[statuses.length - 1];
    assert.equal(lastStatus[0], 'closed');
    assert.match(lastStatus[1].error, /could not reach the village server/);

    // constructor throw: report closed immediately, do not schedule retries
    const before = timers.length;
    let throws = 0;
    class ThrowingWS { constructor() { throws++; throw new TypeError('bad url'); } }
    const deadStatuses = [];
    const dead = new HubNet({
      url: 'ws://bad', WebSocketImpl: ThrowingWS,
      onStatus: (s, info) => deadStatuses.push([s, info]),
    });
    dead.start();
    assert.equal(throws, 1);
    assert.equal(dead.status, 'closed');
    assert.equal(timers.length, before, 'no reconnect timer for constructor throw');
    assert.equal(deadStatuses[deadStatuses.length - 1][0], 'closed');
    assert.match(deadStatuses[deadStatuses.length - 1][1].error, /bad url/);
  } finally {
    globalThis.setTimeout = realSetTimeout;
    globalThis.clearTimeout = realClearTimeout;
    if (net) net.close();
  }
});

test('HubNet without a URL or WebSocket goes local/solo silently', () => {
  const statuses = [];
  const net = new HubNet({ url: '', onStatus: (s) => statuses.push(s), WebSocketImpl: FakeWS });
  net.start();
  assert.deepEqual(statuses, ['local']);
  assert.equal(net.connected, false);
  assert.equal(net.sendState({ x: 1, y: 1, mode: 'boots' }), false);
  net.close();
  assert.equal(net.status, 'closed');
});
