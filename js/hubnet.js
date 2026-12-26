// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Snowgame — Free Play hub networking.
// Pure room/cluster logic shared by the Cloudflare Durable Object (HubDO) and
// node tests, plus a small browser WebSocket client (HubNet) used by index.html.
// No DOM, no storage; importing this module in a Worker is safe.
//
// Hub protocol (JSON over WebSocket at /hub-ws):
//   client -> server: hello {name,color,skin,look,x,y,mode,vehicle,down}
//                     state {x,y,mode,vehicle,down}   (about 10 Hz)
//                     look  {skin,look}               (wardrobe/skin change)
//                     emote {key}                     (1..8, at most one per second)
//                     ping  {ts}
//   server -> client: welcome {id,room,cap,online,players,now}
//                     join {player,online,now} / leave {id,online,now}
//                     moves {players:[{id,x,y,mode,vehicle,down}],now}  (10 Hz batches)
//                     look {id,skin,look,now} / emote {id,key,text,now}
//                     pong {ts,now} / error {code}

import { clamp, sanitizeName, PLAYER_COLORS } from './rules.js';
import { HUB_W, HUB_H, VEHICLES } from './village.js';
import { EMOTES } from './cosmetics.js';

export const HUB_ROOM_CAP = 20;        // players per shared village room
export const HUB_MAX_ROOMS = 32;       // overflow rooms per cluster (640 online)
export const HUB_EMOTE_COOLDOWN_MS = 1000;
export const HUB_STATE_BURST_MS = 25;  // server-side flood guard
export const HUB_LOOK_COOLDOWN_MS = 100; // look updates are wardrobe changes, not movement
export const HUB_PING_COOLDOWN_MS = 1000;
export const HUB_HEARTBEAT_MS = 15000; // client heartbeat ping interval
export const HUB_STALE_MS = 45000;     // client drops a silent socket after this long
export const HUB_LOOK_KEYS = ['skin', 'trail', 'topper', 'bladeGlow', 'lanternGlow', 'nameColor', 'title'];

