// Snow Shovel — the Learn road and its lessons. The teaching rules live in learn.js.
import { UNITS, ALL_WORDS, article, withArticle } from './french.js';
import * as L from './learn.js';
import { say, canSpeak } from './speech.js';
import { packWords } from './packs.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
/** A word's picture as HTML. */
export function pic(w, size = 120) {
  const i = w.img; let h = `<span class="tx">${esc(w.en)}</span>`;
  if (i && i[0] === '#') h = `<span class="sw" style="background:${i}"></span>`; else if (i && i[0] === '=') h = /^\d+$/.test(i.slice(1)) ? `<span class="nu">${i.slice(1)}</span>` : `<span class="em">${esc(i.slice(1))}</span>`; else if (i) h = `<img src="assets/sprites/w_${i}.webp" alt="" draggable="false">`;
  return `<span class="wp" style="--s:${size}px">${h}</span>`;
}
const gender = (w) => (/^[mf]/.test(w.g) ? `<span class="g ${w.g[0]}">${w.g[0] === 'm' ? 'masculine' : 'feminine'}</span>` : '');
const dots = (s) => '<span class="dots" aria-hidden="true">' + [1, 2, 3, 4, 5, 6].map((i) => `<i class="${s >= i ? 'on' : ''}"></i>`).join('') + '</span>';
const PRAISE = ['Oui !', 'Bravo !', 'Super !', 'Parfait !', 'Bien joué !', 'Génial !'];
const HOUSE = { pack: ['cafe', 'auberge', 'marche', 'ecole', 'boulangerie'] };

