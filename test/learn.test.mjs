import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import { UNITS, ALL_WORDS, article, withArticle } from '../js/french.js';
import * as L from '../js/learn.js'; import { checkPack, isBlocked, packWords } from '../js/packs.js'; import { BUILDINGS } from '../js/village.js';
const seq = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647; const T = new Date(2026, 11, 26, 12).getTime(), H = 36e5;
const w = (fr) => ALL_WORDS.find((x) => x.fr === fr);

test('built-in words: unique, complete, and every picture exists', () => {
  assert.equal(new Set(ALL_WORDS.map((x) => x.key)).size, ALL_WORDS.length); assert.ok(ALL_WORDS.length >= 95); assert.equal(new Set(UNITS.map((u) => u.house)).size, UNITS.length);
  for (const u of UNITS) { assert.ok(BUILDINGS.some((b) => b.id === u.house), u.house); assert.ok(u.words.length >= 4); }
  for (const x of ALL_WORDS) { assert.ok(x.fr && x.en); if (x.img && !/^[#=]/.test(x.img)) assert.ok(existsSync(new URL('../assets/sprites/w_' + x.img + '.webp', import.meta.url)), x.img); }
});
test('articles follow gender, elision, aspirated h and plurals', () => {
  assert.equal(withArticle(w('pomme')), 'la pomme'); assert.equal(withArticle(w('chat')), 'le chat'); assert.equal(withArticle(w('œuf')), "l'œuf"); assert.equal(withArticle(w('étoile')), "l'étoile");
  assert.equal(withArticle(w('hibou')), 'le hibou'); assert.equal(withArticle(w('horloge')), "l'horloge"); assert.equal(withArticle(w('ciseaux')), 'les ciseaux'); assert.equal(article(w('rouge')), '');
});
test('typed answers: accents are forgiven but reported, articles are optional', () => {
  assert.equal(L.checkTyped('Fenêtre', w('fenêtre')), 'right'); assert.equal(L.checkTyped('la fenetre', w('fenêtre')), 'accent'); assert.equal(L.checkTyped("l’œuf", w('œuf')), 'right'); assert.equal(L.checkTyped('oeuf', w('œuf')), 'accent'); assert.equal(L.checkTyped('chien', w('chat')), 'wrong'); assert.equal(L.checkTyped(' ', w('chat')), 'wrong');
});
test('rests grow after right answers and a miss drops one step', () => {
  let s = L.newLearn(), t = T, last = 0; for (let i = 0; i < 9; i++) { s = L.answer(s, 'k', true, t); const gap = s.words.k.due - t; assert.ok(gap >= last); last = gap; t = s.words.k.due; }
  assert.ok(L.isKnown(s, 'k')); const before = s.words.k.s; s = L.answer(s, 'k', false, t); assert.equal(s.words.k.s, before - 1); assert.ok(s.words.k.due - t <= 60e3);
});
test('Free Play answers cannot rush a resting word up the ladder', () => { let s = L.answer(L.newLearn(), 'k', true, T, true); assert.equal(s.words.k.s, 1); for (let i = 0; i < 20; i++) s = L.answer(s, 'k', true, T + i, true); assert.equal(s.words.k.s, 1); s = L.answer(s, 'k', true, T + H, true); assert.equal(s.words.k.s, 2); });
test('a lesson meets new words first, always offers the answer once, repeats misses and ends', () => {
  const u = UNITS[1]; let st = L.newLearn(); const s = new L.Session(st, u.words, ALL_WORDS, T, { rand: seq() }); assert.equal(s.current().kind, 'meet'); let n = 0, missed = null, again = 0; const met = new Set();
  while (!s.finished) { const q = s.current(); assert.equal(s.current(), q); if (q.kind === 'meet') met.add(q.w.key); else assert.ok(met.has(q.w.key)); if (q.choices) { assert.equal(q.choices.length, 4); assert.equal(q.choices.filter((c) => c.key === q.w.key).length, 1); assert.equal(new Set(q.choices.map((c) => c.fr)).size, 4); } if (missed === q.w.key && q.retry) again++; const wrong = !missed && q.kind !== 'meet'; if (wrong) missed = q.w.key; st = s.submit(st, !wrong, T + n++ * 1000); assert.ok(n < 60); }
  assert.equal(again, 1); assert.equal(met.size, 4); assert.ok(s.right >= 7); for (const k of met) assert.ok(L.stepOf(st, k) >= 1);
});
test('a perfect learner reaches every step and knows a unit', () => {
  const u = UNITS[0]; let st = L.newLearn(), t = T; const kinds = new Set(); for (let i = 0; i < 40 && L.mastery(st, u.words) < 1; i++) { const s = new L.Session(st, u.words, ALL_WORDS, t, { rand: seq(i + 3) }); while (!s.finished) { kinds.add(s.current().kind); st = s.submit(st, true, t += 4000); } st = L.finishSession(st, t); t += 26 * H; }
  assert.equal(L.mastery(st, u.words), 1); assert.deepEqual([...kinds].sort(), ['listen', 'meet', 'spell', 'toPicture', 'toWord', 'type']);
});
test('without a French voice nothing asks you to listen', () => { let st = L.newLearn(); for (const x of UNITS[0].words) st.words[x.key] = { s: 3, due: 0, ok: 3, miss: 0 }; const s = new L.Session(st, UNITS[0].words, ALL_WORDS, T, { speech: false, rand: seq() }); while (!s.finished) { assert.notEqual(s.current().kind, 'listen'); st = s.submit(st, true, T); } });
test('spelling tiles always contain the word', () => { for (const x of ALL_WORDS) { const t = L.letterTiles(x.fr, seq()); for (const c of x.fr.replace(/ /g, '')) { const i = t.indexOf(c); assert.ok(i >= 0, x.fr); t.splice(i, 1); } } });
test('daily streak counts days, not lessons', () => { let s = L.finishSession(L.newLearn(), T); s = L.finishSession(s, T + H); assert.equal(s.streak.count, 1); s = L.finishSession(s, T + 24 * H); assert.equal(s.streak.count, 2); s = L.finishSession(s, T + 96 * H); assert.equal(s.streak.count, 1); assert.equal(s.streak.best, 2); });
test('damaged saves are repaired', () => { const s = L.sanitizeLearn({ words: { a: { s: 99, due: 'x' }, b: null }, right: -4, streak: 'no' }); assert.equal(s.words.a.s, L.REST.length - 1); assert.equal(s.words.a.due, 0); assert.ok(!s.words.b); assert.equal(s.right, 0); assert.deepEqual(L.sanitizeLearn(null), L.newLearn()); });
const good = (o = {}) => ({ title: 'Ma cuisine', words: [{ fr: 'la fourchette', en: 'fork', pic: '🍴' }, { fr: 'un couteau', en: 'knife' }, { fr: 'cuillère', en: 'spoon' }, { fr: "l'assiette", en: 'plate' }], ...o });
test('packs: articles become gender, good packs pass', () => { const { pack, errors } = checkPack(good()); assert.deepEqual(errors, []); assert.equal(pack.words[0].fr, 'fourchette'); assert.equal(pack.words[0].g, 'f'); assert.equal(pack.words[1].g, 'm'); assert.equal(pack.words[3].fr, 'assiette'); assert.equal(withArticle(pack.words[3]), "l'assiette"); assert.equal(checkPack(pack).pack.words[3].g, 'l'); assert.equal(packWords({ ...pack, id: 'x' })[0].img, '=🍴'); });
test('packs: markup, blocked words, duplicates and short packs are refused', () => {
  assert.ok(!checkPack(good({ title: '<b>Salut</b>' })).pack.title.includes('<')); assert.ok(checkPack(good({ title: 'Sh1t words' })).errors.length); assert.ok(checkPack(good({ words: good().words.slice(0, 2) })).errors.length);
  const d = good(); d.words.push({ fr: 'Couteau', en: 'blade' }); assert.equal(checkPack(d).errors[0].row, 4); const e = good(); e.words[1].fr = 'putain'; assert.equal(checkPack(e).errors[0].row, 1); assert.equal(checkPack(good({ emoji: 'javascript' })).pack.emoji, '❄️'); assert.ok(checkPack(null).errors.length);
});
test('the word filter leaves ordinary words alone', () => { for (const t of ['phoque', 'Scunthorpe', 'class', 'con carne', 'cocktail', 'assiette', 'passé', 'pêche', 'grape', 'Les animaux du Québec']) assert.ok(!isBlocked(t), t); assert.ok(!isBlocked('to bite', 'en')); for (const t of ['f u c k', 'F.u.c.k', 'fuuck fuck', 'enculé', 'TABARNAK']) assert.ok(isBlocked(t), t); });
