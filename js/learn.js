// Snow Shovel — the learning engine. Pure logic, no DOM; tested in test/learn.test.mjs.
//
// Every word climbs six steps. Each step asks for a little more from memory:
//   0 meet it · 1 word → picture · 2 picture → word · 3 hear it · 4 spell it · 5 type it · 6 known
// After a correct answer the word rests for longer each time (spaced review), so it
// comes back just before it would be forgotten. A miss drops it back one step.

export const STEPS = ['meet', 'toPicture', 'toWord', 'listen', 'spell', 'type'];
export const KNOWN = 6;
const MIN = 60e3, DAY = 864e5;
export const REST = [0, 10 * MIN, 10 * MIN, 12 * 36e5, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY, 90 * DAY];

export function newLearn() { return { v: 1, words: {}, sessions: 0, right: 0, wrong: 0, streak: { day: '', count: 0, best: 0 } }; }
const int = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };

export function sanitizeLearn(raw) {
  const out = newLearn(); if (!raw || typeof raw !== 'object') return out;
  if (raw.words && typeof raw.words === 'object') for (const [k, w] of Object.entries(raw.words).slice(0, 4000)) {
    if (k.length > 90 || k === '__proto__' || !w || typeof w !== 'object') continue;
    out.words[k] = { s: int(w.s, 0, REST.length - 1), due: int(w.due, 0, 9e15), ok: int(w.ok, 0, 1e6), miss: int(w.miss, 0, 1e6) };
  }
  for (const k of ['sessions', 'right', 'wrong']) out[k] = int(raw[k], 0, 1e9);
  const t = raw.streak || {}; out.streak = { day: /^\d{4}-\d\d-\d\d$/.test(t.day) ? t.day : '', count: int(t.count, 0, 1e5), best: int(t.best, 0, 1e5) };
  return out;
}
export const stepOf = (st, key) => (st.words[key] ? st.words[key].s : 0);
export const isKnown = (st, key) => stepOf(st, key) >= KNOWN;
export const isMet = (st, key) => stepOf(st, key) >= 1;

/** 0..1 for a list of words: how far up the six steps they are. */
export function mastery(st, words) { if (!words.length) return 0; return words.reduce((a, w) => a + Math.min(KNOWN, stepOf(st, w.key)), 0) / (words.length * KNOWN); }
export function dueWords(st, words, now) { return words.filter((w) => st.words[w.key] && st.words[w.key].s > 0 && st.words[w.key].due <= now).sort((a, b) => st.words[a.key].due - st.words[b.key].due); }

/** Records an answer and returns a new state. `quick` answers come from Free Play and move a word at most one step a rest. */
export function answer(st, key, right, now, quick = false) {
  const w = st.words[key] || { s: 0, due: 0, ok: 0, miss: 0 }, early = quick && w.s > 0 && w.due > now;
  const s = right ? (early ? w.s : Math.min(REST.length - 1, w.s + 1)) : Math.max(1, w.s - 1);
  return { ...st, right: st.right + (right ? 1 : 0), wrong: st.wrong + (right ? 0 : 1), words: { ...st.words, [key]: { s, due: early && right ? w.due : now + (right ? REST[s] : MIN), ok: w.ok + (right ? 1 : 0), miss: w.miss + (right ? 0 : 1) } } };
}
export function dayKey(d) { const t = new Date(d); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); }
export function finishSession(st, now) {
  const today = dayKey(now), y = new Date(now); y.setDate(y.getDate() - 1); const t = st.streak, count = t.day === today ? t.count : t.day === dayKey(y) ? t.count + 1 : 1;
  return { ...st, sessions: st.sessions + 1, streak: { day: today, count, best: Math.max(t.best, count) } };
}

