// Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame)
// Tests for worker/src/auth.js: /auth/google, /auth/google/callback,
// /auth/logout and /api/me wired through the main Worker fetch handler.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/src/index.js';

const CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
const CLIENT_SECRET = 'test-client-secret';
const ORIGIN = 'https://snowgame.snowgame.workers.dev';

// Minimal in-memory D1 stand-in covering the exact statements auth.js runs.
class FakeD1 {
  constructor() {
    this.users = new Map();     // google_sub -> user row
    this.sessions = new Map();  // token_hash -> session row
    this.execCalls = 0;
  }

  async exec(sql) {
    this.execCalls++;
    for (const line of String(sql).split('\n')) {
      const s = line.trim().toUpperCase();
      if (!s) continue;
      if (!s.startsWith('CREATE TABLE') && !s.startsWith('CREATE INDEX')) {
        throw new Error('unexpected exec statement: ' + line);
      }
    }
    return { count: 4 };
  }

  prepare(sql) {
    const db = this;
    return {
      _args: [],
      bind(...args) { this._args = args; return this; },
      async run() { return db._run(sql, this._args); },
      async first() { return db._first(sql, this._args); },
      async all() { const row = await db._first(sql, this._args); return { results: row ? [row] : [] }; },
    };
  }

  _norm(sql) { return String(sql).replace(/\s+/g, ' ').trim(); }

  async _run(sql, args) {
    const q = this._norm(sql);
    if (q.startsWith('INSERT INTO users')) {
      const [id, googleSub, email, emailVerified, name, givenName, picture, createdAt, updatedAt, lastLoginAt] = args;
      const existing = this.users.get(googleSub);
      this.users.set(googleSub, {
        id: existing ? existing.id : id,
        google_sub: googleSub,
        email,
        email_verified: emailVerified,
        name,
        given_name: givenName,
        picture,
        created_at: existing ? existing.created_at : createdAt,
        updated_at: updatedAt,
        last_login_at: lastLoginAt,
      });
      return { success: true, meta: { changes: 1 } };
    }
    if (q.startsWith('INSERT INTO sessions')) {
      const [tokenHash, userId, createdAt, expiresAt] = args;
      this.sessions.set(tokenHash, { token_hash: tokenHash, user_id: userId, created_at: createdAt, expires_at: expiresAt });
      return { success: true };
    }
    if (q === 'DELETE FROM sessions WHERE expires_at <= ?') {
      for (const [key, value] of this.sessions) {
        if (value.expires_at <= args[0]) this.sessions.delete(key);
      }
      return { success: true };
    }
    if (q === 'DELETE FROM sessions WHERE token_hash = ?') {
      this.sessions.delete(args[0]);
      return { success: true };
    }
    throw new Error('unexpected run sql: ' + q);
  }

  async _first(sql, args) {
    const q = this._norm(sql);
    if (q === 'SELECT id FROM users WHERE google_sub = ?') {
      const user = this.users.get(args[0]);
      return user ? { id: user.id } : null;
    }
    if (q.startsWith('SELECT u.id, u.name, u.given_name, u.email, u.picture, u.created_at, s.expires_at FROM sessions s JOIN users u')) {
      const [tokenHash, now] = args;
      const session = this.sessions.get(tokenHash);
      if (!session || !(session.expires_at > now)) return null;
      const user = [...this.users.values()].find((u) => u.id === session.user_id);
      if (!user) return null;
      return {
        id: user.id,
        name: user.name,
        given_name: user.given_name,
        email: user.email,
        picture: user.picture,
        created_at: user.created_at,
        expires_at: session.expires_at,
      };
    }
    throw new Error('unexpected first sql: ' + q);
  }
}

function makeEnv(db) {
  return { DB: db, GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CLIENT_SECRET: CLIENT_SECRET };
}

function setCookies(res) {
  if (typeof res.headers.getSetCookie === 'function') return res.headers.getSetCookie();
  const raw = res.headers.get('set-cookie');
  return raw ? [raw] : [];
}

function cookieValue(res, name) {
  for (const cookie of setCookies(res)) {
    const first = cookie.split(';')[0];
    const idx = first.indexOf('=');
    if (first.slice(0, idx) === name) return first.slice(idx + 1);
  }
  return null;
}

function fakeJwt(payload) {
  const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  return enc({ alg: 'RS256', typ: 'JWT' }) + '.' + enc(payload) + '.' + 'signature';
}

