// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Sound for Snow Shovel: one lo-fi track per phase (crossfaded) + Pixabay SFX.
// Browsers only allow audio after a user gesture, so call snowAudio.unlock()
// from a click / pointerdown handler.

const MUSIC = {
  lobby: 'audio/music/lobby-quietly-yours.mp3',
  day: 'audio/music/day-lets-take-5.mp3',
  dusk: 'audio/music/dusk-settle-back.mp3',
  night: 'audio/music/night-nocturne-in-blue.mp3',
  whiteout: 'audio/music/whiteout-in-town-for-the-day.mp3',
  lastcall: 'audio/music/lastcall-watch-the-cars-pass.mp3',
};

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

class SnowAudio {
  constructor() {
    this.unlocked = false;
    this.muted = false;
    try { this.muted = localStorage.getItem('snowgame.muted') === '1'; } catch (_) {}
    this.phase = 'lobby';
    this.music = [null, null]; // two slots for crossfade
    this.activeSlot = 0;
    this.musicStartedFor = null;
    this.loops = {};
    this.loopTarget = {};
    this.loopVol = {};
    this.lastSfxAt = {};
    this._preload();
  }

  _preload() {
    for (const [name, src] of Object.entries(SFX)) {
      if (name.endsWith('-loop')) continue;
      try {
        const a = new Audio();
        a.preload = 'auto';
        a.src = src;
        this._pool = this._pool || {};
        this._pool[name] = a;
      } catch (_) {}
    }
  }

  _mkLoop(name) {
    const a = new Audio(SFX[name]);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    this.loops[name] = a;
    this.loopTarget[name] = 0;
    this.loopVol[name] = 0;
    return a;
  }

  async unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    this._applyMusic();
    if (this._pendingLoops) {
      for (const [name, on] of Object.entries(this._pendingLoops)) {
        if (on) this.setLoop(name, true);
      }
      this._pendingLoops = null;
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    try { localStorage.setItem('snowgame.muted', this.muted ? '1' : '0'); } catch (_) {}
    if (this.muted) {
      for (const a of this.music) if (a) a.volume = 0;
      for (const [name, a] of Object.entries(this.loops)) {
        try { a.pause(); } catch (_) {}
        this.loopVol[name] = 0;
      }
    } else if (this.unlocked) {
      this.musicStartedFor = null;
      this._applyMusic();
      for (const [name, a] of Object.entries(this.loops)) {
        if (this.loopTarget[name]) {
          try { const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
        }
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
    this.musicStartedFor = this.phase;
    const src = MUSIC[this.phase];
    const nextSlot = 1 - this.activeSlot;
    let next = this.music[nextSlot];
    if (!next) {
      next = new Audio();
      next.loop = true;
      next.preload = 'auto';
      this.music[nextSlot] = next;
    }
    const prev = this.music[this.activeSlot];
    try {
      next.pause();
      next.src = src;
      next.currentTime = 0;
      next.volume = 0;
      const p = next.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
    this.activeSlot = nextSlot;
    this.fade = { prev, prevFrom: prev ? prev.volume : 0, t: 0, dur: 1.4, next };
  }

  setLoop(name, on) {
    if (!SFX[name]) return;
    this.loopTarget[name] = on && !this.muted ? 1 : 0;
    if (!this.unlocked) {
      this._pendingLoops = this._pendingLoops || {};
      this._pendingLoops[name] = !!on;
      return;
    }
    if (this.muted) return;
    let a = this.loops[name];
    if (!a) {
      if (!on) return;
      a = this._mkLoop(name);
    }
    if (on) {
      if (a.paused) {
        try {
          const p = a.play();
          if (p && p.catch) p.catch(() => {});
        } catch (_) {}
      }
    }
  }

  // call from the main loop; dt in seconds
  update(dt) {
    // music crossfade
    if (this.fade) {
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
      const a = new Audio(src);
      a.volume = Math.max(0, Math.min(1, (opts.volume ?? 1) * SFX_VOL));
      if (opts.rate) a.playbackRate = Math.max(0.5, Math.min(2, opts.rate));
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }

  stopLoops() {
    for (const name of Object.keys(this.loopTarget)) this.loopTarget[name] = 0;
  }
}

export const snowAudio = new SnowAudio();
