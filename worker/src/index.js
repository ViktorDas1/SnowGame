// Snow Shovel — Cloudflare Worker entry + Durable Object room host.
// Static assets come from env.ASSETS; live rooms run in one RoomDO per room code.

import { Room } from '../../js/room.js';
import { sanitizeRoom, MAX_PLAYERS } from '../../js/rules.js';

const TICK_MS = 100;
const PERSIST_EVERY_MS = 5000;
const WS_OPEN = 1;

export default {
  async fetch(request, env, ctx) {
    let url;
    try { url = new URL(request.url); } catch { return new Response('bad request', { status: 400 }); }

    if (url.pathname === '/api/health') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('method not allowed', { status: 405 });
      }
      return Response.json({ ok: true, rooms: 'durable-object' });
    }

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
