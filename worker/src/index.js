// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame)
// Snow Shovel — Cloudflare Worker entry + Durable Object room host.
// Static assets come from env.ASSETS; live rooms run in one RoomDO per room code.
// Google sign-in routes live in worker/src/auth.js (D1 binding DB + env secrets).

import { Room } from '../../js/room.js';
import { sanitizeRoom, MAX_PLAYERS } from '../../js/rules.js';
import { HubCluster, HUB_ROOM_CAP, HUB_MAX_ROOMS, HUB_STALE_MS } from '../../js/hubnet.js';
import { handleAuth } from './auth.js';
import { handleApi } from './packs.js';

const TICK_MS = 100;
const PERSIST_EVERY_MS = 5000;
const WS_OPEN = 1;
const HUB_TICK_MS = 100;
const HUB_MSG_MAX_CHARS = 2048;
const HUB_HELLO_TIMEOUT_MS = 10000;
const HUB_MAX_SOCKETS = HUB_ROOM_CAP * HUB_MAX_ROOMS;

export default {
  async fetch(request, env, ctx) {
    let url;
    try { url = new URL(request.url); } catch { return new Response('bad request', { status: 400 }); }

    if (url.pathname === '/api/health') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('method not allowed', { status: 405 });
      }
      return Response.json({ ok: true, rooms: 'durable-object', hub: 'durable-object' });
    }

    // Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame)
    // In-game Google sign-in: /auth/google, /auth/google/callback, /auth/logout, /api/me.
    // handleAuth returns null for every other path so normal play is untouched.
    const authResponse = await handleAuth(request, url, env);
    if (authResponse) return authResponse;

    // Word-pack marketplace and cloud saves.
    const apiResponse = await handleApi(request, url, env);
    if (apiResponse) return apiResponse;

    if (url.pathname === '/ws') {
      const upgrade = (request.headers.get('Upgrade') || '').toLowerCase();
      if (upgrade !== 'websocket') {
        return new Response('expected websocket upgrade', { status: 426 });
      }
      const code = sanitizeRoom(url.searchParams.get('room'));
      const id = env.ROOMS.idFromName(code);
      const stub = env.ROOMS.get(id);
      const headers = new Headers(request.headers);
      headers.set('x-room-code', code);
      const forwarded = new Request('https://room.internal/ws', { method: 'GET', headers });
      return stub.fetch(forwarded);
    }

    // Free Play hub: one HubDO holds the village cluster and fills rooms of 20,
    // opening overflow rooms as needed. Ephemeral presence — nothing persisted.
    if (url.pathname === '/hub-ws') {
      const upgrade = (request.headers.get('Upgrade') || '').toLowerCase();
      if (upgrade !== 'websocket') {
        return new Response('expected websocket upgrade', { status: 426 });
      }
      if (!env.HUBS) return new Response('hub rooms not configured', { status: 503 });
      const stub = env.HUBS.get(env.HUBS.idFromName('village'));
      return stub.fetch(new Request('https://hub.internal/hub-ws', { method: 'GET', headers: new Headers(request.headers) }));
    }

    return env.ASSETS.fetch(request);
  },
};

export class RoomDO {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.room = null;
    this.sockets = new Map(); // clientId -> WebSocket
    this.clientSeq = 1;
    this.saved = null;
    this.loaded = false;
    this.timer = null;
    this.dirty = false;
    this.lastPersist = 0;
    this.persistTimer = null;

