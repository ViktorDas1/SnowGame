// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Transport layer for Snow Shovel. Online: WebSocket to the Cloudflare Worker
// (/ws?room=CODE). Offline: the exact same Room engine running in the page.
// Both paths feed the same JSON messages into onMessage.

import { Room } from './room.js';
import { CONFIG } from './config.js';
import { sanitizeRoom } from './rules.js';

function resolveServerUrl(loc = (typeof location !== 'undefined' ? location : null)) {
  if (!loc) return '';
  let qs;
  try { qs = new URLSearchParams(loc.search || ''); } catch (_) { qs = new URLSearchParams(''); }
  if (qs.get('solo') === '1' || globalThis.__snowOffline || globalThis.__snowAlone) return '';
  // Overrides must be real ws(s) URLs; an http(s) page URL would make the
  // WebSocket constructor throw and burn reconnect attempts.
  const override = qs.get('server') || CONFIG.server;
  if (override) {
    try {
      const u = new URL(override, loc.href || undefined);
      return (u.protocol === 'ws:' || u.protocol === 'wss:') ? u.toString() : '';
    } catch (_) {
      return '';
    }
  }
  const host = loc.host || loc.hostname || '';
  const hostname = String(loc.hostname || '').toLowerCase();
  if (loc.protocol === 'http:' || loc.protocol === 'https:') {
    if (hostname === 'github.io' || hostname.endsWith('.github.io') || hostname.endsWith('.githubusercontent.com')) return '';
    return (loc.protocol === 'https:' ? 'wss://' : 'ws://') + host + '/ws';
  }
  return '';
}

function wsUrlWithRoom(base, code) {
  try {
    const u = new URL(base, location.href);
    u.searchParams.set('room', code);
    return u.toString();
  } catch (_) {
    return base + (base.includes('?') ? '&' : '?') + 'room=' + encodeURIComponent(code);
  }
}

export class SnowNet {
  /**
   * callbacks: { onMessage(msg), onStatus(status, info) }
   * status: 'connecting' | 'online' | 'solo' | 'reconnecting' | 'closed'
   */
  constructor({ code, onMessage, onStatus }) {
    this.code = sanitizeRoom(code);
    this.onMessage = onMessage || (() => {});
    this.onStatus = onStatus || (() => {});
    this.mode = 'solo';
    this.status = 'closed';
    this.ws = null;
    this.room = null;
    this.timer = null;
    this.name = 'Shoveler';
    this.color = '';
    this.skin = 'classic';
    this.look = null;
    this.hello = null;
    this.closedByUser = false;
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.serverUrl = '';
    this.clockOffset = 0; // serverNow - Date.now()
    this.rtt = 0;
    this.pingTimer = null;
    this.lastPingAt = 0;
  }

  get isOnline() { return this.mode === 'remote' && this.status === 'online'; }

  serverNow() { return Date.now() + this.clockOffset; }

  start(profile) {
    this.name = profile.name;
    this.color = profile.color || '';
    this.skin = profile.skin || 'classic';
    this.look = profile.look || null;
    this.closedByUser = false;
    const url = resolveServerUrl();
    if (url) {
      this.mode = 'remote';
      this.serverUrl = url;
      this._setStatus('connecting');
      this._connectRemote();
    } else {
      this.mode = 'solo';
      this._startSolo();
    }
  }

  _setStatus(status, info) {
    this.status = status;
    this.onStatus(status, info || {});
  }

  // ---------- remote (Cloudflare Worker / Durable Object) ----------

  _connectRemote() {
    let ws;
    try {
      ws = new WebSocket(wsUrlWithRoom(this.serverUrl, this.code));
    } catch (e) {
      this._setStatus('closed', { error: String(e) });
      return;
    }
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this._setStatus('online');
      const hello = { t: 'hello', name: this.name, color: this.color, skin: this.skin };
      if (this.look) hello.look = this.look;
      this._sendRaw(hello);
      this._startPing();
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let msg;
      try { msg = JSON.parse(ev.data); } catch (_) { return; }
      if (!msg || typeof msg !== 'object') return;
      if (typeof msg.now === 'number' && Number.isFinite(msg.now)) this.clockOffset = msg.now - Date.now();
      if (msg.t === 'welcome') this.reconnectAttempts = 0;
      if (msg.t === 'pong') return;
      this.onMessage(msg);
    };
    ws.onerror = () => {};
    ws.onclose = (ev) => {
      if (this.ws !== ws) return;
      this.ws = null;
      this._stopPing();
      if (this.closedByUser) {
        this._setStatus('closed');
        return;
      }
      this._setStatus('reconnecting', { code: ev && ev.code });
      this._scheduleReconnect();
    };
  }

  _scheduleReconnect() {
    if (this.closedByUser) return;
    if (this.reconnectAttempts >= 6) {
      this._setStatus('closed', { error: 'could not reach the room server' });
      return;
    }
    this.reconnectAttempts++;
    const delay = Math.min(8000, 800 * this.reconnectAttempts);
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      if (this.closedByUser) return;
      this._connectRemote();
    }, delay);
  }

  _startPing() {
    this._stopPing();
    const ping = () => {
      if (!this.ws || this.ws.readyState !== 1) return;
      this.lastPingAt = performance.now();
      this._sendRaw({ t: 'ping', ts: Date.now() });
    };
    ping();
    this.pingTimer = setInterval(ping, 5000);
  }

  _stopPing() {
    if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
  }

  _sendRaw(obj) {
    if (this.ws && this.ws.readyState === 1) {
      try { this.ws.send(JSON.stringify(obj)); } catch (_) {}
    }
  }

  // ---------- solo (Room engine in the page) ----------

  _startSolo() {
    this.mode = 'solo';
    this._clearSolo();
    const room = new Room({
      code: this.code,
      now: () => Date.now(),
      random: Math.random,
      send: (clientId, msg) => {
        if (clientId !== 'local') return;
        queueMicrotask(() => {
          if (this.room !== room) return;
          try { this.onMessage(msg); } catch (e) { console.error(e); }
        });
      },
    });
    this.room = room;
    room.addClient('local');
    this._setStatus('solo');
    const hello = { t: 'hello', name: this.name, color: this.color, skin: this.skin };
    if (this.look) hello.look = this.look;
    room.receive('local', hello);
    this.timer = setInterval(() => {
      if (this.room !== room) return;
      try { room.tick(Date.now()); } catch (e) { console.error(e); }
    }, 100);
  }

  _clearSolo() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.room) {
      try { this.room.removeClient('local'); } catch (_) {}
      this.room = null;
    }
  }

  // ---------- shared API ----------

  send(obj) {
    if (!obj || typeof obj !== 'object') return;
    if (this.mode === 'remote') {
      this._sendRaw(obj);
      return;
    }
    const room = this.room;
    if (!room) return;
    const copy = JSON.parse(JSON.stringify(obj));
    queueMicrotask(() => {
      if (this.room !== room) return;
      try { room.receive('local', copy); } catch (e) { console.error(e); }
    });
  }

  reconnectNow() {
    if (this.mode !== 'remote') return;
    clearTimeout(this.reconnectTimer);
    if (this.ws) { try { this.ws.close(); } catch (_) {} this.ws = null; }
    this.reconnectAttempts = 0;
    this._setStatus('connecting');
    this._connectRemote();
  }

  close() {
    this.closedByUser = true;
    clearTimeout(this.reconnectTimer);
    this._stopPing();
    if (this.ws) {
      const ws = this.ws;
      this.ws = null;
      try { ws.close(); } catch (_) {}
    }
    this._clearSolo();
    this._setStatus('closed');
  }
}

export { resolveServerUrl };
