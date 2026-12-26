// Snow Shovel — the living backdrop behind the menu and the Learn road:
// aurora, stars, mountains, a lit village on the hill, smoke and falling snow.
const TAU = Math.PI * 2;
export class Scene {
  constructor(canvas, art) { this.c = canvas; this.g = canvas.getContext('2d'); this.art = art; this.mode = 'menu'; this.pan = 0; this.t = 0; this.on = false; this.calm = false; this.sky = document.createElement('canvas'); this.soft = document.createElement('canvas'); this.soft.width = 240; this.soft.height = 110; this.puff = document.createElement('canvas'); this.puff.width = this.puff.height = 64; { const h = this.puff.getContext('2d'), q = h.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(225,234,255,.8)'); q.addColorStop(1, 'rgba(225,234,255,0)'); h.fillStyle = q; h.fillRect(0, 0, 64, 64); } this.flakes = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() ** 2, p: Math.random() * TAU })); this.px = 0; this.py = 0; this.mx = 0; this.my = 0; window.addEventListener('pointermove', (e) => { this.mx = e.clientX / innerWidth - 0.5; this.my = e.clientY / innerHeight - 0.5; }); }
  show(mode) { this.mode = mode; this.c.hidden = !mode; this.on = !!mode; }
  resize(w, h, dpr) { this.W = w; this.H = h; this.d = Math.min(dpr, 1.5); this.c.width = Math.round(w * this.d); this.c.height = Math.round(h * this.d); this.back = null; }
  _back() {
    // everything that never moves is painted once
    const { W, H, d } = this, mk = () => { const c = document.createElement('canvas'); c.width = Math.round(W * 1.12 * d); c.height = Math.round(H * d); const g = c.getContext('2d'); g.scale(d, d); return [c, g]; }; const w = W * 1.12;
    let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, stars = [];
    for (let i = 0; i < 170; i++) stars.push({ x: rnd() * w, y: rnd() ** 1.4 * H * 0.6, r: 0.5 + rnd() * 1.2, p: rnd() * TAU });
    const [far, f] = mk(); const ridge = (base, amp, seed, col, snow) => { const y = (x) => base - amp * (0.5 + 0.5 * Math.sin(x * 0.0041 + seed) * Math.cos(x * 0.0097 + seed * 2)) - amp * 0.28 * Math.abs(Math.sin(x * 0.019 + seed * 3)); const gr = f.createLinearGradient(0, base - amp * 1.3, 0, base + 40); gr.addColorStop(0, snow); gr.addColorStop(0.55, col); f.fillStyle = gr; f.beginPath(); f.moveTo(0, H); for (let x = 0; x <= w; x += 4) f.lineTo(x, y(x)); f.lineTo(w, H); f.fill(); };
    ridge(H * 0.6, H * 0.24, 1.2, '#1c2f78', '#7f9ce0'); ridge(H * 0.66, H * 0.15, 4.1, '#182766', '#4e6dc0');
    for (let i = 0; i < 150; i++) { const x = rnd() * w, h = H * (0.03 + rnd() * 0.05), y = H * 0.69 + rnd() * H * 0.02; f.fillStyle = i % 2 ? '#101d52' : '#142460'; f.beginPath(); f.moveTo(x, y - h); f.lineTo(x + h * 0.3, y); f.lineTo(x - h * 0.3, y); f.fill(); }
    this.back = { far, stars, hill: null, mk };
  }
  _hill() {
    const { W, H } = this, need = ['b_ecole', 'b_chapelle', 'b_boulangerie', 'b_cafe', 'b_auberge', 'b_clocktower', 'b_marche', 't_pine_a', 't_pine_b', 't_xmas', 'p_lamp', 'p_bench']; if (!this.art.meta || need.some((n) => !this.art.get(n))) return null;
    const [c, g] = this.back.mk(), w = W * 1.12, art = this.art, S = Math.min(1.25, Math.max(0.62, H / 860)), top = (x) => H * 0.735 - H * 0.075 * Math.sin((x / w) * 3.4 + 0.5) - 6 * Math.sin(x * 0.012), low = (x) => H * 0.9 - H * 0.04 * Math.sin((x / w) * 4 + 2.2);
    const drift = (fn, a, b) => { const gr = g.createLinearGradient(0, H * 0.62, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= w; x += 6) g.lineTo(x, fn(x)); g.lineTo(w, H); g.fill(); };
    const wide = W > 820, X = (k) => w * k; drift(top, '#93abea', '#3a53a8'); const lights = [], smoke = [];
    const put = (n, k, dy, s) => { const x = X(k), y = top(x) + dy * S; art.sprite(g, n, x, y, s * S); for (const l of art.lightsOf(n, x, y, s * S)) lights.push(l); if (n.startsWith('b_') && n !== 'b_marche') smoke.push([x + 40 * s * S, y - 150 * s * S]); };
    const row = wide ? [['t_pine_b', 0.36, 0, 0.9], ['b_chapelle', 0.44, 8, 0.72], ['t_pine_a', 0.5, 10, 0.8], ['b_ecole', 0.57, 26, 0.86], ['t_pine_b', 0.645, 4, 1], ['b_clocktower', 0.7, 20, 0.92], ['b_auberge', 0.81, 34, 0.98], ['t_pine_b', 0.89, 6, 1.1], ['b_cafe', 0.95, 56, 0.95], ['b_boulangerie', 0.66, 96, 1.02], ['t_xmas', 0.765, 108, 1.15], ['p_lamp', 0.585, 104, 1], ['p_lamp', 0.72, 122, 1], ['p_bench', 0.815, 122, 1], ['p_lamp', 0.87, 118, 1], ['b_marche', 0.485, 104, 0.92], ['t_pine_a', 0.04, 44, 1.1], ['t_pine_b', 0.0, 80, 1.3], ['t_pine_a', 0.4, 84, 1]] : [['t_pine_b', 0.05, 10, 0.8], ['b_chapelle', 0.24, 10, 0.55], ['b_clocktower', 0.5, 12, 0.6], ['b_auberge', 0.78, 24, 0.62], ['b_boulangerie', 0.3, 84, 0.7], ['t_xmas', 0.56, 84, 0.8], ['p_lamp', 0.68, 90, 0.8], ['t_pine_b', 0.95, 70, 0.9]];
    row.sort((a, b) => a[2] - b[2]);
    // warm pools on the snow go down first, so roofs stay moonlit
    for (const [n, k, dy, s] of row) for (const l of art.lightsOf(n, X(k), top(X(k)) + dy * S, s * S)) { g.save(); g.translate(l.x, l.y + 4); g.scale(1, 0.5); const q = g.createRadialGradient(0, 0, 0, 0, 0, l.r * 0.9); q.addColorStop(0, 'rgba(255,178,84,.62)'); q.addColorStop(0.45, 'rgba(255,140,60,.24)'); q.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, l.r, 0, TAU); g.fill(); g.restore(); }
    for (const [n, k, dy, s] of row) put(n, k, dy, s);
    const [n2, h] = this.back.mk(); const gr = h.createLinearGradient(0, H * 0.84, 0, H); gr.addColorStop(0, '#dfe9ff'); gr.addColorStop(0.25, '#a9bff2'); gr.addColorStop(1, '#4a63b8'); h.fillStyle = gr; h.beginPath(); h.moveTo(0, H); for (let x = 0; x <= w; x += 6) h.lineTo(x, low(x) + 5 * Math.sin(x * 0.02)); h.lineTo(w, H); h.fill();
    art.sprite(h, 't_pine_b', w * 0.985, H * 1.02, 1.7 * S); if (wide) art.sprite(h, 't_pine_a', w * 0.02, H * 1.03, 1.5 * S);
    return { c, near: n2, lights, smoke };
  }
  _aurora(t) {
    const w = 240, h = 110, k = this.sky; if (k.width !== w) { k.width = w; k.height = h; } const g = k.getContext('2d'); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    for (const [off, hue, amp, y0, sp] of [[0, '90,255,190', 15, 40, 0.16], [2.4, '60,190,255', 20, 30, 0.11], [4.6, '190,110,255', 13, 50, 0.2]]) for (let x = 0; x < w; x++) { const y = y0 + amp * Math.sin(x * 0.026 + t * sp + off) + 6 * Math.sin(x * 0.07 - t * sp * 1.7 + off), a = (0.32 + 0.3 * Math.sin(x * 0.05 + t * 0.35 + off * 2) + 0.18 * Math.sin(x * 0.17 - t * 0.5)) * Math.min(1, x / 40, (w - x) / 40), L = 34 + 14 * Math.sin(x * 0.09 + t * 0.4); if (a <= 0.02) continue; const q = g.createLinearGradient(0, y - L, 0, y + 7); q.addColorStop(0, `rgba(${hue},0)`); q.addColorStop(0.78, `rgba(${hue},${(a * 0.36).toFixed(3)})`); q.addColorStop(1, `rgba(${hue},0)`); g.fillStyle = q; g.fillRect(x, y - L, 1, L + 7); }
    g.globalCompositeOperation = 'source-over'; const b = this.soft.getContext('2d'); b.clearRect(0, 0, w, h); b.filter = 'blur(2.2px)'; b.drawImage(k, 0, 0); b.filter = 'none';
  }
  draw(dt) {
    if (!this.on || !this.W) return; const { g, W, H, d } = this; if (!this.back) this._back(); if (!this.calm) this.t += dt; const t = this.t; if (this.mode === 'menu' && !this.back.hill) this.back.hill = this._hill();
    const e = 1 - Math.exp(-dt * 3); this.px += ((this.calm ? 0 : this.mx) - this.px) * e; this.py += ((this.calm ? 0 : this.my) - this.py) * e; const road = this.mode === 'road', sh = (k) => -W * 0.06 - this.px * W * k - (road ? Math.min(W * 0.05, this.pan * k * 0.25) : 0);
    g.setTransform(d, 0, 0, d, 0, 0); const q = g.createLinearGradient(0, 0, 0, H * 0.8); q.addColorStop(0, '#0a1238'); q.addColorStop(0.5, '#1c2f7c'); q.addColorStop(1, '#5a62b8'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (const s of this.back.stars) { g.globalAlpha = 0.45 + 0.5 * Math.sin(t * 1.3 + s.p) ** 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x + sh(0.004), s.y, s.r, 0, TAU); g.fill(); } g.globalAlpha = 1;
    this._f = (this._f || 0) + 1; if (this._f % 2) this._aurora(t); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(this.soft, -W * 0.05 + sh(0.008) * 0.3, -H * 0.04, W * 1.15, H * 0.72); g.globalCompositeOperation = 'source-over';
    g.drawImage(this.back.far, sh(0.012), this.py * 6, W * 1.12, H); const hill = !road && this.back.hill;
    if (hill) { const X = sh(0.025), Y = this.py * 10; g.drawImage(hill.c, X, Y, W * 1.12, H); for (const l of hill.lights) this.art.glow(g, l.x + X, l.y + Y - l.z * 0.6, Math.min(58, l.r * 0.27), l.c, 0.26 + 0.04 * Math.sin(t * 5 + l.x)); for (const [x, y] of hill.smoke) for (let i = 0; i < 4; i++) { const k = (t * 0.1 + i / 4 + (x % 9) / 9) % 1; g.globalAlpha = 0.34 * Math.sin(k * Math.PI); const z = 26 + k * 62; g.drawImage(this.puff, x + X + Math.sin(k * 4 + i) * 9 + k * 26 - z / 2, y + Y - k * 90 - z / 2, z, z); } g.globalAlpha = 1; g.drawImage(hill.near, sh(0.05), this.py * 18, W * 1.12, H); }
    g.fillStyle = '#fff'; for (const f of this.flakes) { if (!this.calm) { f.y += dt * (0.03 + f.z * 0.055); f.x += dt * Math.sin(t * 0.7 + f.p) * 0.012; } if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); } g.globalAlpha = 0.25 + f.z * 0.55; g.beginPath(); g.arc(((f.x + 1) % 1) * W - this.px * W * 0.05 * f.z, f.y * H, 0.8 + f.z * 2.3, 0, TAU); g.fill(); } g.globalAlpha = 1;
  }
}