function googleClaims(overrides = {}) {
  return {
    iss: 'https://accounts.google.com',
    aud: CLIENT_ID,
    sub: 'google-sub-1',
    email: 'viktor@example.com',
    email_verified: true,
    name: 'Viktor Das',
    given_name: 'Viktor',
    picture: 'https://lh3.googleusercontent.com/a/test',
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...overrides,
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

test('auth routes are dormant without secrets or DB and never break the game worker', async () => {
  const emptyEnv = {};

  const me = await worker.fetch(new Request(ORIGIN + '/api/me'), emptyEnv, {});
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), { user: null, configured: false });
  assert.match(me.headers.get('Cache-Control'), /no-store/);

  const start = await worker.fetch(new Request(ORIGIN + '/auth/google'), emptyEnv, {});
  assert.equal(start.status, 503);
  assert.match(await start.text(), /not set up/);

  const callback = await worker.fetch(new Request(ORIGIN + '/auth/google/callback?code=x&state=y'), emptyEnv, {});
  assert.equal(callback.status, 503);

  const logout = await worker.fetch(new Request(ORIGIN + '/auth/logout', { method: 'POST' }), emptyEnv, {});
  assert.equal(logout.status, 200);
  assert.deepEqual(await logout.json(), { ok: true });
  assert.match(setCookies(logout).find((c) => c.startsWith('sg_session=')), /Max-Age=0/);

  const badMe = await worker.fetch(new Request(ORIGIN + '/api/me', { method: 'POST' }), emptyEnv, {});
  assert.equal(badMe.status, 405);
  const badStart = await worker.fetch(new Request(ORIGIN + '/auth/google', { method: 'POST' }), emptyEnv, {});
  assert.equal(badStart.status, 405);
  const badLogout = await worker.fetch(new Request(ORIGIN + '/auth/logout'), emptyEnv, {});
  assert.equal(badLogout.status, 405);

  // secrets + DB, no cookie → configured but signed out
  const env = makeEnv(new FakeD1());
  const me2 = await worker.fetch(new Request(ORIGIN + '/api/me'), env, {});
  assert.deepEqual(await me2.json(), { user: null, configured: true });

  // normal game routes still work alongside auth
  const health = await worker.fetch(new Request(ORIGIN + '/api/health'), env, {});
  assert.deepEqual(await health.json(), { ok: true, rooms: 'durable-object', hub: 'durable-object' });
});

