// Snow Shovel — word packs: one set of rules shared by the pack maker, the
// marketplace server and the tests.
import { fold } from './learn.js';
export const PACK_LIMITS = { title: 40, about: 140, author: 16, minWords: 4, maxWords: 40, fr: 30, en: 40 };
export const PACK_COLORS = ['#1d3f9b', '#1f6b4f', '#9b2f2a', '#7a3f8f', '#b0641a', '#23697a'];

// Whole words only, so ordinary words that merely contain one are fine. The French
// list checks French text and the English list English text ("bite", "phoque", …).
const EN = 'fuck fucker fucking fucked motherfucker shit shitty bullshit bitch bitches asshole arsehole bastard cunt dick dickhead cock pussy whore slut wank wanker twat prick piss pissed nigger nigga faggot fag retard retarded tranny chink spic kike dyke rape rapist porn porno sex sexy penis vagina boob boobs tits titties cum dildo hentai nude nudes nazi hitler kys'.split(' ');
const FR = 'merde merdeux putain pute putes salope salopes salaud connard connards connasse encule enculer enculee foutre bordel bite bites couille couilles chatte nique niquer ntm fdp pd pede tapette gouine negre negro bougnoule bicot youpin tabarnak tabarnac calisse crisse ciboire esti ostie osti viarge plotte branler branleur branlette sexe penis vagin nichon nichons porno viol violeur nazi hitler'.split(' ');
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const deleet = (s) => fold(s).replace(/[0134578@$!]/g, (c) => LEET[c] || c), HARD = /(fuck|nigg|faggot|encul|tabarn|motherf|hitler|porn)/;
/** True when text holds a blocked word. lang: 'fr', 'en' or 'any'. */
export function isBlocked(text, lang = 'any') {
  const list = lang === 'fr' ? FR : lang === 'en' ? EN : [...EN, ...FR.filter((w) => w !== 'bite' && w !== 'bites' && w !== 'chatte')], set = new Set(list), t = deleet(text), toks = t.split(/[^a-z]+/).filter(Boolean);
  if (toks.some((k) => set.has(k)) || HARD.test(t.replace(/[^a-z]/g, ''))) return true;
  // "f u c k" and "f.u.c.k"
  return /(?:\b[a-z][^a-z]+){3,}[a-z]\b/.test(t) && [...set].some((w) => w.length > 3 && toks.filter((k) => k.length === 1).join('').includes(w));
}
const clean = (v, n) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '');
const isPic = (s) => { const g = [...s]; return g.length > 0 && g.length <= 10 && /\p{Extended_Pictographic}/u.test(s) && !/[a-z0-9<>&"']/i.test(s); };

/** Cleans a pack. Returns { pack, errors: [{ row, message }] }; row is -1 for the pack itself. */
export function checkPack(raw) {
  const errors = [], bad = (row, message) => errors.push({ row, message }), r = raw && typeof raw === 'object' ? raw : {}, L = PACK_LIMITS;
  const pack = { title: clean(r.title, L.title), about: clean(r.about, L.about), author: clean(r.author, L.author) || 'Shoveler', color: PACK_COLORS.includes(r.color) ? r.color : PACK_COLORS[0], emoji: isPic(clean(r.emoji, 20)) ? clean(r.emoji, 20) : '❄️', words: [] };
  if (pack.title.length < 3) bad(-1, 'Give the pack a name of at least 3 letters.');
  if ([pack.title, pack.about, pack.author].some((t) => isBlocked(t))) bad(-1, 'The name or description has a word that is not allowed here.');
  const seen = new Set();
  (Array.isArray(r.words) ? r.words.slice(0, L.maxWords + 1) : []).forEach((w, i) => {
    let fr = clean(w && w.fr, L.fr); const en = clean(w && w.en, L.en); let g = w && ['m', 'f', 'l'].includes(w.g) ? w.g : ''; if (!fr && !en) return;
    // people often type the article; keep it as the gender instead
    const a = /^(le|un|la|une)\s+(.+)$/i.exec(fr); if (a) { fr = a[2]; g = /^(le|un)$/i.test(a[1]) ? 'm' : 'f'; } else if (/^l['’]\S/i.test(fr)) { fr = fr.slice(2); g = g || 'l'; }   // l' hides the gender, so just keep the article
    if (!fr) return bad(i, 'Add the French word.'); if (!en) return bad(i, 'Add the English meaning.');
    if (!/^[\p{L}\p{M}' ’-]+$/u.test(fr)) return bad(i, 'Use letters only in the French word.');
    if (isBlocked(fr, 'fr') || isBlocked(en, 'en')) return bad(i, 'This word is not allowed here.');
    if (seen.has(fold(fr))) return bad(i, 'This word is already in the pack.'); seen.add(fold(fr));
    const pic = clean(w.pic, 20); pack.words.push({ fr, en, g, pic: isPic(pic) ? pic : '' });
  });
  if (pack.words.length > L.maxWords) bad(-1, 'A pack can hold up to ' + L.maxWords + ' words.'); if (pack.words.length < L.minWords && !errors.some((e) => e.row >= 0)) bad(-1, 'Add at least ' + L.minWords + ' words.');
  return { pack, errors };
}
/** Pack words in the shape the learning engine uses. */
export function packWords(p) { return p.words.map((w) => ({ key: 'p' + p.id + ':' + w.fr, fr: w.fr, en: w.en, g: w.g || '', img: w.pic ? '=' + w.pic : null, alt: [] })); }