const LOOK_VALUE_RE = /^[a-z0-9_]{1,24}$/;
const fin = (v, fallback = 0) => { const n = Number(v); return Number.isFinite(n) ? n : fallback; };
// Only real finite JSON numbers count as coordinates — null/[]/'' strings must
// not silently snap a player to (0,0) or the map centre.
function validCoord(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function sanitizeHubName(name) {
  const clean = sanitizeName(typeof name === 'string' ? name : '');
  return clean || 'Shoveler';
}

export function sanitizeHubColor(color, index = 0) {
  return PLAYER_COLORS.includes(color) ? color : PLAYER_COLORS[Math.abs(index) % PLAYER_COLORS.length];
}

export function sanitizeHubLook(raw, skinFallback) {
  const look = { skin: null, trail: null, topper: null, bladeGlow: null, lanternGlow: null, nameColor: null, title: null };
  if (raw && typeof raw === 'object') {
    for (const key of HUB_LOOK_KEYS) {
      const value = raw[key];
      if (typeof value === 'string' && LOOK_VALUE_RE.test(value)) look[key] = value;
    }
  }
  if (!look.skin && typeof skinFallback === 'string' && LOOK_VALUE_RE.test(skinFallback)) look.skin = skinFallback;
  return look;
}

export function sanitizeHubTravel(mode, vehicle) {
  if (mode === 'snowmobile') return { mode: 'snowmobile', vehicle: 'old_snowmobile' };
  if (mode === 'sled') {
    const id = VEHICLES.sleds.some((s) => s.id === vehicle) ? vehicle : null;
    return id ? { mode: 'sled', vehicle: id } : { mode: 'boots', vehicle: null };
  }
  if (mode === 'skis') return { mode: 'skis', vehicle: 'skis' };
  return { mode: 'boots', vehicle: null };
}

function sanitizeCoord(value, max) {
  const n = validCoord(value);
  return n === null ? max / 2 : clamp(n, 0, max);
}

function publicPlayer(p) {
  return {
    id: p.id, name: p.name, color: p.color, skin: p.skin, look: { ...p.look },
    x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10,
    mode: p.mode, vehicle: p.vehicle, down: !!p.down,
  };
}

// Server-side state for one village cluster: fills room 1 to `cap` (20), then
// opens overflow rooms. Never persisted — a village is ephemeral presence.
export class HubCluster {
  constructor({ cap = HUB_ROOM_CAP, maxRooms = HUB_MAX_ROOMS, now = () => Date.now() } = {}) {
    this.cap = Math.max(1, cap | 0);
    this.maxRooms = Math.max(1, maxRooms | 0);
    this.now = now;
    this.rooms = new Map();   // room number -> { number, clients: Map(cid -> client) }
    this.clients = new Map(); // cid -> client
    this.seq = 1;
    this.roomSeq = 0;
  }

  hasClient(cid) { return this.clients.has(cid); }
  client(cid) { return this.clients.get(cid) || null; }
  stats() { return { rooms: this.rooms.size, online: this.clients.size, cap: this.cap }; }

  _openRoom() {
    for (const room of this.rooms.values()) if (room.clients.size < this.cap) return room;
    if (this.rooms.size >= this.maxRooms) return null;
    const number = ++this.roomSeq;
    const room = { number, clients: new Map() };
    this.rooms.set(number, room);
    return room;
  }

  addClient(cid, hello) {
    if (!cid || this.clients.has(cid)) return { ok: false, error: 'duplicate' };
    const room = this._openRoom();
    if (!room) return { ok: false, error: 'full' };
    const now = this.now();
    const h = hello && typeof hello === 'object' ? hello : {};
    const look = sanitizeHubLook(h.look, h.skin);
    const travel = sanitizeHubTravel(h.mode, h.vehicle);
    const index = this.seq++;
    const player = {
      id: 'h' + index,
      name: sanitizeHubName(h.name),
      color: sanitizeHubColor(h.color, index),
      skin: look.skin || 'classic',
      look,
      x: sanitizeCoord(h.x, HUB_W),
      y: sanitizeCoord(h.y, HUB_H),
      mode: travel.mode,
      vehicle: travel.vehicle,
      down: !!h.down,
    };
    const client = {
      cid, id: player.id, room: room.number, player, joinedAt: now,
      lastStateAt: -Infinity, lastEmoteAt: -Infinity, lastLookAt: -Infinity, lastPingAt: -Infinity,
      lastLookJson: '', dirty: false,
    };
    room.clients.set(cid, client);
    this.clients.set(cid, client);

    const deliveries = [];
    const others = [];
    for (const other of room.clients.values()) if (other !== client) others.push(publicPlayer(other.player));
    const total = this.clients.size;
    deliveries.push({
      cid,
      msg: { t: 'welcome', id: player.id, room: room.number, cap: this.cap, online: room.clients.size, total, players: others, now },
    });
    for (const other of room.clients.values()) {
      if (other === client) continue;
      deliveries.push({ cid: other.cid, msg: { t: 'join', player: publicPlayer(player), online: room.clients.size, total, now } });
    }
    return { ok: true, id: player.id, room: room.number, deliveries };
  }

  removeClient(cid) {
    const client = this.clients.get(cid);
    if (!client) return [];
    this.clients.delete(cid);
    const room = this.rooms.get(client.room);
    const deliveries = [];
    if (room) {
      room.clients.delete(cid);
      const now = this.now();
      const total = this.clients.size;
      for (const other of room.clients.values()) {
        deliveries.push({ cid: other.cid, msg: { t: 'leave', id: client.id, online: room.clients.size, total, now } });
      }
      if (room.clients.size === 0) this.rooms.delete(room.number);
    }
    return deliveries;
  }

  _broadcastRoom(room, msg, exceptId = null) {
    const out = [];
    for (const c of room.clients.values()) if (!exceptId || c.id !== exceptId) out.push({ cid: c.cid, msg });
    return out;
  }

  receive(cid, msg) {
    const client = this.clients.get(cid);
    if (!client || !msg || typeof msg !== 'object') return [];
    const room = this.rooms.get(client.room);
    if (!room) return [];
    const now = this.now();
    const p = client.player;
    switch (msg.t) {
      case 'ping': {
        if (now - client.lastPingAt < HUB_PING_COOLDOWN_MS) return [];
        client.lastPingAt = now;
        return [{ cid, msg: { t: 'pong', ts: fin(msg.ts, 0), now } }];
      }
      case 'state': {
        if (now - client.lastStateAt < HUB_STATE_BURST_MS) return [];
        client.lastStateAt = now;
        // Non-finite axes keep the player's last known position instead of
        // teleporting them to the map centre.
        const rawX = validCoord(msg.x), rawY = validCoord(msg.y);
        const nx = rawX === null ? p.x : clamp(rawX, 0, HUB_W);
        const ny = rawY === null ? p.y : clamp(rawY, 0, HUB_H);
        const travel = sanitizeHubTravel(msg.mode, msg.vehicle);
        let changed = false;
        if (Math.abs(nx - p.x) > 0.25 || Math.abs(ny - p.y) > 0.25) { p.x = nx; p.y = ny; changed = true; }
        if (travel.mode !== p.mode || travel.vehicle !== p.vehicle) { p.mode = travel.mode; p.vehicle = travel.vehicle; changed = true; }
        const down = !!msg.down;
        if (down !== p.down) { p.down = down; changed = true; }
        if (changed) client.dirty = true;
        return [];
      }
      case 'look': {
        if (now - client.lastLookAt < HUB_LOOK_COOLDOWN_MS) return [];
        const look = sanitizeHubLook(msg.look || msg, msg.skin);
        const nextSkin = look.skin || p.skin;
        const lookJson = JSON.stringify({ skin: nextSkin, look });
        if (lookJson === client.lastLookJson) return [];
        client.lastLookAt = now;
        client.lastLookJson = lookJson;
        p.look = look;
        p.skin = nextSkin;
        const out = [{ cid, msg: { t: 'look', id: p.id, skin: p.skin, look: { ...look }, now } }];
        return out.concat(this._broadcastRoom(room, { t: 'look', id: p.id, skin: p.skin, look: { ...look }, now }, p.id));
      }
      case 'emote': {
        const key = typeof msg.key === 'number' ? String(msg.key) : String(msg.key || '');
        const emote = EMOTES.find((e) => e.key === key);
        if (!emote) return [];
        if (now - client.lastEmoteAt < HUB_EMOTE_COOLDOWN_MS) return [];
        client.lastEmoteAt = now;
        return this._broadcastRoom(room, { t: 'emote', id: p.id, key: emote.key, text: emote.text, now });
      }
      default:
        return [];
    }
  }

  // Called about 10 Hz by HubDO: one `moves` broadcast per room with dirty players.
  tick() {
    const out = [];
    const now = this.now();
    for (const room of this.rooms.values()) {
      const moved = [];
      for (const c of room.clients.values()) {
        if (!c.dirty) continue;
        c.dirty = false;
        moved.push({
          id: c.player.id,
          x: Math.round(c.player.x * 10) / 10,
          y: Math.round(c.player.y * 10) / 10,
          mode: c.player.mode,
          vehicle: c.player.vehicle,
          down: c.player.down,
        });
      }
      if (!moved.length) continue;
      const msg = { t: 'moves', players: moved, now };
      for (const c of room.clients.values()) out.push({ cid: c.cid, msg });
    }
    return out;
  }
}

// Where the browser should open the village WebSocket. Mirrors js/net.js:
// solo flag / github pages static hosting -> '' (local-first solo hub);
// ?hubserver= or ?server= overrides; otherwise same host + /hub-ws.
export function resolveHubUrl(loc = (typeof location !== 'undefined' ? location : null)) {
  if (!loc) return '';
  let qs;
  try { qs = new URLSearchParams(loc.search || ''); } catch (_) { qs = new URLSearchParams(''); }
  if (qs.get('solo') === '1' || globalThis.__snowOffline || globalThis.__snowAlone) return '';
  const override = qs.get('hubserver') || qs.get('server');
  if (override) {
    try {
      const u = new URL(override, loc.href || undefined);
      if (u.protocol === 'ws:' || u.protocol === 'wss:') {
        if (/\/ws$/.test(u.pathname)) u.pathname = u.pathname.replace(/\/ws$/, '/hub-ws');
        return u.toString();
      }
      return '';
    } catch (_) {
      return '';
    }
  }
  const host = loc.host || loc.hostname || '';
  const hostname = String(loc.hostname || '').toLowerCase();
  if (loc.protocol === 'http:' || loc.protocol === 'https:') {
    if (hostname === 'github.io' || hostname.endsWith('.github.io') || hostname.endsWith('.githubusercontent.com')) return '';
    return (loc.protocol === 'https:' ? 'wss://' : 'ws://') + host + '/hub-ws';
  }
  return '';
}

// Browser WebSocket client for the Free Play hub (auto-reconnects, ~10 Hz state).
export class HubNet {
  constructor({ url = '', profile = () => ({}), onMessage, onStatus, WebSocketImpl } = {}) {
    this.url = url;
    this.profile = typeof profile === 'function' ? profile : () => ({ ...(profile || {}) });
    this.onMessage = onMessage || (() => {});
    this.onStatus = onStatus || (() => {});
    this.WebSocketImpl = WebSocketImpl || (typeof WebSocket !== 'undefined' ? WebSocket : null);
    this.ws = null;
    this.status = 'idle';
    this.closedByUser = false;
    this.fatal = false;
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.heartbeatTimer = null;
    this.lastRecvAt = 0;
    this.id = null;
    this.room = null;
    this.cap = HUB_ROOM_CAP;
    this.online = 0;
    this.total = 0;
    this.clockOffset = 0;
    this.lastError = '';
    this.lastStateSentAt = 0;
    this.lastLookJson = '';
    this.lastEmoteAt = 0;
  }

  get connected() { return !!this.ws && this.ws.readyState === 1; }

  start() {
    this.closedByUser = false;
    this.fatal = false;
    this.reconnectAttempts = 0;
    this.lastError = '';
    if (!this.url || !this.WebSocketImpl) { this._setStatus('local'); return; }
    this._setStatus('connecting');
    this._connect();
  }

  _setStatus(status, info) {
    this.status = status;
    this.onStatus(status, info || {});
  }

  _connect() {
    let ws;
    try {
      ws = new this.WebSocketImpl(this.url);
    } catch (e) {
      // A constructor throw means the URL/scheme is unusable — retrying the
      // same URL only burns attempts, so report closed and fall back to solo.
      this.lastError = String(e);
      this._setStatus('closed', { error: this.lastError });
      return;
    }
    this.fatal = false;
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.lastStateSentAt = 0;
      this.lastLookJson = '';
      this.lastEmoteAt = 0;
      this.lastError = '';
      this.lastRecvAt = Date.now();
      this._setStatus('online');
      this._sendRaw(Object.assign({ t: 'hello' }, this.profile()));
      this._startHeartbeat(ws);
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let msg;
      try { msg = JSON.parse(ev.data); } catch (_) { return; }
      if (!msg || typeof msg !== 'object') return;
      this.lastRecvAt = Date.now();
      if (typeof msg.now === 'number' && Number.isFinite(msg.now)) this.clockOffset = msg.now - Date.now();
      if (msg.t === 'welcome') {
        if (typeof msg.id !== 'string' || !msg.id ||
            typeof msg.room !== 'number' || !Number.isFinite(msg.room)) {
          this.lastError = 'bad welcome';
          return;
        }
        this.id = msg.id;
        this.room = msg.room;
        this.cap = clamp(fin(msg.cap, HUB_ROOM_CAP), 1, HUB_ROOM_CAP);
        this.online = Math.max(0, Math.trunc(fin(msg.online, 1)));
        this.total = Math.max(this.online, Math.trunc(fin(msg.total, this.online)));
        // Attempts reset only once the server actually accepted us.
        this.reconnectAttempts = 0;
        this.fatal = false;
      } else if (msg.t === 'join' || msg.t === 'leave') {
        if (typeof msg.online === 'number' && Number.isFinite(msg.online)) this.online = Math.max(0, Math.trunc(msg.online));
        if (typeof msg.total === 'number' && Number.isFinite(msg.total)) this.total = Math.max(this.online, Math.trunc(msg.total));
      } else if (msg.t === 'error') {
        this.lastError = String(msg.code || 'error');
        // Rejection (`full`, etc.) is terminal for this URL: stop reconnecting
        // so rejected clients fall back to the solo HUD instead of hammering.
        this.fatal = true;
        this.onMessage(msg);
        if (this.ws === ws) {
          try { ws.close(); } catch (_) {}
        }
        return;
      }
      this.onMessage(msg);
    };
    ws.onerror = () => {};
    ws.onclose = (ev) => {
      if (this.ws !== ws) return;
      this._stopHeartbeat();
      this.ws = null;
      this.id = null;
      this.online = 0;
      this.total = 0;
      if (this.closedByUser) { this._setStatus('closed'); return; }
      if (this.fatal) {
        this._setStatus('closed', { error: this.lastError || 'error' });
        return;
      }
      this._setStatus('reconnecting', { code: ev && ev.code });
      this._scheduleReconnect();
    };
  }

  _startHeartbeat(ws) {
    this._stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.ws !== ws || ws.readyState !== 1) return;
      if (Date.now() - this.lastRecvAt > HUB_STALE_MS) {
        // Silent half-open socket: drop it and let onclose reconnect.
        try { ws.close(); } catch (_) { try { ws.onclose({ code: 1006 }); } catch (__) {} }
        return;
      }
      this._sendRaw({ t: 'ping', ts: Date.now() });
    }, HUB_HEARTBEAT_MS);
    if (this.heartbeatTimer && typeof this.heartbeatTimer.unref === 'function') this.heartbeatTimer.unref();
  }

  _stopHeartbeat() {
    if (this.heartbeatTimer) { clearInterval(this.heartbeatTimer); this.heartbeatTimer = null; }
  }

  _scheduleReconnect() {
    if (this.closedByUser || this.fatal) return;
    if (this.reconnectAttempts >= 6) {
      this._setStatus('closed', { error: 'could not reach the village server' });
      return;
    }
    this.reconnectAttempts++;
    const delay = Math.min(8000, 800 * this.reconnectAttempts);
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      if (this.closedByUser || this.fatal) return;
      this._connect();
    }, delay);
  }

  _sendRaw(obj) {
    if (!this.connected) return false;
    try { this.ws.send(JSON.stringify(obj)); return true; } catch (_) { return false; }
  }

  sendState(state) {
    if (!this.connected || !this.id || !state) return false;
    const now = Date.now();
    if (now - this.lastStateSentAt < 80) return false; // client cap ~12 Hz
    this.lastStateSentAt = now;
    return this._sendRaw({
      t: 'state',
      x: Math.round(fin(state.x, 0)),
      y: Math.round(fin(state.y, 0)),
      mode: state.mode,
      vehicle: state.vehicle || null,
      down: !!state.down,
    });
  }

  sendLook(skin, look) {
    if (!this.connected || !this.id) return false;
    const payload = { t: 'look', skin, look };
    const json = JSON.stringify(payload);
    if (json === this.lastLookJson) return false;
    this.lastLookJson = json;
    return this._sendRaw(payload);
  }

  sendEmote(key) {
    if (!this.connected || !this.id) return false;
    const now = Date.now();
    if (now - this.lastEmoteAt < HUB_EMOTE_COOLDOWN_MS) return false;
    this.lastEmoteAt = now;
    return this._sendRaw({ t: 'emote', key: String(key) });
  }

  close() {
    this.closedByUser = true;
    this.fatal = false;
    this.reconnectAttempts = 0;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this._stopHeartbeat();
    if (this.ws) {
      const ws = this.ws;
      this.ws = null;
      try { ws.close(); } catch (_) {}
    }
    this.id = null;
    this.room = null;
    this.online = 0;
    this.total = 0;
    this.lastLookJson = '';
    this._setStatus('closed');
  }
}