export class LearnUI {
  /** app: { el, get(), set(state), packs(), audio, toast, onExit(), onReward(n), onMarket(), scene } */
  constructor(app) {
    this.app = app; this.el = app.el; this.x = 0; this.s = null;
    this.el.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) this.act(b.dataset.do, b); });
    window.addEventListener('keydown', (e) => this.key(e));
  }
  get state() { return this.app.get(); }
  units() { return [...UNITS.map((u) => ({ ...u, sprite: 'b_' + u.house })), ...this.app.packs().map((p, i) => ({ id: 'pack-' + p.id, title: p.title, en: 'Word pack by ' + p.author, sprite: 'b_' + HOUSE.pack[i % 5], words: packWords(p), pack: true }))]; }
  pool() { return [...ALL_WORDS, ...this.app.packs().flatMap(packWords)]; }
  open() { this.el.hidden = false; this.s = null; this.road(); }
  close() { this.el.hidden = true; this.s = null; this.el.innerHTML = ''; }

  road() {
    const st = this.state, us = this.units(), now = Date.now(), W = Math.max(innerWidth, 250 + us.length * 268), H = innerHeight, y = (i) => H * (H < 620 ? 0.7 : 0.66) + Math.sin(i * 1.25) * Math.min(62, H * 0.07);
    const all = us.flatMap((u) => u.words), due = L.dueWords(st, all, now).length, known = all.filter((w) => L.isKnown(st, w.key)).length, met = all.filter((w) => L.isMet(st, w.key)).length;
    let next = us.findIndex((u) => u.words.some((w) => !L.isMet(st, w.key))); if (next < 0) next = 0; const X = (i) => 170 + i * 268;
    const pts = []; for (let i = -1; i <= us.length; i++) pts.push([X(i), y(i) + 44]); const curve = (dy) => pts.map(([a, b], i) => (i ? `S${a - 90} ${b + dy} ${a} ${b + dy}` : `M${a} ${b + dy}`)).join(' ');
    this.el.innerHTML = `<div class="learn-scroll" tabindex="-1"><div class="road" style="width:${W}px"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6d5ff"/><stop offset=".45" stop-color="#7f98e4"/><stop offset="1" stop-color="#33499f"/></linearGradient></defs>
      <path d="${curve(-92)} L${W + 300} ${H} L-300 ${H}Z" fill="#5a74c8" opacity=".55"/><path d="${curve(-52)} L${W + 300} ${H} L-300 ${H}Z" fill="url(#sn)"/><path d="${curve(26)}" fill="none" stroke="#4a62b6" stroke-width="46" stroke-linecap="round"/><path d="${curve(22)}" fill="none" stroke="#3a4a86" stroke-width="38" stroke-linecap="round"/><path d="${curve(22)}" fill="none" stroke="#8c97bd" stroke-width="30" stroke-linecap="round" stroke-dasharray="1 17" opacity=".55"/></svg>
      ${us.map((u, i) => { const m = L.mastery(st, u.words), d = L.dueWords(st, u.words, now).length, any = u.words.some((w) => L.isMet(st, w.key)); return `<button class="house${i === next ? ' next' : ''}${m >= 1 ? ' full' : ''}" type="button" data-do="unit" data-i="${i}" style="left:${X(i)}px;top:${y(i) + 82}px;--lit:${(any ? 0.35 + 0.65 * m : i === next ? 0.35 : 0).toFixed(2)}" aria-label="${esc(u.title)}, ${esc(u.en)}, ${Math.round(m * 100)} percent learned"><span class="halo"></span><span class="pix"><img src="assets/sprites/${u.sprite}.webp" alt="" draggable="false"></span>${d ? `<span class="due">${d} to review</span>` : ''}<span class="plate">${esc(u.title)}<small>${esc(u.en)}</small></span>${dots(Math.floor(m * 6 + 0.001))}</button>`; }).join('')}</div></div>
      <div class="learn-top"><button class="btn line small" type="button" data-do="exit">Menu</button><h2>Le chemin des mots</h2><div class="learn-stats"><span class="chip">${met} ${met === 1 ? 'word' : 'words'} met</span><span class="chip">${known} known</span>${st.streak.count ? `<span class="chip">${st.streak.count} day streak</span>` : ''}</div></div>
      <div class="learn-foot">${due ? `<button class="btn" type="button" data-do="review">Review ${due} ${due === 1 ? 'word' : 'words'}</button>` : `<button class="btn" type="button" data-do="unit" data-i="${next}">${met ? 'Continue' : 'Start'}: ${esc(us[next].title)}</button>`}<button class="btn line" type="button" data-do="book">My words</button><button class="btn line" type="button" data-do="market">Get more words</button></div>`;
    const sc = this.el.querySelector('.learn-scroll'); sc.scrollLeft = this.x || Math.max(0, X(next) - innerWidth / 2); const pan = () => { this.x = sc.scrollLeft; this.app.scene.pan = sc.scrollLeft; }; sc.addEventListener('scroll', pan); pan();
    sc.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { sc.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    // drag to look along the road, with a little glide after letting go
    let d = null, v = 0; sc.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { d = { x: e.clientX, l: sc.scrollLeft, m: 0 }; v = 0; } });
    sc.addEventListener('pointermove', (e) => { if (!d) return; const n = d.l - (e.clientX - d.x); v = n - sc.scrollLeft; d.m = Math.max(d.m, Math.abs(e.clientX - d.x)); if (d.m > 5) sc.classList.add('drag'); sc.scrollLeft = n; });
    const up = () => { if (!d) return; const moved = d.m > 5; d = null; setTimeout(() => sc.classList.remove('drag'), 0); if (moved) { const glide = () => { if (d || Math.abs(v) < 0.4 || !sc.isConnected) return; sc.scrollLeft += v; v *= 0.93; requestAnimationFrame(glide); }; glide(); } };
    sc.addEventListener('pointerup', up); sc.addEventListener('pointerleave', up); sc.addEventListener('click', (e) => { if (sc.classList.contains('drag')) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  act(what, b) {
    const A = this.app;
    if (what === 'exit') { A.audio.play('whoosh', { volume: 0.4 }); A.onExit(); } else if (what === 'market') A.onMarket();
    else if (what === 'unit') { const u = this.units()[+b.dataset.i]; this.begin(u, u.words, false); }
    else if (what === 'review') { const all = this.units().flatMap((u) => u.words); this.begin({ title: 'Review' }, L.dueWords(this.state, all, Date.now()), true); }
    else if (what === 'book') this.book(); else if (what === 'road') { this.s = null; this.road(); } else if (what === 'again') this.begin(this.unit, this.words, false);
    else if (what === 'say') this.speak(b.dataset.slow === '1'); else if (what === 'hear') say(b.dataset.fr); else if (what === 'pick') this.pick(b); else if (what === 'tile') this.tile(b); else if (what === 'check') this.typed(); else if (what === 'accent') { const i = this.el.querySelector('.type-in'), a = i.selectionStart; i.setRangeText(b.textContent, a, i.selectionEnd, 'end'); i.focus(); }
    else if (what === 'clear') this.uncover(); else if (what === 'next') this.next(); else if (what === 'met') { this.app.set(this.s.submit(this.state, true, Date.now())); this.next(); }
  }
  key(e) {
    if (this.el.hidden || document.querySelector('.shop-wrap:not([hidden])')) return; const typing = e.target.tagName === 'INPUT';
    if (e.key === 'Escape') { if (this.s || this.el.querySelector('.lesson')) this.act('road'); else this.act('exit'); return; }
    if (e.key === 'Enter') { const n = this.el.querySelector('[data-do=next], [data-do=met]:not([hidden]), [data-do=check]'); if (n && !(e.target.tagName === 'BUTTON' && e.target !== n)) { e.preventDefault(); n.click(); } return; }
    if (typing || !this.s || this.done) return; if (/^[1-4]$/.test(e.key)) { const p = this.el.querySelectorAll('.pick')[+e.key - 1]; if (p && !p.disabled) p.click(); }
    const q = this.s.current(); if (q && q.kind === 'spell' && e.key.length === 1) { const t = [...this.el.querySelectorAll('.tile:not(.used)')].find((x) => L.fold(x.textContent) === L.fold(e.key)); if (t) t.click(); } if (e.key === ' ' && q && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.speak(); }
  }
  begin(unit, words, review) { this.unit = unit; this.words = words; this.s = new L.Session(this.state, words, this.pool(), Date.now(), { reviewOnly: review, speech: canSpeak() }); this.bulbs = []; this.app.audio.play('whoosh', { volume: 0.5 }); this.show(); }
  speak(slow) { const q = this.s && this.s.current(), w = this.shown || (q && q.w); if (w && !say(withArticle(w), slow)) this.app.toast('No French voice on this device. The words still work without sound.', 3); }

  show() {
    const q = this.s.current(); if (!q) return this.finish(); this.done = false; this.shown = null; const w = q.w, full = withArticle(w), hear = canSpeak() ? `<button class="round-btn" type="button" data-do="say" aria-label="Hear it">${SPEAKER}</button>` : ''; let h = '';
    const choose = (inner, words) => `<div class="picks${words ? ' words' : ''}">${q.choices.map((c, i) => `<button class="pick" type="button" data-do="pick" data-k="${esc(c.key)}"><span class="k">${i + 1}</span>${inner(c)}</button>`).join('')}</div>`;
    if (q.kind === 'meet') h = `<p class="task">A new word is under the snow. Rub to clear it.</p><div class="rub">${pic(w, 236)}<canvas width="472" height="472"></canvas></div><div class="reveal off"><p class="big">${esc(full)} ${hear}</p><p>${esc(w.en)} ${gender(w)}</p><br><button class="btn" type="button" data-do="met">Got it</button></div><button class="btn text" type="button" data-do="clear" style="color:#55608f">Clear it for me</button>`;
    else if (q.kind === 'toPicture') h = `<p class="task">Which one is it?</p><p class="big">${esc(full)} ${hear}</p>` + choose((c) => pic(c, 134));
    else if (q.kind === 'toEnglish') h = `<p class="task">What does it mean?</p><p class="big">${esc(full)} ${hear}</p>` + choose((c) => esc(c.en), true);
    else if (q.kind === 'toWord') h = `<p class="task">What is this in French?${w.img ? ' <b>' + esc(w.en) + '</b>' : ''}</p><div style="height:170px;display:grid;place-items:center">${pic(w, 170).replace('class="wp"', 'class="wp" data-b').replace('--s:170px', '--s:170px;width:170px;height:170px')}</div>` + choose((c) => esc(withArticle(c)), true);
    else if (q.kind === 'listen') h = `<p class="task">Listen, then choose.</p><div class="hear"><button class="round-btn" type="button" data-do="say" aria-label="Hear it again">${SPEAKER}</button><button class="round-btn slow" type="button" data-do="say" data-slow="1">Slow</button></div>` + (q.choices.every((c) => c.img) ? choose((c) => pic(c, 134)) : choose((c) => esc(c.en), true));
    else if (q.kind === 'spell') { this.built = 0; this.slip = 0; h = `<p class="task">Spell it: <b>${esc(w.en)}</b></p><div style="height:140px;display:grid;place-items:center">${pic(w, 140).replace('--s:140px', '--s:140px;width:140px;height:140px')}</div><div class="spell">${[...w.fr].map((c) => (c === ' ' ? '<i style="width:14px"></i>' : '<span></span>')).join('')}</div><div class="tiles">${q.tiles.map((c) => `<button class="tile" type="button" data-do="tile">${esc(c)}</button>`).join('')}</div>`; }
    else h = `<p class="task">Write it in French: <b>${esc(w.en)}</b></p><div style="height:140px;display:grid;place-items:center">${pic(w, 140).replace('--s:140px', '--s:140px;width:140px;height:140px')}</div><input class="type-in" maxlength="34" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="fr" aria-label="Your answer in French"><div class="accents">${[...'éèêëàâçîïôœùû'].map((c) => `<button type="button" data-do="accent" tabindex="-1">${c}</button>`).join('')}</div><button class="btn" type="button" data-do="check">Check</button>`;
    const n = this.s.total, at = this.s.done; this.el.innerHTML = `<div class="lesson"><div class="lesson-top"><button class="btn line small" type="button" data-do="road">Stop</button><div class="bulbs" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${at}" aria-label="Lesson progress">${Array.from({ length: n }, (_, i) => `<i class="${i < at ? 'lit' : i === at ? 'now' : ''}"></i>`).join('')}</div></div><div class="card paper in">${h}</div></div>`;
    for (const b of this.el.querySelectorAll('.bulbs .lit')) { b.style.cssText = 'background:#ffc862;box-shadow:0 0 10px 2px rgba(255,186,84,.8)'; }
    if (q.kind === 'meet') this.rub(); if (q.kind === 'listen' || q.kind === 'toPicture') setTimeout(() => { if (this.s && this.s.current() === q) say(full); }, 260); if (q.kind === 'type') this.el.querySelector('.type-in').focus(); if (q.kind === 'meet') { this.shown = w; }
  }
  /** The first meeting: rub the snow off the picture. */
  rub() {
    const c = this.el.querySelector('.rub canvas'), g = c.getContext('2d', { willReadFrequently: true }), N = 472, gr = g.createLinearGradient(0, 0, 0, N); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#cddafc'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 90; i++) { const x = Math.random() * N, y = Math.random() * N, r = 24 + Math.random() * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? 'rgba(255,255,255,.5)' : 'rgba(150,178,240,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 70; i++) g.fillRect(Math.random() * N, Math.random() * N, 2, 2);
    g.globalCompositeOperation = 'destination-out'; let last = null, moves = 0; const at = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * N, (e.clientY - r.top) / r.height * N]; };
    const wipe = (e) => { const [x, y] = at(e); if (last) { const d = Math.hypot(x - last[0], y - last[1]), n = Math.max(1, Math.ceil(d / 14)); for (let i = 0; i <= n; i++) { const X = last[0] + (x - last[0]) * i / n, Y = last[1] + (y - last[1]) * i / n, q = g.createRadialGradient(X, Y, 18, X, Y, 58); q.addColorStop(0, 'rgba(0,0,0,.9)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(X, Y, 58, 0, 7); g.fill(); } this.app.audio.play('swoosh', { volume: 0.12, throttleMs: 260 }); if (++moves % 6 === 0) { const a = g.getImageData(0, 0, N, N).data; let k = 0; for (let i = 3; i < a.length; i += 4 * 97) if (a[i] < 90) k++; if (k / (a.length / (4 * 97)) > 0.42) this.uncover(); } } last = [x, y]; };
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); last = at(e); wipe(e); }); c.addEventListener('pointermove', wipe); c.addEventListener('pointerleave', () => { last = null; });
  }
  uncover() { const c = this.el.querySelector('.rub canvas'); if (!c || c.dataset.off) return; c.dataset.off = 1; c.style.opacity = 0; c.style.pointerEvents = 'none'; this.el.querySelector('.reveal').classList.remove('off'); this.el.querySelector('[data-do=clear]').style.visibility = 'hidden'; this.app.audio.play('found', { volume: 0.45 }); setTimeout(() => say(withArticle(this.shown)), 180); }

  pick(b) { const q = this.s.current(), ok = b.dataset.k === q.w.key; for (const p of this.el.querySelectorAll('.pick')) { p.disabled = true; const me = q.choices.find((c) => c.key === p.dataset.k); if (p.dataset.k === q.w.key) p.classList.add('ok'); else p.classList.add(p === b ? 'no' : 'dim'); if ((q.kind === 'toPicture' || q.kind === 'listen') && (p === b || p.dataset.k === q.w.key)) p.insertAdjacentHTML('beforeend', `<span class="cap">${esc(withArticle(me))}</span>`); } this.verdict(ok); }
  tile(b) {
    const q = this.s.current(), l = [...q.w.fr.replace(/ /g, '')], sp = this.el.querySelectorAll('.spell span'); if (b.textContent === l[this.built]) { sp[this.built].textContent = b.textContent; sp[this.built].classList.add('in'); b.classList.add('used'); this.built++; this.app.audio.play('coin', { volume: 0.35, rate: 0.9 + this.built * 0.06 }); if (this.built === l.length) this.verdict(this.slip < 3, this.slip >= 3 ? 'Nearly. Let\'s practise the spelling once more.' : ''); }
    else { this.slip++; b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); this.app.audio.play('bell', { volume: 0.2, rate: 0.7 }); }
  }
  typed() { const i = this.el.querySelector('.type-in'), q = this.s.current(); if (!i.value.trim()) { i.focus(); return; } const r = L.checkTyped(i.value, q.w); i.disabled = true; this.el.querySelector('.accents').hidden = true; this.el.querySelector('[data-do=check]').hidden = true; this.el.querySelector('[data-do=check]').removeAttribute('data-do'); this.verdict(r !== 'wrong', r === 'accent' ? 'Right letters. Watch the accents: ' + q.w.fr : ''); }
  verdict(ok, note = '') {
    if (this.done) return; this.done = true; const q = this.s.current(), w = q.w, before = L.stepOf(this.state, w.key); this.shown = w; this.app.set(this.s.submit(this.state, ok, Date.now())); const after = L.stepOf(this.state, w.key), card = this.el.querySelector('.card');
    this.app.audio.play(ok ? 'found' : 'bell', { volume: ok ? 0.5 : 0.3, rate: ok ? 1 : 0.75 }); if (!ok) card.classList.remove('in'), card.classList.add('shake'); if (q.kind !== 'listen' && q.kind !== 'toPicture') say(withArticle(w)); else if (!ok) say(withArticle(w));
    const b = this.el.querySelectorAll('.bulbs i')[this.s.done - 1]; if (b) { b.classList.remove('now'); if (ok) b.classList.add('on'); }
    card.insertAdjacentHTML('beforeend', `<div class="verdict${ok ? '' : ' no'}" role="status"><div><b>${ok ? PRAISE[this.s.done % PRAISE.length] : esc(withArticle(w))}</b><br>${note ? esc(note) : ok ? `${esc(withArticle(w))} is “${esc(w.en)}”.${after >= L.KNOWN && before < L.KNOWN ? ' You know this one now!' : ''}` : `That means “${esc(w.en)}”. It will come back in a moment.`}</div><button class="btn" type="button" data-do="next">Continue</button></div>`);
    const v = card.querySelector('.verdict'); v.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); v.querySelector('button').focus({ preventScroll: true });
  }
  next() { if (this.s.finished) this.finish(); else this.show(); }
  finish() {
    const s = this.s, now = Date.now(), first = L.dayKey(now) !== this.state.streak.day; this.app.set(L.finishSession(this.state, now)); const st = this.state, list = [...s.gained].map((k) => this.words.find((w) => w.key === k)).filter(Boolean), frost = 4 + s.right + (first ? 10 : 0); this.app.onReward(frost, s); this.app.audio.play('fanfare', { volume: 0.55 }); this.s = null;
    const more = this.unit.words && this.words.some((w) => !L.isMet(st, w.key));
    this.el.innerHTML = `<div class="lesson"><div class="card paper in sum"><h3>${s.missed.size ? 'Bien joué !' : 'Sans faute !'}</h3><p>${s.asked ? `${s.right} of ${s.asked} right. ` : ''}You earned ✦ ${frost} frost for your wardrobe.</p><div class="got">${list.slice(0, 10).map((w, i) => `<div style="--i:${i}">${pic(w, 84)}${esc(withArticle(w))}${dots(Math.min(6, L.stepOf(st, w.key)))}</div>`).join('')}</div><p>${st.streak.count > 1 ? `That's ${st.streak.count} days in a row. ` : ''}Each lamp is one step toward knowing a word for good.</p><br><div class="acts">${more ? '<button class="btn" type="button" data-do="again">Keep going</button>' : ''}<button class="btn${more ? ' line' : ''}" type="button" data-do="road">Back to the road</button></div></div></div>`;
  }
  book() {
    const st = this.state, us = this.units().filter((u) => u.words.some((w) => L.isMet(st, w.key)));
    this.el.insertAdjacentHTML('beforeend', `<div class="lesson"><div class="shop-panel wide-panel"><div class="shop-head"><h2 class="shop-title">My words</h2><button class="btn small" type="button" data-do="road">Close</button></div>${us.length ? us.map((u) => `<h3 class="book-h">${esc(u.title)}</h3><div class="book">${u.words.filter((w) => L.isMet(st, w.key)).map((w) => `<button class="entry" type="button" data-do="hear" data-fr="${esc(withArticle(w))}">${pic(w, 50)}<span><b>${esc(withArticle(w))}</b><small>${esc(w.en)}</small>${dots(Math.min(6, L.stepOf(st, w.key)))}</span></button>`).join('')}</div>`).join('') : '<div class="empty"><h3>No words yet</h3>Start the first house on the road and your words will be kept here.</div>'}</div></div>`);
  }
}
export { article };