    ctx.blockConcurrencyWhile(async () => {
      try {
        this.saved = (await ctx.storage.get('room')) || null;
      } catch {
        this.saved = null;
      }
      this.loaded = true;
    });
  }

  async _ensureRoom(code) {
    if (this.room) return this.room;
    const snapshot = this.loaded ? this.saved : null;
    const room = new Room({
      guard: true,
      code: code || (snapshot && snapshot.code) || 'MAIN',
      snapshot,
      send: (cid, msg) => this._sendTo(cid, msg),
      onDirty: () => this._markDirty(),
    });
    this.room = room;
    // Restored players can never be reached: drop them and reopen as a fresh
    // lobby (sessionId already bumped) so the next real joiner starts clean.
    if (snapshot && (room.playerCount > 0 || room.status !== 'lobby')) {
      room.resetToLobby();
    }
    return room;
  }

  _sendTo(cid, msg) {
    const ws = this.sockets.get(cid);
    if (!ws) return;
    try {
      if (ws.readyState === WS_OPEN) ws.send(JSON.stringify(msg));
      if (msg && msg.t === 'error' && msg.code === 'full') {
        try { ws.close(1008, 'full'); } catch { /* already closing */ }
      }
    } catch { /* socket died mid-send; close handler cleans up */ }
  }

  _markDirty() {
    this.dirty = true;
    const now = Date.now();
    const elapsed = now - this.lastPersist;
    if (this.lastPersist === 0 || elapsed >= PERSIST_EVERY_MS) {
      this._persistNow();
      return;
    }
    if (!this.persistTimer) {
      const wait = Math.max(1, PERSIST_EVERY_MS - elapsed);
      this.persistTimer = setTimeout(() => {
        this.persistTimer = null;
        if (this.dirty) this._persistNow();
      }, wait);
    }
  }

  _persistNow() {
    if (!this.room || !this.dirty) return;
    this.dirty = false;
    this.lastPersist = Date.now();
    let snapshot;
    try { snapshot = this.room.serialize(); } catch { return; }
    try {
      const p = this.ctx.storage.put('room', snapshot);
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch { /* storage hiccup: next dirty flush retries */ }
  }

  _tick() {
    if (!this.room) return;
    try { this.room.tick(Date.now()); } catch { /* engine guards itself */ }
    if (this.sockets.size === 0) this._stopTimer();
  }

  _startTimer() {
    if (this.timer) return;
    this.timer = setInterval(() => this._tick(), TICK_MS);
  }

  _stopTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  _cleanup(cid) {
    if (!this.sockets.has(cid)) return;
    this.sockets.delete(cid);
    try { if (this.room) this.room.removeClient(cid); } catch { /* ignore */ }
    if (this.sockets.size === 0) {
      this._stopTimer();
      this._persistNow();
    }
  }

  async fetch(request) {
    if (!this.room) {
      const code = request.headers.get('x-room-code') || 'MAIN';
      await this._ensureRoom(sanitizeRoom(code));
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    if (this.sockets.size >= MAX_PLAYERS) {
      try {
        server.accept();
        server.close(1013, 'room full');
      } catch { /* ignore */ }
      return new Response(null, { status: 101, webSocket: client });
    }

    server.accept();
    const cid = 'c' + (this.clientSeq++);
    this.sockets.set(cid, server);
    this.room.addClient(cid);
    this._startTimer();

    server.addEventListener('message', (ev) => {
      if (!ev || typeof ev.data !== 'string') return;
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return;
      try { this.room.receive(cid, msg); } catch { /* ignore */ }
    });
    const drop = () => this._cleanup(cid);
    server.addEventListener('close', drop);
    server.addEventListener('error', drop);

    return new Response(null, { status: 101, webSocket: client });
  }
}

// Free Play village hub: accepts sockets, waits for each client's `hello`,
// relays presence through HubCluster (rooms of 20 + overflow rooms) and
// flushes batched `moves` at 10 Hz while anyone is connected.
export class HubDO {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.cluster = new HubCluster({ cap: HUB_ROOM_CAP, maxRooms: HUB_MAX_ROOMS });
    this.sockets = new Map(); // cid -> WebSocket
    this.helloTimers = new Map(); // cid -> timeout until hello arrives
    this.lastSeen = new Map(); // cid -> last inbound message ms
    this.seq = 1;
    this.timer = null;
    this.maxSockets = HUB_MAX_SOCKETS;
    this.now = () => Date.now();
  }

  _clearHelloTimer(cid) {
    const timer = this.helloTimers.get(cid);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.helloTimers.delete(cid);
    }
  }

  _expireHello(cid) {
    this.helloTimers.delete(cid);
    if (this.cluster.hasClient(cid)) return;
    const ws = this.sockets.get(cid);
    try { if (ws) ws.close(1008, 'hello timeout'); } catch { /* ignore */ }
    this._drop(cid);
  }

  _deliver(deliveries) {
    for (const d of deliveries || []) {
      const ws = this.sockets.get(d.cid);
      if (!ws) continue;
      let failed = false;
      try {
        if (ws.readyState === WS_OPEN) ws.send(JSON.stringify(d.msg));
        else failed = true;
      } catch { failed = true; }
      if (d.msg && d.msg.t === 'error') {
        try { ws.close(1008, d.msg.code || 'hub'); } catch { /* already closing */ }
        this._drop(d.cid);
        continue;
      }
      if (failed) {
        // Dead socket: close and remove the player now so peers see `leave`
        // and the room slot is freed even if no close event ever fires.
        try { ws.close(1011, 'send failed'); } catch { /* ignore */ }
        this._drop(d.cid);
      }
    }
  }

  _tick() {
    try {
      this._deliver(this.cluster.tick());
    } catch { /* relay guards itself */ }
    const now = this.now();
    for (const cid of Array.from(this.sockets.keys())) {
      const seen = this.lastSeen.get(cid);
      if (seen !== undefined && now - seen > HUB_STALE_MS) {
        const ws = this.sockets.get(cid);
        try { if (ws) ws.close(1001, 'idle timeout'); } catch { /* ignore */ }
        this._drop(cid);
      }
    }
    if (this.sockets.size === 0) this._stopTimer();
  }

  _startTimer() {
    if (this.timer) return;
    this.timer = setInterval(() => this._tick(), HUB_TICK_MS);
  }

  _stopTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  _drop(cid) {
    this._clearHelloTimer(cid);
    this.lastSeen.delete(cid);
    if (!this.sockets.has(cid)) return;
    this.sockets.delete(cid);
    this._deliver(this.cluster.removeClient(cid));
    if (this.sockets.size === 0) this._stopTimer();
  }

  async fetch() {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    if (this.sockets.size >= this.maxSockets) {
      try {
        server.accept();
        server.close(1013, 'hub full');
      } catch { /* ignore */ }
      return new Response(null, { status: 101, webSocket: client });
    }
    server.accept();
    const cid = 'c' + (this.seq++);
    const now = this.now();
    this.sockets.set(cid, server);
    this.lastSeen.set(cid, now);
    // Half-open sockets that never say hello must not hold open slots forever.
    const helloTimer = setTimeout(() => this._expireHello(cid), HUB_HELLO_TIMEOUT_MS);
    if (helloTimer && typeof helloTimer.unref === 'function') helloTimer.unref();
    this.helloTimers.set(cid, helloTimer);

    server.addEventListener('message', (ev) => {
      if (!ev || typeof ev.data !== 'string' || ev.data.length > HUB_MSG_MAX_CHARS) return;
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return;
      this.lastSeen.set(cid, this.now());
      try {
        if (msg.t === 'hello') {
          if (this.cluster.hasClient(cid)) return;
          const res = this.cluster.addClient(cid, msg);
          this._clearHelloTimer(cid);
          if (!res.ok) {
            this._deliver([{ cid, msg: { t: 'error', code: res.error || 'full' } }]);
            return;
          }
          this._deliver(res.deliveries);
          this._startTimer();
          return;
        }
        this._deliver(this.cluster.receive(cid, msg));
      } catch { /* ignore malformed message side effects */ }
    });
    const drop = () => this._drop(cid);
    server.addEventListener('close', drop);
    server.addEventListener('error', drop);

    return new Response(null, { status: 101, webSocket: client });
  }
}
