// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Tests for the Cloudflare Worker entry (worker/src/index.js): health route,
// /hub-ws routing and the HubDO Durable Object wired to HubCluster.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { HubDO, RoomDO } from '../worker/src/index.js';
import { EMOTES } from '../js/cosmetics.js';

test('worker exports RoomDO + HubDO and health reports both routers', async () => {
  assert.equal(typeof RoomDO, 'function');
  assert.equal(typeof HubDO, 'function');
  const res = await worker.fetch(new Request('https://game.example/api/health'), {}, {});
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, rooms: 'durable-object', hub: 'durable-object' });
  const bad = await worker.fetch(new Request('https://game.example/api/health', { method: 'POST' }), {}, {});
  assert.equal(bad.status, 405);
});

test('/hub-ws requires a websocket upgrade and a HUBS binding, and forwards to the village DO', async () => {
  const plain = await worker.fetch(new Request('https://game.example/hub-ws'), {}, {});
  assert.equal(plain.status, 426);

  const upgradeHeaders = { Upgrade: 'websocket', Connection: 'Upgrade', 'Sec-WebSocket-Key': 'abc' };
  const unconfigured = await worker.fetch(new Request('https://game.example/hub-ws', { headers: upgradeHeaders }), {}, {});
  assert.equal(unconfigured.status, 503);

  const calls = [];
  const env = {
    HUBS: {
      idFromName(name) { calls.push(['idFromName', name]); return 'id:' + name; },
      get(id) {
        calls.push(['get', id]);
        return { fetch(req) { calls.push(['fetch', new URL(req.url).pathname, req.headers.get('Upgrade')]); return Promise.resolve(new Response('stub-ok')); } };
      },
    },
  };
  const res = await worker.fetch(new Request('https://game.example/hub-ws', { headers: upgradeHeaders }), env, {});
  assert.equal(await res.text(), 'stub-ok');
  assert.deepEqual(calls, [
    ['idFromName', 'village'],
    ['get', 'id:village'],
    ['fetch', '/hub-ws', 'websocket'],
  ]);

  // LEFT /ws still routes through ROOMS per room code
  const roomCalls = [];
  const env2 = {
    ROOMS: {
      idFromName(code) { roomCalls.push(['idFromName', code]); return 'r:' + code; },
      get(id) { roomCalls.push(['get', id]); return { fetch(req) { roomCalls.push(['fetch', req.headers.get('x-room-code')]); return Promise.resolve(new Response('room-ok')); } }; },
    },
  };
  const roomRes = await worker.fetch(new Request('https://game.example/ws?room=abc-1', { headers: upgradeHeaders }), env2, {});
  assert.equal(await roomRes.text(), 'room-ok');
  assert.deepEqual(roomCalls, [['idFromName', 'ABC-1'], ['get', 'r:ABC-1'], ['fetch', 'ABC-1']]);
});

// ── HubDO end-to-end with a minimal in-memory socket pair ────────────────────

class FakeSocket {
  constructor() { this.readyState = 1; this.accepted = false; this.sent = []; this.listeners = {}; this.closed = null; }
  accept() { this.accepted = true; }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  emit(type, ev) { for (const fn of this.listeners[type] || []) fn(ev); }
  send(data) {
    const msg = JSON.parse(data);
    // the server half writes to the client half's inbox
    if (this._sink) this._sink.push(msg); else this.sent.push(msg);
  }
  close(code, reason) { this.readyState = 3; this.closed = { code, reason }; }
}

