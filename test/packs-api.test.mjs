import test from 'node:test'; import assert from 'node:assert/strict'; import { createHash } from 'node:crypto'; import { DatabaseSync } from 'node:sqlite';
import worker from '../worker/src/index.js'; import { REPORTS_TO_HIDE, PACKS_PER_DAY } from '../worker/src/packs.js';
const O = 'https://snow.test';
// D1's surface over a real SQLite, so the SQL itself is tested.
class D1 { constructor() { this.db = new DatabaseSync(':memory:'); }
  async exec(s) { for (const l of s.split('\n')) this.db.exec(l); }
  prepare(sql) { const st = this.db.prepare(sql); let a = []; const q = { bind: (...x) => ((a = x), q), first: async () => st.get(...a) ?? null, all: async () => ({ results: st.all(...a) }), run: async () => ({ meta: { changes: Number(st.run(...a).changes) } }) }; return q; }
  async batch(l) { return Promise.all(l.map((s) => s.run())); } }
async function world(env2 = {}) {
  const DB = new D1(), env = { DB, GOOGLE_CLIENT_ID: 'x', GOOGLE_CLIENT_SECRET: 'y', ASSETS: { fetch: async () => new Response('asset') }, ...env2 };
  await worker.fetch(new Request(O + '/api/me', { headers: { Cookie: 'sg_session=none' } }), env);
  const user = async (n) => { const t = 'tok' + n; await DB.prepare('INSERT INTO users (id, google_sub, email, email_verified, created_at, updated_at, last_login_at) VALUES (?, ?, ?, 1, ?, ?, ?)').bind(n, n, n + '@school.test', 'x', 'x', 'x').run(); await DB.prepare('INSERT INTO sessions VALUES (?, ?, ?, ?)').bind(createHash('sha256').update(t).digest('hex'), n, 'x', '2099-01-01').run(); return 'sg_session=' + t; };
  const call = async (method, path, o = {}) => { const r = await worker.fetch(new Request(O + path, { method, headers: { ...(o.origin === null ? {} : { Origin: o.origin || O }), ...(o.as ? { Cookie: o.as } : {}) }, body: o.body === undefined ? undefined : typeof o.body === 'string' ? o.body : JSON.stringify(o.body) }), env); return { status: r.status, body: await r.json() }; };
  return { DB, env, user, call };
}
const pack = (o = {}) => ({ title: 'Ma cuisine', author: 'Zoé', emoji: '🍴', words: [{ fr: 'fourchette', en: 'fork', g: 'f' }, { fr: 'couteau', en: 'knife', g: 'm' }, { fr: 'cuillère', en: 'spoon', g: 'f' }, { fr: 'assiette', en: 'plate', g: 'f' }], ...o });

