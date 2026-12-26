// Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame)
// In-game "Continue with Google" sign-in for the Snow Shovel Worker.
// Routes: GET /auth/google, GET /auth/google/callback, POST /auth/logout, GET /api/me.
// Sessions live in the D1 binding DB (tables users + sessions, created lazily).
// Secrets GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are read from env only.

const SESSION_COOKIE = 'sg_session';
const STATE_COOKIE = 'sg_oauth_state';
const NEXT_COOKIE = 'sg_oauth_next';
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const STATE_TTL_SECONDS = 10 * 60;
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
const GOOGLE_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);
const CALLBACK_PATH = '/auth/google/callback';

const SCHEMA_SQL = [
  'CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, google_sub TEXT NOT NULL UNIQUE, email TEXT, email_verified INTEGER NOT NULL DEFAULT 0, name TEXT, given_name TEXT, picture TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, last_login_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)',
].join('\n');

const schemaReady = new WeakMap();

function ensureSchema(db) {
  let pending = schemaReady.get(db);
  if (!pending) {
    pending = Promise.resolve(db.exec(SCHEMA_SQL)).catch((err) => {
      schemaReady.delete(db);
      throw err;
    });
    schemaReady.set(db, pending);
  }
  return pending;
}

function authConfigured(env) {
  return !!(env && env.DB && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function b64urlEncode(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(text) {
  const norm = String(text || '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function randomToken(byteCount) {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return b64urlEncode(bytes);
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() !== name) continue;
    const raw = part.slice(idx + 1).trim();
    try { return decodeURIComponent(raw); } catch { return raw; }
  }
  return null;
}

function cookieHeader(name, value, url, opts = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=' + (opts.path || '/'), 'HttpOnly', 'SameSite=Lax'];
  if (opts.maxAge !== undefined) parts.push('Max-Age=' + opts.maxAge);
  if (url && url.protocol === 'https:') parts.push('Secure');
  return parts.join('; ');
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(data), { status, headers });
}

function redirectResponse(location, cookies = []) {
  const headers = new Headers();
  headers.set('Location', location);
  headers.set('Cache-Control', 'no-store');
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers });
}

function unconfiguredPage() {
  const html = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" />'
    + '<meta name="viewport" content="width=device-width, initial-scale=1.0" />'
    + '<title>Google sign-in not set up</title>'
    + '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1020;color:#e8ecff;font:14px/1.6 system-ui,sans-serif}'
    + 'main{max-width:440px;margin:20px;padding:24px 26px;border-radius:16px;background:rgba(14,18,40,.94);border:1px solid rgba(255,255,255,.16)}'
    + 'h1{margin:0 0 8px;font-size:18px;letter-spacing:.08em;text-transform:uppercase}'
    + 'p{margin:8px 0;color:rgba(232,236,255,.78)}a{color:#ffd75e}</style></head>'
    + '<body><main><h1>Google sign-in is not set up yet</h1>'
    + '<p>This Snow Shovel server is missing its Google OAuth credentials, so sign-in is switched off for now.</p>'
    + '<p>You can still play without an account. <a href="/">Back to the game</a></p></main></body></html>';
  return new Response(html, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

function safeNext(raw) {
  const s = typeof raw === 'string' ? raw : '';
  if (!s || s.length > 300 || !s.startsWith('/') || s.startsWith('//') || s.includes('\\')) return '/';
  if (/[\u0000-\u001f]/.test(s) || s.startsWith('/auth/')) return '/';
  return s;
}

function withAuthStatus(nextPath, status) {
  try {
    const u = new URL(nextPath, 'https://snowgame.invalid');
    u.searchParams.set('auth', status);
    return u.pathname + u.search + u.hash;
  } catch {
    return '/?auth=' + status;
  }
}

function decodeJwtPayload(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const bytes = b64urlDecode(parts[1]);
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const stripped = trimmed.replace(/[\u0000-\u001f<>]/g, '');
  return stripped ? stripped.slice(0, maxLength) : null;
}

function normalizeProfile(claims) {
  const sub = claims && claims.sub != null ? String(claims.sub) : '';
  if (!sub) throw new Error('missing google subject');
  const verified = claims.email_verified === true || claims.email_verified === 'true';
  const picture = typeof claims.picture === 'string' && /^https:\/\//i.test(claims.picture) ? claims.picture.slice(0, 500) : null;
  return {
    sub: sub.slice(0, 255),
    email: cleanText(claims.email, 254),
    emailVerified: verified ? 1 : 0,
    name: cleanText(claims.name, 120),
    givenName: cleanText(claims.given_name, 80),
    picture,
  };
}

async function profileFromTokens(tokens, clientId) {
  if (tokens && tokens.id_token) {
    const claims = decodeJwtPayload(tokens.id_token);
    const audiences = claims ? (Array.isArray(claims.aud) ? claims.aud : [claims.aud]) : [];
    const expMs = claims && Number(claims.exp) ? Number(claims.exp) * 1000 : 0;
    if (claims && claims.sub && GOOGLE_ISSUERS.has(claims.iss) && audiences.includes(clientId) && expMs > Date.now()) {
      return normalizeProfile(claims);
    }
  }
  if (tokens && tokens.access_token) {
    const res = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: 'Bearer ' + tokens.access_token, Accept: 'application/json' },
    });
    if (res.ok) {
      const info = await res.json();
      if (info && info.sub) return normalizeProfile(info);
    }
  }
  throw new Error('could not read Google profile');
}

