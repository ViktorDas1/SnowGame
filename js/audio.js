// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Sound for Snow Shovel: one lo-fi track per phase (crossfaded) + Pixabay SFX.
// Browsers only allow audio after a user gesture, so call snowAudio.unlock()
// from a click / pointerdown handler. If a play() is blocked by autoplay policy
// the latch is cleared so the next real gesture starts the music.

const MUSIC = {
  lobby: 'audio/music/lobby-quietly-yours.mp3',
  day: 'audio/music/day-lets-take-5.mp3',
  dusk: 'audio/music/dusk-settle-back.mp3',
  night: 'audio/music/night-nocturne-in-blue.mp3',
  whiteout: 'audio/music/whiteout-in-town-for-the-day.mp3',
  lastcall: 'audio/music/lastcall-watch-the-cars-pass.mp3',
};
MUSIC.dawn = MUSIC.day; // the hub's dawn phase shares the day track

const SFX = {
  found: 'audio/sfx/found.mp3',
  crate: 'audio/sfx/crate.mp3',
  coin: 'audio/sfx/coin.mp3',
  bell: 'audio/sfx/bell.mp3',
  whoosh: 'audio/sfx/whoosh.mp3',
  swoosh: 'audio/sfx/swoosh.mp3',
  fanfare: 'audio/sfx/fanfare.mp3',
  'dig-loop': 'audio/sfx/dig-loop.mp3',
  'plow-loop': 'audio/sfx/plow-loop.mp3',
};

const MUSIC_VOL = 0.34;
const LOOP_VOL = 0.5;
const SFX_VOL = 0.62;
const SFX_POOL_MAX = 4;

function safePlay(p) {
  if (p && typeof p.catch === 'function') p.catch(() => {});
  return p;
}

export class SnowAudio {
  constructor() {
    this.unlocked = false;
    this.muted = false;
    try { this.muted = localStorage.getItem('snowgame.muted') === '1'; } catch (_) {}
    this.phase = 'lobby';
    this.music = [null, null]; // two slots for crossfade
    this.activeSlot = 0;
    this.musicStartedFor = null;
    this.fade = null;
    this.loops = {};
    this.loopTarget = {};   // desired on/off, independent of mute
    this.loopVol = {};
    this.lastSfxAt = {};
    this._pool = {};
    this._poolIdx = {};
    this._loopRetry = 0;
    this._preload();
  }

  _preload() {
    for (const [name, src] of Object.entries(SFX)) {
      if (name.endsWith('-loop')) continue;
      try {
        const a = new Audio();
        a.preload = 'auto';
        a.src = src;
        this._pool[name] = [a];
      } catch (_) {}
    }
  }

  _takeSfx(name) {
    const src = SFX[name];
    const pool = this._pool[name] || (this._pool[name] = []);
    let a = pool.find((x) => x.paused || x.ended);
    if (!a) {
      if (pool.length < SFX_POOL_MAX) {
        a = new Audio();
        a.preload = 'auto';
        a.src = src;
        pool.push(a);
      } else {
        const idx = ((this._poolIdx[name] || 0) + 1) % pool.length;
        this._poolIdx[name] = idx;
        a = pool[idx];
      }
    }
    return a;
  }

  _mkLoop(name) {
    const a = new Audio(SFX[name]);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    this.loops[name] = a;
    this.loopTarget[name] = this.loopTarget[name] || 0;
    this.loopVol[name] = 0;
    return a;
  }

  _startLoop(name) {
    if (this.muted || !this.unlocked || !this.loopTarget[name]) return;
    let a = this.loops[name];
    if (!a) {
      try { a = this._mkLoop(name); } catch (_) { return; }
    }
    if (a.paused) {
      try { safePlay(a.play()); } catch (_) {}
    }
  }

