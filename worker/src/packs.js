// Snow Shovel — account API: the free word-pack marketplace and cloud saves.
//   GET    /api/packs?sort=new|top&q=&page=     browse            (anyone)
//   GET    /api/packs/mine                      your packs         (signed in)
//   GET    /api/packs/:id                       one pack + words   (anyone)
//   POST   /api/packs                           publish            (signed in)
//   PUT    /api/packs/:id     DELETE /api/packs/:id                (owner; DELETE also admins)
//   POST   /api/packs/:id/add                   counts one add per account
//   POST   /api/packs/:id/report                hides a pack after 3 reporters
//   GET    /api/progress      PUT /api/progress {rev, data}        (signed in)
// Admins are the comma-separated emails in the optional ADMIN_EMAILS variable.
import { checkPack } from '../../js/packs.js';
import { getUser } from './auth.js';

export const REPORTS_TO_HIDE = 3, PACKS_PER_USER = 30, PACKS_PER_DAY = 10, PAGE = 24, MAX_SAVE = 400_000;
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS packs (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, author TEXT NOT NULL, title TEXT NOT NULL, about TEXT NOT NULL, color TEXT NOT NULL, emoji TEXT NOT NULL, words TEXT NOT NULL, word_count INTEGER NOT NULL, search TEXT NOT NULL, adds INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
  'CREATE INDEX IF NOT EXISTS idx_packs_new ON packs(hidden, created_at)',
  'CREATE INDEX IF NOT EXISTS idx_packs_top ON packs(hidden, adds)',
  'CREATE INDEX IF NOT EXISTS idx_packs_owner ON packs(owner_id)',
  'CREATE TABLE IF NOT EXISTS pack_adds (pack_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (pack_id, user_id))',
  'CREATE TABLE IF NOT EXISTS pack_reports (pack_id TEXT NOT NULL, user_id TEXT NOT NULL, reason TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (pack_id, user_id))',
  'CREATE TABLE IF NOT EXISTS progress (user_id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL)',
].join('\n');
const ready = new WeakMap();
function schema(db) { let p = ready.get(db); if (!p) { p = Promise.resolve(db.exec(SCHEMA)).catch((e) => { ready.delete(db); throw e; }); ready.set(db, p); } return p; }

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Cookie' } });
const fail = (status, code, message, extra) => json({ error: code, message, ...extra }, status);
async function readJson(request, max) {
  if (Number(request.headers.get('Content-Length')) > max || !request.body) return null;
  const rd = request.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > max) { await rd.cancel(); return null; } parts.push(value); }
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  try { return JSON.parse(new TextDecoder().decode(all)); } catch { return null; }
}
const row = (r, me) => ({ id: r.id, title: r.title, about: r.about, author: r.author, color: r.color, emoji: r.emoji, count: r.word_count, adds: r.adds, createdAt: r.created_at, mine: !!me && r.owner_id === me.id, hidden: !!r.hidden });
const COLS = 'id, owner_id, author, title, about, color, emoji, word_count, adds, hidden, created_at';
const isAdmin = (env, me) => !!me && !!me.email && !!me.emailVerified && String(env.ADMIN_EMAILS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean).includes(me.email.toLowerCase());

export async function handleApi(request, url, env) {
  const path = url.pathname; if (path !== '/api/progress' && path !== '/api/packs' && !path.startsWith('/api/packs/')) return null;
  if (!env.DB) return fail(503, 'off', 'Accounts are not set up on this server.');
  const m = request.method;
  // Only this site's own pages may change anything.
  if (m !== 'GET') { const o = request.headers.get('Origin'); if (!o || o !== url.origin) return fail(403, 'origin', 'This request came from another site.'); }
  try {
    await schema(env.DB); const me = await getUser(request, env);
    if (path === '/api/progress') return await progress(request, env, m, me);
    return await packs(request, url, env, m, me, path.slice('/api/packs'.length).split('/').filter(Boolean));
  } catch (err) { console.error(JSON.stringify({ at: 'api', path, message: err && err.message })); return fail(500, 'server', 'Something went wrong on the server. Try again.'); }
}

async function progress(request, env, m, me) {
  if (!me) return fail(401, 'signin', 'Sign in to save your progress.');
  const db = env.DB, get = () => db.prepare('SELECT rev, data, updated_at FROM progress WHERE user_id = ?').bind(me.id).first();
  if (m === 'GET') { const r = await get(); return json(r ? { rev: r.rev, data: JSON.parse(r.data), updatedAt: r.updated_at } : { rev: 0, data: null }); }
  if (m !== 'PUT') return fail(405, 'method', 'Not supported.');
  const body = await readJson(request, MAX_SAVE); if (!body || !Number.isInteger(body.rev) || !body.data || typeof body.data !== 'object' || Array.isArray(body.data)) return fail(400, 'bad', 'That save could not be read.');
  const now = new Date().toISOString(), data = JSON.stringify(body.data);
  const res = body.rev === 0 ? await db.prepare('INSERT INTO progress (user_id, rev, data, updated_at) VALUES (?, 1, ?, ?) ON CONFLICT(user_id) DO NOTHING').bind(me.id, data, now).run()
    : await db.prepare('UPDATE progress SET rev = rev + 1, data = ?, updated_at = ? WHERE user_id = ? AND rev = ?').bind(data, now, me.id, body.rev).run();
  if (res.meta.changes) return json({ rev: body.rev + 1 });
  // another device saved in between: hand back what is stored and let the player choose
  const r = await get(); return fail(409, 'newer', 'Another device saved first.', r ? { rev: r.rev, data: JSON.parse(r.data), updatedAt: r.updated_at } : { rev: 0, data: null });
}

