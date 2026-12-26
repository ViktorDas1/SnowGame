// Snow Shovel — French word hunts in Free Play. Three kinds share one card:
//   find   read « la pomme », dig up the apple
//   hear   the word is spoken, dig up the match
//   spell  dig up the letters and build the word
import { withArticle } from './french.js';
import { distractors, fold, shuffle } from './learn.js';

export class WordHunt {
  /** env: { place(n, radius) -> [{x,y}], say, canSpeak, onWord(word, right), onDone(hunt), onStart(hunt), sound, float(x,y,text,color), art } */
  constructor(env) { this.env = env; this.h = null; this.t = 0; this.wait = 14; this.last = null; this.kindAt = 0; }
  get active() { return !!this.h; }
  start(word, pool, rand = Math.random) {
    if (!word) return false; const pics = pool.filter((w) => w.img), kinds = [];
    if (word.img && pics.length >= 4) { kinds.push('find'); if (this.env.canSpeak()) kinds.push('hear'); }
    if ([...word.fr].length <= 9 && !/[ '-]/.test(word.fr)) kinds.push('spell');
    if (!kinds.length) return false; const kind = kinds[this.kindAt++ % kinds.length];
    const items = kind === 'spell' ? shuffle([...word.fr], rand).map((c) => ({ c })) : shuffle([word, ...distractors(word, pics, pics, 3, rand)], rand).map((w) => ({ w }));
    const spots = this.env.place(items.length, kind === 'spell' ? 330 : 420); if (spots.length < items.length) return false;
    items.forEach((it, i) => Object.assign(it, spots[i], { state: 'buried', a: 0, seed: i * 7.3 }));
    this.h = { kind, word, items, built: 0, misses: 0, left: kind === 'spell' ? 150 : 110, time: 0, ended: 0 }; this.last = word.key; this.env.onStart(this.h);
    if (kind !== 'spell') this.env.say(withArticle(word)); return true;
  }
  stop() { this.h = null; this.wait = 20; }
  _end(won) { const h = this.h; h.ended = 0.001; h.won = won; this.env.onWord(h.word, won && h.misses < (h.kind === 'spell' ? 99 : 1)); this.env.onDone(h); }
  /** depthAt tells how much snow still covers a point. */
  update(dt, px, py, reach, depthAt) {
    this.t += dt; const h = this.h; if (!h) { this.wait -= dt; return; }
    for (const it of h.items) if (it.state !== 'buried') it.a += dt;
    if (h.ended) { h.ended += dt; if (h.ended > 2.6) this.stop(); return; }
    h.time += dt; h.left -= dt; if (h.left <= 0) return this._end(false);
    for (const it of h.items) {
      if (it.state === 'buried' && depthAt(it.x, it.y) < 0.4) { it.state = 'found'; it.a = 0; if (h.kind !== 'spell') return this._found(it); this.env.sound('coin'); }
      if (h.kind === 'spell' && it.state === 'found' && Math.hypot(it.x - px, it.y - py) < reach + 26) {
        const want = [...h.word.fr][h.built]; if (it.c === want) { it.state = 'taken'; it.a = 0; h.built++; this.env.sound('found'); if (h.built === [...h.word.fr].length) { this.env.say(withArticle(h.word)); return this._end(true); } }
        else if (!it.told || this.t - it.told > 3) { it.told = this.t; this.env.float(it.x, it.y - 60, 'Next: ' + want.toUpperCase(), '#ffe08a'); }
      }
    }
  }
  _found(it) {
    const h = this.h; if (it.w.key === h.word.key) { it.state = 'right'; this.env.say(withArticle(it.w)); return this._end(true); }
    it.state = 'wrong'; h.misses++; this.env.sound('bell'); this.env.float(it.x, it.y - 74, withArticle(it.w) + ' = ' + it.w.en, '#ffd0b0'); if (h.misses >= 3) this._end(false);
  }
  /** Adds the hunt's objects to the frame. */
  scene(list, glows, cam, dep, pop) {
    const h = this.h, art = this.env.art; if (!h) return;
    for (const it of h.items) {
      const x = it.x - cam.x, y = it.y - cam.y, d = it.state === 'buried' ? dep(it) : 0; if (it.state === 'buried') { glows.push({ x: it.x, y: it.y, r: 58, a: Math.min(1, d) * (0.9 + 0.35 * Math.sin(this.t * 2.6 + it.seed)), c: [1.35, 0.5, 0.25] }); if (d > 0.62) {
        const t = (this.t * 0.55 + it.seed * 0.1) % 1, bob = Math.sin(this.t * 2.4 + it.seed) * 4;
        list.push({ y: it.y, draw: () => {}, over: (g) => { g.save(); g.strokeStyle = '#ffd08a'; g.lineWidth = 2.5; g.globalAlpha = 0.6 * (1 - t); g.beginPath(); g.ellipse(x, y, 16 + 34 * t, (16 + 34 * t) * 0.66, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; g.font = '800 34px "Sansita Swashed", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(12,20,70,.85)'; g.strokeText('?', x, y - 30 + bob); g.fillStyle = '#ffcf7a'; g.fillText('?', x, y - 30 + bob); g.restore(); } });
        continue; } }
      const grow = it.state === 'buried' ? pop(d) : 1, out = h.ended && it.state !== 'right' && it.state !== 'taken' ? Math.max(0, 1 - h.ended * 2.5) : 1, e = Math.min(1, it.a * 2.4), hop = it.state === 'buried' ? 0 : Math.sin(e * Math.PI) * 26;
      let k = grow * out, dx = 0, fade = 1; if (it.state === 'wrong') { dx = Math.sin(it.a * 34) * 7 * Math.max(0, 1 - it.a * 2.2); k *= Math.max(0, 1 - Math.max(0, it.a - 1.1) * 2.5); } if (it.state === 'right') k *= 1 + 0.28 * Math.min(1, it.a * 3); if (it.state === 'taken') { fade = Math.max(0, 1 - it.a * 2.4); } if (k < 0.02 || fade < 0.02) continue;
      const up = it.state === 'right' ? 118 : it.state === 'wrong' ? 84 : 0, rise = up * (1 - Math.pow(1 - Math.min(1, it.a * 2.2), 3)), float = it.state === 'taken' ? it.a * 130 : rise, bobY = Math.sin(this.t * 2.2 + it.seed) * 2.5;
      list.push({ y: it.y + (up ? 300 : 0), draw: (g) => {   // finds rise above the villager's head
        g.save(); g.globalAlpha = fade; g.fillStyle = 'rgba(10,18,60,.34)'; g.beginPath(); g.ellipse(x + dx + 5, y + 5, 30 * k * (up ? 0 : 1), 11 * k, 0, 0, Math.PI * 2); g.fill();
        if (it.state === 'right') art.glow(g, x, y - 34 - rise, 120, [1, 0.8, 0.4], 0.75);
        const Y = y - 34 * k - hop - float + bobY; if (it.w) drawPicture(g, art, it.w, x + dx, Y, 82 * k); else drawLetter(g, it.c, x, Y, 44 * k);
        g.restore();
      } });
    }
  }
}
/** A word's picture on the canvas: sprite, colour swatch, numeral or emoji. */
export function drawPicture(g, art, w, x, y, size) {
  if (!w.img) return; if (w.img[0] === '#') { g.fillStyle = w.img; g.strokeStyle = '#f2f6ff'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, size * 0.4, size * 0.4, 0, 0, Math.PI * 2); g.fill(); g.stroke(); return; }
  if (w.img[0] === '=') { const t = w.img.slice(1); if (/^\d+$/.test(t)) return drawLetter(g, t, x, y, size * 0.62); g.font = Math.round(size * 0.66) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(t, x, y); return; }
  art.word(g, w.img, x, y, size);
}
/** A carved wooden letter block. */
export function drawLetter(g, c, x, y, s) {
  const r = s * 0.16, d = s * 0.17, h = s / 2, rr = (X, Y, W, H) => { g.beginPath(); g.roundRect(X, Y, W, H, r); };
  g.fillStyle = '#7a4520'; rr(x - h, y - h + d, s, s); g.fill(); const q = g.createLinearGradient(x, y - h, x, y + h); q.addColorStop(0, '#f6cf92'); q.addColorStop(1, '#dc9d55'); g.fillStyle = q; rr(x - h, y - h, s, s); g.fill();
  g.strokeStyle = 'rgba(255,246,220,.8)'; g.lineWidth = Math.max(1, s * 0.045); rr(x - h + s * 0.08, y - h + s * 0.08, s * 0.84, s * 0.84); g.stroke();
  g.fillStyle = '#5a2a12'; g.font = '700 ' + Math.round(s * 0.62) + 'px Andika, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(c).toLocaleUpperCase('fr'), x, y + s * 0.04);
}
export { fold };
