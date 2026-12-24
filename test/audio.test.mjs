// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Tests for js/audio.js phase music, mute/crossfade, loop targets, autoplay retry.
import test from 'node:test';
import assert from 'node:assert/strict';

class FakeAudio {
  static instances = [];
  static allow = true;
  constructor(src) {
    this.src = src || '';
    this.volume = 1;
    this.loop = false;
    this.preload = '';
    this.currentTime = 0;
    this.paused = true;
    this.ended = false;
    this.playCalls = 0;
    FakeAudio.instances.push(this);
  }
  play() {
    this.playCalls++;
    if (!FakeAudio.allow) {
      const e = new Error('blocked');
      e.name = 'NotAllowedError';
      return Promise.reject(e);
    }
    this.paused = false;
    this.ended = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}

globalThis.Audio = FakeAudio;
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};

const { SnowAudio } = await import('../js/audio.js');
const tick = () => new Promise((r) => setTimeout(r, 0));

function reset() {
  FakeAudio.instances = [];
  FakeAudio.allow = true;
  mem.clear();
}

test('autoplay-blocked play clears the latch and the next unlock gesture retries', async () => {
  reset();
  FakeAudio.allow = false;
  const a = new SnowAudio();
  a.setPhase('day');
  a.unlock();
  await tick();
  assert.equal(a.musicStartedFor, null, 'blocked play must not latch the phase');
  assert.ok(a.music.every((m) => !m || m.paused));
  FakeAudio.allow = true;
  a.unlock();
  await tick();
  assert.equal(a.musicStartedFor, 'day');
  const playing = a.music.find((m) => m && !m.paused);
  assert.ok(playing, 'music starts after a real gesture');
  assert.match(playing.src, /day-lets-take-5\.mp3$/);
});

test('dawn maps to the day track; phase changes crossfade to the new source', async () => {
  reset();
  const a = new SnowAudio();
  a.unlock();
  a.setPhase('dawn');
  await tick();
  assert.match(a.music[a.activeSlot].src, /day-lets-take-5\.mp3$/);
  a.setPhase('night');
  await tick();
  assert.match(a.music[a.activeSlot].src, /night-nocturne-in-blue\.mp3$/);
  a.update(2);
  assert.equal(a.fade, null);
});

test('muting mid-crossfade cancels the fade and keeps every track silent', async () => {
  reset();
  const a = new SnowAudio();
  a.setPhase('lobby');
  a.unlock();
  await tick();
  a.setPhase('dusk');
  a.update(0.05);
  assert.ok(a.fade, 'crossfade in progress');
  a.setMuted(true);
  assert.equal(a.fade, null);
  for (let i = 0; i < 100; i++) a.update(0.016);
  for (const m of a.music) {
    if (!m) continue;
    assert.equal(m.volume, 0);
    assert.equal(m.paused, true);
  }
  a.setMuted(false);
  await tick();
  assert.equal(a.musicStartedFor, 'dusk');
  a.update(2);
  const playing = a.music.find((m) => m && !m.paused);
  assert.ok(playing && playing.volume > 0, 'unmute restarts the current phase');
});

test('setLoop remembers the desired target while muted and starts on unmute', async () => {
  reset();
  const a = new SnowAudio();
  a.unlock();
  await tick();
  a.setMuted(true);
  a.setLoop('plow-loop', true);
  assert.equal(a.loopTarget['plow-loop'], 1);
  assert.equal(a.loops['plow-loop'], undefined, 'no audio allocated while muted');
  a.setMuted(false);
  await tick();
  assert.ok(a.loops['plow-loop']);
  assert.equal(a.loops['plow-loop'].paused, false);
  a.setLoop('plow-loop', false);
  assert.equal(a.loops['plow-loop'].paused, true);
  assert.equal(a.loopTarget['plow-loop'], 0);
});

test('pending loops set before unlock start once audio unlocks and retry after a block', async () => {
  reset();
  FakeAudio.allow = false;
  const a = new SnowAudio();
  a.setLoop('dig-loop', true);
  a.unlock();
  await tick();
  assert.equal(a.loopTarget['dig-loop'], 1);
  assert.equal(a.loops['dig-loop'].paused, true);
  FakeAudio.allow = true;
  a.update(0.6);
  await tick();
  assert.equal(a.loops['dig-loop'].paused, false);
});

test('one-shots reuse a bounded pool and still throttle', async () => {
  reset();
  const a = new SnowAudio();
  a.unlock();
  await tick();
  for (let i = 0; i < 8; i++) a.play('bell', { throttleMs: 0 });
  await tick();
  const bells = FakeAudio.instances.filter((x) => /bell\.mp3$/.test(x.src));
  assert.ok(bells.length >= 1 && bells.length <= 4, 'bell pool stays bounded, got ' + bells.length);
  const before = FakeAudio.instances.length;
  a.play('bell', { throttleMs: 500 });
  a.play('bell', { throttleMs: 500 });
  a.play('bell', { throttleMs: 500 });
  assert.equal(FakeAudio.instances.length, before, 'throttled calls create no elements');
});