test('publish, browse, search without accents, open', async () => {
  const w = await world(), a = await w.user('ann'); assert.equal((await w.call('POST', '/api/packs', { body: pack() })).status, 401);
  const p = await w.call('POST', '/api/packs', { as: a, body: pack() }); assert.equal(p.status, 201);
  const l = await w.call('GET', '/api/packs'); assert.equal(l.body.packs.length, 1); assert.equal(l.body.packs[0].author, 'Zoé'); assert.ok(!JSON.stringify(l.body).includes('school.test'), 'emails stay private'); assert.ok(!('owner_id' in l.body.packs[0]));
  assert.equal((await w.call('GET', '/api/packs?q=cuillere')).body.packs.length, 1); assert.equal((await w.call('GET', '/api/packs?q=zebre')).body.packs.length, 0); assert.equal((await w.call('GET', '/api/packs/' + p.body.id)).body.words.length, 4);
});
test('bad packs and other sites are refused', async () => {
  const w = await world(), a = await w.user('ann'); assert.equal((await w.call('POST', '/api/packs', { as: a, body: pack({ title: 'shit' }) })).status, 422); assert.equal((await w.call('POST', '/api/packs', { as: a, body: '{' })).status, 400);
  assert.equal((await w.call('POST', '/api/packs', { as: a, body: pack(), origin: 'https://evil.test' })).status, 403); assert.equal((await w.call('POST', '/api/packs', { as: a, body: pack(), origin: null })).status, 403); assert.equal((await w.call('POST', '/api/packs', { as: a, body: pack({ about: 'x'.repeat(40000) }) })).status, 400);
});
test('only the author edits; author or admin deletes', async () => {
  const w = await world({ ADMIN_EMAILS: 'boss@school.test' }), a = await w.user('ann'), b = await w.user('bob'), c = await w.user('boss'), { id } = (await w.call('POST', '/api/packs', { as: a, body: pack() })).body, u = '/api/packs/' + id;
  assert.equal((await w.call('PUT', u, { as: b, body: pack() })).status, 403); assert.equal((await w.call('DELETE', u, { as: b })).status, 403); assert.equal((await w.call('PUT', u, { as: a, body: pack({ title: 'La table' }) })).status, 200); assert.equal((await w.call('GET', u)).body.title, 'La table'); assert.equal((await w.call('DELETE', u, { as: c })).status, 200); assert.equal((await w.call('GET', u)).status, 404);
});
test('adds count once per account; reports hide a pack', async () => {
  const w = await world(), a = await w.user('ann'), { id } = (await w.call('POST', '/api/packs', { as: a, body: pack() })).body, u = '/api/packs/' + id, others = []; for (let i = 0; i < REPORTS_TO_HIDE; i++) others.push(await w.user('u' + i));
  await w.call('POST', u + '/add', { as: a }); for (let i = 0; i < 3; i++) await w.call('POST', u + '/add', { as: others[0] }); assert.equal((await w.call('GET', u)).body.adds, 1); assert.equal((await w.call('POST', u + '/report', { as: a, body: {} })).status, 400);
  for (let i = 0; i < 5; i++) await w.call('POST', u + '/report', { as: others[0], body: { reason: 'spam' } }); assert.equal((await w.call('GET', u)).status, 200); for (const o of others) await w.call('POST', u + '/report', { as: o, body: { reason: 'rude' } });
  assert.equal((await w.call('GET', u)).status, 404); assert.equal((await w.call('GET', '/api/packs')).body.packs.length, 0); assert.equal((await w.call('GET', '/api/packs/mine', { as: a })).body.packs[0].hidden, true);
});
test('daily publishing limit', async () => { const w = await world(), a = await w.user('ann'); for (let i = 0; i < PACKS_PER_DAY; i++) assert.equal((await w.call('POST', '/api/packs', { as: a, body: pack({ title: 'Pack ' + i }) })).status, 201); assert.equal((await w.call('POST', '/api/packs', { as: a, body: pack() })).status, 429); });
test('cloud saves: private, versioned, and never silently overwritten', async () => {
  const w = await world(), a = await w.user('ann'), b = await w.user('bob'), P = '/api/progress'; assert.equal((await w.call('GET', P)).status, 401); assert.deepEqual((await w.call('GET', P, { as: a })).body, { rev: 0, data: null });
  assert.equal((await w.call('PUT', P, { as: a, body: { rev: 0, data: { euros: 5 } } })).body.rev, 1); assert.equal((await w.call('PUT', P, { as: a, body: { rev: 1, data: { euros: 9 } } })).body.rev, 2);
  const c = await w.call('PUT', P, { as: a, body: { rev: 1, data: { euros: 1 } } }); assert.equal(c.status, 409); assert.equal(c.body.data.euros, 9); assert.equal((await w.call('PUT', P, { as: a, body: { rev: 0, data: {} } })).status, 409); assert.equal((await w.call('GET', P, { as: b })).body.data, null); assert.equal((await w.call('PUT', P, { as: a, body: { rev: 2, data: [] } })).status, 400);
});
test('the server without a database still serves the game', async () => { const env = { ASSETS: { fetch: async () => new Response('asset') } }; assert.equal((await worker.fetch(new Request(O + '/api/packs'), env)).status, 503); assert.equal(await (await worker.fetch(new Request(O + '/x'), env)).text(), 'asset'); });