test('HubDO accepts sockets, relays hello/state/emote/leave via HubCluster and stops its timer when empty', async () => {
  const RealResponse = globalThis.Response;
  const RealWebSocketPair = globalThis.WebSocketPair;
  const pairs = [];
  globalThis.WebSocketPair = class {
    constructor() {
      const client = new FakeSocket();
      const server = new FakeSocket();
      server._sink = client.sent;
      const pair = [client, server];
      pairs.push({ client, server });
      return pair;
    }
  };
  globalThis.Response = class {
    constructor(body, init) { this.body = body; this.status = init && init.status; this.webSocket = init && init.webSocket; }
  };
  let hub = null;
  try {
    hub = new HubDO({}, {});
    assert.equal(hub.timer, null);

    // socket A opens (no hello yet → cluster has no player)
    const resA = await hub.fetch(new Request('https://hub.internal/hub-ws'));
    assert.equal(resA.status, 101);
    const sockA = pairs[0].server;
    assert.equal(resA.webSocket, pairs[0].client);
    assert.equal(sockA.accepted, true);
    assert.equal(hub.sockets.size, 1);

    // hello A → welcome + timer starts
    sockA.emit('message', { data: JSON.stringify({ t: 'hello', name: 'Alice', color: '#ff6b6b', skin: 'fleur', look: { skin: 'fleur', topper: 'beaver' }, x: 8000, y: 5120, mode: 'boots', vehicle: null }) });
    assert.equal(pairs[0].client.sent.length, 1);
    const welcomeA = pairs[0].client.sent[0];
    assert.equal(welcomeA.t, 'welcome');
    assert.equal(welcomeA.id, 'h1');
    assert.equal(welcomeA.room, 1);
    assert.equal(welcomeA.online, 1);
    assert.deepEqual(welcomeA.players, []);
    assert.ok(hub.timer, 'tick timer starts once a player says hello');

    // duplicate hello ignored; bad JSON / huge message ignored quietly
    sockA.emit('message', { data: JSON.stringify({ t: 'hello', name: 'Dup' }) });
    sockA.emit('message', { data: '{oops' });
    sockA.emit('message', { data: JSON.stringify({ t: 'state', x: 1, y: 2, pad: 'x'.repeat(4000) }) });
    assert.equal(pairs[0].client.sent.length, 1);

    // socket B joins the same room → A gets join, B gets welcome listing A
    const resB = await hub.fetch(new Request('https://hub.internal/hub-ws'));
    const sockB = pairs[1].server;
    assert.equal(resB.status, 101);
    sockB.emit('message', { data: JSON.stringify({ t: 'hello', name: 'Bob', skin: 'classic', x: 8100, y: 5100, mode: 'sled', vehicle: 'racer_sled' }) });
    const welcomeB = pairs[1].client.sent[0];
    assert.equal(welcomeB.t, 'welcome');
    assert.equal(welcomeB.id, 'h2');
    assert.equal(welcomeB.online, 2);
    assert.equal(welcomeB.players.length, 1);
    assert.equal(welcomeB.players[0].name, 'Alice');
    const joinForA = pairs[0].client.sent.find((m) => m.t === 'join');
    assert.ok(joinForA);
    assert.equal(joinForA.player.name, 'Bob');
    assert.equal(joinForA.player.mode, 'sled');
    assert.equal(joinForA.player.vehicle, 'racer_sled');
    assert.equal(joinForA.online, 2);

    // state from A → batched moves after a HubDO tick
    sockA.emit('message', { data: JSON.stringify({ t: 'state', x: 8234, y: 5123, mode: 'skis', vehicle: null, down: true }) });
    hub._tick();
    const movesA = pairs[0].client.sent.filter((m) => m.t === 'moves').pop();
    const movesB = pairs[1].client.sent.filter((m) => m.t === 'moves').pop();
    assert.ok(movesA && movesB);
    assert.deepEqual(movesA, movesB);
    assert.deepEqual(movesA.players, [{ id: 'h1', x: 8234, y: 5123, mode: 'skis', vehicle: 'skis', down: true }]);

    // look + emote broadcast to both sockets
    sockB.emit('message', { data: JSON.stringify({ t: 'look', skin: 'tempete', look: { skin: 'tempete', topper: 'northern_throne' } }) });
    const lookForA = pairs[0].client.sent.find((m) => m.t === 'look');
    assert.equal(lookForA.id, 'h2');
    assert.equal(lookForA.skin, 'tempete');
    assert.equal(lookForA.look.topper, 'northern_throne');
    sockB.emit('message', { data: JSON.stringify({ t: 'emote', key: '2' }) });
    const emoteForA = pairs[0].client.sent.find((m) => m.t === 'emote');
    const emoteForB = pairs[1].client.sent.find((m) => m.t === 'emote');
    assert.equal(emoteForA.id, 'h2');
    assert.equal(emoteForA.text, EMOTES.find((e) => e.key === '2').text);
    assert.deepEqual(emoteForA, emoteForB);

    // ping → pong direct
    sockA.emit('message', { data: JSON.stringify({ t: 'ping', ts: 99 }) });
    const pong = pairs[0].client.sent.find((m) => m.t === 'pong');
    assert.equal(pong.ts, 99);
    assert.equal(typeof pong.now, 'number');

    // closing B tells A, closing A empties the DO and stops the timer
    sockB.emit('close', {});
    const leave = pairs[0].client.sent.find((m) => m.t === 'leave');
    assert.equal(leave.id, 'h2');
    assert.equal(leave.online, 1);
    assert.ok(hub.timer, 'timer stays while A is connected');
    sockA.emit('close', {});
    assert.equal(hub.sockets.size, 0);
    assert.equal(hub.timer, null, 'timer clears when the last socket leaves');

    // a fresh connection after idle reopens a fresh cluster room
    const resC = await hub.fetch(new Request('https://hub.internal/hub-ws'));
    assert.equal(resC.status, 101);
    pairs[2].server.emit('message', { data: JSON.stringify({ t: 'hello', name: 'C' }) });
    assert.equal(pairs[2].client.sent[0].t, 'welcome');
    pairs[2].server.emit('close', {});
    assert.equal(hub.timer, null);
  } finally {
    if (hub) { try { hub._stopTimer(); } catch (_) {} }
    globalThis.Response = RealResponse;
    if (RealWebSocketPair === undefined) delete globalThis.WebSocketPair;
    else globalThis.WebSocketPair = RealWebSocketPair;
  }
});