async function googleStart(request, url, env) {
  if (request.method !== 'GET') {
    return new Response('method not allowed', { status: 405, headers: { Allow: 'GET' } });
  }
  if (!authConfigured(env)) return unconfiguredPage();

  const state = randomToken(24);
  const next = safeNext(url.searchParams.get('next'));
  const redirectUri = new URL(CALLBACK_PATH, url.origin).toString();
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
    access_type: 'online',
  });
  const cookies = [
    cookieHeader(STATE_COOKIE, state, url, { path: CALLBACK_PATH, maxAge: STATE_TTL_SECONDS }),
    cookieHeader(NEXT_COOKIE, next, url, { path: CALLBACK_PATH, maxAge: STATE_TTL_SECONDS }),
  ];
  return redirectResponse(GOOGLE_AUTH_URL + '?' + params.toString(), cookies);
}

async function googleCallback(request, url, env) {
  if (request.method !== 'GET') {
    return new Response('method not allowed', { status: 405, headers: { Allow: 'GET' } });
  }
  if (!authConfigured(env)) return unconfiguredPage();

  const clearCookies = [
    cookieHeader(STATE_COOKIE, '', url, { path: CALLBACK_PATH, maxAge: 0 }),
    cookieHeader(NEXT_COOKIE, '', url, { path: CALLBACK_PATH, maxAge: 0 }),
  ];
  const next = safeNext(readCookie(request, NEXT_COOKIE));

  const googleError = url.searchParams.get('error');
  if (googleError) {
    const status = googleError === 'access_denied' ? 'cancelled' : 'error';
    return redirectResponse(withAuthStatus(next, status), clearCookies);
  }
  const state = url.searchParams.get('state') || '';
  const savedState = readCookie(request, STATE_COOKIE) || '';
  const code = url.searchParams.get('code') || '';
  if (!state || !savedState || state !== savedState || !code) {
    return redirectResponse(withAuthStatus(next, 'error'), clearCookies);
  }

  try {
    const redirectUri = new URL(CALLBACK_PATH, url.origin).toString();
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });
    if (!tokenRes.ok) throw new Error('google token exchange failed');
    const tokens = await tokenRes.json();
    const profile = await profileFromTokens(tokens, env.GOOGLE_CLIENT_ID);

    const db = env.DB;
    await ensureSchema(db);
    const now = new Date().toISOString();
    const userId = crypto.randomUUID();
    await db.prepare(
      'INSERT INTO users (id, google_sub, email, email_verified, name, given_name, picture, created_at, updated_at, last_login_at) '
      + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) '
      + 'ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email, email_verified = excluded.email_verified, '
      + 'name = excluded.name, given_name = excluded.given_name, picture = excluded.picture, '
      + 'updated_at = excluded.updated_at, last_login_at = excluded.last_login_at'
    ).bind(userId, profile.sub, profile.email, profile.emailVerified, profile.name, profile.givenName, profile.picture, now, now, now).run();
    const userRow = await db.prepare('SELECT id FROM users WHERE google_sub = ?').bind(profile.sub).first();
    if (!userRow || !userRow.id) throw new Error('user upsert failed');

    const sessionToken = randomToken(32);
    const tokenHash = await sha256Hex(sessionToken);
    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
    await db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now).run();
    await db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
      .bind(tokenHash, userRow.id, now, expiresAt).run();

    const sessionCookie = cookieHeader(SESSION_COOKIE, sessionToken, url, { path: '/', maxAge: SESSION_TTL_SECONDS });
    return redirectResponse(withAuthStatus(next, 'ok'), [...clearCookies, sessionCookie]);
  } catch {
    return redirectResponse(withAuthStatus(next, 'error'), clearCookies);
  }
}