  // Safe to call from every gesture: cheap once music is actually playing,
  // retries the current track if the browser blocked earlier play() calls.
  unlock() {
    this.unlocked = true;
    this._applyMusic();
    if (this._pendingLoops) {
      const pending = this._pendingLoops;
      this._pendingLoops = null;
      for (const [name, on] of Object.entries(pending)) {
        this.loopTarget[name] = on ? 1 : 0;
        if (on) this._startLoop(name);
      }
    } else if (!this.muted) {
      for (const [name, target] of Object.entries(this.loopTarget)) {
        if (target && this.loops[name] && this.loops[name].paused) this._startLoop(name);
      }
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    try { localStorage.setItem('snowgame.muted', this.muted ? '1' : '0'); } catch (_) {}
    if (this.muted) {
      this.fade = null;
      this.musicStartedFor = null;
      for (const a of this.music) {
        if (!a) continue;
        try { a.pause(); } catch (_) {}
        try { a.volume = 0; } catch (_) {}
      }
      for (const [name, a] of Object.entries(this.loops)) {
        try { a.pause(); } catch (_) {}
        try { a.volume = 0; } catch (_) {}
        this.loopVol[name] = 0;
      }
    } else if (this.unlocked) {
      this._applyMusic();
      for (const [name, target] of Object.entries(this.loopTarget)) {
        if (target) this._startLoop(name);
      }
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setPhase(phase) {
    if (!MUSIC[phase]) phase = 'day';
    if (phase === this.phase) {
      // e.g. re-entering the lobby after results: restart if nothing is playing
      if (this.unlocked && !this.muted && this.musicStartedFor !== phase) this._applyMusic();
      return;
    }
    this.phase = phase;
    this._applyMusic();
  }

  _applyMusic() {
    if (!this.unlocked || this.muted) return;
    if (this.musicStartedFor === this.phase) return;
    const phase = this.phase;
    const src = MUSIC[phase];
    const nextSlot = 1 - this.activeSlot;
    let next = this.music[nextSlot];
    if (!next) {
      try {
        next = new Audio();
        next.loop = true;
        next.preload = 'auto';
        this.music[nextSlot] = next;
      } catch (_) { return; }
    }
    const prev = this.music[this.activeSlot];
    this.musicStartedFor = phase;
    try {
      next.pause();
      next.src = src;
      next.currentTime = 0;
      next.volume = 0;
      const p = next.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {}).catch(() => {
          // Autoplay blocked (or source failed): clear the latch so the next
          // unlock() gesture calls _applyMusic() again.
          if (this.musicStartedFor === phase) this.musicStartedFor = null;
          if (this.fade && this.fade.next === next) this.fade = null;
          try { next.pause(); next.volume = 0; } catch (_) {}
        });
      }
    } catch (_) {
      this.musicStartedFor = null;
      return;
    }
    this.activeSlot = nextSlot;
    this.fade = { prev, prevFrom: prev ? prev.volume : 0, t: 0, dur: 1.4, next };
  }

  setLoop(name, on) {
    if (!SFX[name]) return;
    this.loopTarget[name] = on ? 1 : 0; // remembered across mute / unlock
    if (!this.unlocked) {
      this._pendingLoops = this._pendingLoops || {};
      this._pendingLoops[name] = !!on;
      return;
    }
    if (!on) {
      const a = this.loops[name];
      if (a) { try { a.pause(); } catch (_) {} }
      return;
    }
    this._startLoop(name);
  }

  // call from the main loop; dt in seconds
  update(dt) {
    // music crossfade (never runs while muted)
    if (this.fade && !this.muted) {
      const f = this.fade;
      f.t = Math.min(1, f.t + dt / f.dur);
      const e = f.t * f.t * (3 - 2 * f.t);
      if (f.prev) {
        try { f.prev.volume = Math.max(0, f.prevFrom * (1 - e)) * MUSIC_VOL; } catch (_) {}
        if (f.t >= 1) {
          try { f.prev.pause(); } catch (_) {}
        }
      }
      if (f.next) {
        try { f.next.volume = e * MUSIC_VOL; } catch (_) {}
      }
      if (f.t >= 1) this.fade = null;
    }
    // retry blocked loop starts occasionally
    this._loopRetry -= dt;
    if (this._loopRetry <= 0) {
      this._loopRetry = 0.5;
      if (this.unlocked && !this.muted) {
        for (const [name, target] of Object.entries(this.loopTarget)) {
          if (target && this.loops[name] && this.loops[name].paused) this._startLoop(name);
        }
      }
    }
    // loop volumes
    for (const [name, a] of Object.entries(this.loops)) {
      const target = this.muted ? 0 : (this.loopTarget[name] || 0) * LOOP_VOL;
      let v = this.loopVol[name] || 0;
      v += (target - v) * Math.min(1, dt * 10);
      if (Math.abs(target - v) < 0.005) v = target;
      this.loopVol[name] = v;
      try { a.volume = Math.max(0, Math.min(1, v)); } catch (_) {}
      if (v <= 0.001 && target <= 0 && !a.paused) {
        try { a.pause(); } catch (_) {}
      }
    }
  }

  // one-shot. opts: { rate, volume, throttleMs }
  play(name, opts = {}) {
    if (this.muted || !this.unlocked) return;
    const src = SFX[name];
    if (!src) return;
    const now = performance.now();
    if (opts.throttleMs) {
      if (this.lastSfxAt[name] && now - this.lastSfxAt[name] < opts.throttleMs) return;
    }
    this.lastSfxAt[name] = now;
    try {
      const a = this._takeSfx(name);
      a.currentTime = 0;
      a.volume = Math.max(0, Math.min(1, (opts.volume ?? 1) * SFX_VOL));
      if (opts.rate) a.playbackRate = Math.max(0.5, Math.min(2, opts.rate));
      safePlay(a.play());
    } catch (_) {}
  }

  stopLoops() {
    for (const name of Object.keys(this.loopTarget)) {
      this.loopTarget[name] = 0;
      const a = this.loops[name];
      if (a) { try { a.pause(); } catch (_) {} }
    }
  }
}

export const snowAudio = new SnowAudio();