test('HubDO drops failed sends, expires silent sockets, reaps stale sockets and rejects overflow', async () => {
  const RealResponse = globalThis.Response;
  const RealWebSocketPair = globalThis.WebSocketPair;
  const pairs = [];
  globalThis.WebSocketPair = class {
    constructor() {
      const client = new FakeSocket();
      const server = new FakeSocket();
      server._sink = client.sent;
      const pair = [client, server];
      pairs.push({ client, server });
      return pair;
    }
  };
  globalThis.Response = class {
    constructor(body, init) { this.body = body; this.status = init && init.status; this.webSocket = init && init.webSocket; }
  };
  let hub = null;
  let fakeNow = 100000;
  try {
    hub = new HubDO({}, {});
    hub.now = () => fakeNow;

    // silent socket that never sends hello is cleaned up by the hello timeout
    await hub.fetch(new Request('https://hub.internal/hub-ws')); // c1
    const silent = pairs[0].server;
    assert.equal(hub.helloTimers.size, 1);
    hub._expireHello('c1');
    assert.equal(silent.readyState, 3);
    assert.equal(silent.closed.code, 1008);
    assert.equal(hub.sockets.size, 0);
    assert.equal(hub.helloTimers.size, 0);
    assert.equal(hub.timer, null);

    // two players join; a throwing send drops the dead socket and notifies the peer
    await hub.fetch(new Request('https://hub.internal/hub-ws')); // c2
    await hub.fetch(new Request('https://hub.internal/hub-ws')); // c3
    const sockA = pairs[1].server, sockB = pairs[2].server;
    sockA.emit('message', { data: JSON.stringify({ t: 'hello', name: 'Alice' }) });
    sockB.emit('message', { data: JSON.stringify({ t: 'hello', name: 'Bob' }) });
    assert.equal(hub.cluster.stats().online, 2);
    assert.equal(hub.helloTimers.size, 0, 'hello clears pending timers');
    const inboxB = pairs[2].client.sent;
    sockA.send = () => { throw new Error('broken pipe'); };
    sockB.emit('message', { data: JSON.stringify({ t: 'state', x: 120, y: 240, mode: 'boots' }) });
    hub._tick();
    assert.equal(hub.cluster.stats().online, 1, 'dead socket removed from the cluster');
    assert.equal(hub.sockets.size, 1);
    assert.ok(inboxB.some((m) => m.t === 'leave' && m.id === 'h1'), 'peer is told about the dropped player');
    assert.ok(inboxB.some((m) => m.t === 'moves'), 'peer still receives moves');

    // stale socket (no inbound traffic for > HUB_STALE_MS) is closed and dropped by tick
    fakeNow += 46000;
    hub._tick();
    assert.equal(sockB.readyState, 3);
    assert.equal(sockB.closed.code, 1001);
    assert.equal(hub.sockets.size, 0);
    assert.equal(hub.cluster.stats().online, 0);
    assert.equal(hub.timer, null);

    // cluster full → error frame + close + socket dropped immediately
    hub.cluster.cap = 1;
    hub.cluster.maxRooms = 1;
    await hub.fetch(new Request('https://hub.internal/hub-ws')); // c4
    await hub.fetch(new Request('https://hub.internal/hub-ws')); // c5
    const s1 = pairs[3].server, s2 = pairs[4].server;
    s1.emit('message', { data: JSON.stringify({ t: 'hello', name: 'First' }) });
    s2.emit('message', { data: JSON.stringify({ t: 'hello', name: 'Second' }) });
    const errMsg = pairs[4].client.sent.find((m) => m.t === 'error');
    assert.equal(errMsg.code, 'full');
    assert.equal(s2.readyState, 3);
    assert.equal(s2.closed.code, 1008);
    assert.equal(hub.sockets.size, 1, 'rejected socket removed right away');
    assert.equal(hub.cluster.stats().online, 1);
    s1.emit('close', {});
    assert.equal(hub.sockets.size, 0);
    assert.equal(hub.timer, null);
  } finally {
    if (hub) {
      try {
        hub._stopTimer();
        for (const t of hub.helloTimers.values()) clearTimeout(t);
      } catch (_) {}
    }
    globalThis.Response = RealResponse;
    if (RealWebSocketPair === undefined) delete globalThis.WebSocketPair;
    else globalThis.WebSocketPair = RealWebSocketPair;
  }
});