export const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/Œ/g, 'oe').replace(/æ/g, 'ae').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
/** 'right', 'accent' (right letters, missing accents) or 'wrong'. A correct or missing article is fine. */
export function checkTyped(input, w) {
  const strip = (s) => s.replace(/[’`]/g, "'").trim().toLowerCase().replace(/^(le |la |les |l'|un |une |des )/, '').replace(/\s+/g, ' ').normalize('NFC');
  const a = strip(String(input)), b = strip(w.fr); if (!a) return 'wrong'; if (a === b) return 'right';
  return fold(a) === fold(b) ? 'accent' : 'wrong';
}
export function shuffle(a, rand = Math.random) { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }

/** Wrong choices that look different from the answer, same unit first. */
export function distractors(w, unitWords, pool, n, rand = Math.random) {
  const ok = (o) => o.key !== w.key && fold(o.fr) !== fold(w.fr) && fold(o.en) !== fold(w.en), out = [];
  for (const o of [...shuffle(unitWords.filter(ok), rand), ...shuffle(pool.filter(ok), rand)]) if (out.length < n && !out.some((q) => q.key === o.key || fold(q.fr) === fold(o.fr) || fold(q.en) === fold(o.en))) out.push(o);
  return out;
}
/** Letters to tap for the spelling step: the word plus a few decoys. */
export function letterTiles(fr, rand = Math.random) { const l = [...fr.replace(/ /g, '')], extra = shuffle([...'aeioulnrst'].filter((c) => !l.includes(c)), rand).slice(0, l.length < 5 ? 3 : 2); return shuffle([...l, ...extra], rand); }

/**
 * One lesson. New words are met first and practised straight away; words that are
 * due come mixed in. A missed word returns a few questions later until it is right.
 */
export class Session {
  constructor(st, words, pool, now, o = {}) {
    this.pool = pool; this.words = words; this.rand = o.rand || Math.random; this.speech = o.speech !== false; this.done = 0; this.missed = new Set(); this.right = 0; this.asked = 0; this.gained = new Set();
    const due = dueWords(st, words, now).slice(0, o.reviewOnly ? 12 : 6), fresh = o.reviewOnly ? [] : words.filter((w) => !st.words[w.key] || st.words[w.key].s === 0).slice(0, o.maxNew || 4);
    let queue = []; const add = (w, step) => queue.push({ w, step });
    for (let i = 0; i < fresh.length; i += 2) { const two = fresh.slice(i, i + 2); two.forEach((w) => add(w, 0)); shuffle(two, this.rand).forEach((w) => add(w, 1)); }
    shuffle(fresh, this.rand).forEach((w) => add(w, 2));
    due.forEach((w, i) => queue.splice(Math.min(queue.length, 2 + i * 3), 0, { w, step: Math.min(5, st.words[w.key].s) }));
    // nothing new and nothing due: practise the weakest words anyway
    if (!queue.length) shuffle(words, this.rand).sort((a, b) => stepOf(st, a.key) - stepOf(st, b.key)).slice(0, 8).forEach((w) => add(w, Math.min(5, Math.max(1, stepOf(st, w.key)))));
    this.queue = queue; this.total = queue.length;
  }
  get finished() { return !this.queue.length; }
  /** The question on screen, with its choices. Stable until `submit`. */
  current() {
    if (this.finished) return null; const q = this.queue[0]; if (q.kind) return q;
    let kind = STEPS[q.step]; const pic = !!q.w.img, near = this.words.length > 3 ? this.words : this.pool;
    if (kind === 'listen' && !this.speech) kind = 'toWord'; if (kind === 'toPicture' && (!pic || near.filter((o) => o.img).length < 4)) kind = 'toEnglish'; if (kind === 'spell' && [...q.w.fr].length > 12) kind = 'type';
    q.kind = kind; if (kind === 'spell') q.tiles = letterTiles(q.w.fr, this.rand);
    if (['toPicture', 'toWord', 'listen', 'toEnglish'].includes(kind)) { const need = kind === 'toPicture' ? (o) => o.img : () => true; q.choices = shuffle([q.w, ...distractors(q.w, near.filter(need), this.pool.filter(need), 3, this.rand)], this.rand); }
    return q;
  }
  /** Applies an answer; returns the new learning state. Retries never climb a step. */
  submit(st, right, now) {
    const q = this.queue.shift(); this.done++; if (q.kind !== 'meet') { this.asked++; if (right) this.right++; }
    if (!right) { this.missed.add(q.w.key); this.queue.splice(Math.min(3, this.queue.length), 0, { w: q.w, step: q.step, retry: true }); this.total++; return answer(st, q.w.key, false, now); }
    if (q.retry) return { ...st, right: st.right + 1 };
    if (q.kind === 'meet') return st.words[q.w.key] ? st : { ...st, words: { ...st.words, [q.w.key]: { s: 0, due: now, ok: 0, miss: 0 } } };
    this.gained.add(q.w.key); return answer(st, q.w.key, true, now);
  }
}

/** Picks a word for Free Play: due first, then met, then new. */
export function pickHuntWord(st, words, now, rand = Math.random, avoid = null) {
  const pool = words.filter((w) => w.key !== avoid), due = dueWords(st, pool, now); if (due.length && rand() < 0.65) return due[Math.floor(rand() * Math.min(5, due.length))];
  const met = pool.filter((w) => isMet(st, w.key)); if (met.length > 5 && rand() < 0.6) return met[Math.floor(rand() * met.length)];
  const fresh = pool.filter((w) => !isMet(st, w.key)); const from = fresh.length ? fresh.slice(0, 10) : pool; return from[Math.floor(rand() * from.length)] || null;
}