async function packs(request, url, env, m, me, seg) {
  const db = env.DB, id = seg[0], need = () => fail(401, 'signin', 'Sign in first.');
  if (!id && m === 'GET') {
    const q = (url.searchParams.get('q') || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[%_\\]/g, ' ').trim().slice(0, 40), page = Math.min(200, Math.max(0, Math.trunc(Number(url.searchParams.get('page'))) || 0)), top = url.searchParams.get('sort') === 'top';
    const res = await db.prepare(`SELECT ${COLS} FROM packs WHERE hidden = 0 AND search LIKE ? ORDER BY ${top ? 'adds DESC, ' : ''}created_at DESC LIMIT ? OFFSET ?`).bind('%' + q + '%', PAGE + 1, page * PAGE).all();
    return json({ packs: res.results.slice(0, PAGE).map((r) => row(r, me)), more: res.results.length > PAGE });
  }
  if (id === 'mine' && m === 'GET') { if (!me) return need(); const res = await db.prepare(`SELECT ${COLS} FROM packs WHERE owner_id = ? ORDER BY created_at DESC`).bind(me.id).all(); return json({ packs: res.results.map((r) => row(r, me)) }); }
  const write = async (old) => {
    const body = await readJson(request, 32_000); if (!body) return fail(400, 'bad', 'That pack could not be read.');
    const { pack, errors } = checkPack(body); if (errors.length) return fail(422, 'fix', errors[0].message, { errors });
    const now = new Date().toISOString(), search = [pack.title, pack.about, pack.author, ...pack.words.flatMap((w) => [w.fr, w.en])].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe');
    if (old) { await db.prepare('UPDATE packs SET author = ?, title = ?, about = ?, color = ?, emoji = ?, words = ?, word_count = ?, search = ?, updated_at = ? WHERE id = ?').bind(pack.author, pack.title, pack.about, pack.color, pack.emoji, JSON.stringify(pack.words), pack.words.length, search, now, old.id).run(); return json({ id: old.id }); }
    const c = await db.prepare('SELECT COUNT(*) AS n, SUM(CASE WHEN created_at > ? THEN 1 ELSE 0 END) AS d FROM packs WHERE owner_id = ?').bind(new Date(Date.now() - 864e5).toISOString(), me.id).first();
    if (c.n >= PACKS_PER_USER) return fail(429, 'many', `You can publish up to ${PACKS_PER_USER} packs. Delete one to make room.`); if ((c.d || 0) >= PACKS_PER_DAY) return fail(429, 'slow', `You can publish ${PACKS_PER_DAY} packs a day. Come back tomorrow.`);
    const nid = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await db.prepare('INSERT INTO packs (id, owner_id, author, title, about, color, emoji, words, word_count, search, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(nid, me.id, pack.author, pack.title, pack.about, pack.color, pack.emoji, JSON.stringify(pack.words), pack.words.length, search, now, now).run();
    return json({ id: nid }, 201);
  };
  if (!id && m === 'POST') return me ? write(null) : need();
  if (!/^[a-z0-9]{16}$/.test(id || '')) return fail(404, 'gone', 'That pack does not exist.');
  const p = await db.prepare(`SELECT ${COLS}, words FROM packs WHERE id = ?`).bind(id).first(), own = p && me && p.owner_id === me.id, admin = isAdmin(env, me);
  if (!p || (p.hidden && !own && !admin)) return fail(404, 'gone', 'That pack is no longer available.');
  const act = seg[1];
  if (!act && m === 'GET') return json({ ...row(p, me), words: JSON.parse(p.words) });
  if (!me) return need();
  if (!act && m === 'PUT') return own ? write(p) : fail(403, 'owner', 'Only the author can change this pack.');
  if (!act && m === 'DELETE') { if (!own && !admin) return fail(403, 'owner', 'Only the author can delete this pack.'); await db.batch(['packs WHERE id', 'pack_adds WHERE pack_id', 'pack_reports WHERE pack_id'].map((t) => db.prepare(`DELETE FROM ${t} = ?`).bind(id))); return json({ ok: true }); }
  if (act === 'add' && m === 'POST') { const r = await db.prepare('INSERT INTO pack_adds (pack_id, user_id) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(id, me.id).run(); if (r.meta.changes && !own) await db.prepare('UPDATE packs SET adds = adds + 1 WHERE id = ?').bind(id).run(); return json({ ok: true }); }
  if (act === 'report' && m === 'POST') {
    if (own) return fail(400, 'own', 'This is your own pack. You can delete it instead.'); const b = (await readJson(request, 2000)) || {}, reason = ['rude', 'wrong', 'spam', 'other'].includes(b.reason) ? b.reason : 'other';
    await db.prepare('INSERT INTO pack_reports (pack_id, user_id, reason, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(id, me.id, reason, new Date().toISOString()).run();
    const c = await db.prepare('SELECT COUNT(*) AS n FROM pack_reports WHERE pack_id = ?').bind(id).first(); if (c.n >= REPORTS_TO_HIDE || admin) await db.prepare('UPDATE packs SET hidden = 1 WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }
  return fail(405, 'method', 'Not supported.');
}