async function logout(request, url, env) {
  if (request.method !== 'POST') {
    return new Response('method not allowed', { status: 405, headers: { Allow: 'POST' } });
  }
  const clearCookie = cookieHeader(SESSION_COOKIE, '', url, { path: '/', maxAge: 0 });
  const token = readCookie(request, SESSION_COOKIE);
  if (token && env && env.DB) {
    try {
      await ensureSchema(env.DB);
      const tokenHash = await sha256Hex(token);
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    } catch { /* cookie is cleared even if the row could not be deleted */ }
  }
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearCookie, Vary: 'Cookie' });
}

/** The signed-in user behind a request, or null. */
export async function getUser(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!authConfigured(env) || !token) return null;
  await ensureSchema(env.DB);
  const row = await env.DB.prepare(
    'SELECT u.id, u.email, u.email_verified FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?'
  ).bind(await sha256Hex(token), new Date().toISOString()).first();
  return row ? { id: row.id, email: row.email || '', emailVerified: !!row.email_verified } : null;
}

async function me(request, url, env) {
  if (request.method !== 'GET') {
    return new Response('method not allowed', { status: 405, headers: { Allow: 'GET' } });
  }
  const configured = authConfigured(env);
  const token = readCookie(request, SESSION_COOKIE);
  if (!configured || !token) {
    return jsonResponse({ user: null, configured }, 200, { Vary: 'Cookie' });
  }
  try {
    const db = env.DB;
    await ensureSchema(db);
    const tokenHash = await sha256Hex(token);
    const now = new Date().toISOString();
    const row = await db.prepare(
      'SELECT u.id, u.name, u.given_name, u.email, u.picture, u.created_at, s.expires_at '
      + 'FROM sessions s JOIN users u ON u.id = s.user_id '
      + 'WHERE s.token_hash = ? AND s.expires_at > ?'
    ).bind(tokenHash, now).first();
    if (!row) {
      await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      return jsonResponse({ user: null, configured: true }, 200, { Vary: 'Cookie' });
    }
    return jsonResponse({
      user: {
        id: row.id,
        name: row.name || null,
        givenName: row.given_name || null,
        email: row.email || null,
        picture: row.picture || null,
        createdAt: row.created_at || null,
      },
      configured: true,
    }, 200, { Vary: 'Cookie' });
  } catch {
    return jsonResponse({ user: null, configured }, 200, { Vary: 'Cookie' });
  }
}

export async function handleAuth(request, url, env) {
  switch (url.pathname) {
    case '/auth/google': return googleStart(request, url, env);
    case CALLBACK_PATH: return googleCallback(request, url, env);
    case '/auth/logout': return logout(request, url, env);
    case '/api/me': return me(request, url, env);
    default: return null;
  }
}