test('Google OAuth round trip stores the user + hashed session, /api/me reads it, logout clears it', async () => {
  const realFetch = globalThis.fetch;
  const calls = [];
  let claims = googleClaims();
  let tokenShouldFail = false;
  globalThis.fetch = async (input, init = {}) => {
    const href = typeof input === 'string' ? input : input.url;
    calls.push({ href, method: init.method || 'GET', body: init.body ? String(init.body) : '' });
    if (href === 'https://oauth2.googleapis.com/token') {
      if (tokenShouldFail) return jsonResponse({ error: 'invalid_grant' }, 400);
      const params = new URLSearchParams(String(init.body));
      if (params.get('code') !== 'good-code' || params.get('client_id') !== CLIENT_ID || params.get('client_secret') !== CLIENT_SECRET) {
        return jsonResponse({ error: 'invalid_grant' }, 400);
      }
      return jsonResponse({ access_token: 'access-token', id_token: fakeJwt(claims), token_type: 'Bearer', expires_in: 3600 });
    }
    throw new Error('unexpected fetch ' + href);
  };

  try {
    const db = new FakeD1();
    const env = makeEnv(db);

    // 1. /auth/google redirects to Google with state + next cookies
    const start = await worker.fetch(new Request(ORIGIN + '/auth/google?next=%2F%3Froom%3DABC'), env, {});
    assert.equal(start.status, 302);
    const authUrl = new URL(start.headers.get('Location'));
    assert.equal(authUrl.origin + authUrl.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
    assert.equal(authUrl.searchParams.get('client_id'), CLIENT_ID);
    assert.equal(authUrl.searchParams.get('redirect_uri'), ORIGIN + '/auth/google/callback');
    assert.equal(authUrl.searchParams.get('response_type'), 'code');
    assert.equal(authUrl.searchParams.get('scope'), 'openid email profile');
    assert.equal(authUrl.searchParams.get('prompt'), 'select_account');
    const state = authUrl.searchParams.get('state');
    assert.ok(state && state.length >= 20);
    assert.equal(cookieValue(start, 'sg_oauth_state'), state);
    assert.equal(cookieValue(start, 'sg_oauth_next'), '%2F%3Froom%3DABC');
    const stateCookie = setCookies(start).find((c) => c.startsWith('sg_oauth_state='));
    assert.match(stateCookie, /HttpOnly/);
    assert.match(stateCookie, /SameSite=Lax/);
    assert.match(stateCookie, /Secure/);
    assert.match(stateCookie, /Path=\/auth\/google\/callback/);

    // 2. state mismatch → error redirect, no account created
    const badState = await worker.fetch(new Request(ORIGIN + '/auth/google/callback?code=good-code&state=wrong', {
      headers: { Cookie: 'sg_oauth_state=' + state + '; sg_oauth_next=%2F%3Froom%3DABC' },
    }), env, {});
    assert.equal(badState.status, 302);
    assert.equal(badState.headers.get('Location'), '/?room=ABC&auth=error');
    assert.equal(db.users.size, 0);

    // 3. missing state cookie → error redirect
    const noCookie = await worker.fetch(new Request(ORIGIN + '/auth/google/callback?code=good-code&state=' + state), env, {});
    assert.equal(noCookie.status, 302);
    assert.equal(noCookie.headers.get('Location'), '/?auth=error');

    // 4. Google access_denied → cancelled redirect
    const denied = await worker.fetch(new Request(ORIGIN + '/auth/google/callback?error=access_denied&state=' + state, {
      headers: { Cookie: 'sg_oauth_state=' + state },
    }), env, {});
    assert.equal(denied.status, 302);
    assert.equal(denied.headers.get('Location'), '/?auth=cancelled');

    // 5. valid callback → user + session created, redirect back with auth=ok
    const cb = await worker.fetch(new Request(ORIGIN + '/auth/google/callback?code=good-code&state=' + state, {
      headers: { Cookie: 'sg_oauth_state=' + state + '; sg_oauth_next=%2F%3Froom%3DABC' },
    }), env, {});
    assert.equal(cb.status, 302);
    assert.equal(cb.headers.get('Location'), '/?room=ABC&auth=ok');
    const sessionToken = cookieValue(cb, 'sg_session');
    assert.ok(sessionToken && sessionToken.length >= 30);
    const sessionCookie = setCookies(cb).find((c) => c.startsWith('sg_session='));
    assert.match(sessionCookie, /HttpOnly/);
    assert.match(sessionCookie, /SameSite=Lax/);
    assert.match(sessionCookie, /Secure/);
    assert.match(sessionCookie, /Path=\//);
    assert.match(sessionCookie, /Max-Age=2592000/);
    assert.match(setCookies(cb).find((c) => c.startsWith('sg_oauth_state=')), /Max-Age=0/);
    assert.match(setCookies(cb).find((c) => c.startsWith('sg_oauth_next=')), /Max-Age=0/);

    const tokenCall = calls.find((c) => c.href === 'https://oauth2.googleapis.com/token');
    const tokenBody = new URLSearchParams(tokenCall.body);
    assert.equal(tokenBody.get('code'), 'good-code');
    assert.equal(tokenBody.get('grant_type'), 'authorization_code');
    assert.equal(tokenBody.get('redirect_uri'), ORIGIN + '/auth/google/callback');
    assert.equal(tokenBody.get('client_secret'), CLIENT_SECRET);

    const user = db.users.get('google-sub-1');
    assert.ok(user);
    assert.equal(user.email, 'viktor@example.com');
    assert.equal(user.email_verified, 1);
    assert.equal(user.name, 'Viktor Das');
    assert.equal(user.given_name, 'Viktor');
    assert.equal(user.picture, 'https://lh3.googleusercontent.com/a/test');
    assert.equal(db.sessions.size, 1);
    const stored = [...db.sessions.values()][0];
    assert.equal(stored.user_id, user.id);
    assert.notEqual(stored.token_hash, sessionToken);
    assert.match(stored.token_hash, /^[0-9a-f]{64}$/);

    // 6. /api/me returns the signed-in profile, never the raw google_sub
    const meRes = await worker.fetch(new Request(ORIGIN + '/api/me', { headers: { Cookie: 'sg_session=' + sessionToken } }), env, {});
    assert.equal(meRes.status, 200);
    assert.match(meRes.headers.get('Cache-Control'), /no-store/);
    const me = await meRes.json();
    assert.equal(me.configured, true);
    assert.equal(me.user.id, user.id);
    assert.equal(me.user.email, 'viktor@example.com');
    assert.equal(me.user.name, 'Viktor Das');
    assert.equal(me.user.givenName, 'Viktor');
    assert.equal(me.user.picture, 'https://lh3.googleusercontent.com/a/test');
    assert.equal(me.user.google_sub, undefined);

    // 7. unknown cookie → signed out (and stale session rows are ignored)
    const bogus = await worker.fetch(new Request(ORIGIN + '/api/me', { headers: { Cookie: 'sg_session=nope' } }), env, {});
    assert.deepEqual(await bogus.json(), { user: null, configured: true });

    // 8. logout: GET refused, POST clears cookie + deletes session
    const logoutGet = await worker.fetch(new Request(ORIGIN + '/auth/logout', { headers: { Cookie: 'sg_session=' + sessionToken } }), env, {});
    assert.equal(logoutGet.status, 405);
    assert.equal(db.sessions.size, 1);
    const logoutRes = await worker.fetch(new Request(ORIGIN + '/auth/logout', {
      method: 'POST',
      headers: { Cookie: 'sg_session=' + sessionToken },
    }), env, {});
    assert.equal(logoutRes.status, 200);
    assert.deepEqual(await logoutRes.json(), { ok: true });
    assert.match(setCookies(logoutRes).find((c) => c.startsWith('sg_session=')), /Max-Age=0/);
    assert.equal(db.sessions.size, 0);
    const after = await worker.fetch(new Request(ORIGIN + '/api/me', { headers: { Cookie: 'sg_session=' + sessionToken } }), env, {});
    assert.deepEqual(await after.json(), { user: null, configured: true });

    // 9. signing in again updates the same user row instead of duplicating it
    claims = googleClaims({ name: 'Viktor D.', given_name: 'Viktor' });
    const start2 = await worker.fetch(new Request(ORIGIN + '/auth/google'), env, {});
    const state2 = new URL(start2.headers.get('Location')).searchParams.get('state');
    const cb2 = await worker.fetch(new Request(ORIGIN + '/auth/google/callback?code=good-code&state=' + state2, {
      headers: { Cookie: 'sg_oauth_state=' + state2 },
    }), env, {});
    assert.equal(cb2.status, 302);
    assert.equal(cb2.headers.get('Location'), '/?auth=ok');
    assert.equal(db.users.size, 1);
    assert.equal(db.users.get('google-sub-1').id, user.id);
    assert.equal(db.users.get('google-sub-1').name, 'Viktor D.');
    assert.equal(db.sessions.size, 1);

    // 10. token exchange failure → error redirect, state cookie cleared, no session
    db.sessions.clear();
    tokenShouldFail = true;
    const start3 = await worker.fetch(new Request(ORIGIN + '/auth/google'), env, {});
    const state3 = new URL(start3.headers.get('Location')).searchParams.get('state');
    const cb3 = await worker.fetch(new Request(ORIGIN + '/auth/google/callback?code=good-code&state=' + state3, {
      headers: { Cookie: 'sg_oauth_state=' + state3 },
    }), env, {});
    assert.equal(cb3.status, 302);
    assert.equal(cb3.headers.get('Location'), '/?auth=error');
    assert.equal(cookieValue(cb3, 'sg_session'), null);
    assert.match(setCookies(cb3).find((c) => c.startsWith('sg_oauth_state=')), /Max-Age=0/);
    assert.equal(db.sessions.size, 0);

    // 11. ID token with the wrong audience is rejected (no userinfo token → error)
    tokenShouldFail = false;
    claims = googleClaims({ aud: 'someone-elses-client-id', sub: 'google-sub-2' });
    const start4 = await worker.fetch(new Request(ORIGIN + '/auth/google'), env, {});
    const state4 = new URL(start4.headers.get('Location')).searchParams.get('state');
    const cb4 = await worker.fetch(new Request(ORIGIN + '/auth/google/callback?code=good-code&state=' + state4, {
      headers: { Cookie: 'sg_oauth_state=' + state4 },
    }), env, {});
    assert.equal(cb4.status, 302);
    assert.equal(cb4.headers.get('Location'), '/?auth=error');
    assert.equal(db.users.has('google-sub-2'), false);
    assert.equal(db.sessions.size, 0);

    // 12. unsafe ?next= values fall back to /
    const startNext = await worker.fetch(new Request(ORIGIN + '/auth/google?next=' + encodeURIComponent('//evil.example/x')), env, {});
    assert.equal(cookieValue(startNext, 'sg_oauth_next'), '%2F');
    const startNext2 = await worker.fetch(new Request(ORIGIN + '/auth/google?next=' + encodeURIComponent('https://evil.example/x')), env, {});
    assert.equal(cookieValue(startNext2, 'sg_oauth_next'), '%2F');
  } finally {
    globalThis.fetch = realFetch;
  }
});
