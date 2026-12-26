// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame)
import * as Rules from './rules.js';
import * as Tech from './tech.js';
import * as Cosmetics from './cosmetics.js';
import * as Quests from './quests.js';
import * as Village from './village.js';
import * as Hub from './hubsim.js';
import { SnowNet, resolveServerUrl } from './net.js';
import { HubNet, resolveHubUrl, HUB_ROOM_CAP } from './hubnet.js';
import { snowAudio } from './audio.js';
import { SnowGL, Art, packBiomes, easeEnv, Mover, PX } from './view.js';
import { Scene } from './scene.js';
import * as Learn from './learn.js';
import { ALL_WORDS, withArticle } from './french.js';
import { LearnUI, SPEAKER } from './learn-ui.js';
import { MarketUI } from './market-ui.js';
import { checkPack, packWords } from './packs.js';
import { WordHunt } from './wordhunt.js';
import { say, canSpeak } from './speech.js';
import { Cloud } from './cloud.js';

(() => {
  'use strict';

  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const pointsEl = document.getElementById('points');
  const scoreEl = document.getElementById('score');
  const shopPointsEl = document.getElementById('shopPoints');
  const promptEl = document.getElementById('prompt');
  const shopEl = document.getElementById('shop');
  const shopListEl = document.getElementById('shopList');
  const shopBtn = document.getElementById('shopBtn');
  const closeShopBtn = document.getElementById('closeShop');
  const techCardEl = document.getElementById('techCard');
  const plowBtn = document.getElementById('plowBtn');
  const skinListEl = document.getElementById('skinList');
  const skinsBtn = document.getElementById('skinsBtn');
  const skinsEl = document.getElementById('skins');
  const closeSkinsBtn = document.getElementById('closeSkins');
  const skinsCountEl = document.getElementById('skinsCount');
  const wardrobeTabsEl = document.getElementById('wardrobeTabs');
  const wardrobeNoteEl = document.getElementById('wardrobeNote');
  const crateSpinEl = document.getElementById('crateSpin');
  const crateRarityEl = document.getElementById('crateRarity');
  const crateReelEl = document.getElementById('crateReel');
  const crateResultEl = document.getElementById('crateResult');
  const crateNoteEl = document.getElementById('crateNote');
  const closeCrateBtn = document.getElementById('closeCrate');
  const emoteHintEl = document.getElementById('emoteHint');
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsEl = document.getElementById('settings');
  const closeSettingsBtn = document.getElementById('closeSettings');
  const modeListEl = document.getElementById('modeList');
  const settingsModeViewEl = document.getElementById('settingsModeView');
  const hintEl = document.getElementById('hint');
  const toastEl = document.getElementById('toast');
  const sweepHintEl = document.getElementById('sweepHint');
  const muteBtn = document.getElementById('muteBtn');
  const phaseHudEl = document.getElementById('phaseHud');
  const phaseNameEl = document.getElementById('phaseName');
  const phaseTimerEl = document.getElementById('phaseTimer');
  const phaseSubEl = document.getElementById('phaseSub');
  const leaderboardEl = document.getElementById('leaderboard');
  const lobbyEl = document.getElementById('lobby');
  const lobbyJoinEl = document.getElementById('lobbyJoin');
  const lobbyRoomEl = document.getElementById('lobbyRoom');
  const lobbyErrorEl = document.getElementById('lobbyError');
  const lobbyError2El = document.getElementById('lobbyError2');
  const lobbyBackBtnEl = document.getElementById('lobbyBackBtn');
  const lobbySubEl = document.getElementById('lobbySub');
  const lobbyModeNoteEl = document.getElementById('lobbyModeNote');
  const nameInputEl = document.getElementById('nameInput');
  const roomInputEl = document.getElementById('roomInput');
  const joinBtnEl = document.getElementById('joinBtn');
  const soloBtnEl = document.getElementById('soloBtn');
  const roomCodeViewEl = document.getElementById('roomCodeView');
  const copyLinkBtnEl = document.getElementById('copyLinkBtn');
  const lobbyPlayersEl = document.getElementById('lobbyPlayers');
  const lobbyPlayersLabelEl = document.getElementById('lobbyPlayersLabel');
  const lobbyWaitNoteEl = document.getElementById('lobbyWaitNote');
  const startBtnEl = document.getElementById('startBtn');
  const durationViewEl = document.getElementById('durationView');
  const durationHostRowEl = document.getElementById('durationHostRow');
  const durationInputEl = document.getElementById('durationInput');
  const durationSetBtnEl = document.getElementById('durationSetBtn');
  const durationVotesEl = document.getElementById('durationVotes');
  const durationNoteEl = document.getElementById('durationNote');
  const roomTogglesEl = document.getElementById('roomToggles');
  const resultsEl = document.getElementById('results');
  const resultsSubEl = document.getElementById('resultsSub');
  const resultsPodiumEl = document.getElementById('resultsPodium');
  const resultsAwardsEl = document.getElementById('resultsAwards');
  const resultsListEl = document.getElementById('resultsList');
  const resultsLobbyBtnEl = document.getElementById('resultsLobbyBtn');
const resultsRematchBtnEl = document.getElementById('resultsRematchBtn');
  const resultsNoteEl = document.getElementById('resultsNote');

  // Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame)
  // Google sign-in UI refs (lobby + settings)
  const lobbyAuthEl = document.getElementById('lobbyAuth');
  const googleSignInEl = document.getElementById('googleSignIn');
  const lobbyAuthUserEl = document.getElementById('lobbyAuthUser');
  const lobbyAuthAvatarEl = document.getElementById('lobbyAuthAvatar');
  const lobbyAuthNameEl = document.getElementById('lobbyAuthName');
  const lobbyAuthEmailEl = document.getElementById('lobbyAuthEmail');
  const signOutBtnEl = document.getElementById('signOutBtn');
  const settingsAccountLabelEl = document.getElementById('settingsAccountLabel');
  const settingsAccountEl = document.getElementById('settingsAccount');
  const settingsAccountTextEl = document.getElementById('settingsAccountText');
  const settingsSignInEl = document.getElementById('settingsSignIn');
  const settingsSignOutEl = document.getElementById('settingsSignOut');

  const TAU = Math.PI * 2;
  const CELL = Rules.CELL;     // snow grid cell size in world px
  const MAX_D = Rules.MAX_D;
  const REFILL_HOLD = Rules.REFILL_HOLD;
  const MAX_SCENE_PIXELS = 7e6; // cap for the pre-rendered slab canvas
  const SHOVEL_SPEED = 560;     // world px/s max steering speed
  const SHOVEL_ACCEL = 14;      // steering smoothing per second
  const STROKE_INTERVAL = 0.07; // seconds between stroke messages (~14 Hz)
  const HINT_TEXT = 'dig the flags out of the snow';

  const SWEEP_MULT = Rules.SWEEP_MULT;
  const SWEEP_HOLD = Rules.SWEEP_HOLD;
  const SWEEP_COOLDOWN = Rules.SWEEP_COOLDOWN;
  const PLOWER_TIME = Rules.PLOWER_TIME;
  const PLOWER_R = Rules.PLOWER_R;
  const PLOWER_HOLD = Rules.PLOWER_HOLD;
  const UAV_RING_RADIUS = Rules.UAV_RING_RADIUS;
  const FLAG_W = Rules.FLAG_W;
  const FLAG_H = Rules.FLAG_H;
  const DURATION_CHOICES = [5, 10, 20, 30, 45, 60, 90]; // quick lobby vote chips (minutes)

  // tech tree: owned node ids for this round (◆ Budget resets every round)
  let techOwned = [];
  let selectedTechId = null;
  let fxDerived = Tech.deriveEffects([]);
  let shovelLevel = 0;          // derived from the tech tree, reported to the room
  let snowEffLevel = 0;         // derived from the tech tree, reported to the room
  let plowerOwned = false;      // gadget_plow node owned
  let plowUsed = false;         // one plow run per round
  let plowerBonus = false;      // plow run in progress
  let plowerPending = false;
  let plower = null;            // active plow run
  let sweepOwned = false;       // derived: sweep gadget unlocked
  let sweepCooldown = 0;
  let sweepCooldownMax = SWEEP_COOLDOWN;
  let uavOwned = false;         // derived: UAV gadget unlocked
  let uavRing = null;           // { flagId, x, y, r } ring around the nearest flag area
  let bank = 0;                 // ◆ Budget: earned from finds, spent in the tech tree, resets each round
  let score = 0;                // round score ★ (server-authoritative)
  let bestMultRound = 0;        // peak effective points multiplier seen this round
  let shopOpen = false;
  let skinsOpen = false;
  let settingsOpen = false;
  let moveMode = 'mouse';       // 'mouse' = pointer steers, 'keys' = WASD / arrows steer
  let gameMode = 'standard';    // 'standard' | 'freeplay' (crates only exist in Free Play)
  // Snow Pass / Caretaker's Ledger quest state (persisted; quests progress in Free Play)
  let hubQuests = null;
  try {
    const rawQ = JSON.parse(localStorage.getItem('snowgame.quests') || 'null');
    if (rawQ && typeof rawQ === 'object') hubQuests = rawQ;
  } catch (_) {}
  hubQuests = Quests.ensureCycles(hubQuests || Quests.makeState(), new Date());
  hubQuests = Quests.activateStory(hubQuests);
  let passXp = Math.max(0, Number(hubQuests.passXp) || 0);
  let passTier = Quests.passTierFor(passXp);
  // Speed-burst (boost) colour themes unlocked from the Snow Pass
  const ownedBoost = new Set();
  let boostColorId = null;
  try {
    const rawB = JSON.parse(localStorage.getItem('snowgame.boost') || 'null');
    if (rawB && typeof rawB === 'object') {
      if (Array.isArray(rawB.owned)) for (const id of rawB.owned) if (Cosmetics.BOOST_COLORS.some((b) => b.id === id)) ownedBoost.add(id);
      if (typeof rawB.equipped === 'string' && ownedBoost.has(rawB.equipped)) boostColorId = rawB.equipped;
    }
  } catch (_) {}
  function saveBoost() {
    try { localStorage.setItem('snowgame.boost', JSON.stringify({ owned: [...ownedBoost], equipped: boostColorId })); } catch (_) {}
  }

  // shovel skins, trails, toppers, glows, colours, emotes & titles catalog
  const SHOVEL_SKINS = Cosmetics.SHOVEL_SKINS;

  // owned cosmetics + equipped loadout (skin is mirrored in currentSkin for the renderer)
  const skinsOwned = new Set(['classic']);
  let currentSkin = 'classic';
  const loadout = { ...Cosmetics.DEFAULT_LOADOUT };
  const ownedCos = {
    trail: new Set(), topper: new Set(), bladeGlow: new Set(), lanternGlow: new Set(), nameColor: new Set(), title: new Set(),
  };
  function cosSetFor(kind) {
    if (kind === 'skin') return skinsOwned;
    return ownedCos[kind] || null;
  }
  function ownsItem(kind, id) {
    if (kind === 'boostColor') return ownedBoost.has(id);
    const set = cosSetFor(kind);
    return !!(set && set.has(id));
  }
  function saveInventory() {
    try {
      const inv = { skin: [...skinsOwned] };
      for (const [k, set] of Object.entries(ownedCos)) inv[k] = [...set];
      localStorage.setItem('snowgame.inv', JSON.stringify(inv));
      localStorage.setItem('snowgame.skins', JSON.stringify([...skinsOwned]));
      localStorage.setItem('snowgame.skin', currentSkin);
      localStorage.setItem('snowgame.loadout', JSON.stringify(loadout));
    } catch (_) {}
  }
  // grant a cosmetic; returns true when it is new (false = duplicate, caller pays Frost)
  function grantItem(kind, id) {
    if (!Cosmetics.itemByRef(kind, id)) return false;
    const set = cosSetFor(kind);
    if (!set || set.has(id)) return false;
    set.add(id);
    saveInventory();
    return true;
  }
  function equipItem(kind, id) {
    if (!ownsItem(kind, id)) return false;
    if (kind === 'skin') {
      loadout.skin = id;
      currentSkin = id;
    } else {
      loadout[kind] = loadout[kind] === id ? null : id;
    }
    saveInventory();
    return true;
  }
  function saveSkins() { saveInventory(); }
  (function loadInventory() {
    // Each key parses in isolation so one corrupt/legacy value cannot wipe the rest.
    try {
      const raw = JSON.parse(localStorage.getItem('snowgame.inv') || 'null');
      if (raw && typeof raw === 'object') {
        for (const kind of Object.keys(ownedCos)) {
          if (Array.isArray(raw[kind])) {
            for (const id of raw[kind]) if (Cosmetics.itemByRef(kind, id)) ownedCos[kind].add(id);
          }
        }
        if (Array.isArray(raw.skin)) for (const id of raw.skin) if (Cosmetics.itemByRef('skin', id)) skinsOwned.add(id);
      }
    } catch (_) {}
    try {
      const legacy = JSON.parse(localStorage.getItem('snowgame.skins') || '[]');
      if (Array.isArray(legacy)) for (const id of legacy) if (Cosmetics.itemByRef('skin', id)) skinsOwned.add(id);
    } catch (_) {}
    try {
      const savedLoadout = JSON.parse(localStorage.getItem('snowgame.loadout') || 'null');
      if (savedLoadout && typeof savedLoadout === 'object') {
        for (const kind of Object.keys(loadout)) {
          const id = savedLoadout[kind];
          if (id === null) loadout[kind] = null;
          else if (typeof id === 'string' && ownsItem(kind, id)) loadout[kind] = id;
        }
      }
    } catch (_) {}
    try {
      const cs = localStorage.getItem('snowgame.skin');
      if (cs && ownsItem('skin', cs)) loadout.skin = cs;
    } catch (_) {}
    if (loadout.skin) currentSkin = loadout.skin;
  })();

  // crates: one personal crate at a time, tucked under the snow near the
  // player; dig it out to unlock a skin or earn points
  let crate = null;                 // { x, y, opening, expiresAt }
  let nextCrateAt = 0;
  let toastUntil = 0;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  // tiny deterministic PRNG so the same concrete slab can be re-rendered
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- world / camera ----------
  const worldW = Rules.WORLD_W;
  const worldH = Rules.WORLD_H;
  let W = 0, H = 0, DPR = 1;   // viewport (CSS px)
  let zoom = 1;
  let viewCX = worldW / 2, viewCY = worldH / 2;  // world point shown at screen centre
  let viewCamX = 0, viewCamY = 0;                 // top-left of the visible world region
  const cols = Rules.COLS, rows = Rules.ROWS;
  let grid = null;
  let snow = null, tex = null, fresh = null, refill = null, fromD = null, base = null;
  let snowCanvas = null, snowCtx = null, snowImg = null, snowData = null, snowViewW = 0, snowViewH = 0;
  let R = 70;                  // shovel push radius (after upgrades)
  let holdTime = REFILL_HOLD;  // seconds freshly cleared snow stays bare
  let resetting = false;       // legacy input-lock flag (always false now)

  let time = 0;
  let last = performance.now();

  const shovel = { x: worldW / 2, y: worldH / 2, vx: 0, vy: 0, sx: 0, sy: 0, angle: 0, has: false };
  const pointer = { x: 0, y: 0, has: false };  // pointer in screen CSS px
  const keys = new Set();
  let pointerDown = false;
  let activePointer = null;
  let puffs = [];
  let sweepsFx = [];           // expanding sweep shockwave rings
  // cosmetic trails that only some skins leave behind the moving shovel
  const TRAIL_KINDS = { frost: 'ice', candy: 'candy' };
  // ribbon / sparkle palette per trail id (candy and ice keep their custom art)
  const TRAIL_STYLES = {
    ice: { halo: 'rgba(116, 196, 255,', core: 'rgba(236, 250, 255,', spark: '#cfefff' },
    maple: { halo: 'rgba(255, 140, 60,', core: 'rgba(255, 214, 130,', spark: '#ff9a4a' },
    gold: { halo: 'rgba(255, 215, 94,', core: 'rgba(255, 246, 190,', spark: '#ffd75e' },
    flurries: { halo: 'rgba(200, 232, 255,', core: 'rgba(255, 255, 255,', spark: '#ffffff' },
    ink_streak: { halo: 'rgba(64, 84, 168,', core: 'rgba(24, 32, 70,', spark: '#ffd75e' },
    frozen_light: { halo: 'rgba(160, 226, 255,', core: 'rgba(246, 253, 255,', spark: '#dff4ff' },
    northern_lights: { halo: 'rgba(104, 255, 178,', core: 'rgba(190, 158, 255,', spark: '#b48cff' },
    woodsmoke: { halo: 'rgba(140, 154, 172,', core: 'rgba(214, 222, 234,', spark: '#ffb06a' },
    maple_sap: { halo: 'rgba(255, 166, 66,', core: 'rgba(255, 226, 150,', spark: '#ffb84a' },
    snow_angel: { halo: 'rgba(214, 238, 255,', core: 'rgba(255, 255, 255,', spark: '#f2fbff' },
    sugar_moon: { halo: 'rgba(255, 230, 168,', core: 'rgba(255, 250, 224,', spark: '#ffe9a8' },
    blackout_sparks: { halo: 'rgba(48, 54, 78,', core: 'rgba(255, 224, 90,', spark: '#ffe25a' },
  };
  let trail = [];              // trail nodes: frost = ice crystals, candy = peppermints
  let flakes = [];

  // ---------- room / multiplayer state ----------
  let net = null;
  let netStatus = 'idle';
  let myId = null;
  let myName = 'Shoveler';
  let coat = '';               // the villager's own coat colour, kept between visits
  try { coat = localStorage.getItem('snowgame.coat') || ''; } catch (_) {}
  if (!Rules.PLAYER_COLORS.includes(coat)) { coat = Rules.PLAYER_COLORS[Math.floor(Math.random() * Rules.PLAYER_COLORS.length)]; try { localStorage.setItem('snowgame.coat', coat); } catch (_) {} }
  let myColor = coat;
  let roomCode = 'MAIN';
  let roomStatus = 'lobby';    // 'lobby' | 'running' | 'results'
  let hostId = null;
  let durationSec = Rules.DURATION_DEFAULT_SEC; // host-typed round length (1–120 min)
  let lateJoin = true;         // host toggle: allow joining a running round
  let catchup = false;         // host toggle: late joiners get 20% of the leader's score (off by default)
  let roomVotes = [];          // [{ seconds, count }] lobby duration votes
let myDurationVote = 0;      // seconds this client voted for in the current lobby
  let players = new Map();     // id -> { id, name, color, skin, score, streak, finds, golden, bestStreak, plowed }
  let sessionId = 0;
  let startedAt = 0;
  let endsAt = 0;
  let resultsUntil = 0;
  let clockOffset = 0;
  let flags = [];              // active flags: [{ id, x, y, rot, v, bonus }]
  let pendingFlags = [];       // { flag, at } waiting to pop in after a find
  let remotePlayers = new Map(); // id -> { id, x, y, down, skin, seenAt }
  let floaters = [];           // floating score text { x, y, text, color, life, max }
  let ownEmote = null;         // { text, until } speech bubble over own shovel (keys 1–8)
  let emoteCooldownUntil = 0;
  let flagFx = [];             // ring bursts where flags were found { x, y, life, max, bonus }
  let phaseInfo = null;        // current phase object { id, name, mult, lantern, desc }
  let lastPhaseId = '';
  let strokeAccum = 0;
  let lastStrokeX = 0, lastStrokeY = 0;
  let lastMoveX = -9999, lastMoveY = -9999, lastMoveDown = false, lastLookKey = '';
  let soloMode = false;
  let resultsData = [];
  let lastLbRender = 0;
  let lastHudText = '';
  const SPAWN_LOOK = { x: worldW / 2, y: worldH / 2 };

  /* ---------- Free Play hub state (separate world: 16,000 x 10,000) ---------- */
  let hubSave = null;            // persisted player hub save (Hub.newHubSave shape)
  let hubFog = null;             // Uint8Array fog of war
  let hubSnow = null;            // Hub snow grid (16px cells)
  let hubClock = 0;              // seconds into the 10-minute day/night cycle
  let hubItems = { flags: [], euros: [], nextId: 1 };
  let hubNearby = null;          // nearest interactable this frame
  let hubLastBiome = '';         // biome id the player is standing in
  let hubLastSaveAt = 0;
  let hubBannerUntil = 0;
  let hubFredMet = false;
  let hubCrateAt = 0;            // next Free Play crate spawn (time)
  let hubDigTick = 0;            // throttles coin-cache rolls
  let hubUi = { ledgerTab: 'story' };
  let hubTrailMark = 0;          // hash for ski-trail recompute
  let hubSpeedMult = 1;
  let hubTravelMode = 'boots';
  let hubOnTrail = false;
  let hubSpeedBursts = [];
  let hubParticles = [];         // celebration confetti / glow motes
  const HUB_BASE_SPEED = 280;
  let hub_initialized = false;
  let hub_running = false;

  /* ---------- small drawing helpers ---------- */

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* ---------- sprites ---------- */

  const flakeSprite = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gr.addColorStop(0.35, 'rgba(242, 247, 255, 0.85)');
    gr.addColorStop(1, 'rgba(232, 240, 255, 0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(16, 16, 16, 0, TAU);
    g.fill();
    return c;
  })();



  /* ---------- a French flag dropped on the concrete ---------- */



  // flags are managed by the room engine; these helpers just look them up
  function flagById(id) {
    for (const f of flags) if (f.id === id) return f;
    for (const p of pendingFlags) if (p.flag && p.flag.id === id) return p.flag;
    return null;
  }

  // where the local shovel starts: near the map centre, spread by player id
  function spawnPointFor(id) {
    let h = 0;
    const s = String(id || 'local');
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
    const ang = (h % 360) * Math.PI / 180;
    const rad = 160 + (h % 260);
    return {
      x: clamp(worldW / 2 + Math.cos(ang) * rad * 1.4, 80, worldW - 80),
      y: clamp(worldH / 2 + Math.sin(ang) * rad, 80, worldH - 80),
    };
  }

  /* ---------- concrete slab background (pre-rendered once per resize) ---------- */


  /* ---------- world setup ---------- */

  function bindGrid(g) {
    grid = g;
    snow = grid.snow;
    base = grid.base;
    fresh = grid.fresh;
    refill = grid.refill;
    fromD = grid.fromD;
  }

  // build the shared snow simulation (deterministic full-thickness base) and
  // the small offscreen canvas used to blit the visible snow cells each frame
  function buildSnow() {
    bindGrid(Rules.createSnowGrid());
    tex = Rules.textureField();
    snowCanvas = document.createElement('canvas');
    snowCanvas.width = 16;
    snowCanvas.height = 16;
    snowCtx = snowCanvas.getContext('2d');
    snowViewW = 16;
    snowViewH = 16;
    snowImg = snowCtx.createImageData(16, 16);
    snowData = snowImg.data;
  }

  function resetSnowWorld() {
    if (!grid) return;
    Rules.resetSnow(grid);
    puffs = [];
    trail = [];
  }

  function buildFlakes() {
    flakes = [];
    const count = Math.round(clamp((W * H) / 4400, 110, 340));
    for (let i = 0; i < count; i++) {
      const z = rnd(0.4, 1.3);
      flakes.push({
        x: rnd(-20, W + 20),
        y: rnd(-H, H),
        z,
        r: 1.0 + z * 1.7,
        vy: 34 + z * 52,
        sway: rnd(10, 30),
        sw: rnd(0.6, 1.6),
        ph: rnd(0, TAU),
        a: rnd(0.45, 0.9),
      });
    }
  }

  function clampViewCenter(v, view, worldSize) {
    if (view >= worldSize) return worldSize / 2;
    return clamp(v, view / 2, worldSize - view / 2);
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    zoom = 1;
    pointerDown = false;
    activePointer = null;
    keys.clear();
    if (!pointer.has) {
      pointer.x = W / 2;
      pointer.y = H / 2;
    }
    applyUpgrades();
    buildFlakes();
    snowGL.resize(W, H, DPR); scene.resize(W, H, DPR);
    viewCX = clampViewCenter(shovel.x, W, hub_running ? Village.HUB_W : worldW);
    viewCY = clampViewCenter(shovel.y, H, hub_running ? Village.HUB_H : worldH);
    viewCamX = viewCX - W / 2;
    viewCamY = viewCY - H / 2;
  }

  /* ---------- flag find feedback ---------- */

  let promptFoundUntil = 0;

  function showFoundPrompt(text, seconds) {
    promptEl.textContent = text;
    promptEl.classList.add('found');
    promptFoundUntil = time + (seconds || 1.6);
  }

  function addFloater(x, y, text, color) {
    floaters.push({ x, y, text, color: color || '#ffe17a', life: 1.5, max: 1.5 });
  }

  function addFlagFx(x, y, bonus) {
    flagFx.push({ x, y, life: 0.75, max: 0.75, bonus: !!bonus });
  }

  function resetPrompt() {
    promptEl.classList.remove('found');
    if (roomStatus === 'running') {
      promptEl.textContent = HINT_TEXT;
    } else if (roomStatus === 'lobby') {
      promptEl.textContent = 'waiting for the hour to start';
    } else {
      promptEl.textContent = 'the hour is over';
    }
  }

  /* ---------- points, budget & the 4×5 tech tree ---------- */

  const fmtNum = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
  const pointWord = (n) => fmtNum(n) + ' point' + (n === 1 ? '' : 's');

  function bump(id) { const el = document.getElementById(id); if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  function updatePointsUI() {
    pointsEl.textContent = fmtNum(bank);
    scoreEl.textContent = fmtNum(score);
    shopPointsEl.textContent = fmtNum(bank);
  }

  function reportUpgrades() {
    if (net) net.send({ t: 'upgrade', eff: snowEffLevel, shovel: shovelLevel });
  }

  // derive every in-round stat from the owned tech nodes (◆ budget resets each round)
  function applyUpgrades() {
    fxDerived = Tech.deriveEffects(techOwned);
    const baseR = 52; // the same dig size on every screen
    R = baseR * Math.sqrt(fxDerived.areaMult);
    holdTime = REFILL_HOLD * fxDerived.holdMult;
    shovelLevel = fxDerived.shovelLevel;
    snowEffLevel = fxDerived.effLevel;
    sweepOwned = fxDerived.sweepUnlocked;
    uavOwned = fxDerived.uavUnlocked;
    plowerOwned = fxDerived.plowUnlocked;
    sweepCooldownMax = SWEEP_COOLDOWN * fxDerived.sweepCooldownMult;
    if (!uavOwned) uavRing = null;
    if (!sweepOwned) sweepCooldown = 0;
  }

  function techCtx() { return { passTier: hub_running ? passTier : 80 }; } // rounds start even: no Snow Pass gates

  function techStateLabel(st, node) {
    const inHub = hub_running && !!hubSave;
    const have = inHub ? (Number(hubSave.euros) || 0) : bank;
    const cost = inHub ? Hub.techEuroCost(node, Date.now(), hubSave) : node.cost;
    if (st === 'owned') return 'unlocked';
    if (st === 'available') return have >= cost
      ? (inHub ? 'ready · € ' + fmtNum(cost) : 'ready · ◆ ' + cost)
      : (inHub ? 'need € ' + fmtNum(cost - have) + ' more' : 'need ◆ ' + (cost - have) + ' more');
    if (st === 'locked') return 'locked · previous tier first';
    if (st === 'gated') return 'Snow Pass tier ' + (node.gate ? node.gate.tier : '?') + ' required';
    return '';
  }

  function renderTechCard() {
    if (!techCardEl) return;
    let node = selectedTechId ? Tech.nodeById(selectedTechId) : null;
    if (!node) node = Tech.TECH_NODES.find((n) => Tech.nodeState(techOwned, n.id, techCtx()) === 'available') || Tech.TECH_NODES[0];
    if (!node) { techCardEl.innerHTML = ''; return; }
    selectedTechId = node.id;
    const st = Tech.nodeState(techOwned, node.id, techCtx());
    const br = Tech.TECH_BRANCHES.find((b) => b.id === node.branch);
    const req = [];
    if (node.requires) {
      const prev = Tech.nodeById(node.requires);
      req.push('after ' + (prev ? prev.name : node.requires));
    }
    if (hub_running && node.gate && node.gate.type === 'pass') {
      req.push('Snow Pass tier ' + node.gate.tier + (passTier >= node.gate.tier ? ' ✓' : ' (you are tier ' + passTier + ')'));
    }
    let btn;
    if (st === 'owned') {
      btn = '<button class="shop-btn" type="button" disabled>unlocked</button>';
    } else if (st === 'available') {
      const inHub = hub_running && !!hubSave;
      const have = inHub ? (Number(hubSave.euros) || 0) : bank;
      const cost = inHub ? Hub.techEuroCost(node, Date.now(), hubSave) : node.cost;
      const can = have >= cost && Tech.canBuy(techOwned, node.id, inHub ? node.cost : bank, techCtx()).reason !== 'gate' && Tech.nodeState(techOwned, node.id, techCtx()) === 'available';
      btn = '<button class="shop-btn buy" type="button" data-buy="' + node.id + '"' + (can ? '' : ' disabled') + '>' +
        (can ? (inHub ? 'unlock · € ' + fmtNum(cost) : 'buy · ◆ ' + cost) : (inHub ? 'need € ' + fmtNum(cost - have) : 'need ◆ ' + (cost - bank))) + '</button>';
    } else {
      btn = '<button class="shop-btn" type="button" disabled>' + (st === 'gated' ? 'pass tier ' + node.gate.tier : 'locked') + '</button>';
    }
    techCardEl.innerHTML =
      '<div class="tech-card-head">' +
        '<span class="tech-card-title">' + escHtml(node.name) + '</span>' +
        '<span class="tech-card-state">' + escHtml(techStateLabel(st, node)) + '</span>' +
      '</div>' +
      '<div class="tech-card-desc">' + escHtml(node.desc) + '</div>' +
      '<div class="tech-card-foot">' +
        '<span class="tech-card-req">' + escHtml(req.join(' · ')) + '</span>' + btn +
      '</div>';
  }

  function renderShop() {
    const inHub = hub_running && !!hubSave;
    setShopHeader();
    if (inHub) {
      shopPointsEl.textContent = fmtNum(hubSave.euros);
      const ctx = techCtx();
      const now = Date.now();
      let html = '';
      for (const br of Tech.TECH_BRANCHES) {
        html += '<div class="tech-col"><div class="tech-col-head">' + escHtml(br.icon + ' ' + br.name) + '</div>';
        for (const node of Tech.branchNodes(br.id)) {
          const st = Tech.nodeState(techOwned, node.id, ctx);
          const cost = Hub.techEuroCost(node, now, hubSave);
          html += '<button class="tech-node ' + st + (selectedTechId === node.id ? ' selected' : '') + '" type="button" data-node="' + node.id + '" title="' + escHtml(node.name) + '">' +
            '<span class="tech-tier">tier ' + node.tier + '</span>' +
            '<span class="tech-name">' + escHtml(node.name) + '</span>' +
            '<span class="tech-cost">' + (st === 'owned' ? '✓ unlocked' : '€ ' + fmtNum(cost)) + '</span>' +
          '</button>';
        }
        html += '</div>';
      }
      shopListEl.innerHTML = html;
      const hint = document.getElementById('techHint');
      if (hint) hint.textContent = 'Workshop upgrades are yours to keep.';
      renderTechCard();
      return;
    }
    shopPointsEl.textContent = fmtNum(bank);
    const ctx = techCtx();
    let html = '';
    for (const br of Tech.TECH_BRANCHES) {
      html += '<div class="tech-col"><div class="tech-col-head">' + escHtml(br.icon + ' ' + br.name) + '</div>';
      for (const node of Tech.branchNodes(br.id)) {
        const st = Tech.nodeState(techOwned, node.id, ctx);
        html += '<button class="tech-node ' + st + (selectedTechId === node.id ? ' selected' : '') + '" type="button" data-node="' + node.id + '" title="' + escHtml(node.name) + '">' +
          '<span class="tech-tier">tier ' + node.tier + '</span>' +
          '<span class="tech-name">' + escHtml(node.name) + '</span>' +
          '<span class="tech-cost">' + (st === 'owned' ? '✓ unlocked' : '◆ ' + node.cost) + '</span>' +
        '</button>';
      }
      html += '</div>';
    }
    shopListEl.innerHTML = html;
    const hint = document.getElementById('techHint');
    if (hint) hint.textContent = 'You earn ◆ from every flag. Upgrades reset when the next round starts.';
    renderTechCard();
  }

  function setShopHeader() {
    const inHub = hub_running && !!hubSave;
    const titleEl = document.querySelector('#shop .shop-title');
    if (titleEl) titleEl.textContent = inHub ? 'Village workshop' : 'Upgrades';
    const wrap = document.querySelector('#shop .shop-head .shop-points');
    if (wrap) {
      const sym = wrap.querySelector('.bank, .euro');
      if (sym) { sym.textContent = inHub ? '€' : '◆'; sym.className = inHub ? 'euro' : 'bank'; sym.style.color = inHub ? '#ffe08a' : ''; }
      for (const n of wrap.childNodes) if (n.nodeType === 3 && n.textContent.trim()) n.textContent = inHub ? ' euros' : ' budget';
    }
  }

  function buyTech(id) {
    if (hub_running && hubSave) return hubTechPurchase(id);
    const res = Tech.buy(techOwned, id, bank, techCtx());
    if (!res.ok) {
      if (res.reason === 'budget') showToast('not enough budget ◆ — dig flags to earn more', 3);
      else if (res.reason === 'gate') showToast('that tier needs a higher Snow Pass tier', 3);
      else if (res.reason === 'locked') showToast('unlock the previous tier first', 3);
      return false;
    }
    techOwned = res.owned;
    bank = res.budget;
    selectedTechId = id;
    applyUpgrades();
    reportUpgrades();
    updatePointsUI();
    renderShop();
    const node = Tech.nodeById(id);
    snowAudio.play('coin', { volume: 0.8 });
    if (id === 'gadget_sweep') showToast('shovel sweep unlocked — press E to sweep', 5);
    else if (id === 'gadget_uav') showToast('UAV radar ring unlocked — the yellow ring follows the nearest flag', 5);
    else if (id === 'gadget_plow') showToast('snow plow unlocked — press P or the plow button to call it once this round', 6);
    else showToast((node ? node.name : id) + ' unlocked', 3);
    return true;
  }

  function setShop(open) {
    if (open && (plower || (!hub_running && (roomStatus !== 'running' || !myId)))) return; // tech tree only while the round (or hub) runs
    shopOpen = open;
    shopEl.hidden = !open;
    if (open) {
      pointerDown = false;
      activePointer = null;
      keys.clear();
      renderShop();
    } else {
      updatePointsUI();
    }
  }

  let wardrobeTab = 'skin';
  const WARDROBE_TABS = [
    { kind: 'skin', label: 'shovels', list: () => Cosmetics.SHOVEL_SKINS },
    { kind: 'trail', label: 'trails', list: () => Cosmetics.TRAILS },
    { kind: 'topper', label: 'toppers', list: () => Cosmetics.TOPPERS },
    { kind: 'bladeGlow', label: 'blade glow', list: () => Cosmetics.BLADE_GLOWS },
    { kind: 'lanternGlow', label: 'lantern', list: () => Cosmetics.LANTERN_GLOWS },
    { kind: 'boostColor', label: 'boost colour', list: () => Cosmetics.BOOST_COLORS },
    { kind: 'nameColor', label: 'name colour', list: () => Cosmetics.NAME_COLORS },
    { kind: 'title', label: 'titles', list: () => Cosmetics.TITLES },
  ];

  function renderSkins() {
    if (!skinsEl) return;
    skinsCountEl.textContent = fmtNum(typeof frost === 'number' ? frost : 0);
    let tabs = '';
    for (const t of WARDROBE_TABS) {
      tabs += '<button class="wardrobe-tab' + (wardrobeTab === t.kind ? ' on' : '') + '" type="button" data-tab="' + t.kind + '">' + escHtml(t.label) + '</button>';
    }
    wardrobeTabsEl.innerHTML = tabs;
    const tab = WARDROBE_TABS.find((t) => t.kind === wardrobeTab) || WARDROBE_TABS[0];
    const equippedId = tab.kind === 'skin' ? currentSkin : tab.kind === 'boostColor' ? boostColorId : loadout[tab.kind];
    let html = '';
    for (const item of tab.list()) {
      const owned = ownsItem(tab.kind, item.id);
      const isOn = equippedId === item.id;
      const rar = Cosmetics.RARITIES[item.rarity] || Cosmetics.RARITIES.common;
      const swatch = tab.kind === 'skin' ? '<span class="pic shovel" style="background-image:url(assets/sprites/s_' + escHtml(item.id) + '.webp)"></span>' : tab.kind === 'topper' ? '<span class="pic emo">' + (TOPPER_GLYPH[item.id] || '❄️') + '</span>' : tab.kind === 'title' ? '' : '<span class="pic dot" style="--k:' + escHtml(item.color || (TRAIL_STYLES[item.id] || {}).spark || '#cfe0ff') + '"></span>';
      let extra = '';
      let disabled = false;
      if (owned) extra = isOn ? '<span class="equipped">equipped</span>' : '';
      else if (tab.kind === 'boostColor') extra = '<span class="price">Snow Pass</span>';
      else if (item.price) extra = '<span class="price">✦ ' + item.price + '</span>';
      else if (item.unlock && item.unlock !== 'default') {
        extra = '<span class="price">' + escHtml(({ crate: 'Found in crates', hidden: 'Hidden quest', pass: 'Snow Pass', quest: 'Story quest', gallery: '' })[item.unlock] ?? item.unlock) + '</span>';
        disabled = true;
      }
      html += '<button class="skin-btn wardrobe-item' + (isOn ? ' on' : '') + (owned ? '' : ' locked') + '" type="button" data-kind="' + tab.kind + '" data-id="' + escHtml(item.id) + '"' +
        '' + (disabled ? ' disabled' : '') + ' title="' + escHtml((item.desc || '') + ' · ' + rar.name) + '">' +
        swatch + escHtml(item.name) + '<span class="rar" style="--r:' + escHtml(rar.color) + '">' + rar.name + '</span>' + extra + '</button>';
    }
    skinListEl.innerHTML = html || '<div class="skins-note">nothing here yet</div>';
    wardrobeNoteEl.innerHTML = tab.kind === 'title' ? 'Titles show under your name.' : tab.kind === 'boostColor' ? 'Sparks that trail behind you in Free Play.' : 'Earn ✦ frost by learning words, digging and opening crates. Say hello with keys 1 to 8.';
  }

  // click an owned item to equip/unequip, or buy a Frost gallery item
  function clickWardrobeItem(kind, id) {
    if (kind === 'boostColor') {
      const b = Cosmetics.BOOST_COLORS.find((x) => x.id === id);
      if (!b) return;
      if (!ownedBoost.has(id)) {
        showToast(b.name + ' boost colour is a Snow Pass reward tier', 3);
        snowAudio.play('bell', { volume: 0.35 });
        return;
      }
      boostColorId = boostColorId === id ? null : id;
      saveBoost();
      snowAudio.play('whoosh', { volume: 0.6, throttleMs: 100 });
      renderSkins();
      return;
    }
    const item = Cosmetics.itemByRef(kind, id);
    if (!item) return;
    if (ownsItem(kind, id)) {
      equipItem(kind, id);
      snowAudio.play('whoosh', { volume: 0.7, throttleMs: 120 });
      renderSkins();
      if (hub_running) hubSendLook();
      if (net && roomStatus === 'running') net.send({ t: 'move', x: shovel.x, y: shovel.y, down: pointerDown, skin: currentSkin, look: myLook() });
      return;
    }
    if (!item.price) {
      showToast(item.unlock === 'crate' ? 'that one only drops from Free Play crates' : 'that one comes from ' + item.unlock + ' rewards', 3);
      return;
    }
    if (frost < item.price) {
      snowAudio.play('bell', { volume: 0.4 });
      showToast('not enough Frost ✦ — you have ' + fmtNum(frost) + ', need ' + item.price, 3);
      return;
    }
    frost -= item.price;
    saveFrost();
    grantItem(kind, id);
    equipItem(kind, id);
    snowAudio.play('coin', { volume: 0.8 });
    renderSkins();
    if (hub_running) hubSendLook();
    showToast('bought ' + item.name + ' for ✦ ' + item.price + ' — equipped', 3);
  }

  function setSkins(open) {
    if (open && plower) return; // wardrobe works in the lobby, hub, and during rounds
    skinsOpen = open;
    skinsEl.hidden = !open;
    if (open) {
      pointerDown = false;
      activePointer = null;
      keys.clear();
      renderSkins();
    }
  }

  // movement mode (settings): mouse steering or keyboard steering, never both
  const TOUCH = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const MOVE_MODES = {
    mouse: { view: 'mouse', hint: TOUCH ? 'Touch and hold to walk and dig' : 'Move toward the pointer, hold to dig' },
    keys: { view: 'keyboard', hint: 'WASD to walk, Space to dig' },
  };

  function renderSettings() {
    for (const btn of modeListEl.querySelectorAll('button[data-mode]')) {
      btn.classList.toggle('on', btn.dataset.mode === moveMode);
    }
    settingsModeViewEl.textContent = (MOVE_MODES[moveMode] || MOVE_MODES.mouse).view;
  }

  function applyMoveMode() {
    keys.clear();
    for (const btn of modeListEl.querySelectorAll('button[data-mode]')) {
      btn.classList.toggle('on', btn.dataset.mode === moveMode);
    }
    settingsModeViewEl.textContent = (MOVE_MODES[moveMode] || MOVE_MODES.mouse).view;
    hintEl.textContent = (MOVE_MODES[moveMode] || MOVE_MODES.mouse).hint;
  }

  function setMoveMode(mode) {
    if (mode !== 'mouse' && mode !== 'keys') return;
    moveMode = mode;
    try { localStorage.setItem('snowgame.moveMode', mode); } catch (_) {}
    applyMoveMode();
  }

  function setSettings(open) {
    if (open) { document.getElementById('setName').value = nameInputEl.value || (myName === 'Shoveler' ? '' : myName); }
    if (open && plower) return;
    settingsOpen = open;
    settingsEl.hidden = !open;
    if (open) {
      pointerDown = false;
      activePointer = null;
      keys.clear();
      renderSettings();
    }
  }

  /* ---------- crates & skins ---------- */

  function showToast(text, seconds) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    toastUntil = time + seconds;
  }

  function spawnCrate() {
    let x = worldW / 2, y = worldH / 2;
    for (let tries = 0; tries < 40; tries++) {
      const ang = rnd(0, TAU);
      const dist = rnd(320, 1150);
      x = clamp(shovel.x + Math.cos(ang) * dist, 70, worldW - 70);
      y = clamp(shovel.y + Math.sin(ang) * dist, 96, worldH - 70);
      if (Math.hypot(x - shovel.x, y - shovel.y) > 260) break;
    }
    crate = { x, y, opening: -1, expiresAt: time + Rules.CRATE_LIFETIME };
    showToast('a crate is buried nearby — dig around to find it!', 7);
  }

  // true once enough snow has been dug off the hidden crate to pop it open
  function crateUncovered() {
    if (!crate) return false;
    const x0 = Math.max(0, Math.floor((crate.x - 30) / CELL));
    const x1 = Math.min(cols - 1, Math.floor((crate.x + 30) / CELL));
    const y0 = Math.max(0, Math.floor((crate.y - 56) / CELL));
    const y1 = Math.min(rows - 1, Math.floor((crate.y - 2) / CELL));
    let total = 0, clear = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        total++;
        if (snow[y * cols + x] < 0.3) clear++;
      }
    }
    return total > 0 && clear >= total * Rules.FOUND_COVER;
  }

  function openCrate() {
    if (!crate || crate.opening >= 0) return;
    crate.opening = 0;
    snowAudio.play('crate');
    // kick up a little burst of snow as the crate pops open
    for (let i = 0; i < 18 && puffs.length < 420; i++) {
      const life = rnd(0.35, 0.8);
      puffs.push({
        x: crate.x + rnd(-26, 26),
        y: crate.y - rnd(6, 42),
        vx: rnd(-90, 90),
        vy: -rnd(40, 170),
        r: rnd(1.6, 4),
        life,
        max: life,
      });
    }
    // roll a crate drop from the catalog; duplicates always turn into Frost
    const roll = Cosmetics.rollCrate();
    const item = Cosmetics.itemByRef(roll.kind, roll.id);
    if (!item) return;
    const isNew = grantItem(roll.kind, roll.id);
    let refund = 0;
    if (isNew) {
      const rar = Cosmetics.RARITIES[item.rarity] || Cosmetics.RARITIES.common;
      addFloater(crate.x, crate.y - 60, item.name + '!', rar.color || '#ffd75e');
      showToast('crate opened! new ' + kindLabel(roll.kind) + ': ' + item.name, 6);
    } else {
      refund = Cosmetics.duplicateFrost(item.rarity);
      addFrost(refund);
      addFloater(crate.x, crate.y - 60, '+' + refund + ' ✦', '#c08bff');
      showToast('crate opened! duplicate → +' + refund + ' Frost ✦', 6);
    }
    renderSkins();
    showCrateSpin({ kind: roll.kind, id: roll.id, rarity: item.rarity, name: item.name, desc: item.desc || '', isNew, frost: refund });
  }

  const KIND_LABELS = {
    skin: 'shovel skin', trail: 'trail', topper: 'topper', bladeGlow: 'blade glow',
    lanternGlow: 'lantern glow', nameColor: 'name colour', title: 'title', boostColor: 'boost theme',
  };
  function kindLabel(kind) { return KIND_LABELS[kind] || String(kind || 'cosmetic'); }

  // crate spin overlay: cycles the reel then reveals the item / Frost refund
  let crateSpinTimer = null;
  function showCrateSpin(roll) {
    const rar = Cosmetics.RARITIES[roll.rarity] || Cosmetics.RARITIES.common;
    crateRarityEl.textContent = rar.name;
    crateRarityEl.style.color = rar.color;
    crateResultEl.innerHTML = '';
    crateNoteEl.textContent = '';
    crateReelEl.className = 'crate-reel spinning';
    crateSpinEl.hidden = false;
    let tick = 0;
    clearInterval(crateSpinTimer);
    crateSpinTimer = setInterval(() => {
      tick++;
      const pool = Cosmetics.CRATE_ELIGIBLE;
      const it = pool[(Math.random() * pool.length) | 0];
      const nm = (Cosmetics.itemByRef(it.kind, it.id) || {}).name || '…';
      crateReelEl.innerHTML = '<span class="' + it.rarity + '">' + escHtml(nm) + '</span>';
      snowAudio.play('whoosh', { volume: 0.22, rate: 1.4, throttleMs: 70 });
      if (tick >= 16) {
        clearInterval(crateSpinTimer);
        crateSpinTimer = null;
        crateReelEl.className = 'crate-reel';
        crateReelEl.innerHTML = '<span class="' + roll.rarity + '">' + escHtml(roll.name) + '</span>';
        if (roll.isNew) {
          crateResultEl.innerHTML = 'new ' + escHtml(kindLabel(roll.kind)) + ' unlocked!<small>' + escHtml(roll.desc) + '</small>';
          crateNoteEl.textContent = 'added to your wardrobe';
          snowAudio.play('fanfare', { volume: 0.7 });
        } else {
          crateResultEl.innerHTML = 'duplicate → +' + roll.frost + ' Frost ✦<small>put it toward something shinier in the gallery.</small>';
          crateNoteEl.textContent = 'duplicates always turn into Frost';
          snowAudio.play('coin', { volume: 0.8 });
        }
      }
    }, 85);
  }
  function closeCrateSpin() {
    crateSpinEl.hidden = true;
    if (crateSpinTimer) { clearInterval(crateSpinTimer); crateSpinTimer = null; }
  }

  // ✦ Frost: cosmetic-only currency (persisted locally)
  let frost = 0;
  try {
    const f = Number(localStorage.getItem('snowgame.frost'));
    frost = Number.isFinite(f) && f > 0 ? Math.floor(f) : 0;
  } catch (_) {}
  function saveFrost() { try { localStorage.setItem('snowgame.frost', String(frost)); } catch (_) {} }
  function addFrost(n) { frost = Math.max(0, frost + Math.round(Number(n) || 0)); saveFrost(); }

  /* ---------- shovel sweep & uav ---------- */

  // clears a circle 3x the shovel's area around the blade; that snow stays
  // clear for SWEEP_HOLD seconds. returns true if the sweep fired.
  function triggerSweep() {
    if (!sweepOwned || sweepCooldown > 0 || roomStatus !== 'running' || shopOpen || skinsOpen || settingsOpen || plower) return false;
    const cx = clamp(shovel.x, 0, worldW);
    const cy = clamp(shovel.y, 0, worldH);
    const sr = R * Math.sqrt(SWEEP_MULT) * fxDerived.sweepRadiusMult; // radius for 3x the shovel's area, plus Bigger Sweep
    const sweepHold = SWEEP_HOLD + fxDerived.sweepHoldBonus;
    const removed = Rules.clearCapsule(grid, cx, cy, cx, cy, sr, sweepHold, 0.15, 1.35);

    if (removed > 0) {
      for (let i = 0; i < 40 && puffs.length < 420; i++) {
        const a = rnd(0, TAU), d = sr * rnd(0.35, 1);
        const life = rnd(0.3, 0.7);
        puffs.push({
          x: cx + Math.cos(a) * d,
          y: cy + Math.sin(a) * d,
          vx: Math.cos(a) * rnd(70, 190),
          vy: Math.sin(a) * rnd(70, 190) - rnd(20, 70),
          r: rnd(1.6, 4),
          life,
          max: life,
        });
      }
    }
    sweepsFx.push({ x: cx, y: cy, r: sr, life: 0.55, max: 0.55 });
    if (net) net.send({ t: 'stroke', x0: cx, y0: cy, x1: cx, y1: cy, r: sr, hold: sweepHold, kind: 'sweep' });
    snowAudio.play('swoosh');
    sweepCooldown = sweepCooldownMax;
    return true;
  }

  // one node for the skin trail behind the shovel (kind: 'ice' or 'candy')
  function makeTrailNode(x, y, kind) {
    const life = rnd(1.5, 2.2);
    return {
      x: x + rnd(-3, 3),
      y: y + rnd(-3, 3),
      kind,
      life,
      max: life,
      r: rnd(7, 11.5),
      rot: rnd(0, TAU),
      spark: rnd(0, TAU),
    };
  }

  // uav: a big yellow ring around the area where the nearest flag is hiding
  function updateUavRing() {
    if (!uavOwned || !flags.length || roomStatus !== 'running') {
      uavRing = null;
      return;
    }
    let best = null;
    let bestD = Infinity;
    for (const f of flags) {
      const d = Math.hypot(f.x - shovel.x, f.y - shovel.y);
      if (d < bestD) { bestD = d; best = f; }
    }
    if (!best) { uavRing = null; return; }
    if (uavRing && uavRing.flagId === best.id) return; // keep the same ring while it lives
    const r = UAV_RING_RADIUS;
    const ang = Rules.hash2(best.id * 7 + 3, 1) * TAU;
    const dist = r * (0.25 + 0.35 * Rules.hash2(best.id + 11, 5));
    uavRing = {
      flagId: best.id,
      x: clamp(best.x + Math.cos(ang) * dist, 24, worldW - 24),
      y: clamp(best.y + Math.sin(ang) * dist, 24, worldH - 24),
      r,
    };
  }

  /* ---------- snow plower (one-time upgrade, plows a patch around you) ---------- */

  // while the plower works the player just watches: input off, buttons off
  function setWatchLock(on) {
    if (on) {
      pointerDown = false;
      activePointer = null;
      keys.clear();
      setShop(false);
      setSkins(false);
      setSettings(false);
    }
    shopBtn.disabled = on;
    skinsBtn.disabled = on;
    settingsBtn.disabled = on;
    if (on) plowBtn.hidden = true;
    document.body.classList.toggle('watching', on);
  }

  // starts a single-use plow run: horizontal rows over a 1900x1100 patch
  // centred on the shovel, left to right, down a row, right to left, in 20s
  function startPlower() {
    if (!plowerOwned || plowUsed || plower || roomStatus !== 'running' || shopOpen || skinsOpen || settingsOpen) return false;
    plowUsed = true;
    plowerPending = false;
    plowerBonus = true;
    const rw = Rules.PLOWER_REGION_W, rh = Rules.PLOWER_REGION_H;
    const x0 = clamp(shovel.x - rw / 2, 0, worldW - rw);
    const y0 = clamp(shovel.y - rh / 2, 0, worldH - rh);
    const rows = Rules.PLOWER_ROWS;
    const rowH = rh / rows;
    const segs = [];
    let curX = x0, curY = y0 + rowH / 2, length = 0;
    for (let i = 0; i < rows; i++) {
      const ry = y0 + (i + 0.5) * rowH;
      if (i > 0) {
        const d = ry - curY;
        segs.push({ x0: curX, y0: curY, x1: curX, y1: ry, len: d, dirX: 0, dirY: 1 });
        length += d;
        curY = ry;
      }
      const toRight = i % 2 === 0;
      const endX = toRight ? x0 + rw : x0;
      const hd = Math.abs(endX - curX);
      segs.push({ x0: curX, y0: ry, x1: endX, y1: ry, len: hd, dirX: toRight ? 1 : -1, dirY: 0 });
      length += hd;
      curX = endX;
    }
    plower = {
      x: segs[0].x0, y: segs[0].y0,
      dx: segs[0].dirX, dy: 0,
      segs, seg: 0, segDist: 0,
      total: length, speed: length / PLOWER_TIME,
      face: 1,
      side: Math.random() < 0.5 ? -1 : 1,
      puffAcc: 0,
      strokeAcc: 0, sx: segs[0].x0, sy: segs[0].y0,
    };
    if (net) net.send({ t: 'plow' });
    if (myId && players.has(myId)) players.get(myId).plowed = (players.get(myId).plowed || 0) + 1;
    setWatchLock(true);
    snowAudio.setLoop('plow-loop', true);
    promptEl.textContent = 'the snow plower is clearing a path around you…';
    promptEl.classList.remove('found');
    return true;
  }

  // clears a capsule of snow around the segment the plow just swept
  function plowSwath(x0, y0, x1, y1) {
    Rules.clearCapsule(grid, x0, y0, x1, y1, PLOWER_R, PLOWER_HOLD, 0.12, 1.22);
  }

  function updatePlower(dt) {
    if (!plower || dt <= 0) return;
    const p = plower;
    // advance along the row-by-row path at constant speed (whole run = 20s)
    let move = p.speed * dt;
    let guard = 0;
    while (move > 0 && p.seg < p.segs.length && guard < 12) {
      guard++;
      const s = p.segs[p.seg];
      const left = s.len - p.segDist;
      const step = Math.min(move, left);
      const nx = p.x + s.dirX * step;
      const ny = p.y + s.dirY * step;
      plowSwath(p.x, p.y, nx, ny);
      p.x = nx;
      p.y = ny;
      p.segDist += step;
      move -= step;
      p.dx = s.dirX;
      p.dy = s.dirY;
      if (s.dirX !== 0) p.face = s.dirX;
      if (p.segDist >= s.len - 1e-6) {
        p.seg++;
        p.segDist = 0;
      }
    }

    // share the plow swath with the room so flags it uncovers count for us
    p.strokeAcc += dt;
    if (p.strokeAcc >= STROKE_INTERVAL || p.seg >= p.segs.length) {
      if (net) net.send({ t: 'stroke', x0: p.sx, y0: p.sy, x1: p.x, y1: p.y, r: PLOWER_R, hold: PLOWER_HOLD, kind: 'plow' });
      p.sx = p.x;
      p.sy = p.y;
      p.strokeAcc = 0;
    }

    // snow churned up by the blade, thrown out to one side of the swath
    if (p.dy === 0) {
      const nx = -p.dy * p.side, ny = p.dx * p.side;
      p.puffAcc += dt * 64;
      while (p.puffAcc >= 1) {
        p.puffAcc -= 1;
        if (puffs.length >= 420) break;
        const off = rnd(-PLOWER_R * 0.8, PLOWER_R * 0.8);
        const life = rnd(0.35, 0.85);
        const throwSp = rnd(45, 175);
        puffs.push({
          x: p.x + p.dx * 58 + nx * off,
          y: p.y + p.dy * 58 + ny * off,
          vx: nx * throwSp + p.dx * rnd(-15, 55),
          vy: ny * throwSp + p.dy * rnd(-15, 55) - rnd(25, 95),
          r: rnd(1.6, 4.2),
          life,
          max: life,
        });
      }
    }

    if (p.seg >= p.segs.length) {
      plower = null;
      plowerBonus = false;
      snowAudio.setLoop('plow-loop', false);
      setWatchLock(false);
      resetPrompt();
      showToast('snow plower finished!', 3);
    }
  }


  /* ---------- simulation ---------- */

  function serverNow() {
    return net ? net.serverNow() : Date.now() + clockOffset;
  }

  function lobbyOpen() { return !lobbyEl.hidden || !menuEl.hidden || !learnEl.hidden || !marketEl.hidden || !askEl.hidden; }
  function resultsOpen() { return !resultsEl.hidden; }

  // replay another player's stroke on the local snow grid
  function applyRemoteStroke(m) {
    const kind = m.kind === 'plow' ? 'plow' : m.kind === 'sweep' ? 'sweep' : 'dig';
    const bankFactor = kind === 'plow' ? 0.12 : 0.15;
    const ringMul = kind === 'plow' ? 1.22 : 1.35;
    const removed = Rules.clearCapsule(grid, m.x0, m.y0, m.x1, m.y1, m.r, m.hold, bankFactor, ringMul);
    if (removed > 0 && kind === 'dig') {
      const n = Math.min(7, 1 + ((removed * 0.6) | 0));
      for (let i = 0; i < n && puffs.length < 420; i++) {
        const t = Math.random();
        const px = m.x0 + (m.x1 - m.x0) * t + rnd(-m.r, m.r) * 0.6;
        const py = m.y0 + (m.y1 - m.y0) * t + rnd(-m.r, m.r) * 0.6;
        const life = rnd(0.3, 0.7);
        puffs.push({ x: px, y: py, vx: rnd(-70, 70), vy: -rnd(20, 110), r: rnd(1.6, 3.8), life, max: life });
      }
    }
    if (kind === 'sweep') sweepsFx.push({ x: m.x1, y: m.y1, r: m.r, life: 0.55, max: 0.55 });
  }

  function sendDigStroke(x0, y0, x1, y1) {
    if (!net) return;
    net.send({ t: 'stroke', x0, y0, x1, y1, r: R, hold: holdTime, kind: 'dig' });
  }

  function update(dt) {
    const running = roomStatus === 'running' && !!myId;
    const overlays = lobbyOpen() || resultsOpen() || shopOpen || skinsOpen || settingsOpen || !crateSpinEl.hidden;

    // camera follows the shovel (or the plower while it works), clamped to the map
    const focusX = plower ? plower.x : shovel.x;
    const focusY = plower ? plower.y : shovel.y;
    const tcx = clampViewCenter(focusX, W, worldW);
    const tcy = clampViewCenter(focusY, H, worldH);
    if (dt > 0) {
      const kc = 1 - Math.exp(-dt * 6.5);
      viewCX += (tcx - viewCX) * kc;
      viewCY += (tcy - viewCY) * kc;
    } else {
      viewCX = tcx;
      viewCY = tcy;
    }
    zoom = 1;
    viewCamX = viewCX - W / 2;
    viewCamY = viewCY - H / 2;

    // HUD / phase / clock
    updateHud(dt);

    // snow slowly re-covers cleared patches (shared deterministic sim)
    if (dt > 0) Rules.advanceSnow(grid, dt);

    // replacement flags pop in shortly after one is found
    for (let i = pendingFlags.length - 1; i >= 0; i--) {
      if (time >= pendingFlags[i].at) {
        const f = pendingFlags[i].flag;
        pendingFlags.splice(i, 1);
        if (f && !flags.some((x) => x.id === f.id)) {
          flags.push(f);
          addFlagFx(f.x, f.y, f.bonus);
        }
      }
    }

    // falling flakes (whiteout brings heavier, wind-blown snow)
    const whiteout = running && phaseInfo && phaseInfo.id === 'whiteout';
    const wind = Math.sin(time * 0.35) * 22 + 8 + (whiteout ? Math.sin(time * 1.7) * 90 + 60 : 0);
    const fall = whiteout ? 2.1 : 1;
    for (const f of flakes) {
      f.y += f.vy * fall * dt;
      f.x += (Math.sin(time * f.sw + f.ph) * f.sway + wind * f.z) * dt;
      if (f.y > H + 8) {
        f.y = -8;
        f.x = rnd(-20, W + 20);
      }
      if (f.x < -20) f.x = W + 18;
      else if (f.x > W + 20) f.x = -18;
    }

    // steering: pointer offset from screen centre is a joystick; WASD adds on top
    const prevX = shovel.x, prevY = shovel.y;
    let steerX = 0, steerY = 0;
    let digHeld = false;
    if (running && !overlays && !plower) {
      if (moveMode === 'mouse' && !keys.size) {
        if (pointer.has) {
          // Joystick anchored on the shovel's on-screen position (not the screen
          // centre). While the camera follows it is the same thing, but once the
          // camera clamps at the map edge the anchor moves with the shovel, so
          // steering stays relative to the shovel and it moves toward the cursor
          // instead of being pulled to the screen edge.
          const anchorX = clamp(shovel.x - viewCamX, 0, W);
          const anchorY = clamp(shovel.y - viewCamY, 0, H);
          const dx = pointer.x - anchorX;
          const dy = pointer.y - anchorY;
          const mag = Math.hypot(dx, dy);
          if (mag > 34) {
            const sp = Math.min(1, (mag - 20) / 190);
            steerX += (dx / mag) * sp;
            steerY += (dy / mag) * sp;
          }
        }
      } else {
        let kx = 0, ky = 0;
        if (keys.has('left')) kx -= 1;
        if (keys.has('right')) kx += 1;
        if (keys.has('up')) ky -= 1;
        if (keys.has('down')) ky += 1;
        const km = Math.hypot(kx, ky);
        if (km > 0) {
          steerX += (kx / km) * 1.05;
          steerY += (ky / km) * 1.05;
        }
      }
      const sm = Math.hypot(steerX, steerY);
      if (sm > 1) { steerX /= sm; steerY /= sm; }
      digHeld = pointerDown;
    }
    const ks = dt > 0 ? 1 - Math.exp(-dt * SHOVEL_ACCEL) : 1;
    const moveSpeed = SHOVEL_SPEED * fxDerived.speedMult;
    shovel.sx += (steerX * moveSpeed - shovel.sx) * ks;
    shovel.sy += (steerY * moveSpeed - shovel.sy) * ks;
    if (dt > 0) {
      shovel.x = clamp(shovel.x + shovel.sx * dt, 26, worldW - 26);
      shovel.y = clamp(shovel.y + shovel.sy * dt, 26, worldH - 26);
    }
    shovel.vx = dt > 0 ? (shovel.x - prevX) / dt : 0;
    const targetAngle = digHeld ? clamp(shovel.vx * 0.0009, -0.3, 0.3) : 0;
    shovel.angle += (targetAngle - shovel.angle) * Math.min(1, dt * 14);

    // share position + equipped look with the room (~10 Hz, or at once on change)
    if (running && net && dt > 0) {
      moveAccum += dt;
      const lookNow = myLook();
      const lookKey = JSON.stringify(lookNow);
      const moved = Math.hypot(shovel.x - lastMoveX, shovel.y - lastMoveY) > 2;
      const downNow = !!digHeld;
      if ((moved || downNow !== lastMoveDown || lookKey !== lastLookKey) && moveAccum >= 0.09) {
        net.send({ t: 'move', x: shovel.x, y: shovel.y, down: downNow, skin: currentSkin, look: lookNow });
        lastMoveX = shovel.x; lastMoveY = shovel.y; lastMoveDown = downNow; lastLookKey = lookKey;
        moveAccum = 0;
      } else if (moveAccum >= 0.5) {
        moveAccum = 0.09; // stay ready for the next real change
      }
    }

    // equipped trail (or the legacy skin default: frost → ice, candy → peppermints)
    const trailKind = loadout.trail || TRAIL_KINDS[currentSkin] || null;
    if (trailKind && running && !overlays && !plower && dt > 0) {
      const stepDist = Math.hypot(shovel.x - prevX, shovel.y - prevY);
      const speed = stepDist / dt;
      if (speed > 25) {
        const last = trail.length ? trail[trail.length - 1] : null;
        if (!last || last.kind !== trailKind) {
          trail.length = 0;
          trail.push(makeTrailNode(shovel.x, shovel.y, trailKind));
        } else {
          const gx = shovel.x - last.x, gy = shovel.y - last.y;
          const dist = Math.hypot(gx, gy);
          if (dist > 140) {
            trail.length = 0;
          } else if (dist >= 9) {
            const steps = Math.min(6, Math.floor(dist / 9));
            for (let i = 1; i <= steps; i++) {
              const t = i / steps;
              trail.push(makeTrailNode(last.x + gx * t, last.y + gy * t, trailKind));
            }
          }
        }
      }
    }
    for (let i = trail.length - 1; i >= 0; i--) {
      const node = trail[i];
      node.life -= node.kind === trailKind ? dt : dt * 6;
      if (node.life <= 0) trail.splice(i, 1);
    }
    if (trail.length > 80) trail.splice(0, trail.length - 80);

    // dig: clear the capsule swept this frame and tell the room
    let removedNow = 0;
    if (digHeld && dt > 0) {
      removedNow = Rules.clearCapsule(grid, prevX, prevY, shovel.x, shovel.y, R, holdTime, 0.15, 1.35);
      if (removedNow > 0) {
        const n = Math.min(10, 1 + ((removedNow * 1.2) | 0));
        for (let i = 0; i < n && puffs.length < 420; i++) {
          const a = rnd(0, TAU), d = R * rnd(0.4, 1.05);
          const life = rnd(0.3, 0.75);
          const sp = rnd(40, 160);
          puffs.push({
            x: shovel.x + Math.cos(a) * d,
            y: shovel.y + Math.sin(a) * d,
            vx: Math.cos(a) * sp + rnd(-25, 25),
            vy: Math.sin(a) * sp - rnd(30, 120),
            r: rnd(1.6, 4.2),
            life,
            max: life,
          });
        }
      }
      strokeAccum += dt;
      if (strokeAccum >= STROKE_INTERVAL || Math.hypot(shovel.x - lastStrokeX, shovel.y - lastStrokeY) > 26) {
        sendDigStroke(lastStrokeX, lastStrokeY, shovel.x, shovel.y);
        lastStrokeX = shovel.x;
        lastStrokeY = shovel.y;
        strokeAccum = 0;
      }
    } else if (running) {
      lastStrokeX = shovel.x;
      lastStrokeY = shovel.y;
      strokeAccum = 0;
    }
    snowAudio.setLoop('dig-loop', !!(digHeld && running));

    // snow spray puffs
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.life -= dt;
      if (p.life <= 0) {
        puffs[i] = puffs[puffs.length - 1];
        puffs.pop();
        continue;
      }
      p.vy += 340 * dt;
      const drag = Math.pow(0.93, dt * 60);
      p.vx *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // floating texts & flag find bursts
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].life -= dt;
      floaters[i].y -= 34 * dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }
    for (let i = flagFx.length - 1; i >= 0; i--) {
      flagFx[i].life -= dt;
      if (flagFx[i].life <= 0) flagFx.splice(i, 1);
    }

    // bottom toast fades out on its own
    if (toastUntil > 0 && time >= toastUntil) {
      toastUntil = 0;
      toastEl.classList.remove('show');
    }
    if (promptFoundUntil > 0 && time >= promptFoundUntil) {
      promptFoundUntil = 0;
      resetPrompt();
    }

    // shovel sweep cooldown + the bottom-right key hint
    if (sweepOwned && !plower && running) {
      if (sweepCooldown > 0) {
        sweepCooldown -= dt;
        if (sweepCooldown <= 0) {
          sweepCooldown = 0;
          showToast('sweep ready!', 2);
        }
      }
      if (sweepHintEl.hidden) sweepHintEl.hidden = false;
      sweepHintEl.classList.toggle('cooling', sweepCooldown > 0);
      sweepHintEl.style.setProperty('--cd', (sweepCooldown / Math.max(0.1, sweepCooldownMax)).toFixed(3));
    } else if (!sweepHintEl.hidden) {
      sweepHintEl.hidden = true;
    }
    // snow plow gadget button: one free run per round once gadget_plow is owned
    if (plowBtn) {
      const canPlow = plowerOwned && !plowUsed && running && !plower && sweepCooldown >= 0;
      plowBtn.hidden = !canPlow;
      plowBtn.disabled = !canPlow || !!plower;
    }

    // expanding sweep shockwave rings
    for (let i = sweepsFx.length - 1; i >= 0; i--) {
      sweepsFx[i].life -= dt;
      if (sweepsFx[i].life <= 0) sweepsFx.splice(i, 1);
    }

    updateUavRing();

    // the snow plower drives its rows around the player
    if (plower) updatePlower(dt);

    // crates exist ONLY in Free Play (rare personal drops hidden in the snow)
    if (running && gameMode === 'freeplay') {
      if (crate) {
        if (crate.opening >= 0) {
          crate.opening += dt;
          if (crate.opening >= 0.8) {
            crate = null;
            nextCrateAt = time + rnd(Rules.CRATE_SPAWN_DELAY_MIN, Rules.CRATE_SPAWN_DELAY_MAX);
          }
        } else if (time > crate.expiresAt) {
          crate = null;
          showToast('the crate sank back under the snow', 3);
          nextCrateAt = time + 8;
        } else if (crateUncovered()) {
          openCrate();
        }
      } else if (time >= nextCrateAt && myId && !plower) {
        spawnCrate();
      }
    }

    // drop stale remote players
    for (const [id, rp] of remotePlayers) {
      if (time - rp.seenAt > 2.5) remotePlayers.delete(id);
    }
  }

  /* ---------- rendering ---------- */

  // festive crate sitting in the snow, bobbing until the shovel reaches it

  // skin trails behind the shovel: frost = icy ribbon + snowflakes,
  // candy cane = striped ribbon + spinning peppermint candies
  function drawShovelTrail(g) {
    if (!trail.length) return;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // ribbon linking the trail points: soft halo first, then a pale core
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i];
        if (a.kind !== b.kind) continue; // gap after a skin switch
        if (Math.hypot(b.x - a.x, b.y - a.y) > 55) continue; // gap after a pan
        const ax = a.x - viewCamX, ay = a.y - viewCamY, bx = b.x - viewCamX, by = b.y - viewCamY;
        const vw = W / zoom, vh = H / zoom;
        if ((ax < -30 && bx < -30) || (ax > vw + 30 && bx > vw + 30) ||
            (ay < -30 && by < -30) || (ay > vh + 30 && by > vh + 30)) continue;
        const t = Math.min(a.life / a.max, b.life / b.max);
        if (a.kind === 'candy') {
          if (pass === 0) {
            // warm pink-red candy halo
            g.setLineDash([]);
            g.strokeStyle = 'rgba(255, 112, 140, ' + (0.4 * t).toFixed(3) + ')';
            g.lineWidth = 12 * (0.45 + 0.55 * t);
          } else {
            // white candy-cane stripes running along the ribbon
            g.setLineDash([7, 8]);
            g.lineDashOffset = -time * 36;
            g.strokeStyle = 'rgba(255, 248, 248, ' + (0.82 * t).toFixed(3) + ')';
            g.lineWidth = 3.4 * (0.45 + 0.55 * t);
          }
        } else {
          g.setLineDash([]);
          const style = TRAIL_STYLES[a.kind] || TRAIL_STYLES.ice;
          if (pass === 0) {
            g.strokeStyle = style.halo + (0.4 * t).toFixed(3) + ')';
            g.lineWidth = 12 * (0.45 + 0.55 * t);
          } else {
            g.strokeStyle = style.core + (0.62 * t).toFixed(3) + ')';
            g.lineWidth = 3 * (0.45 + 0.55 * t);
          }
        }
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.stroke();
      }
    }
    g.setLineDash([]);
    // crystals / candies scattered along the trail
    for (const p of trail) {
      const sx = p.x - viewCamX, sy = p.y - viewCamY;
      if (sx < -22 || sx > W / zoom + 22 || sy < -22 || sy > H / zoom + 22) continue;
      const t = p.life / p.max;
      const f = Math.min(1, (1 - t) * 5); // quick fade-in
      const a = t * f;
      if (a <= 0.01) continue;
      const rr = p.r * (0.5 + 0.5 * t);
      if (p.kind === 'candy') {
        // pink glow under the sweet
        g.fillStyle = 'rgba(255, 150, 170, ' + (0.16 * a).toFixed(3) + ')';
        g.beginPath();
        g.arc(sx, sy, p.r * 1.5, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(255, 224, 230, ' + (0.3 * a).toFixed(3) + ')';
        g.beginPath();
        g.arc(sx, sy, p.r * 0.85, 0, TAU);
        g.fill();
        // peppermint swirl: white disc with red wedges, slowly spinning
        const R2 = rr * 0.82;
        g.save();
        g.translate(sx, sy);
        g.rotate(p.rot + time * 0.9);
        g.fillStyle = 'rgba(255, 250, 250, ' + (0.9 * a).toFixed(3) + ')';
        g.beginPath();
        g.arc(0, 0, R2, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(232, 62, 62, ' + (0.92 * a).toFixed(3) + ')';
        for (let k = 0; k < 5; k++) {
          const a0 = (k * TAU) / 5;
          g.beginPath();
          g.moveTo(0, 0);
          g.arc(0, 0, R2, a0, a0 + 0.44);
          g.closePath();
          g.fill();
        }
        g.strokeStyle = 'rgba(186, 38, 38, ' + (0.85 * a).toFixed(3) + ')';
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(0, 0, R2, 0, TAU);
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, ' + (0.85 * a).toFixed(3) + ')';
        g.beginPath();
        g.arc(-R2 * 0.36, -R2 * 0.36, R2 * 0.2, 0, TAU);
        g.fill();
        g.restore();
        // sugar sprinkles around the candy
        for (let k = 0; k < 3; k++) {
          const ang = p.rot + k * 2.1;
          const d = p.r * (1.05 + 0.18 * Math.sin(time * 3 + k + p.spark));
          g.fillStyle = k === 0 ? 'rgba(232, 62, 62, ' + (0.8 * a).toFixed(3) + ')'
            : k === 1 ? 'rgba(255, 255, 255, ' + (0.85 * a).toFixed(3) + ')'
            : 'rgba(255, 170, 185, ' + (0.85 * a).toFixed(3) + ')';
          g.beginPath();
          g.arc(sx + Math.cos(ang) * d, sy + Math.sin(ang) * d, 1.5, 0, TAU);
          g.fill();
        }
        continue;
      }
      if (p.kind === 'maple') {
        // spinning maple leaf
        g.save();
        g.translate(sx, sy);
        g.rotate(p.rot + time * 1.4);
        g.fillStyle = 'rgba(255, 128, 52, ' + (0.9 * a).toFixed(3) + ')';
        for (let k = 0; k < 5; k++) {
          const ang = -Math.PI / 2 + (k * TAU) / 5;
          g.beginPath();
          g.ellipse(Math.cos(ang) * rr * 0.55, Math.sin(ang) * rr * 0.55, rr * 0.62, rr * 0.34, ang, 0, TAU);
          g.fill();
        }
        g.fillStyle = 'rgba(180, 50, 18, ' + (0.8 * a).toFixed(3) + ')';
        g.fillRect(-1, -rr * 0.2, 2, rr * 1.2);
        g.restore();
        continue;
      }
      if (p.kind === 'gold') {
        const tw = 0.5 + 0.5 * Math.sin(time * 6 + p.spark);
        g.fillStyle = 'rgba(255, 220, 110, ' + (0.26 * a).toFixed(3) + ')';
        g.beginPath();
        g.arc(sx, sy, p.r * 1.6, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(255, 246, 190, ' + ((0.6 + 0.35 * tw) * a).toFixed(3) + ')';
        g.beginPath();
        g.arc(sx, sy, rr * (0.35 + 0.2 * tw), 0, TAU);
        g.fill();
        continue;
      }
      if (p.kind === 'flurries') {
        g.save();
        g.translate(sx, sy);
        g.rotate(p.rot - time * 0.8);
        g.strokeStyle = 'rgba(232, 246, 255, ' + (0.9 * a).toFixed(3) + ')';
        g.lineWidth = 1.4;
        g.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI) / 3;
          g.beginPath();
          g.moveTo(-Math.cos(ang) * rr, -Math.sin(ang) * rr);
          g.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          g.stroke();
        }
        g.restore();
        continue;
      }
      if (p.kind !== 'ice' && TRAIL_STYLES[p.kind]) {
        // reward trails: tinted glow + twinkling four-point sparkle
        const style = TRAIL_STYLES[p.kind];
        const tw = 0.5 + 0.5 * Math.sin(time * 5 + p.spark);
        g.fillStyle = style.halo + (0.18 * a).toFixed(3) + ')';
        g.beginPath();
        g.arc(sx, sy, p.r * 1.45, 0, TAU);
        g.fill();
        g.save();
        g.translate(sx, sy);
        g.rotate(p.rot + time * 0.6);
        const sr = rr * (0.55 + 0.25 * tw);
        g.fillStyle = style.spark;
        g.globalAlpha *= (0.55 + 0.4 * tw);
        g.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rad = k % 2 === 0 ? sr : sr * 0.38;
          const px2 = Math.cos(ang) * rad, py2 = Math.sin(ang) * rad;
          if (k === 0) g.moveTo(px2, py2); else g.lineTo(px2, py2);
        }
        g.closePath();
        g.fill();
        g.restore();
        continue;
      }
      // icy glow under the crystal
      g.fillStyle = 'rgba(150, 214, 255, ' + (0.16 * a).toFixed(3) + ')';
      g.beginPath();
      g.arc(sx, sy, p.r * 1.5, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(214, 242, 255, ' + (0.28 * a).toFixed(3) + ')';
      g.beginPath();
      g.arc(sx, sy, p.r * 0.8, 0, TAU);
      g.fill();
      // six-armed frost crystal
      g.save();
      g.translate(sx, sy);
      g.rotate(p.rot);
      g.strokeStyle = 'rgba(132, 204, 252, ' + (0.9 * a).toFixed(3) + ')';
      g.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        const ang = (k * Math.PI) / 3;
        const c = Math.cos(ang), s = Math.sin(ang);
        g.beginPath();
        g.moveTo(-c * rr, -s * rr);
        g.lineTo(c * rr, s * rr);
        g.stroke();
        for (const dir of [-0.6, 0.6]) {
          const bx = c * rr * 0.62, by = s * rr * 0.62;
          const b1 = ang + dir, b2 = ang + dir + Math.PI;
          g.beginPath();
          g.moveTo(bx, by);
          g.lineTo(bx + Math.cos(b1) * rr * 0.4, by + Math.sin(b1) * rr * 0.4);
          g.moveTo(bx, by);
          g.lineTo(bx + Math.cos(b2) * rr * 0.4, by + Math.sin(b2) * rr * 0.4);
          g.stroke();
        }
      }
      // white core highlight
      g.strokeStyle = 'rgba(255, 255, 255, ' + (0.8 * a).toFixed(3) + ')';
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(-rr * 0.8, 0);
      g.lineTo(rr * 0.8, 0);
      g.moveTo(0, -rr * 0.8);
      g.lineTo(0, rr * 0.8);
      g.stroke();
      g.restore();
      // twinkling glint
      const glint = 0.5 + 0.5 * Math.sin(time * 7 + p.spark);
      g.fillStyle = 'rgba(255, 255, 255, ' + (0.85 * a * glint).toFixed(3) + ')';
      g.beginPath();
      g.arc(sx - p.r * 0.22, sy - p.r * 0.22, 1.5, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  // uav scan: faint yellow medallion-style ring marking the likely area
  function drawUavRing(g) {
    if (!uavRing) return;
    const sx = uavRing.x - viewCamX, sy = uavRing.y - viewCamY;
    const r = uavRing.r;
    if (sx + r < -20 || sx - r > W / zoom + 20 || sy + r < -20 || sy - r > H / zoom + 20) return;
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.8);
    g.save();
    // barely-there warm glow inside the ring
    const fill = g.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
    fill.addColorStop(0, 'rgba(255, 216, 92, 0.015)');
    fill.addColorStop(0.72, 'rgba(255, 216, 92, 0.045)');
    fill.addColorStop(1, 'rgba(255, 216, 92, 0.12)');
    g.fillStyle = fill;
    g.beginPath();
    g.arc(sx, sy, r, 0, TAU);
    g.fill();
    // soft outer halo
    g.strokeStyle = 'rgba(255, 214, 80, ' + (0.13 + 0.07 * pulse).toFixed(3) + ')';
    g.lineWidth = 38;
    g.beginPath();
    g.arc(sx, sy, r, 0, TAU);
    g.stroke();
    // main faint yellow ring
    g.strokeStyle = 'rgba(255, 220, 96, ' + (0.46 + 0.16 * pulse).toFixed(3) + ')';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(sx, sy, r, 0, TAU);
    g.stroke();
    // slowly rotating dashed ring just inside it
    g.strokeStyle = 'rgba(255, 240, 170, ' + (0.3 + 0.12 * pulse).toFixed(3) + ')';
    g.lineWidth = 2.4;
    g.setLineDash([18, 24]);
    g.lineDashOffset = -time * 30;
    g.beginPath();
    g.arc(sx, sy, r - 20, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  // marker flag planted in the middle of the lot, sticking out of the snow

  // the snow plower: a little cartoon truck with a big yellow blade, always
  // drawn upright and facing the way it drives along its line

  // a flag lying on the concrete, under the snow blanket (bonus flags glow gold)

  // the visible slice of the snow grid, rebuilt into a small offscreen canvas

  // Hint for something buried under the snow: a small pulsing under-snow glow
  // in the prize's rarity colour, plus at most a barely-there top sparkle.
  // strength fades 0..1 as the snow over it is cleared away.


  function snowDepthAt(x, y) {
    if (!grid) return 1;
    const gx = Math.max(0, Math.min(cols - 1, Math.floor(x / CELL)));
    const gy = Math.max(0, Math.min(rows - 1, Math.floor(y / CELL)));
    return grid.snow[gy * cols + gx];
  }

  // Hints for every flag still under deep snow (and the crate), drawn on top of
  // the snow blanket so each buried target can be spotted while roaming.

  // tiny 6-armed snowflake crosshair (in-game only): crisp on snow, faint on bare ground
  function snowDepthAny(x, y) {
    if (hub_running && hubSnow) return Hub.snowAt(hubSnow, x, y);
    return snowDepthAt(x, y);
  }

  function drawSnowflakeCursor() {
    if ((!hub_running && roomStatus !== 'running') || inputLocked() || !pointer.has) return;
    const px = pointer.x, py = pointer.y;
    if (px < 0 || py < 0 || px > W || py > H) return;
    const wx = viewCamX + px / zoom, wy = viewCamY + py / zoom;
    const onSnow = snowDepthAny(wx, wy) > 0.25;
    const rad = 6; // ~12 px across
    ctx.save();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.translate(px, py);
    ctx.lineCap = 'round';
    ctx.globalAlpha = onSnow ? 0.95 : 0.4;
    ctx.shadowColor = onSnow ? 'rgba(18, 30, 58, 0.55)' : 'rgba(18, 30, 58, 0.35)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    ctx.strokeStyle = onSnow ? 'rgba(26, 40, 72, 0.9)' : 'rgba(26, 40, 72, 0.65)';
    ctx.lineWidth = 2.4;
    for (let p = 0; p < 2; p++) {
      const w = p === 0 ? 2.4 : 1.1;
      ctx.lineWidth = w;
      ctx.strokeStyle = p === 0 ? (onSnow ? 'rgba(28, 44, 80, 0.85)' : 'rgba(28, 44, 80, 0.55)') : (onSnow ? '#ffffff' : 'rgba(236, 244, 255, 0.85)');
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3 + Math.PI / 6;
        const dx = Math.cos(a), dy = Math.sin(a);
        ctx.moveTo(-dx * rad, -dy * rad);
        ctx.lineTo(dx * rad, dy * rad);
        for (const sgn of [-1, 1]) {
          const bx = dx * rad * 0.62 * sgn, by = dy * rad * 0.62 * sgn;
          const b1 = a + Math.PI / 4, b2 = a - Math.PI / 4;
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(b1) * 2.1 * sgn, by + Math.sin(b1) * 2.1 * sgn);
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(b2) * 2.1 * sgn, by + Math.sin(b2) * 2.1 * sgn);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- picture: WebGL snow + pre-rendered sprites (see js/view.js) ---------- */

  const glCanvas = document.getElementById('ground');
  const snowGL = new SnowGL(glCanvas);
  const art = new Art();
  const HUB_BIOMES_GL = packBiomes(Village.BIOMES);
  const FONT = 'Andika, "Trebuchet MS", sans-serif';
  const DISPLAY = '"Sansita Swashed", Andika, serif';
  let env = null;                // eased light of the current moment
  let shakeT = 0;                // decaying camera shake, 0..1
  let lastFrameMs = 16;
  let reduceMotion = false;
  const GLOW = { common: [0.5, 0.72, 1.1], rare: [0.15, 0.75, 1.3], epic: [0.85, 0.35, 1.3], legendary: [1.4, 0.85, 0.2], word: [1.35, 0.5, 0.25] };
  const lampRgb = [1, 0.62, 0.26];

  function shake(a) { if (!reduceMotion) shakeT = Math.min(1, shakeT + a); }

  // Trees, lamps and benches around the round map, the same for everyone.
  const arenaProps = (() => {
    const out = [], rng = mulberry32(77123), cx = worldW / 2, cy = worldH / 2;
    out.push({ n: 't_xmas', x: cx, y: cy - 8, s: 1.35, pop: 1 });
    for (const [k, n, off] of [[0.36, 10, 0.3], [0.7, 18, 0.1]]) for (let i = 0; i < n; i++) { const a = off + i * TAU / n; out.push({ n: 'p_lamp', x: cx + Math.cos(a) * worldW / 2 * k, y: cy + Math.sin(a) * worldH / 2 * k, s: 1 }); }
    for (let i = 0; i < 8; i++) { const a = 0.5 + i * TAU / 8; out.push({ n: 'p_bench', x: cx + Math.cos(a) * 330, y: cy + Math.sin(a) * 250, s: 1 }); }
    const kinds = ['t_pine_a', 't_pine_b', 't_pine_c', 't_pine_b', 't_birch', 'p_rock', 'p_barrel'];
    for (let i = 0; i < 420 && out.length < 130; i++) {
      const x = rng() * worldW, y = 60 + rng() * (worldH - 80), r = Math.hypot((x - cx) / cx, (y - cy) / cy);
      if (r < 0.46 || Math.abs(r - 0.7) < 0.05 || out.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.4) < 190)) continue;
      out.push({ n: kinds[Math.floor(rng() * kinds.length)], x, y, s: 0.85 + rng() * 0.4 });
    }
    return out;
  })();
  const arenaLights = () => arenaProps._l || (art.meta ? (arenaProps._l = arenaProps.flatMap((p) => art.lightsOf(p.n, p.x, p.y, p.s))) : []);

  let hubProps = [], hubLightsCache = null;
  function buildHubProps() {
    const rng = mulberry32(4711); hubProps = []; hubLightsCache = null;
    const c = { x: 8000, y: 5470 }, add = (n, x, y, s = 1) => hubProps.push({ n, x, y, s });
    for (const b of Village.BUILDINGS) {
      add('p_lamp', b.x - b.w / 2 - 62, b.y + b.h / 2 + 34); add('p_lamp', b.x + b.w / 2 + 66, b.y + b.h / 2 + 30);
      if (rng() < 0.7) add('p_barrel', b.x + b.w / 2 + 34, b.y + b.h / 2 - 6);
      if (rng() < 0.6) add('p_bench', b.x - b.w / 2 - 20, b.y + b.h / 2 + 58);
    }
    for (let i = 0; i < 8; i++) { const a = 0.39 + i * TAU / 8; add(i % 2 ? 'p_lamp' : 'p_bench', c.x + Math.cos(a) * 330, c.y + Math.sin(a) * 215); }
    add('t_xmas', 8250, 5180, 1.35); add('t_xmas', 7730, 5190, 1.05);
    // lamplit paths from the square to every village house
    for (const b of Village.BUILDINGS) {
      if (Math.hypot(b.x - c.x, b.y - c.y) > 1700) continue;
      const tx = b.x, ty = b.y + b.h / 2 + 44, mx = (c.x + tx) / 2 + (ty - c.y) * 0.12, my = (c.y + ty) / 2 - (tx - c.x) * 0.08; let px = c.x, py = c.y;
      const len = Math.hypot(tx - c.x, ty - c.y), n = Math.ceil(len / 60);
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t, x = u * u * c.x + 2 * u * t * mx + t * t * tx, y = u * u * c.y + 2 * u * t * my + t * t * ty;
        Hub.clearCapsule(hubSnow, px, py, x, y, 40 + 9 * Math.sin(i * 1.7)); px = x; py = y;
        if (i % 6 === 3 && len > 500) { const side = i % 12 === 3 ? 1 : -1; if (Math.hypot(x - c.x, y - c.y) > 400) add('p_lamp', x + side * 78, y - 6); }
      }
    }
    Hub.clearCapsule(hubSnow, c.x - 60, c.y, c.x + 60, c.y, 205);
    for (const m of Village.MONUMENTS) Hub.clearCapsule(hubSnow, m.x - 30, m.y + 74, m.x + 30, m.y + 74, 46);
    // no trees standing in a path, on the square or against a lamp
    hubTrees = hubTrees.filter((t) => Math.hypot(t.x - c.x, (t.y - c.y) * 1.3) > 430 && ![[0, 0], [60, 0], [-60, 0], [0, 50], [0, -50]].some(([dx, dy]) => Hub.snowAt(hubSnow, t.x + dx, t.y + dy) < 0.5) && !hubProps.some((p) => Math.hypot(p.x - t.x, p.y - t.y) < 90));
  }
  function hubBuildingState(b) { const st = hubSave.buildings[b.id], now = Date.now(); return !st ? 'broken' : now >= st.doneAt ? 'done' : 'building'; }
  function hubLights() {
    const key = Village.BUILDINGS.map((b) => hubBuildingState(b)[0]).join('') + (hubFredRevealed() ? 'F' : '');
    if (hubLightsCache && hubLightsCache.key === key) return hubLightsCache.l;
    if (!art.meta) return [];
    const l = hubProps.flatMap((p) => art.lightsOf(p.n, p.x, p.y, p.s));
    for (const b of Village.BUILDINGS) if (hubBuildingState(b) === 'done') l.push(...art.lightsOf('b_' + b.id, b.x, b.y));
    for (const m of Village.MONUMENTS) l.push(...art.lightsOf('m_' + m.id, m.x, m.y));
    for (const t of hubTrees) if (t.n === 't_xmas') l.push(...art.lightsOf(t.n, t.x, t.y, t.s));
    if (hubFredRevealed()) l.push(...art.lightsOf('c_fred', Village.FRED.x, Village.FRED.y));
    hubLightsCache = { key, l }; return l;
  }

  // Houses, landmarks and trunks are solid.
  function hubCollide() {
    const push = (cx, cy, rx, ry) => { const dx = (shovel.x - cx) / rx, dy = (shovel.y - cy) / ry, d = Math.hypot(dx, dy); if (d < 1) { const k = d < 0.01 ? 1 : 1 / d, ux = d < 0.01 ? 0 : dx * k, uy = d < 0.01 ? 1 : dy * k; shovel.x = cx + ux * rx; shovel.y = cy + uy * ry; } };
    for (const b of Village.BUILDINGS) if (Math.abs(shovel.x - b.x) < 260 && Math.abs(shovel.y - b.y) < 260) push(b.x, b.y - 4, b.w * 0.6 + 14, b.h * 0.42 + 14);
    for (const m of Village.MONUMENTS) if (Math.abs(shovel.x - m.x) < 220 && Math.abs(shovel.y - m.y) < 220) push(m.x, m.y, 112, 72);
    for (const t of hubTrees) if (Math.abs(shovel.x - t.x) < 40 && Math.abs(shovel.y - t.y) < 40) push(t.x, t.y, 22, 16);
    if (hubFredRevealed()) push(Village.FRED.x, Village.FRED.y, 30, 22);
  }

  function plaque(g, text, x, y, o = {}) {
    g.save(); g.font = '700 ' + (o.size || 13) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(text).width + 20, h = (o.size || 13) + 11; g.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    g.fillStyle = 'rgba(6,10,34,.45)'; roundRect(g, x - w / 2, y - h / 2 + 2, w, h, 6); g.fill();
    g.fillStyle = o.bg || '#1d3f9b'; roundRect(g, x - w / 2, y - h / 2, w, h, 6); g.fill();
    g.strokeStyle = o.line || '#f2f6ff'; g.lineWidth = 1.5; roundRect(g, x - w / 2 + 2.5, y - h / 2 + 2.5, w - 5, h - 5, 4); g.stroke();
    g.fillStyle = o.fg || '#ffffff'; g.fillText(text, x, y + 0.5); g.restore();
  }
  function nameTag(g, name, title, col, x, y) {
    g.save(); g.font = '700 13px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(8,14,44,.8)';
    g.strokeText(name, x, y); g.fillStyle = col; g.fillText(name, x, y);
    if (title) { g.font = '400 11px ' + FONT; g.lineWidth = 3; g.strokeText(title, x, y + 13); g.fillStyle = '#ffe3a8'; g.fillText(title, x, y + 13); }
    g.restore();
  }
  function lookGlow(id) { const it = id ? Cosmetics.itemByRef('bladeGlow', id) : null; return it ? hexToRgb(it.color).map((v) => v / 255) : null; }

  const poseOf = (o, vx, vy, dig, grip) => (o.pose || (o.pose = new Mover())).update(vx, vy, dig, lastFrameMs / 1000, grip);

  function pushPlayer(list, o) {
    list.push({ y: o.y + 4, player: true, draw(g) {
      const x = o.x - viewCamX, y = o.y - viewCamY, bg = lookGlow(o.look && o.look.bladeGlow);
      g.save(); g.globalAlpha = 0.5; g.strokeStyle = o.color; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, o.r, o.r * 0.8, 0, 0, TAU); g.stroke(); g.restore();
      if (o.sweep) { g.save(); g.strokeStyle = 'rgba(255,206,110,.4)'; g.lineWidth = 2; g.setLineDash([4, 10]); g.lineCap = 'round'; g.lineDashOffset = -time * 10; g.beginPath(); g.arc(x, y, o.sweep, 0, TAU); g.stroke(); g.restore(); }
      if (bg) art.glow(g, x, y, 80, bg, 0.55);
      const top = art.villager(g, x, y, { ang: o.pose.ang, go: o.pose.go, step: o.pose.step, digA: o.pose.digA, time: time + (o.seed || 0), color: o.color, skin: (o.look && o.look.skin) || o.skin, mode: o.mode, vehicle: o.vehicle, big: clamp(o.r / 60, 1, 1.35) });
      o.top = top;
    }, over(g) {
      const t = o.top; if (!t) return; let y = t.y - 6;
      if (o.look && o.look.topper) drawTopper(g, o.look.topper, t.x, y - (o.title ? 34 : 24), 24);
      nameTag(g, o.name, o.title, o.ncol, t.x, y - (o.title ? 13 : 0));
      if (o.emote) drawEmoteBubble(g, o.emote, t.x, y - (o.look && o.look.topper ? 64 : 38), o.emoteA);
    } });
  }

  function propItem(list, p, vw, vh) {
    const x = p.x - viewCamX, y = p.y - viewCamY; if (x < -220 || x > vw + 220 || y < -60 || y > vh + 360) return;
    list.push({ y: p.y, draw(g) {
      // things in front of the player go see-through instead of hiding them
      const cover = !p.n.startsWith('p_') && p.y > shovel.y + 6 && Math.abs(p.x - shovel.x) < 74 && p.y - shovel.y < 190; p.a = (p.a === undefined ? 1 : p.a) + ((cover ? 0.38 : 1) - (p.a === undefined ? 1 : p.a)) * 0.15;
      art.sprite(g, p.n, x, y, p.s, { alpha: p.a });
    } });
  }

  function buried(glows, x, y, rarity, seed, depth) {
    let a = clamp((depth - 0.35) / 0.55, 0, 1); if (a <= 0.01) return;
    if (pointerDown && Math.hypot(x - shovel.x, y - shovel.y) < R * 1.8) a *= 0.35;
    glows.push({ x, y, r: rarity === 'legendary' ? 44 : 34, a: a * (0.42 + 0.3 * Math.sin(time * 2.1 + seed * 1.3)), c: GLOW[rarity] || GLOW.common });
  }
  // an uncovered find pops up out of the hole
  function pop(depth) { const t = clamp((0.62 - depth) / 0.5, 0, 1); return t <= 0 ? 0 : 1 + 0.25 * Math.sin(t * Math.PI) * (1 - t) - (1 - t) * (1 - t); }

  function crateItem(list, glows, depth) {
    if (!crate) return;
    const x = crate.x - viewCamX, y = crate.y - viewCamY, op = crate.opening >= 0 ? Math.min(1, crate.opening / 0.8) : -1, k = op >= 0 ? 1 : pop(depth);
    if (op < 0) buried(glows, crate.x, crate.y, 'epic', 907, depth);
    if (k > 0.02) list.push({ y: crate.y, draw(g) {
      if (op >= 0) { art.glow(g, x, y - 20, 60 + 130 * op, [1, 0.8, 0.35], 0.9 * (1 - op)); art.sprite(g, 'i_crate', x, y - 60 * op, 1.1 + 0.2 * Math.sin(op * Math.PI), { alpha: 1 - op * op, rot: Math.sin(op * 26) * 0.09 * (1 - op) }); }
      else art.sprite(g, 'i_crate', x, y, 1.1 * k);
    } });
  }

  /** Draws one finished frame. `o` holds the world, the snow grid and what stands on it. */
  function paint(o) {
    const vw = W, vh = H, camX = viewCamX, camY = viewCamY;
    if (shakeT > 0.01) { const s = shakeT * shakeT * 11; viewCamX += Math.sin(time * 71) * s; viewCamY += Math.sin(time * 93) * s; }
    const lg = loadout.lanternGlow ? Cosmetics.itemByRef('lanternGlow', loadout.lanternGlow) : null, lr = lg && lg.color ? hexToRgb(lg.color).map((v) => v / 255) : [1, 0.72, 0.4];
    const breath = 1 + 0.02 * Math.sin(time * 2.1) + 0.012 * Math.sin(time * 5.3), LR = o.lantern * breath;
    const seen = snowGL.draw({ camX: viewCamX, camY: viewCamY, world: o.world, grid: o.grid, env, time, biomes: o.biomes, lights: o.lights, glows: o.glows, lantern: { x: shovel.x, y: shovel.y - 14, r: LR * 1.45, k: env.k, color: lr } });
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (seen) ctx.clearRect(0, 0, W, H); else paintFlat(o);
    if (o.under) o.under(ctx);
    if (trail.length) drawShovelTrail(ctx);
    o.list.sort((a, b) => a.y - b.y); for (const d of o.list) d.draw(ctx);
    for (const p of puffs) { const t = p.life / p.max, sz = p.r * 6.5 * (0.6 + 0.5 * t); ctx.globalAlpha = t * 0.9; ctx.drawImage(flakeSprite, p.x - viewCamX - sz / 2, p.y - viewCamY - sz / 2, sz, sz); }
    ctx.globalAlpha = 1;
    // night falls on the sprites exactly as it does on the snow
    const cx = shovel.x - viewCamX, cy = shovel.y - viewCamY;
    if (env.dark > 0.02) { ctx.globalCompositeOperation = 'source-atop'; const gr = ctx.createRadialGradient(cx, cy, LR * 0.25, cx, cy, LR * 1.4); gr.addColorStop(0, 'rgba(7,11,42,0)'); gr.addColorStop(1, 'rgba(7,11,42,' + env.dark.toFixed(3) + ')'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
    const gk = 0.16 + env.k * 0.16;
    for (const l of o.lights) { const x = l.x - viewCamX, y = l.y - viewCamY - l.z * 0.85; if (x > -140 && x < vw + 140 && y > -140 && y < vh + 140) art.glow(ctx, x, y, Math.min(120, l.r * 0.36), l.c, gk * (0.94 + 0.06 * Math.sin(time * 6 + l.x))); }
    if (env.wash) { ctx.fillStyle = env.wash; ctx.fillRect(0, 0, W, H); }
    for (const fx of sweepsFx) { const t = 1 - fx.life / fx.max, r = fx.r * (0.35 + 0.65 * Math.sqrt(t)); ctx.save(); ctx.globalAlpha = (1 - t) * 0.9; ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 2 + 9 * (1 - t); ctx.beginPath(); ctx.arc(fx.x - viewCamX, fx.y - viewCamY, r, 0, TAU); ctx.stroke(); ctx.restore(); }
    for (const fx of flagFx) {
      const t = 1 - fx.life / fx.max, x = fx.x - viewCamX, y = fx.y - viewCamY, c = fx.bonus ? [1, 0.8, 0.3] : [0.7, 0.85, 1]; art.glow(ctx, x, y - 14, 60 + 130 * t, c, 0.85 * (1 - t));
      ctx.save(); ctx.globalAlpha = 1 - t; ctx.fillStyle = fx.bonus ? '#ffe08a' : '#ffffff';
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + fx.x, d = 22 + 96 * Math.sqrt(t), s = 5 * (1 - t); ctx.beginPath(); star(ctx, x + Math.cos(a) * d, y - 14 + Math.sin(a) * d * 0.8, s, s * 0.35); ctx.fill(); }
      ctx.restore();
    }
    for (const p of hubParticles) { const t = Math.max(0, p.life / p.max), x = p.x - viewCamX, y = p.y - viewCamY; if (x < -30 || x > vw + 30 || y < -30 || y > vh + 30) continue; ctx.globalAlpha = Math.min(1, t * 1.4); ctx.fillStyle = p.color; if (p.kind === 'confetti') ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size * 1.6); else { ctx.beginPath(); ctx.arc(x, y, p.size * (0.5 + 0.5 * t), 0, TAU); ctx.fill(); } }
    ctx.globalAlpha = 1;
    for (const d of o.list) if (d.over) d.over(ctx);
    if (o.over) o.over(ctx);
    drawFloaters(ctx);
    viewCamX = camX; viewCamY = camY;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const slant = env.storm > 0.3;
    for (const f of flakes) { const sz = f.r * (3.4 + f.z * 2.4); ctx.globalAlpha = f.a * 0.85; if (slant) ctx.drawImage(flakeSprite, f.x - sz, f.y - sz / 2, sz * 2.4, sz); else ctx.drawImage(flakeSprite, f.x - sz / 2, f.y - sz / 2, sz, sz); }
    ctx.globalAlpha = 1; drawSnowflakeCursor();
  }
  function star(g, x, y, a, b) { for (let i = 0; i < 8; i++) { const r = i % 2 ? b : a, t = i * Math.PI / 4; if (i) g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); else g.moveTo(x + r, y); } g.closePath(); }

  // Plain 2D snow for the rare browser without WebGL2.
  function paintFlat(o) {
    const { snow: sn, cols: gc, rows: gr, cell } = o.grid, x0 = Math.floor(viewCamX / cell) - 1, y0 = Math.floor(viewCamY / cell) - 1, cw = Math.ceil(W / cell) + 3, ch = Math.ceil(H / cell) + 3;
    ctx.fillStyle = '#39405c'; ctx.fillRect(0, 0, W, H);
    if (!snowCanvas) { snowCanvas = document.createElement('canvas'); snowCtx = snowCanvas.getContext('2d'); }
    if (snowCanvas.width !== cw || snowCanvas.height !== ch) { snowCanvas.width = cw; snowCanvas.height = ch; snowImg = snowCtx.createImageData(cw, ch); }
    const d = snowImg.data; let p = 0; const L = [0, 1, 2].map((i) => env.amb[i] * 0.8 + env.moon[i] * 0.6);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = clamp(y0 + y, 0, gr - 1) * gc + clamp(x0 + x, 0, gc - 1), v = sn[i]; d[p] = 225 * L[0]; d[p + 1] = 235 * L[1]; d[p + 2] = 250 * Math.min(1, L[2]); d[p + 3] = 255 * clamp(v * 1.3, 0, 1); p += 4; }
    snowCtx.putImageData(snowImg, 0, 0); ctx.drawImage(snowCanvas, x0 * cell - viewCamX, y0 * cell - viewCamY, cw * cell, ch * cell);
    for (const q of o.glows) art.glow(ctx, q.x - viewCamX, q.y - viewCamY, q.r * 1.6, q.c, q.a);
  }

  function render() {
    if (W === 0 || H === 0 || !grid) return;
    env = easeEnv(env, roomStatus === 'running' && phaseInfo ? phaseInfo.id : 'day', lastFrameMs / 1000);
    const vw = W, vh = H, list = [], glows = [];
    for (const p of arenaProps) propItem(list, p, vw, vh);
    for (const f of flags) {
      const x = f.x - viewCamX, y = f.y - viewCamY; if (x < -120 || x > vw + 120 || y < -120 || y > vh + 120) continue;
      const d = snowDepthAt(f.x, f.y), k = pop(d); buried(glows, f.x, f.y, f.bonus ? 'legendary' : f.v >= 3 ? 'epic' : f.v === 2 ? 'rare' : 'common', f.id * 17 + 5, d);
      if (k > 0.02) list.push({ y: f.y, draw: (g) => { if (f.bonus) art.glow(g, x, y - 26, 64, [1, 0.75, 0.25], 0.6); art.sprite(g, f.bonus ? 'i_flaggold' : 'i_flag', x + 14 * k, y + 16, 1.05 * k); } });
    }
    crateItem(list, glows, crate ? snowDepthAt(crate.x, crate.y) : 1);
    if (plower) list.push({ y: plower.y, draw: drawPlower });
    for (const rp of remotePlayers.values()) {
      const p = players.get(rp.id), look = (p && p.look) || rp.look || null, k = rp.rx === undefined ? 1 : 1 - Math.exp(-lastFrameMs / 70), ox = rp.rx, oy = rp.ry;
      rp.rx = rp.rx === undefined || Math.hypot(rp.x - rp.rx, rp.y - rp.ry) > 500 ? rp.x : rp.rx + (rp.x - rp.rx) * k; rp.ry = rp.ry === undefined || Math.hypot(rp.x - rp.rx, rp.y - rp.ry) > 500 ? rp.y : rp.ry + (rp.y - rp.ry) * k;
      const fr = Math.max(0.004, lastFrameMs / 1000), pose = poseOf(rp, ox === undefined ? 0 : (rp.rx - ox) / fr, oy === undefined ? 0 : (rp.ry - oy) / fr, rp.down);
      if (rp.rx < viewCamX - 140 || rp.rx > viewCamX + vw + 140 || rp.ry < viewCamY - 140 || rp.ry > viewCamY + vh + 200) continue;
      const col = p ? p.color : '#ffd75e';
      pushPlayer(list, { x: rp.rx, y: rp.ry, pose, seed: rp.id.length * 3.1 + rp.x * 0.001, color: col, ncol: lookNameColor(look, col), look, skin: rp.skin || 'classic', down: rp.down, r: 52, name: p ? p.name : '', title: lookTitle(look), emote: rp.emote && rp.emoteUntil > time ? rp.emote : null, emoteA: Math.min(1, (rp.emoteUntil - time) * 2) });
    }
    if (myId || roomStatus === 'running') pushPlayer(list, selfInfo('boots', null, sweepOwned && sweepCooldown <= 0 && roomStatus === 'running' ? R * Math.sqrt(SWEEP_MULT) * fxDerived.sweepRadiusMult : 0));
    const night = phaseInfo && phaseInfo.id === 'night';
    paint({ world: { w: worldW, h: worldH }, grid: { snow, cols, rows, cell: CELL }, biomes: null, lights: arenaLights(), glows, list, lantern: 330 + (night ? fxDerived.lanternBonus : 0), under: drawUavRing });
  }
  function selfInfo(mode, vehicle, sweep) {
    const look = myLook(), dig = pointerDown && !inputLocked(), pose = poseOf(shovel, shovel.sx, shovel.sy, dig, mode === 'snowmobile' ? 7 : 11);
    return { x: shovel.x, y: shovel.y, pose, color: myColor, ncol: lookNameColor(look, myColor), look, skin: currentSkin, down: pointerDown && !inputLocked(), r: R, name: myName, title: lookTitle(look), mode, vehicle, sweep, emote: ownEmote && ownEmote.until > time ? ownEmote.text : null, emoteA: ownEmote ? Math.min(1, (ownEmote.until - time) * 2) : 0 };
  }

  function drawPlower(g) {
    if (!plower) return; const x = plower.x - viewCamX, y = plower.y - viewCamY; art.glow(g, x, y - 60, 90, [1, 0.6, 0.15], 0.5 + 0.4 * Math.sin(time * 8));
    art.sprite(g, 'm_great_snowblower', x, y + Math.sin(time * 40) * 1.2, 0.82, plower.face < 0 ? { sx: -1 } : {});
  }

  /* ---------- Free Play picture ---------- */

  function drawHubTrails(g) {
    const x0 = viewCamX - 300, y0 = viewCamY - 300, x1 = viewCamX + W + 300, y1 = viewCamY + H + 300; g.save(); g.lineCap = g.lineJoin = 'round';
    for (const tr of Village.SKI_TRAILS) {
      const pts = tr.points; let near = false;
      for (let i = 1; i < pts.length && !near; i++) near = Math.min(pts[i][0], pts[i - 1][0]) < x1 && Math.max(pts[i][0], pts[i - 1][0]) > x0 && Math.min(pts[i][1], pts[i - 1][1]) < y1 && Math.max(pts[i][1], pts[i - 1][1]) > y0;
      if (!near) continue;
      const V = Village.VILLAGE_CENTER, path = (dy) => { g.beginPath(); let pen = false; for (let i = 0; i < pts.length - 1; i++) { const n = Math.ceil(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) / 40), P = pts[Math.max(0, i - 1)], A = pts[i], B = pts[i + 1], Q = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k <= n; k++) { const t = k / n, c = (a, b, d, e) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t), x = c(P[0], A[0], B[0], Q[0]), y = c(P[1], A[1], B[1], Q[1]); if (Hub.snowAt(hubSnow, x, y) < 0.5 || Math.hypot(x - V.x, y - V.y) < 900) { pen = false; continue; } if (pen) g.lineTo(x - viewCamX, y - viewCamY + dy); else g.moveTo(x - viewCamX, y - viewCamY + dy); pen = true; } } g.stroke(); };
      for (const off of [-7, 7]) { g.strokeStyle = 'rgba(16,30,92,.34)'; g.lineWidth = 4.5; path(off); g.strokeStyle = 'rgba(190,212,255,.3)'; g.lineWidth = 1.4; path(off + 2.8); }
    }
    g.restore();
  }

  const houseFade = new Map();
  function hubHouse(list, b) {
    const x = b.x - viewCamX, y = b.y - viewCamY; if (x < -260 || x > W + 260 || y < -90 || y > H + 420) return;
    const st = hubBuildingState(b), can = st === 'broken' && (Number(hubSave.euros) || 0) >= b.cost, isNear = hubNearby && hubNearby.b === b;
    // a tall house goes see-through while you stand behind it 
    const up = b.y + 10 - shovel.y, cover = up > 0 && up < b.h * 1.5 + 90 && Math.abs(b.x - shovel.x) < b.w * 0.5 + 50, was = houseFade.get(b.id) ?? 1, fade = was + ((cover ? 0.42 : 1) - was) * 0.15; houseFade.set(b.id, fade);
    const o = { y: b.y + 10, draw(g) {
      art.sprite(g, st === 'done' ? 'b_' + b.id : 'b_ruin', x, y, 1, { alpha: fade });
      if (st === 'done') for (let i = 0; i < 4; i++) { const t = (time * 0.16 + i / 4 + (b.x % 7) * 0.1) % 1, sz = 14 + 34 * t; g.globalAlpha = 0.2 * Math.sin(t * Math.PI); g.drawImage(flakeSprite, x + b.w * 0.2 + Math.sin(t * 5 + i) * 7 + t * 24 - sz / 2, y - b.h * 1.35 - 90 * t - sz / 2, sz, sz); }
      g.globalAlpha = 1;
      if (st === 'building') { const t = time * 5; for (let i = 0; i < 2; i++) { const k = Math.abs(Math.sin(t + i * 1.4)); g.globalAlpha = 1 - k; art.glow(g, x - 50 + i * 90, y - 40, 22, [1, 0.8, 0.4], k * 0.7); g.globalAlpha = 1; } }
    }, over(g) {
      const ty = y + b.h / 2 + 36; plaque(g, b.name, x, ty, st === 'done' ? {} : { bg: '#3a4468', line: '#aab6d6' });
      if (st === 'building') { const p = Hub.buildingProgress(hubSave, b.id, Date.now()); g.fillStyle = '#0d1744'; roundRect(g, x - 62, ty + 17, 124, 12, 6); g.fill(); g.fillStyle = '#ffb648'; roundRect(g, x - 60, ty + 19, Math.max(8, 120 * p), 8, 4); g.fill(); }
      else if (st === 'broken' && (isNear || can)) plaque(g, 'Restore for €' + fmtNum(b.cost), x, ty + 25, can ? { bg: '#ffb648', fg: '#2b1600', line: '#fff0c8' } : { bg: '#27315c', fg: '#c9d4f2', line: '#66759f', size: 12 });
    } };
    list.push(o);
  }

  function renderHub() {
    if (W === 0 || H === 0 || !hubSnow || !hubSave) return;
    env = easeEnv(env, hubCycle.id, lastFrameMs / 1000, hubCycle.id === 'night' ? 1 : null);
    const vw = W, vh = H, list = [], glows = [], on = (o, m = 80) => o.x > viewCamX - m && o.x < viewCamX + vw + m && o.y > viewCamY - m && o.y < viewCamY + vh + m + 60, dep = (o) => Hub.snowAt(hubSnow, o.x, o.y);
    for (const p of hubProps) propItem(list, p, vw, vh);
    for (const t of hubTrees) propItem(list, t, vw, vh);
    for (const b of Village.BUILDINGS) hubHouse(list, b);
    for (const m of Village.MONUMENTS) if (on(m, 300)) list.push({ y: m.y + 8, draw: (g) => art.sprite(g, 'm_' + m.id, m.x - viewCamX, m.y - viewCamY, 1), over: (g) => plaque(g, m.name, m.x - viewCamX, m.y - viewCamY + 98, { bg: hubSave.monumentsSeen[m.id] ? '#1f6b4f' : '#3a4468' }) });
    for (const c of hubItems.coins) if (on(c)) { const d = dep(c), k = pop(d); buried(glows, c.x, c.y, c.big ? 'legendary' : 'rare', c.seed, d); if (k > 0.02) list.push({ y: c.y, draw: (g) => art.sprite(g, c.big ? 'i_coinbig' : 'i_coin', c.x - viewCamX, c.y - viewCamY - Math.abs(Math.sin(time * 3 + c.seed)) * 4 * k, 0.95 * k) }); }
    for (const f of hubItems.flags) if (on(f)) { const d = dep(f), k = pop(d); buried(glows, f.x, f.y, f.bonus ? 'legendary' : 'common', f.seed, d); if (k > 0.02) list.push({ y: f.y, draw: (g) => art.sprite(g, f.bonus ? 'i_flaggold' : 'i_flag', f.x - viewCamX + 14 * k, f.y - viewCamY + 14, k) }); }
    for (const s of Village.HIDDEN_SPOTS) if (on(s) && !hubSave.hiddenFound.includes(s.id)) { const d = dep(s), k = pop(d); buried(glows, s.x, s.y, s.kind === 'note' ? 'common' : 'rare', (s.x * 0.013) % 50, d * 0.85); if (k > 0.02) list.push({ y: s.y, draw: (g) => art.sprite(g, s.kind === 'note' ? 'i_note' : 'i_coin', s.x - viewCamX, s.y - viewCamY, k) }); }
    crateItem(list, glows, crate ? dep(crate) : 1);
    if (hunt) hunt.scene(list, glows, { x: viewCamX, y: viewCamY }, dep, pop);
    if (hubFredRevealed() && on(Village.FRED, 300)) {
      const F = Village.FRED, x = F.x - viewCamX, y = F.y - viewCamY, near = Math.hypot(shovel.x - F.x, shovel.y - F.y); const m = art.meta && art.meta.v_old_snowmobile, im = m && art.get('v_old_snowmobile');
      list.push({ y: F.y, draw: (g) => { if (im) art.frame(g, im, m, 1, x + 96, y + 8, 0.55); art.sprite(g, 'c_fred', x, y + Math.sin(time * 1.8) * 1.2, 1.15); }, over: (g) => {
        plaque(g, 'Mononcle Fred', x, y + 34, { bg: '#9b2f2a' });
        if (near < 640) { const L = F.lines[Math.floor(time / 6.5) % F.lines.length]; g.save(); g.globalAlpha = clamp((640 - near) / 140, 0, 1); g.font = '400 13px ' + FONT; const wr = wrapCanvasLines(g, L, 270); const bw = Math.max(...wr.map((q) => g.measureText(q).width)) + 26, bh = wr.length * 18 + 16, by = y - 118 - bh; g.fillStyle = '#fbf7ea'; roundRect(g, x - bw / 2, by, bw, bh, 10); g.fill(); g.beginPath(); g.moveTo(x - 8, by + bh - 1); g.lineTo(x, by + bh + 11); g.lineTo(x + 8, by + bh - 1); g.fill(); g.fillStyle = '#1b2350'; g.textAlign = 'left'; g.textBaseline = 'top'; wr.forEach((q, i) => g.fillText(q, x - bw / 2 + 13, by + 9 + i * 18)); g.restore(); }
      } });
    }
    for (const r of hubRemotes.values()) {
      const vx = (r.x - (r.px === undefined ? r.x : r.px)) * 1000 / Math.max(1, lastFrameMs), vy = (r.y - (r.py === undefined ? r.y : r.py)) * 1000 / Math.max(1, lastFrameMs); r.px = r.x; r.py = r.y; const pose = poseOf(r, vx, vy, r.down); if (!on(r, 160)) continue;
      const col = r.color || '#ffd75e'; pushPlayer(list, { x: r.x, y: r.y, pose, seed: 1.7, color: col, ncol: lookNameColor(r.look, col), look: r.look, skin: r.skin, down: r.down, r: 52, name: r.name || '', title: lookTitle(r.look), mode: r.mode, vehicle: r.vehicle, emote: r.emote && r.emoteUntil > time ? r.emote : null, emoteA: Math.min(1, (r.emoteUntil - time) * 2) });
    }
    pushPlayer(list, selfInfo(hubTravelMode, hubCurrentVehicle(), sweepOwned && sweepCooldown <= 0 ? R * Math.sqrt(SWEEP_MULT) * fxDerived.sweepRadiusMult * (Number(hubPerksCache.sweepMult) || 1) : 0));
    paint({ world: { w: Village.HUB_W, h: Village.HUB_H }, grid: hubSnow, biomes: HUB_BIOMES_GL, lights: hubLights(), glows, list, lantern: (300 + (fxDerived.lanternBonus || 0)) * (hubPerksCache.lanternMult || 1), under: drawHubTrails });
  }

  // equipped look of the local player, shared with the room on hello / move
  function myLook() {
    return {
      skin: currentSkin,
      trail: loadout.trail || TRAIL_KINDS[currentSkin] || null,
      topper: loadout.topper || null,
      bladeGlow: loadout.bladeGlow || null,
      lanternGlow: loadout.lanternGlow || null,
      nameColor: loadout.nameColor || null,
      title: loadout.title || null,
    };
  }

  const TOPPER_GLYPH = {
    beaver: '🦫', snowman: '⛄', maple_leaf: '🍁', star: '⭐', tuque: '🧶',
    ledger_book: '📒', archive_rat: '🐀', curd_crown: '🧀', bakers_hat: '🍞', bonhomme_sash: '🧣',
    snow_globe: '🔮', poutine_crown: '🍟', ice_crown: '🧊', cast_iron_pan: '🍳', plow_halo: '💡', northern_throne: '👑',
  };

  function hexToRgb(hex) {
    const h = String(hex || '').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    if (!Number.isFinite(n)) return [255, 214, 150];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lookNameColor(look, fallback) {
    const id = look && look.nameColor;
    const it = id ? Cosmetics.itemByRef('nameColor', id) : null;
    return it ? it.color : fallback;
  }
  function lookTitle(look) {
    const id = look && look.title;
    const it = id ? Cosmetics.itemByRef('title', id) : null;
    return it ? it.name : '';
  }

  function drawTopper(g, id, x, y, size) {
    const glyph = TOPPER_GLYPH[id];
    if (!glyph) return;
    g.save();
    g.font = Math.round(size || 24) + 'px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(glyph, x, y + Math.sin(time * 2.2 + x * 0.01) * 2.5);
    g.restore();
  }

  function drawEmoteBubble(g, text, x, y, alpha) {
    if (!text || alpha <= 0.01) return;
    g.save();
    g.globalAlpha = Math.min(1, alpha);
    g.font = '700 12px Andika, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const tw = g.measureText(text).width;
    g.fillStyle = 'rgba(255, 250, 236, 0.96)';
    g.strokeStyle = 'rgba(30, 40, 70, 0.55)';
    g.lineWidth = 1.5;
    roundRect(g, x - tw / 2 - 9, y - 13, tw + 18, 24, 11);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(x - 5, y + 10);
    g.lineTo(x, y + 17);
    g.lineTo(x + 5, y + 10);
    g.closePath();
    g.fill();
    g.fillStyle = '#1c2440';
    g.fillText(text, x, y);
    g.restore();
  }

  // other players' shovels with their name tags, toppers & emotes

  function drawFloaters(g) {
    for (const f of floaters) {
      const t = f.life / f.max;
      const a = Math.min(1, t * 2.2);
      const sx = f.x - viewCamX, sy = f.y - viewCamY;
      g.save();
      g.globalAlpha = a;
      const e = Math.min(1, (f.max - f.life) * 6), k = 0.6 + 0.4 * (1 - Math.pow(1 - e, 3)) + 0.16 * Math.sin(e * Math.PI);
      g.translate(sx, sy); g.scale(k, k); g.translate(-sx, -sy);
      g.font = '700 21px "Sansita Swashed", Andika, serif'; g.lineJoin = 'round';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(8, 12, 28, 0.85)';
      g.strokeText(f.text, sx, sy);
      g.fillStyle = f.color;
      g.fillText(f.text, sx, sy);
      g.restore();
    }
  }

  // screen-space weather / time-of-day overlay


  /* ======================================================================
     FREE PLAY — village hub client (16,000 x 10,000, local-first)
     ====================================================================== */

  const hubEls = {
    euros: document.getElementById('hubEuros'),
    frost: document.getElementById('hubFrost'),
    ledger: document.getElementById('ledgerBtn'),
    mapBtn: document.getElementById('hubMapBtn'),
    techBtn: document.getElementById('hubTechBtn'),
    wardrobeBtn: document.getElementById('hubWardrobeBtn'),
    mute: document.getElementById('hubMuteBtn'),
    leave: document.getElementById('hubLeaveBtn'),
    mini: document.getElementById('hubMini'),
    hint: document.getElementById('hubHint'),
    banner: document.getElementById('hubBanner'),
    biome: document.getElementById('hubBiome'),
    clock: document.getElementById('hubClock'),
    sub: document.getElementById('hubSub'),
    phase: document.getElementById('hubPhaseHud'),
    ledgerEl: document.getElementById('ledger'),
    ledgerTabs: document.getElementById('ledgerTabs'),
    ledgerContent: document.getElementById('ledgerContent'),
    ledgerFrost: document.getElementById('ledgerFrost'),
    ledgerEuros: document.getElementById('ledgerEuros'),
    closeLedger: document.getElementById('closeLedger'),
    mapEl: document.getElementById('hubMap'),
    mapCanvas: document.getElementById('hubMapCanvas'),
    mapCoord: document.getElementById('mapCoord'),
    mapNote: document.getElementById('mapNote'),
    closeMap: document.getElementById('closeMap'),
    fredEl: document.getElementById('fredShop'),
    fredList: document.getElementById('fredList'),
    fredEuros: document.getElementById('fredEuros'),
    fredLine: document.getElementById('fredLine'),
    fredNote: document.getElementById('fredNote'),
    closeFred: document.getElementById('closeFred'),
    freeBtn: document.getElementById('freePlayBtn'),
    online: document.getElementById('hubOnline'),
  };

  let hubCycle = Hub.cycleAt(0);
  let hubTravel = { mult: 1, mode: 'boots', onTrail: false, trailId: null };
  let hubPerksCache = { euroMult: 1, frostMult: 1, lanternMult: 1, sweepMult: 1, discount: 0, vehicleSpeedMult: 1, travelMult: 1, nightMult: 1, restored: 0, active: 0 };
  let hubTravelTick = 0, hubSlowTick = 0, hubHudTick = 0, hubSaveTick = 0, hubBoostAccum = 0, hubPlowCd = 0, hubMiniTick = 0;
  let hubTrees = [];
  let hubSnowCanvas = null, hubSnowCtx = null, hubSnowImg = null, hubSnowData = null, hubSnowVW = 0, hubSnowVH = 0;
  let ledgerOpen = false, hubMapOpen = false, fredOpen = false;
  let hubEventQueue = [], hubEventRunning = false;
  let hubSeenBiomes = {};
  let hubLastHintHtml = '';
  let hubNet = null;             // HubNet client for shared village presence
  let hubNetStatus = 'local';    // local | connecting | online | reconnecting | closed
  let hubNetError = '';          // last fatal hub error (e.g. full) for the HUD pill
  let hubRemotes = new Map();    // id -> remote player + smoothed rx/ry
  let hubStateTick = 0;

  // Quests module biome/quest ids mapped onto the village hub's own ids
  const HUB_QUEST_BIOME = {
    village: 'village', pines: 'backwoods', lake: 'frozen_lake', railyard: 'rail_yard',
    orchard: 'poutine_row', mountain: 'ski_hill', docks: 'old_fort', quarry: 'hydro_fields',
    maple: 'maple_grove', carnaval: 'carnival_grounds', sugar: 'sugar_shack', tundra: 'windmill_flats',
  };
  const MON_QUEST_REF = {
    poutine_bowl: 'giant_poutine', eternal_cone: 'plow_obelisk', frozen_carousel: 'ice_palace',
    taffy_fountain: 'maple_statue', syrup_cauldron: 'sugar_kettle', summit_bell: 'old_bell_tower',
  };
  const NOTE_ALIAS = { note_7: 'note_fred_iou', note_24: 'note_hydro_memo', note_48: 'note_caretaker_last' };
  const COIN_ALIAS = { coin_12: 'coin_toonie_1996', coin_24: 'coin_fountain_wish' };
  const UNLOCK_SKINS = { skis_questline: 'horse', carnival_crown: 'bonhomme', caretakers_mantle: 'milice' };
  const MAP_STATS = new Set(['biomes', 'buildings', 'vehicles', 'monuments', 'npcs', 'questTags']);
  const QUEST_TEMPLATES = {};
  for (const tpl of [...Quests.DAILY_TEMPLATES, ...Quests.WEEKLY_TEMPLATES]) QUEST_TEMPLATES[tpl.id] = tpl;

  const BUILDING_EMOJI = {
    boulangerie: '🥖', cafe: '☕', forge: '⚒️', marche: '🧺', ecole: '🏫', rink: '⛸️', auberge: '🛏️',
    clocktower: '🕰️', bibliotheque: '📚', chapelle: '⛪', caserne: '🚒', cabane: '🍁', poissonnerie: '🐟', cinema: '🎬',
  };
  const MON_EMOJI = {
    poutine_bowl: '🍟', eternal_cone: '🚧', bonhomme: '⛄', frozen_carousel: '🎠', taffy_fountain: '🍁',
    great_snowblower: '❄️', largest_tuque: '🧶', hockey_stick: '🏒', snowplow_hall: '🚜', quarry_crane: '🏗️',
    icebound_schooner: '⛵', syrup_cauldron: '🍯', golden_apple: '🍎', summit_bell: '🔔',
  };
  const HUB_FLAVOR = {
    boots: 'boots', skis: 'skis', sled: 'sled', snowmobile: 'snowmobile',
  };

  // Hub day/night cycle → music phase (dawn reuses the day track).
  function hubMusicPhase(cycleId) {
    return cycleId === 'dawn' ? 'day' : cycleId;
  }

  // ── Hub persistence ────────────────────────────────────────────────────────

  // Fields the client keeps on the save beyond Hub.newHubSave()'s base shape.
  const HUB_SAVE_EXTRA = ['clock', 'metFred', 'fredRevealed', 'fredTeaser', 'crateReadyAt'];

  function loadHubSave() {
    const base = Hub.newHubSave();
    let raw = null;
    try {
      raw = JSON.parse(localStorage.getItem('snowgame.hub') || 'null');
      if (raw && typeof raw === 'object') {
        for (const k of Object.keys(base)) if (raw[k] !== undefined) base[k] = raw[k];
        for (const k of HUB_SAVE_EXTRA) if (raw[k] !== undefined) base[k] = raw[k];
        if (raw.sledsOwned !== undefined) base.sledsOwned = raw.sledsOwned;
      }
    } catch (_) {}
    const int = (v, lo, hi) => {
      const n = Number(v);
      return Number.isFinite(n) ? clamp(Math.round(n), lo, hi) : lo;
    };
    base.metFred = !!base.metFred;
    base.fredRevealed = !!base.fredRevealed;
    base.fredTeaser = !!base.fredTeaser;
    base.skis = !!base.skis;
    base.snowmobile = !!base.snowmobile;
    base.snowmobileEquipped = base.snowmobile
      ? (raw && raw.snowmobileEquipped === undefined ? true : base.snowmobileEquipped !== false)
      : false;
    base.crateReadyAt = Number.isFinite(Number(base.crateReadyAt)) && Number(base.crateReadyAt) > 0 ? Number(base.crateReadyAt) : 0;
    base.euros = Number.isFinite(Number(base.euros)) ? clamp(Math.round(Number(base.euros)), 0, 1e12) : 0;
    base.travelTier = int(base.travelTier, 0, Village.TRAVEL_TIERS.length);
    base.snowmobileLevel = int(base.snowmobileLevel, 0, 5);
    base.techOwned = Array.isArray(base.techOwned) ? [...new Set(base.techOwned.filter((id) => Tech.nodeById(id)))] : [];
    const rawBuildings = base.buildings && typeof base.buildings === 'object' && !Array.isArray(base.buildings) ? base.buildings : {};
    base.buildings = {};
    for (const b of Village.BUILDINGS) {
      const st = rawBuildings[b.id];
      if (!st || typeof st !== 'object') continue;
      const startedAt = Number(st.startedAt), doneAt = Number(st.doneAt);
      if (!Number.isFinite(startedAt) || !Number.isFinite(doneAt) || doneAt < startedAt) continue;
      base.buildings[b.id] = { startedAt, doneAt, ...(st.seenDone ? { seenDone: true } : {}) };
    }
    const rawMon = base.monumentsSeen && typeof base.monumentsSeen === 'object' && !Array.isArray(base.monumentsSeen) ? base.monumentsSeen : {};
    base.monumentsSeen = {};
    for (const m of Village.MONUMENTS) if (rawMon[m.id]) base.monumentsSeen[m.id] = 1;
    const spotIds = new Set(Village.HIDDEN_SPOTS.map((s) => s.id));
    base.hiddenFound = Array.isArray(base.hiddenFound)
      ? [...new Set(base.hiddenFound.filter((id) => typeof id === 'string' && spotIds.has(id)))]
      : [];
    const sledIds = new Set(Village.VEHICLES.sleds.map((s) => s.id));
    base.sledId = typeof base.sledId === 'string' && sledIds.has(base.sledId) ? base.sledId : null;
    const ownedSleds = Array.isArray(base.sledsOwned) ? base.sledsOwned.filter((id) => typeof id === 'string' && sledIds.has(id)) : [];
    if (base.sledId && !ownedSleds.includes(base.sledId)) ownedSleds.push(base.sledId);
    base.sledsOwned = [...new Set(ownedSleds)];
    if (base.sledId && !base.sledsOwned.includes(base.sledId)) base.sledId = null;
    for (const k of ['notesFound', 'coinsFound', 'flagsDug', 'cratesOpened', 'playSeconds']) base[k] = int(base[k], 0, 1e9);
    base.x = Number.isFinite(Number(base.x)) ? clamp(Number(base.x), 60, Village.HUB_W - 60) : Hub.HUB_SPAWN.x;
    base.y = Number.isFinite(Number(base.y)) ? clamp(Number(base.y), 60, Village.HUB_H - 60) : Hub.HUB_SPAWN.y;
    base.clock = Number.isFinite(Number(base.clock)) && Number(base.clock) > 0 ? Number(base.clock) : 0;
    const rawDaily = base.daily && typeof base.daily === 'object' && !Array.isArray(base.daily) ? base.daily : null;
    base.daily = {
      key: rawDaily && typeof rawDaily.key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDaily.key) ? rawDaily.key : '',
      euros: int(rawDaily && rawDaily.euros, 0, 1e12),
      flags: int(rawDaily && rawDaily.flags, 0, 1e9),
      quests: int(rawDaily && rawDaily.quests, 0, 1e9),
    };
    base.fog = typeof base.fog === 'string' ? base.fog : '';
    return base;
  }

  function saveHub() {
    if (!hubSave) return;
    try {
      if (hub_running) {
        hubSave.fog = Hub.serializeFog(hubFog);
        hubSave.clock = hubClock;
        hubSave.x = Math.round(shovel.x);
        hubSave.y = Math.round(shovel.y);
        hubSave.techOwned = [...techOwned];
      }
      localStorage.setItem('snowgame.hub', JSON.stringify(hubSave));
    } catch (_) {}
  }

  function hubHasQuest(id) {
    return !!(hubQuests && Array.isArray(hubQuests.storyDone) && hubQuests.storyDone.includes(id));
  }

  // Uncle Fred stays hidden out in the tundra until the story points him out
  // (Village.FRED.revealQuest, the reveal unlock tokens, or a save that has already met him).
  function hubFredRevealed() {
    if (!hubSave) return false;
    return !!(hubSave.fredRevealed || hubSave.metFred) ||
      hubHasQuest(Village.FRED.revealQuest) || hubHasQuest('s3_6') || hubHasQuest('s4_3');
  }

  // Skis come from the chapter-2 questline: quest s2_3's reward token grants them,
  // while Village.SKIS.unlockQuest (s2_4) and Fred's claim button are the safety net.
  function hubSkisUnlocked() {
    if (!hubSave) return false;
    return !!hubSave.skis || hubHasQuest('s2_3') || hubHasQuest('s2_4') || hubHasQuest(Village.SKIS.unlockQuest);
  }

  function hubSnowmobileUnlocked() {
    if (!hubSave) return false;
    return !!hubSave.snowmobile || hubHasQuest(Village.VEHICLES.snowmobile.unlockQuest) || hubHasQuest('s4_3');
  }

  // Bring hub flags in line with already-finished quests (legacy saves / content drift).
  function reconcileHubUnlocks() {
    if (!hubSave) return;
    if (hubSkisUnlocked()) hubSave.skis = true;
    if (hubHasQuest(Village.FRED.revealQuest) || hubHasQuest('s3_6') || hubHasQuest('s4_3')) hubSave.fredRevealed = true;
    if (hubHasQuest('s4_3') && !hubSave.snowmobile) { hubSave.snowmobile = true; hubSave.snowmobileEquipped = true; }
  }

  function statNum(stats, stat) {
    if (!stats) return 0;
    if (MAP_STATS.has(stat)) return Object.keys(stats[stat] || {}).length;
    return Number(stats[stat]) || 0;
  }

  function goalProgress(goal, stats) {
    if (!goal) return { cur: 0, target: 1 };
    const st = stats || {};
    if (goal.type === 'counter') return { cur: Math.min(Number(st[goal.stat]) || 0, goal.target), target: goal.target };
    if (goal.type === 'distinct') return { cur: Math.min(Object.keys(st[goal.stat] || {}).length, goal.target), target: goal.target };
    if (goal.type === 'single') return { cur: Math.min(Number(st[goal.stat]) || 0, goal.value), target: goal.value };
    if (goal.type === 'biome') return { cur: st.biomes && st.biomes[goal.biome] ? 1 : 0, target: 1 };
    if (goal.type === 'quest_tag') return { cur: st.questTags && st.questTags[goal.tag] ? 1 : 0, target: 1 };
    return { cur: 0, target: 1 };
  }

  function findQuestDef(scope, id) {
    if (scope === 'story') return Quests.STORY_QUESTS.find((q) => q.id === id) || null;
    if (scope === 'hidden') return Quests.HIDDEN_QUESTS.find((q) => q.id === id) || null;
    return QUEST_TEMPLATES[id] || null;
  }

  // ── Currency, rewards & quest events ───────────────────────────────────────

  // Adds euros from gameplay/rewards (records the daily board & fires eurosEarned).
  function hubAddEuros(n, source) {
    const add = Math.max(0, Math.round(Number(n) || 0));
    if (!add || !hubSave) return 0;
    hubSave.euros = (Number(hubSave.euros) || 0) + add;
    Hub.recordDaily(hubSave, 'euros', add);
    if (source !== 'silent') hubEvent(EVENTS_EUROS(add));
    return add;
  }

  function EVENTS_EUROS(n) { return Quests.EVENTS.eurosEarned(n); }

  // Village perks + Fortune tech scale Free Play payouts:
  //   euroMult / nightMult (night only) / frostMult, plus 3% per Fortune level.
  function hubFortuneMult() { return 1 + 0.03 * (Number(fxDerived.effLevel) || 0); }
  function hubNightMult() { return hubCycle && hubCycle.id === 'night' ? (Number(hubPerksCache.nightMult) || 1) : 1; }
  function hubEuroGain(base) {
    return Math.max(1, Math.round(Number(base) * (Number(hubPerksCache.euroMult) || 1) * hubNightMult() * hubFortuneMult()));
  }
  function hubFrostGain(base) {
    const n = Math.round(Number(base) * (Number(hubPerksCache.frostMult) || 1) * hubFortuneMult());
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  // Fire an event into the quest ledger, resolve completions, grant rewards.
  function hubEvent(ev) {
    if (!ev || !hubQuests) return;
    if (!hubSave) hubSave = loadHubSave(); // quests also progress in Standard rounds
    hubEventQueue.push(ev);
    if (hubEventRunning) return;
    hubEventRunning = true;
    let guard = 0;
    while (hubEventQueue.length && guard++ < 120) {
      const e = hubEventQueue.shift();
      const res = Quests.applyEvent(hubQuests, e);
      hubQuests = res.state;
      for (const d of res.discovered) {
        const hq = Quests.HIDDEN_QUESTS.find((h) => h.id === d);
        if (hq) {
          if (hub_running) hubShowBanner('hidden quest discovered — ' + hq.title, hq.hint || hq.goal.label, 4);
          else showToast('hidden quest discovered — ' + hq.title + ': ' + (hq.hint || hq.goal.label), 4.5);
          snowAudio.play('bell', { volume: 0.5 });
        }
      }
      for (const c of res.completed) {
        const meta = findQuestDef(c.scope, c.id);
        const title = 'quest complete — ' + (meta ? meta.title : c.id);
        if (hub_running) hubShowBanner(title, rewardSummary(c.rewards), 4.5);
        else showToast(title + ' · ' + rewardSummary(c.rewards), 4.5);
        snowAudio.play('fanfare', { volume: 0.55 });
        Hub.recordDaily(hubSave, 'quests', 1);
        grantReward(c.rewards);
        if (c.scope === 'hidden') {
          const hid = Number(hubQuests.stats.hiddenQuestsDone) || 0;
          if (hid >= 12 && grantItem('skin', 'tempete')) showToast('secret skin unlocked — Tempête', 4);
          if (hid >= 24 && grantItem('skin', 'lumiere')) showToast('secret skin unlocked — Lumière', 4);
        }
      }
    }
    hubEventRunning = false;
    syncPass();
    saveQuests();
    if (ledgerOpen) renderLedger();
    if (hub_running) updateHubTop();
    hubHudTick = 0;
    saveHub();
  }

  function grantReward(rw, quiet) {
    if (!rw || typeof rw !== 'object') return;
    if (rw.euros) hubAddEuros(rw.euros, 'reward');
    if (rw.frost) {
      addFrost(rw.frost);
      if (!quiet) addFloater(shovel.x, shovel.y - 70, '+' + rw.frost + ' ✦', '#c08bff');
    }
    if (rw.xp) hubQuests = Quests.addPassXp(hubQuests, rw.xp);
    if (rw.title && Cosmetics.itemByRef('title', rw.title)) {
      const titleItem = Cosmetics.itemByRef('title', rw.title);
      const titleName = titleItem.name;
      if (grantItem('title', rw.title)) {
        if (!quiet) showToast('title earned: ' + titleName + ' — equip it in the wardrobe', 4);
      } else {
        const bonus = Cosmetics.duplicateFrost(titleItem.rarity || 'rare');
        addFrost(bonus);
        if (!quiet) showToast('title already owned: ' + titleName + ' → +' + bonus + ' ✦', 3.5);
      }
    }
    if (rw.cosmetic) grantCosmeticRef(rw.cosmetic, quiet);
    if (rw.boostColor && Cosmetics.BOOST_COLORS.some((b) => b.id === rw.boostColor)) {
      if (!ownedBoost.has(rw.boostColor)) { ownedBoost.add(rw.boostColor); saveBoost(); }
    }
    if (rw.techTier) {
      // ◆ budget only exists in Standard rounds; in Free Play it converts to euros
      hubAddEuros(Math.round(Number(rw.techTier) * 5), 'reward');
    }
    if (rw.unlock) {
      const note = hubApplyUnlock(rw.unlock);
      if (note && !quiet) showToast(note, 4);
    }
  }

  // Try to grant a quest/pass cosmetic ref against the catalog; owned/unknown refs pay Frost instead.
  function grantCosmeticRef(ref, quiet) {
    if (!ref) return;
    const s = String(ref);
    for (const { kind, id, item } of Cosmetics.cosmeticRefCandidates(s)) {
      if (ownsItem(kind, id)) {
        const bonus = Cosmetics.duplicateFrost(item.rarity);
        addFrost(bonus);
        if (!quiet) showToast('duplicate ' + item.name + ' → +' + bonus + ' ✦', 3.5);
        return;
      }
      if (grantItem(kind, id)) {
        if (!quiet) showToast('cosmetic unlocked — ' + (item && item.name ? item.name : kind + ': ' + id.replace(/_/g, ' ')), 4);
        return;
      }
    }
    const bonus = Cosmetics.duplicateFrost('rare');
    addFrost(bonus);
    if (!quiet) showToast(s.replace(/_/g, ' ') + ' is not in the catalog yet → +' + bonus + ' ✦', 4);
  }

  const UNLOCK_LABELS = {
    skis: 'cross-country skis',
    snowmobile: 'old snowmobile',
    shovel_tier_2: 'free Wider Blade workshop upgrade',
    snowmobile_teaser: 'a hint about Fred’s big news',
    uncle_fred_reveal: 'Uncle Fred’s shed on the map',
    uncle_fred_reveal_full: 'Uncle Fred’s cellar location',
  };

  function unlockLabel(token) {
    const t = String(token || '');
    if (UNLOCK_LABELS[t]) return UNLOCK_LABELS[t];
    if (UNLOCK_SKINS[t]) return 'shovel skin: ' + UNLOCK_SKINS[t];
    return t.replace(/_/g, ' ');
  }

  // Returns a toast message when the unlock has visible feedback, else ''.
  function hubApplyUnlock(token) {
    const t = String(token || '');
    if (t === 'skis') {
      if (!hubSave.skis) { hubSave.skis = true; hubEvent(Quests.EVENTS.vehicleOwned('skis')); }
      return 'skis unlocked — take the blue trails for a 1.9× glide';
    }
    if (t === 'snowmobile') {
      hubSave.fredRevealed = true;
      if (!hubSave.snowmobile) { hubSave.snowmobile = true; hubSave.snowmobileEquipped = true; hubEvent(Quests.EVENTS.vehicleOwned('old_snowmobile')); }
      return 'old snowmobile unlocked — ×2.4 anywhere, tune it at Uncle Fred’s';
    }
    if (t === 'uncle_fred_reveal' || t === 'uncle_fred_reveal_full') {
      hubSave.fredRevealed = true;
      return '';
    }
    if (t === 'shovel_tier_2') {
      const node = Tech.nodeById('shovel_wider');
      if (node && !techOwned.includes('shovel_wider')) {
        techOwned = [...techOwned, 'shovel_wider'];
        if (hubSave) hubSave.techOwned = [...techOwned];
        if (hub_running) applyUpgrades();
        return 'free workshop upgrade — Wider Blade (from Fred’s first venture)';
      }
      return '';
    }
    if (t === 'snowmobile_teaser') {
      if (hubSave && !hubSave.fredTeaser) {
        hubSave.fredTeaser = true;
        return 'Fred has big news coming — his shed is out in the tundra';
      }
      return '';
    }
    if (UNLOCK_SKINS[t] && grantItem('skin', UNLOCK_SKINS[t])) {
      return 'shovel skin unlocked — ' + UNLOCK_SKINS[t] + ' (equip in the wardrobe)';
    }
    return '';
  }

  function rewardSummary(rw) {
    if (!rw) return '';
    const parts = [];
    if (rw.euros) parts.push('€' + fmtNum(rw.euros));
    if (rw.frost) parts.push('✦ ' + rw.frost);
    if (rw.xp) parts.push('+' + rw.xp + ' pass xp');
    if (rw.title) {
      const tt = Cosmetics.itemByRef('title', rw.title);
      parts.push('title: ' + (tt ? tt.name : rw.title));
    }
    if (rw.boostColor) {
      const boost = Cosmetics.BOOST_COLORS.find((b) => b.id === rw.boostColor);
      parts.push('boost theme: ' + (boost ? boost.name : rw.boostColor));
    }
    if (rw.cosmetic) {
      const cands = Cosmetics.cosmeticRefCandidates(rw.cosmetic);
      parts.push('cosmetic: ' + (cands.length ? cands[0].item.name : String(rw.cosmetic).replace(/_/g, ' ')));
    }
    if (rw.techTier) parts.push('+' + rw.techTier + ' ◆ (€' + fmtNum(rw.techTier * 5) + ' in Free Play)');
    if (rw.unlock) parts.push(unlockLabel(rw.unlock));
    return parts.join(' · ');
  }

  // ── Hub world items (personal instance of coins, flags, trees) ────────────

  function hubPickBiome() {
    const list = Village.BIOMES;
    let total = 0;
    const weights = list.map((b) => { const w = b.rx * b.ry; total += w; return w; });
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++) { r -= weights[i]; if (r <= 0) return list[i]; }
    return list[0];
  }

  function hubRandomPoint(minDistFromShovel = 0) {
    for (let tries = 0; tries < 16; tries++) {
      const b = hubPickBiome();
      const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 0.86;
      const x = clamp(b.cx + Math.cos(a) * b.rx * rr, 60, Village.HUB_W - 60);
      const y = clamp(b.cy + Math.sin(a) * b.ry * rr, 60, Village.HUB_H - 60);
      if (minDistFromShovel > 0 && shovel && Math.hypot(x - shovel.x, y - shovel.y) < minDistFromShovel) continue;
      if (Village.BUILDINGS.some((bb) => Math.abs(x - bb.x) < bb.w / 2 + 26 && Math.abs(y - bb.y) < bb.h / 2 + 26)) continue;
      if (Village.MONUMENTS.some((mm) => Math.hypot(x - mm.x, y - mm.y) < mm.r + 22)) continue;
      if (Village.HIDDEN_SPOTS.some((s) => Math.hypot(x - s.x, y - s.y) < 48)) continue;
      if (Math.hypot(x - Village.FRED.x, y - Village.FRED.y) < 160) continue;
      return { x, y, biome: b.id };
    }
    return { x: 8000 + rnd(-1200, 1200), y: 5000 + rnd(-900, 900), biome: 'village' };
  }

  function makeHubCoin(forcePoint) {
    const p = forcePoint || hubRandomPoint(260);
    const big = Math.random() < 0.1;
    return { id: hubItems.nextId++, x: p.x, y: p.y, value: big ? Math.round(rnd(60, 140)) : Math.round(rnd(6, 28)), big, seed: rnd(0, 1000) };
  }

  function makeHubFlag(forcePoint) {
    const p = forcePoint || hubRandomPoint(300);
    const bonus = Math.random() < 0.16;
    return { id: hubItems.nextId++, x: p.x, y: p.y, bonus, seed: rnd(0, 1000) };
  }

  function hubInitWorld() {
    hubItems = { coins: [], flags: [], nextId: 1 };
    for (let i = 0; i < 110; i++) hubItems.coins.push(makeHubCoin());
    for (let i = 0; i < 55; i++) hubItems.flags.push(makeHubFlag());
    // static trees, deterministic per session seed
    hubTrees = [];
    const rng = mulberry32(20261223);
    for (const b of Village.BIOMES) {
      const count = Math.round(48 + (b.rx * b.ry) / 62000);
      for (let i = 0; i < count; i++) {
        const a = rng() * TAU, rr = Math.sqrt(rng()) * 0.88;
        const x = b.cx + Math.cos(a) * b.rx * rr;
        const y = b.cy + Math.sin(a) * b.ry * rr;
        if (x < 50 || y < 50 || x > Village.HUB_W - 50 || y > Village.HUB_H - 50) continue;
        if (Math.hypot(x - 8000, y - 5000) < 600) continue;
        if (Village.BUILDINGS.some((bb) => Math.abs(x - bb.x) < bb.w / 2 + 34 && Math.abs(y - bb.y) < bb.h / 2 + 34)) continue;
        if (Village.MONUMENTS.some((mm) => Math.hypot(x - mm.x, y - mm.y) < mm.r + 46)) continue;
        if (Math.hypot(x - Village.FRED.x, y - Village.FRED.y) < 150) continue;
        const k = rng(), warm = b.id === 'maple' || b.id === 'sugar';
        const n = b.id === 'orchard' ? (k < 0.75 ? 't_apple' : 't_birch') : warm ? (k < 0.7 ? 't_maple' : 't_pine_c') : b.id === 'village' ? (k < 0.08 ? 't_xmas' : 't_pine_a') : k < 0.34 ? 't_pine_a' : k < 0.72 ? 't_pine_b' : k < 0.84 ? 't_pine_c' : k > 0.95 ? 'p_rock' : b.id === 'quarry' || b.id === 'tundra' ? 'p_rock' : 't_birch';
        hubTrees.push({ n, x, y, s: 0.9 + rng() * 0.45 });
      }
    }
    buildHubProps();
    crate = null;
    const crateWait = hubSave && hubSave.crateReadyAt ? (hubSave.crateReadyAt - Date.now()) / 1000 : 0;
    nextCrateAt = crateWait > 0.5 ? time + Math.min(120, crateWait) : time + 16;
    hubParticles = [];
    hubSeenBiomes = {};
    hubPlowCd = 0;
    hubTravelTick = 0;
    hubLastBiome = '';
  }

  // Banners take turns, so one never wipes another away half-read.
  const bannerQueue = [];
  function hubShowBanner(title, sub, secs) {
    if (!hubEls.banner) return;
    const next = { title, sub, secs: Math.min(secs || 3.5, 5) };
    if (!hubEls.banner.hidden && hub_running && time < hubBannerUntil) { if (bannerQueue.length < 4) bannerQueue.push(next); hubBannerUntil = Math.min(hubBannerUntil, time + 2.4); return; }
    putBanner(next);
  }
  function putBanner(b) {
    hubEls.banner.hidden = true; void hubEls.banner.offsetWidth; // restart the entrance
    hubEls.banner.innerHTML = escHtml(String(b.title).replace(' — ', ': ')) + (b.sub ? '<small>' + escHtml(b.sub) + '</small>' : '');
    hubEls.banner.hidden = false; hubBannerUntil = time + b.secs; hubHudTick = 0;
  }

  function updateHubTop() {
    if (!hubEls.euros) return;
    hubEls.euros.textContent = fmtNum(hubSave ? hubSave.euros : 0);
    hubEls.frost.textContent = fmtNum(frost);
    hubEls.ledger.innerHTML = 'Ledger' + (hubClaimableCount() > 0 ? ' (' + hubClaimableCount() + ')' : '') + '<kbd>J</kbd>';
  }

  function hubClaimableCount() {
    if (!hubQuests) return 0;
    let n = 0;
    const xp = Number(hubQuests.passXp) || 0;
    const passClaimed = Array.isArray(hubQuests.passClaimed) ? hubQuests.passClaimed : [];
    const claimedMilestones = Array.isArray(hubQuests.claimedMilestones) ? hubQuests.claimedMilestones : [];
    for (const t of Quests.SNOW_PASS) if (t.xp <= xp && !passClaimed.includes(t.tier)) n++;
    for (const m of Quests.MILESTONES) if (!claimedMilestones.includes(m.id) && statNum(hubQuests.stats, m.stat) >= m.target) n++;
    return n;
  }

  // ── Enter / leave the hub ──────────────────────────────────────────────────

  // ── Free Play hub networking (shared village presence, local-first solo fallback) ──

  function hubCurrentVehicle() {
    if (hubTravelMode === 'snowmobile') return (hubTravel && hubTravel.vehicle) || 'old_snowmobile';
    if (hubTravelMode === 'sled') return (hubSave && hubSave.sledId) || (hubTravel && hubTravel.vehicle) || null;
    if (hubTravelMode === 'skis') return 'skis';
    return null;
  }

  function hubProfile() {
    return {
      name: String(myName || 'Shoveler').slice(0, 20),
      color: myColor,
      skin: currentSkin,
      look: myLook(),
      x: Math.round(shovel.x),
      y: Math.round(shovel.y),
      mode: hubTravelMode,
      vehicle: hubCurrentVehicle(),
      down: !!pointerDown,
    };
  }

  function hubSendLook() {
    if (hub_running && hubNet && hubNet.connected) hubNet.sendLook(currentSkin, myLook());
  }

  function hubUpsertRemote(p, isJoin) {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string') return null;
    if (hubNet && p.id === hubNet.id) return null;
    let r = hubRemotes.get(p.id);
    const px = clamp(Number(p.x) || 0, 0, Village.HUB_W);
    const py = clamp(Number(p.y) || 0, 0, Village.HUB_H);
    if (!r) {
      r = {
        id: p.id, x: px, y: py, tx: px, ty: py,
        name: 'Shoveler', color: '#ffd75e', skin: 'classic', look: null,
        mode: 'boots', vehicle: null, down: false,
        emote: null, emoteUntil: 0,
      };
      hubRemotes.set(p.id, r);
    }
    if (isJoin) {
      r.name = String(p.name || 'Shoveler').slice(0, 20);
      r.color = Rules.PLAYER_COLORS.includes(p.color) ? p.color : '#ffd75e';
      r.skin = typeof p.skin === 'string' ? p.skin : 'classic';
      r.look = p.look && typeof p.look === 'object' ? { ...p.look } : null;
      r.x = px; r.y = py;
    }
    r.tx = px; r.ty = py;
    r.mode = p.mode === 'skis' || p.mode === 'sled' || p.mode === 'snowmobile' ? p.mode : 'boots';
    r.vehicle = typeof p.vehicle === 'string' ? p.vehicle : null;
    r.down = !!p.down;
    return r;
  }

  function hubNetMessage(msg) {
    if (!msg || !hub_running) return;
    switch (msg.t) {
      case 'welcome':
        hubRemotes.clear();
        if (Array.isArray(msg.players)) for (const p of msg.players) hubUpsertRemote(p, true);
        updateHubOnlineLabel();
        break;
      case 'join':
        hubUpsertRemote(msg.player, true);
        updateHubOnlineLabel();
        break;
      case 'leave':
        hubRemotes.delete(msg.id);
        updateHubOnlineLabel();
        break;
      case 'moves':
        if (Array.isArray(msg.players)) for (const p of msg.players) if (p && hubRemotes.has(p.id)) hubUpsertRemote(p, false);
        break;
      case 'look': {
        const r = hubRemotes.get(msg.id);
        if (r) {
          r.skin = typeof msg.skin === 'string' ? msg.skin : r.skin;
          r.look = msg.look && typeof msg.look === 'object' ? { ...msg.look } : r.look;
        }
        break;
      }
      case 'emote': {
        const r = hubRemotes.get(msg.id);
        if (r) {
          r.emote = String(msg.text || '');
          r.emoteUntil = time + 3.2;
        }
        break;
      }
      case 'error':
        // HubNet marks server rejections (e.g. full) fatal and closes; the HUD
        // drops to solo and explains why instead of retrying forever.
        hubNetError = String(msg.code || 'error');
        if (hubNetError === 'full') showToast('village is full — playing solo', 4);
        updateHubOnlineLabel();
        break;
      default:
        break;
    }
  }

  function updateHubOnlineLabel() {
    const el = hubEls && hubEls.online;
    if (!el) return;
    el.classList.toggle('online', hubNetStatus === 'online');
    if (hubNetStatus === 'online' && hubNet && hubNet.id) {
      const n = Math.max(1, Number(hubNet.online) || 1);
      const total = Math.max(n, Number(hubNet.total) || n);
      el.textContent = total > n
        ? total + ' online, ' + n + ' here'
        : n === 1 ? 'Just you' : n + ' online';
      el.title = 'Shared village room (up to ' + (hubNet.cap || HUB_ROOM_CAP) + ' players; overflow rooms open automatically)';
    } else if (hubNetStatus === 'connecting' || hubNetStatus === 'reconnecting') {
      el.textContent = hubNetStatus === 'connecting' ? 'connecting…' : 'reconnecting…';
      el.title = 'Looking for the village server';
    } else {
      el.textContent = 'Solo';
      el.title = hubNetError
        ? 'Village server unavailable (' + hubNetError + ') — playing solo'
        : 'Local-first solo village — no village server reachable';
    }
  }

  function hubStartNet() {
    hubStopNet();
    hubRemotes.clear();
    const url = resolveHubUrl();
    hubStateTick = 0;
    hubNetError = '';
    hubNet = new HubNet({
      url,
      profile: hubProfile,
      onMessage: hubNetMessage,
      onStatus: (status, info) => {
        hubNetStatus = status;
        if (status === 'closed' && info && info.error) hubNetError = String(info.error);
        if (status === 'local' || status === 'closed' || status === 'reconnecting') hubRemotes.clear();
        updateHubOnlineLabel();
      },
    });
    hubNetStatus = url ? 'connecting' : 'local';
    hubNet.start();
    updateHubOnlineLabel();
  }

  function hubStopNet() {
    const old = hubNet;
    hubNet = null;
    hubRemotes.clear();
    if (old) { try { old.close(); } catch (_) {} }
    hubNetStatus = 'local';
    hubNetError = '';
    updateHubOnlineLabel();
  }

  function hubUpdateRemotes(dt) {
    if (!hubRemotes.size) return;
    const k = dt > 0 ? 1 - Math.exp(-dt * 14) : 1;
    for (const r of hubRemotes.values()) {
      const dx = r.tx - r.x, dy = r.ty - r.y;
      if (Math.abs(dx) + Math.abs(dy) > 700) { r.x = r.tx; r.y = r.ty; }
      else if (dt > 0) { r.x += dx * k; r.y += dy * k; }
      if (r.emote && r.emoteUntil <= time) r.emote = null;
    }
  }

  function enterHub() {
    snowAudio.unlock();
    if (net) { const old = net; net = null; try { old.close(); } catch (_) {} }
    roomStatus = 'idle'; myId = null; hostId = null;
    hideLobby(); hideResults();
    setShop(false); setSkins(false); setSettings(false);
    closeLedger(); closeHubMap(); closeFred(); closeCrateSpin();
    try {
      const storedName = localStorage.getItem('snowgame.name');
      if (storedName && myName === 'Shoveler') myName = storedName.slice(0, 20);
    } catch (_) {}
    myColor = coat; gameMode = 'freeplay'; hub_running = true; menuEl.hidden = true; setScene(null); env = null; hunt.stop(); hunt.wait = 9;
    document.body.classList.add('hub-mode');
    hubEls.ledgerEl.hidden = true;
    hubSave = loadHubSave();
    reconcileHubUnlocks();
    hubFog = Hub.deserializeFog(hubSave.fog);
    hubSnow = Hub.makeHubSnow();
    hubClock = Number(hubSave.clock) || 0;
    hubCycle = Hub.cycleAt(hubClock);
    snowAudio.setPhase(hubMusicPhase(hubCycle.id));
    shovel.x = clamp(Number(hubSave.x), 60, Village.HUB_W - 60);
    shovel.y = clamp(Number(hubSave.y), 60, Village.HUB_H - 60);
    shovel.sx = 0; shovel.sy = 0; shovel.vx = 0; shovel.vy = 0; shovel.angle = 0;
    techOwned = [...hubSave.techOwned];
    applyUpgrades();
    syncPass();
    hubInitWorld();
    viewCX = clampViewCenter(shovel.x, W, Village.HUB_W);
    viewCY = clampViewCenter(shovel.y, H, Village.HUB_H);
    viewCamX = viewCX - W / 2;
    viewCamY = viewCY - H / 2;
    pointerDown = false; activePointer = null; pointer.has = false; keys.clear();
    TrailClear();
    Hub.revealFog(hubFog, shovel.x, shovel.y, 460);
    updateHubTop();
    renderShop();
    renderSkins();
    updateMuteBtn();
    snowAudio.play('fanfare', { volume: 0.35 });
    hubShowBanner('Bienvenue !', 'Dig where the snow glows. Earn euros to light the village again.', 6);
    hubHudTick = 0; hubSlowTick = 0;
    updateHubHud(0, true);
    // prime travel so the hello packet announces the right mode/vehicle
    hubTravel = Hub.travelInfo(hubSave, shovel.x, shovel.y, Date.now());
    hubTravelMode = hubTravel.mode;
    hubOnTrail = hubTravel.onTrail;
    hubPerksCache = Hub.hubPerks(hubSave, Date.now());
    hubSpeedMult = hubTravel.mult * fxDerived.speedMult;
    hubStartNet();
    saveHub();
  }

  function TrailClear() { trail.length = 0; }

  function leaveHub() {
    if (!hub_running) return;
    saveHub();
    saveQuests();
    hubStopNet();
    snowAudio.setLoop('dig-loop', false);
    snowAudio.stopLoops();
    snowAudio.setPhase('lobby');
    closeLedger(); closeHubMap(); closeFred(); closeCrateSpin();
    setShop(false); setSkins(false); setSettings(false);
    hub_running = false; gameMode = 'standard'; hunt.stop(); huntEl.hidden = true; cloud.push();
    document.body.classList.remove('hub-mode');
    hubEls.banner.hidden = true;
    toastUntil = 0;
    toastEl.classList.remove('show');
    pointerDown = false; activePointer = null; keys.clear();
    snowAudio.play('whoosh', { volume: 0.5 });
    resetHourLocals();
    try {
      const u = new URL(location.href);
      if (u.searchParams.get('freeplay') === '1') {
        u.searchParams.delete('freeplay');
        history.replaceState(null, '', u.toString());
      }
    } catch (_) {}
    showLobbyJoin();
    updateMuteBtn();
    updateHud(0);
  }

  // ── Hub interactions ───────────────────────────────────────────────────────

  // Send a village emote; only show the local bubble when the network accepted it
  // (or when playing local-first solo with no village server).
  function hubSendEmote(key) {
    const em = Cosmetics.EMOTES.find((x) => x.key === String(key));
    if (!em) return false;
    const sent = hubNet ? hubNet.sendEmote(em.key) : false;
    if (hubNet && hubNet.connected && !sent) return false;
    ownEmote = { text: em.text, until: time + 3.2 };
    snowAudio.play('bell', { volume: 0.3, rate: 1.35, throttleMs: 200 });
    return true;
  }

  function hubNearbyInfo() {
    if (!hub_running || !hubSave) return null;
    const px = shovel.x, py = shovel.y;
    if (hubFredRevealed() && Math.hypot(px - Village.FRED.x, py - Village.FRED.y) < 170) return { type: 'fred' };
    let best = null, bestD = Infinity;
    for (const b of Village.BUILDINGS) {
      const d = Math.max(0, Math.abs(px - b.x) - b.w / 2) + Math.max(0, Math.abs(py - b.y) - b.h / 2);
      if (d < 74 && d < bestD) { bestD = d; best = b; }
    }
    if (best) {
      const st = hubSave.buildings[best.id];
      const now = Date.now();
      const state = !st ? 'broken' : now >= st.doneAt ? 'done' : 'building';
      return { type: 'building', b: best, state, progress: Hub.buildingProgress(hubSave, best.id, now) };
    }
    for (const m of Village.MONUMENTS) {
      if (Math.hypot(px - m.x, py - m.y) <= m.r * 0.72 + 96) return { type: 'monument', m };
    }
    return null;
  }

  // Village life: little repeatable interactions at landmarks that feed the
  // Caretaker's Ledger stats (poutines, taffy, tourtière, selfies, hockey…).
  let hubActivityAt = -10;
  const HUB_BUILDING_ACTIVITIES = {
    boulangerie: {
      prompt: 'buy a slice of tourtière · Baker',
      run(b) {
        hubEvent(Quests.EVENTS.npcMet('baker'));
        hubEvent(Quests.EVENTS.tourtiereSlice(1));
        addFloater(b.x, b.y - 70, 'tourtière slice! +1', '#ffe9a8');
        showToast('The Baker hands you a warm slice — “for the picketers, mon ami.”', 2.6);
      },
    },
    clocktower: {
      prompt: 'chat with the Mayor',
      run(b) {
        hubEvent(Quests.EVENTS.npcMet('mayor'));
        hubEvent(Quests.EVENTS.questTag('bilingual_sign'));
        addFloater(b.x, b.y - 80, 'bilingual sign sorted!', '#ffe9a8');
        showToast('The Mayor buttonholes you about snowplow contracts and the new bilingual sign.', 2.8);
      },
    },
  };
  const HUB_MONUMENT_ACTIVITIES = {
    poutine_bowl: {
      prompt: 'eat a poutine with Quam',
      run(m) {
        hubEvent(Quests.EVENTS.npcMet('quam'));
        hubEvent(Quests.EVENTS.poutineEaten(1));
        addFloater(m.x, m.y - 50, 'poutine! +1', '#ffe08a');
        showToast('Quam slides you a poutine — squeaky curds, “quality control”.', 2.2);
      },
    },
    taffy_fountain: {
      prompt: 'roll a maple taffy on the snow',
      run(m) {
        hubEvent(Quests.EVENTS.taffyRolled(1));
        addFloater(m.x, m.y - 50, 'maple taffy! +1', '#ffd9a0');
        showToast('You roll a strip of maple taffy on the fresh snow.', 2.2);
      },
    },
    bonhomme: {
      prompt: 'take a selfie with Bonhomme',
      run(m) {
        hubEvent(Quests.EVENTS.npcMet('bonhomme'));
        hubEvent(Quests.EVENTS.selfieTaken(1));
        addFloater(m.x, m.y - 50, 'selfie with Bonhomme! +1', '#bfe9ff');
        snowAudio.play('bell', { volume: 0.45, throttleMs: 150 });
        showToast('Bonhomme does not blink. He suggests the left side.', 2.4);
      },
    },
    hockey_stick: {
      prompt: 'take a shot at pond hockey',
      run(m) {
        hubEvent(Quests.EVENTS.hockeyGoal(1));
        addFloater(m.x, m.y - 50, 'goal! +1', '#bfe9ff');
        showToast('Top shelf on the frozen pond — Bonhomme the referee nods once.', 2.2);
      },
    },
    syrup_cauldron: {
      prompt: 'sit in on the Maple Cartel meeting',
      run(m) {
        hubEvent(Quests.EVENTS.questTag('cartel_meeting'));
        addFloater(m.x, m.y - 50, 'cartel meeting attended', '#ffe9a8');
        showToast('Six barrels in, seven out. You say “I’ll allow it” and write down what happens next.', 2.8);
      },
    },
    quarry_crane: {
      prompt: 'ride out a Hydro outage',
      run(m) {
        hubEvent(Quests.EVENTS.hydroOutage(1));
        addFloater(m.x, m.y - 50, 'Hydro outage survived +1', '#bfe9ff');
        showToast('The lights flicker out over the quarry. Hydro says restoration is “soon”.', 2.6);
      },
    },
    eternal_cone: {
      prompt: 'put up the bilingual village sign',
      run(m) {
        hubEvent(Quests.EVENTS.questTag('bilingual_sign'));
        addFloater(m.x, m.y - 50, 'bilingual sign installed!', '#ffe9a8');
        showToast('New sign up: STOP / ARRÊTEZ — and “SLOW” in neither.', 2.6);
      },
    },
  };

  function hubPromptText(near) {
    if (near && near.type === 'fred') return '<b>E</b> Talk to Uncle Fred';
    if (near && near.type === 'monument') {
      const act = HUB_MONUMENT_ACTIVITIES[near.m.id];
      if (act) return '<b>E</b> ' + escHtml(act.prompt[0].toUpperCase() + act.prompt.slice(1));
      return escHtml(near.m.name) + (near.m.note ? ' — ' + escHtml(near.m.note) : '');
    }
    if (near && near.type === 'building') {
      const b = near.b;
      const act = HUB_BUILDING_ACTIVITIES[b.id];
      if (near.state === 'broken') return '<b>E</b> Restore ' + escHtml(b.name) + ' for €' + fmtNum(b.cost);
      if (near.state === 'building') return escHtml(b.name) + ' — workers restoring… ' + Math.round(near.progress * 100) + '%';
      if (act) return '<b>E</b> ' + escHtml(act.prompt[0].toUpperCase() + act.prompt.slice(1));
      return escHtml(b.perk.desc);
    }
    return '';
  }

  function hubInteract() {
    if (!hub_running || !hubSave) return;
    const near = hubNearbyInfo();
    if (!near) {
      if (sweepOwned) hubSweep();
      return;
    }
    if (near.type === 'fred') { openFred(); return; }
    if (near.type === 'monument') {
      const act = HUB_MONUMENT_ACTIVITIES[near.m.id];
      if (!act) { showToast(near.m.name + ' — ' + near.m.desc, 4); return; }
      if (time - hubActivityAt < 0.7) return;
      hubActivityAt = time;
      act.run(near.m);
      snowAudio.play('found', { volume: 0.5, throttleMs: 100 });
      hubSaveTick = 5; updateHubTop(); hubHudTick = 0;
      return;
    }
    const b = near.b;
    if (near.state === 'done') {
      const act = HUB_BUILDING_ACTIVITIES[b.id];
      if (act) {
        if (time - hubActivityAt < 0.7) return;
        hubActivityAt = time;
        act.run(b);
        snowAudio.play('found', { volume: 0.5, throttleMs: 100 });
        hubSaveTick = 5; updateHubTop(); hubHudTick = 0;
        return;
      }
      showToast(b.name + ' — ' + b.perk.name + ': ' + b.perk.desc, 4.5);
      return;
    }
    if (near.state === 'building') { showToast(b.name + ' — the workers are on it (' + Math.round(near.progress * 100) + '%)', 2.5); return; }
    const res = Hub.startRestore(hubSave, b.id, Date.now());
    if (!res.ok) {
      if (res.reason === 'euros') {
        snowAudio.play('bell', { volume: 0.35 });
        showToast('need €' + fmtNum(res.cost - (Number(hubSave.euros) || 0)) + ' more — ' + b.name + ' costs €' + fmtNum(res.cost), 3.5);
      }
      return;
    }
    hubEvent(Quests.EVENTS.eurosSpent(res.building.cost));
    snowAudio.play('coin', { volume: 0.75 });
    hubShowBanner('Restoring ' + b.name, '−€' + fmtNum(res.building.cost) + ' · workers are walking over from home · ' + b.perk.name, 4);
    hubSaveTick = 5; // save on next tick
    saveHub(); updateHubTop(); hubHudTick = 0;
  }

  function hubSweep() {
    if (!sweepOwned || sweepCooldown > 0 || inputLocked() || !hub_running) return false;
    const sr = R * Math.sqrt(SWEEP_MULT) * fxDerived.sweepRadiusMult * (Number(hubPerksCache.sweepMult) || 1);
    const res = Hub.clearCapsule(hubSnow, shovel.x, shovel.y, shovel.x, shovel.y, sr);
    if (res.cells > 0) {
      for (let i = 0; i < 36 && puffs.length < 420; i++) {
        const a = rnd(0, TAU), d = sr * rnd(0.3, 1);
        const life = rnd(0.3, 0.7);
        puffs.push({ x: shovel.x + Math.cos(a) * d, y: shovel.y + Math.sin(a) * d, vx: Math.cos(a) * rnd(60, 190), vy: Math.sin(a) * rnd(60, 190) - rnd(20, 70), r: rnd(1.6, 4), life, max: life });
      }
    }
    sweepsFx.push({ x: shovel.x, y: shovel.y, r: sr, life: 0.55, max: 0.55 });
    snowAudio.play('swoosh');
    sweepCooldown = sweepCooldownMax;
    return true;
  }

  function hubPlow() {
    if (!plowerOwned || hubPlowCd > 0 || inputLocked() || !hub_running) return false;
    const pr = R * 3.4;
    const res = Hub.clearCapsule(hubSnow, shovel.x, shovel.y, shovel.x, shovel.y, pr);
    for (let i = 0; i < 60 && puffs.length < 420; i++) {
      const a = rnd(0, TAU), d = pr * rnd(0.25, 1);
      const life = rnd(0.4, 0.9);
      puffs.push({ x: shovel.x + Math.cos(a) * d, y: shovel.y + Math.sin(a) * d, vx: Math.cos(a) * rnd(120, 360), vy: Math.sin(a) * rnd(120, 360) - rnd(30, 110), r: rnd(2, 4.6), life, max: life });
    }
    sweepsFx.push({ x: shovel.x, y: shovel.y, r: pr, life: 0.7, max: 0.7 });
    sweepsFx.push({ x: shovel.x, y: shovel.y, r: pr * 0.6, life: 0.5, max: 0.5 });
    hubPlowCd = 45;
    snowAudio.play('whoosh', { volume: 0.8 });
    if (res.cells > 0) addFloater(shovel.x, shovel.y - 64, 'plowed!', '#ffe17a');
    return true;
  }

  // ── Collectables, coin caches, hidden spots, crates ────────────────────────

  function hubCollect(nowMs) {
    const px = shovel.x, py = shovel.y;
    const reach = R * 0.95 + 14;
    const reach2 = reach * reach;
    const perks = hubPerksCache;
    const bestBoost = (() => { if (!boostColorId) return null; return Cosmetics.BOOST_COLORS.find((b) => b.id === boostColorId) || null; })();

    for (let i = 0; i < hubItems.coins.length; i++) {
      const c = hubItems.coins[i];
      const dx = c.x - px, dy = c.y - py;
      if (dx * dx + dy * dy > reach2) continue;
      if (Hub.snowAt(hubSnow, c.x, c.y) > 0.42) continue;
      const euros = hubEuroGain(c.value);
      hubAddEuros(euros, 'coin');
      addFloater(c.x, c.y - 26, '+€' + euros, '#ffe08a');
      snowAudio.play('coin', { volume: 0.65, throttleMs: 60, rate: rnd(0.95, 1.15) });
      if (bestBoost) hubBurst(c.x, c.y - 20, bestBoost.color, 4, 60);
      const cache = Hub.rollCoinCache();
      if (cache) hubCoinCache(cache, c.x, c.y);
      hubItems.coins[i] = makeHubCoin();
    }

    for (let i = 0; i < hubItems.flags.length; i++) {
      const f = hubItems.flags[i];
      const dx = f.x - px, dy = f.y - py;
      if (dx * dx + dy * dy > reach2) continue;
      if (Hub.snowAt(hubSnow, f.x, f.y) > 0.42) continue;
      hubSave.flagsDug = (Number(hubSave.flagsDug) || 0) + 1;
      Hub.recordDaily(hubSave, 'flags', 1);
      const euros = hubEuroGain(f.bonus ? 42 : 14);
      hubAddEuros(euros, 'flag');
      addFloater(f.x, f.y - 26, (f.bonus ? '★ golden flag ' : 'flag found ') + '+€' + euros, f.bonus ? '#ffd75e' : '#bfe9ff');
      addFlagFx(f.x, f.y, f.bonus);
      snowAudio.play('found', { volume: 0.6, throttleMs: 80 });
      hubEvent(Quests.EVENTS.flagDug(1));
      if (f.bonus) hubEvent(Quests.EVENTS.goldenFlag(1));
      const cache = Hub.rollCoinCache();
      if (cache) hubCoinCache(cache, f.x, f.y);
      hubItems.flags[i] = makeHubFlag();
    }
  }

  function hubCoinCache(cache, x, y) {
    const gain = hubFrostGain(cache.frost);
    const euros = hubEuroGain(cache.euros);
    addFrost(gain);
    hubAddEuros(euros, 'cache');
    hubShowBanner(cache.name + '!', '+' + fmtNum(euros) + ' € · +' + gain + ' ✦ · ' + cache.chanceText + ' — ' + cache.desc, 6);
    snowAudio.play('fanfare', { volume: 0.8 });
    hubBurst(x, y - 30, '#ffd75e', 26, 220);
    addFloater(x, y - 70, cache.name + '!', '#ffd75e');
  }

  function hubCheckHidden(nowMs) {
    for (const spot of Village.HIDDEN_SPOTS) {
      if (hubSave.hiddenFound.includes(spot.id)) continue;
      const dx = spot.x - shovel.x, dy = spot.y - shovel.y;
      if (dx * dx + dy * dy > 88 * 88) continue;
      if (Hub.snowAt(hubSnow, spot.x, spot.y) > 0.4) continue;
      hubSave.hiddenFound.push(spot.id);
      const qBiome = HUB_QUEST_BIOME[spot.biome] || spot.biome;
      if (spot.kind === 'note') {
        hubSave.notesFound = (Number(hubSave.notesFound) || 0) + 1;
        const euros = hubEuroGain(24);
        hubAddEuros(euros, 'note');
        addFloater(spot.x, spot.y - 30, 'Caretaker note!', '#f4f9ff');
        hubShowBanner('Caretaker note found', 'a damp page for the Ledger — ' + (hubSave.notesFound) + ' found so far', 3.5);
        snowAudio.play('found', { volume: 0.6 });
        hubEvent(Quests.EVENTS.noteFound(NOTE_ALIAS[spot.id] || spot.id, qBiome));
      } else {
        hubSave.coinsFound = (Number(hubSave.coinsFound) || 0) + 1;
        const euros = hubEuroGain(45);
        hubAddEuros(euros, 'oddcoin');
        addFloater(spot.x, spot.y - 30, 'odd coin!', '#ffe08a');
        hubShowBanner('Odd coin found', 'worth a pretty euro — ' + (hubSave.coinsFound) + ' dug up so far', 3.5);
        snowAudio.play('coin', { volume: 0.75 });
        hubEvent(Quests.EVENTS.oddCoin(COIN_ALIAS[spot.id] || spot.id, qBiome));
      }
      hubBurst(spot.x, spot.y - 20, '#bfe9ff', 10, 120);
      hubSaveTick = 5;
    }
  }

  function hubCheckBiome() {
    const id = Village.biomeAt(shovel.x, shovel.y);
    if (id && id !== hubLastBiome) {
      const first = !hubSeenBiomes[id];
      hubLastBiome = id;
      hubSeenBiomes[id] = 1;
      const b = Village.BIOMES.find((x) => x.id === id);
      if (first && Object.keys(hubSeenBiomes).length > 1) showToast('Welcome to ' + (b ? b.name + ' (' + b.fr + ')' : id), 2.6);
      hubEvent(Quests.EVENTS.biomeVisited(HUB_QUEST_BIOME[id] || id));
      hubTravelTick = 0;
    }
  }

  function hubCheckMonuments() {
    for (const m of Village.MONUMENTS) {
      if (hubSave.monumentsSeen[m.id]) continue;
      if (Math.hypot(m.x - shovel.x, m.y - shovel.y) > m.r * 0.72 + 64) continue;
      hubSave.monumentsSeen[m.id] = 1;
      hubEvent(Quests.EVENTS.monumentSeen(MON_QUEST_REF[m.id] || m.id));
      hubShowBanner('monument discovered — ' + m.name, m.desc + (m.note ? ' · ' + m.note : ''), 4);
      snowAudio.play('bell', { volume: 0.55 });
      hubBurst(m.x, m.y - 40, '#ffd75e', 12, 130);
      hubSaveTick = 5;
    }
  }

  function hubCheckFred() {
    if (!hubFredRevealed()) return;
    if (Math.hypot(Village.FRED.x - shovel.x, Village.FRED.y - shovel.y) > 240) return;
    if (!hubSave.metFred) {
      hubSave.metFred = true;
      hubEvent(Quests.EVENTS.npcMet('uncle_fred'));
      hubShowBanner('you met Uncle Fred', 'retired snowmobile racer · emporium owner · owes everyone money', 4);
      hubSaveTick = 5;
    }
  }

  function hubFinishBuildings(nowMs) {
    const done = Hub.finishRestores(hubSave, nowMs);
    for (const id of done) {
      const b = Village.BUILDINGS.find((x) => x.id === id);
      if (!b) continue;
      hubEvent(Quests.EVENTS.buildingRestored(id));
      hubShowBanner('restored — ' + b.name, b.perk.name + ': ' + b.perk.desc, 5);
      snowAudio.play('fanfare', { volume: 0.75 });
      hubBurst(b.x, b.y, '#ffd75e', 30, 200);
      addFloater(b.x, b.y - 70, b.name + ' restored!', '#ffe17a');
      // workers head home happy: leave a little sparkle trail near the new building
      for (let i = 0; i < 14; i++) {
        hubParticles.push({ x: b.x + rnd(-b.w / 2, b.w / 2), y: b.y + rnd(-b.h / 2, b.h / 2), vx: rnd(-20, 20), vy: rnd(-70, -20), life: 1.6, max: 1.6, size: rnd(2, 4), color: '#ffe9a8', kind: 'spark' });
      }
      hubPerksCache = Hub.hubPerks(hubSave, nowMs);
      saveHub(); updateHubTop(); hubHudTick = 0;
      if (fredOpen) renderFred();
    }
  }

  function hubBurst(x, y, color, n, speed) {
    for (let i = 0; i < n && hubParticles.length < 260; i++) {
      const a = rnd(0, TAU), sp = rnd(speed * 0.3, speed);
      hubParticles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rnd(10, 50),
        life: rnd(0.45, 1.0), max: 1.0, size: rnd(2.2, 4.4),
        color: i % 3 === 0 ? '#ffffff' : color, kind: 'confetti',
      });
    }
  }

  function hubCrateSpotFree(x, y) {
    if (Village.BUILDINGS.some((b) => Math.abs(x - b.x) < b.w / 2 + 34 && Math.abs(y - b.y) < b.h / 2 + 34)) return false;
    if (Village.MONUMENTS.some((m) => Math.hypot(x - m.x, y - m.y) < m.r + 20)) return false;
    if (Math.hypot(x - Village.FRED.x, y - Village.FRED.y) < 150) return false;
    return true;
  }

  function spawnHubCrate() {
    let x = shovel.x + 260, y = shovel.y;
    for (let tries = 0; tries < 40; tries++) {
      const a = rnd(0, TAU), d = rnd(240, 700);
      const tx = clamp(shovel.x + Math.cos(a) * d, 80, Village.HUB_W - 80);
      const ty = clamp(shovel.y + Math.sin(a) * d, 100, Village.HUB_H - 80);
      if (!hubCrateSpotFree(tx, ty)) continue;
      x = tx; y = ty;
      if (Math.hypot(x - shovel.x, y - shovel.y) > 220) break;
    }
    crate = { x, y, opening: -1, expiresAt: time + 95 };
    showToast('a crate is buried nearby — dig around to find it!', 6);
    snowAudio.play('bell', { volume: 0.32 });
  }

  function hubScheduleCrate(delay) {
    if (!hubSave) return;
    nextCrateAt = time + delay;
    hubSave.crateReadyAt = Date.now() + Math.round(delay * 1000);
    saveHub();
  }

  function openHubCrate() {
    if (!crate || crate.opening >= 0) return;
    crate.opening = 0;
    snowAudio.play('crate');
    for (let i = 0; i < 18 && puffs.length < 420; i++) {
      const life = rnd(0.35, 0.8);
      puffs.push({ x: crate.x + rnd(-26, 26), y: crate.y - rnd(6, 42), vx: rnd(-90, 90), vy: -rnd(40, 170), r: rnd(1.6, 4), life, max: life });
    }
    hubSave.cratesOpened = (Number(hubSave.cratesOpened) || 0) + 1;
    const roll = Cosmetics.rollCrate();
    const item = Cosmetics.itemByRef(roll.kind, roll.id);
    if (item) {
      const isNew = grantItem(roll.kind, roll.id);
      let refund = 0;
      if (isNew) {
        const rar = Cosmetics.RARITIES[item.rarity] || Cosmetics.RARITIES.common;
        addFloater(crate.x, crate.y - 60, item.name + '!', rar.color || '#ffd75e');
        showToast('crate opened! new ' + kindLabel(roll.kind) + ': ' + item.name, 6);
        snowAudio.play('fanfare', { volume: 0.7 });
      } else {
        refund = hubFrostGain(Cosmetics.duplicateFrost(item.rarity));
        addFrost(refund);
        addFloater(crate.x, crate.y - 60, '+' + refund + ' ✦', '#c08bff');
        showToast('crate opened! duplicate → +' + refund + ' Frost ✦', 6);
        snowAudio.play('coin', { volume: 0.8 });
      }
      renderSkins();
      showCrateSpin({ kind: roll.kind, id: roll.id, rarity: item.rarity, name: item.name, desc: item.desc || '', isNew, frost: refund });
    }
    hubEvent(Quests.EVENTS.crateOpened());
    saveHub();
  }

  // ── Caretaker's Ledger (quests, dailies, weeklies, hidden, milestones, Snow Pass) ──

  const LEDGER_TABS = [['story', 'story'], ['daily', 'dailies'], ['weekly', 'weeklies'], ['hidden', 'hidden'], ['milestones', 'milestones'], ['pass', 'snow pass'], ['today', 'today board']];

  function openLedger() {
    if (!hub_running || !hubSave) return;
    ledgerOpen = true;
    hubEls.ledgerEl.hidden = false;
    pointerDown = false; activePointer = null; keys.clear();
    snowAudio.play('whoosh', { volume: 0.45, throttleMs: 120 });
    renderLedger();
  }
  function closeLedger() {
    ledgerOpen = false;
    if (hubEls.ledgerEl) hubEls.ledgerEl.hidden = true;
  }

  function ledgerCard(cls, title, body, meta, progressPct) {
    return '<div class="ledger-card ' + cls + '"><h4>' + title + '</h4>' + (body ? '<p>' + body + '</p>' : '') +
      (progressPct != null ? '<div class="ledger-progress"><i style="width:' + progressPct + '%"></i></div>' : '') +
      (meta ? '<div class="meta">' + meta + '</div>' : '') + '</div>';
  }

  function renderLedger() {
    if (!ledgerOpen || !hubQuests) return;
    if (!LEDGER_TABS.some(([id]) => id === hubUi.ledgerTab)) hubUi.ledgerTab = 'story';
    hubEls.ledgerFrost.textContent = fmtNum(frost);
    hubEls.ledgerEuros.textContent = fmtNum(hubSave ? hubSave.euros : 0);
    let tabs = '';
    for (const [id, label] of LEDGER_TABS) {
      tabs += '<button class="dur-chip' + (hubUi.ledgerTab === id ? ' leading' : '') + '" type="button" data-ltab="' + id + '">' + label + '</button>';
    }
    hubEls.ledgerTabs.innerHTML = tabs;

    const stats = hubQuests.stats;
    let html = '';
    if (hubUi.ledgerTab === 'story') {
      const doneCount = Quests.storyProgress(hubQuests);
      html += '<div class="ledger-hint" style="margin:0 0 8px">main story — ' + doneCount + '/36 done · one main quest is active at a time</div>';
      for (const ch of Quests.CHAPTERS) {
        const unlocked = Quests.chapterUnlocked(hubQuests, ch.number);
        html += '<div class="ledger-card' + (unlocked ? '' : ' done') + '"><h4>Chapter ' + ch.number + ' — ' + escHtml(ch.title) + '</h4><p>' + escHtml(ch.blurb) + '</p>';
        if (!unlocked) { html += '<div class="meta"><span>locked — finish the previous chapter</span></div></div>'; continue; }
        for (const q of Quests.STORY_QUESTS.filter((x) => x.chapter === ch.number)) {
          if (hubQuests.storyDone.includes(q.id)) {
            html += '<div style="font-size:14px;color:rgba(143,227,255,.85);margin-top:3px">✓ ' + escHtml(q.title) + '</div>';
          } else if (hubQuests.storyActive === q.id) {
            const gp = goalProgress(q.goal, stats);
            const pct = Math.min(100, Math.round((gp.cur / Math.max(1, gp.target)) * 100));
            html += ledgerCard('active', escHtml(q.title) + ' <span style="font-weight:400;color:rgba(255,255,255,.5)">· ' + escHtml(q.giver || '') + '</span>',
              escHtml(q.text), '<span>' + escHtml(q.goal.label) + ' · ' + gp.cur + '/' + gp.target + '</span><span>' + escHtml(rewardSummary(q.rewards)) + '</span>', pct);
          } else {
            html += '<div style="font-size:14px;color:rgba(232,236,255,.42);margin-top:3px">· ' + escHtml(q.title) + '</div>';
          }
        }
        html += '</div>';
      }
    } else if (hubUi.ledgerTab === 'daily' || hubUi.ledgerTab === 'weekly') {
      const scope = hubUi.ledgerTab;
      const cycle = scope === 'daily' ? hubQuests.daily : hubQuests.weekly;
      html += '<div class="ledger-hint" style="margin:0 0 8px">' + (scope === 'daily' ? 'daily quests · reset every day (' + escHtml(cycle.key) + ')' : 'weekly quests · reset every week (' + escHtml(cycle.key) + ')') + ' — progress counts automatically, rewards paid on completion</div>';
      for (const entry of cycle.entries) {
        const tpl = QUEST_TEMPLATES[entry.id];
        if (!tpl) continue;
        const target = tpl.goal.target || tpl.goal.value || 1;
        const pct = entry.done ? 100 : Math.min(100, Math.round((entry.progress / Math.max(1, target)) * 100));
        html += ledgerCard(entry.done ? 'done' : '', escHtml(tpl.title) + (entry.done ? ' ✓' : ''), escHtml(tpl.text),
          '<span>' + escHtml(tpl.goal.label) + ' · ' + (entry.done ? target : entry.progress) + '/' + target + '</span><span>' + escHtml(rewardSummary(tpl.rewards)) + '</span>', pct);
      }
    } else if (hubUi.ledgerTab === 'hidden') {
      const found = hubQuests.hiddenFound || [];
      const monumentsSeen = MAP_STATS.has('monuments') ? Object.keys(stats.monuments || {}).length : 0;
      html += '<div class="ledger-hint" style="margin:0 0 8px">' + found.length + '/' + Quests.HIDDEN_QUESTS.length + ' hidden quests found — notes ' + Math.min(Number(stats.notesFound) || 0, 48) + '/48 · odd coins ' + Math.min(Number(stats.coinsFound) || 0, 24) + '/24 · monuments ' + monumentsSeen + '/' + Village.MONUMENTS.length + ' · people ' + Object.keys(stats.npcs || {}).length + ' · dig notes &amp; coins, visit monuments, meet villagers, roam biomes</div>';
      for (const hq of Quests.HIDDEN_QUESTS) {
        if (!found.includes(hq.id)) continue;
        const done = hubQuests.hiddenDone.includes(hq.id);
        const gp = goalProgress(hq.goal, stats);
        const pct = done ? 100 : Math.min(100, Math.round((gp.cur / Math.max(1, gp.target)) * 100));
        html += ledgerCard(done ? 'done' : '', escHtml(hq.title) + (done ? ' ✓' : ''), '<b style="color:rgba(255,255,255,.6)">clue:</b> ' + escHtml(hq.hint || '') + ' — ' + escHtml(hq.goal.label),
          '<span>' + gp.cur + '/' + gp.target + '</span><span>' + escHtml(rewardSummary(hq.rewards)) + '</span>', pct);
      }
      const left = Quests.HIDDEN_QUESTS.length - found.length;
      if (left > 0) html += '<div class="ledger-hint">' + left + ' secrets still buried out there…</div>';
    } else if (hubUi.ledgerTab === 'milestones') {
      let ready = 0;
      let list = '';
      for (const m of Quests.MILESTONES) {
        const claimed = hubQuests.claimedMilestones.includes(m.id);
        const cur = statNum(stats, m.stat);
        const done = cur >= m.target;
        if (done && !claimed) ready++;
        const pct = claimed ? 100 : Math.min(100, Math.round((cur / Math.max(1, m.target)) * 100));
        list += ledgerCard(claimed ? 'done' : done ? 'active' : '', escHtml(m.title) + (claimed ? ' ✓' : ''), escHtml(m.desc),
          '<span>' + Math.min(cur, m.target) + '/' + m.target + '</span><span>' + escHtml(rewardSummary(m.reward)) + '</span>', pct);
      }
      html += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">' +
        '<span class="ledger-hint" style="margin:0">lifetime milestones · ' + hubQuests.claimedMilestones.length + '/' + Quests.MILESTONES.length + ' claimed</span>' +
        '<button class="shop-btn buy" type="button" data-claim="milestones"' + (ready ? '' : ' disabled') + '>' + (ready ? 'claim ' + ready + ' reward' + (ready === 1 ? '' : 's') : 'nothing ready') + '</button></div>' + list;
    } else if (hubUi.ledgerTab === 'pass') {
      const xp = Number(hubQuests.passXp) || 0;
      const tier = Quests.passTierFor(xp);
      const next = Quests.SNOW_PASS.find((t) => t.tier === tier + 1);
      const curXp = tier > 0 ? Quests.SNOW_PASS[tier - 1].xp : 0;
      const span = next ? Math.max(1, next.xp - curXp) : 1;
      const pct = next ? Math.min(100, Math.round(((xp - curXp) / span) * 100)) : 100;
      let claimable = 0;
      const readyNames = [];
      for (const t of Quests.SNOW_PASS) if (t.xp <= xp && !hubQuests.passClaimed.includes(t.tier)) { claimable++; readyNames.push('tier ' + t.tier + ' · ' + t.reward.name); }
      const summary = claimable
        ? 'ready to claim (' + claimable + '): ' + escHtml(readyNames.slice(0, 6).join(' · ')) + (readyNames.length > 6 ? ' · +' + (readyNames.length - 6) + ' more' : '')
        : next ? 'nothing to claim yet — keep earning XP' : 'every tier claimed';
      html += ledgerCard('active', 'Snow Pass · tier ' + tier + '/80',
        (next ? fmtNum(xp) + ' XP · ' + fmtNum(Math.max(0, next.xp - xp)) + ' XP to tier ' + next.tier + ' (' + escHtml(next.reward.name) + ')' : fmtNum(xp) + ' XP · every tier unlocked') +
        '<br><span class="ledger-hint" style="margin:0">' + summary + '</span>',
        '<span>claimed ' + hubQuests.passClaimed.length + '/80</span><span>every tier pays a reward</span>', pct);
      const passFilter = hubUi.passFilter === 'all' ? 'all' : 'next';
      html += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">' +
        '<div class="dur-chips"><button class="dur-chip' + (passFilter === 'next' ? ' leading' : '') + '" type="button" data-passfilter="next">ready &amp; upcoming</button>' +
        '<button class="dur-chip' + (passFilter === 'all' ? ' leading' : '') + '" type="button" data-passfilter="all">all 80 tiers</button></div>' +
        '<button class="shop-btn buy" type="button" data-claim="pass"' + (claimable ? '' : ' disabled') + '>' + (claimable ? 'claim ' + claimable + ' tier' + (claimable === 1 ? '' : 's') : 'no tiers to claim') + '</button></div>';
      let grid = '';
      let hiddenCount = 0;
      for (const t of Quests.SNOW_PASS) {
        const claimed = hubQuests.passClaimed.includes(t.tier);
        const open = t.xp <= xp;
        const show = passFilter === 'all' || (open && !claimed) || (!open && t.tier <= tier + 3);
        if (!show) { hiddenCount++; continue; }
        const cls = claimed ? 'done' : open ? 'active' : '';
        grid += ledgerCard(cls, 'Tier ' + t.tier + ' · ' + escHtml(t.reward.name),
          claimed ? 'claimed ✓' : open ? 'ready to claim' : escHtml(fmtNum(t.xp) + ' XP'),
          '', null);
      }
      html += '<div class="ledger-grid">' + grid + '</div>';
      if (hiddenCount > 0) html += '<div class="ledger-hint" style="margin:8px 0 0">' + hiddenCount + ' claimed or far-off tiers hidden — switch to “all 80 tiers” to see everything</div>';
    } else if (hubUi.ledgerTab === 'today') {
      const day = Hub.dailyBoard(hubSave, new Date());
      const board = Hub.dailyLeaderboard(hubSave, myName, new Date());
      html += ledgerCard('active', 'Today in the village · ' + escHtml(board.key),
        'euros dug today: €' + fmtNum(day.euros) + ' · flags: ' + fmtNum(day.flags) + ' · quests closed: ' + fmtNum(day.quests),
        '<span>you are #' + board.rank + ' of ' + board.rows.length + '</span><span>soft daily board — resets at midnight, no rewards</span>', null);
      html += '<div class="ledger-hint" style="margin:0 0 8px">a friendly daily leaderboard for euros, flags and quests dug today — the regulars are mostly here for the gossip</div>';
      let boardCards = '';
      board.rows.forEach((row, i) => {
        boardCards += ledgerCard(row.you ? 'active' : '', '#' + (i + 1) + ' · ' + escHtml(row.name) + (row.you ? ' (you)' : ''),
          '€' + fmtNum(row.euros) + ' dug · ' + fmtNum(row.flags) + ' flags · ' + fmtNum(row.quests) + ' quests',
          '<span>' + fmtNum(row.score) + ' pts</span>', null);
      });
      html += '<div class="ledger-grid">' + boardCards + '</div>';
    }
    hubEls.ledgerContent.innerHTML = html;
  }

  function claimHubMilestones() {
    const res = Quests.claimMilestones(hubQuests);
    hubQuests = res.state;
    if (!res.claimed.length) { showToast('nothing ready to claim yet', 2.5); return; }
    const names = [];
    for (const c of res.claimed) {
      const m = Quests.MILESTONES.find((x) => x.id === c.id);
      names.push(m ? m.title : c.id);
      grantReward(c.reward, true);
    }
    hubEvent(q_noopEvent());
    syncPass(); saveQuests(); updateHubTop();
    snowAudio.play('fanfare', { volume: 0.65 });
    hubShowBanner('milestones claimed', names.join(' · '), 4.5);
    renderLedger();
  }

  // Snow Pass tiers use their own reward shape: {kind, id?, name, amount?}.
  function grantPassReward(rw, quiet) {
    if (!rw || typeof rw !== 'object') return;
    const kind = rw.kind;
    if (kind === 'frost') {
      const n = Number(rw.amount) || 0;
      addFrost(n);
      if (!quiet) addFloater(shovel.x, shovel.y - 70, '+' + n + ' ✦', '#c08bff');
    } else if (kind === 'euros') {
      hubAddEuros(Number(rw.amount) || 0, 'reward');
    } else if (kind === 'xp') {
      hubQuests = Quests.addPassXp(hubQuests, Number(rw.amount) || 0);
    } else if (kind === 'techTier') {
      // ◆ budget only exists in Standard rounds; in Free Play it banks as euros at 5 € / ◆
      hubAddEuros(Math.round((Number(rw.amount) || 100) * 5), 'reward');
    } else if (kind === 'boostColor') {
      if (rw.id && Cosmetics.BOOST_COLORS.some((b) => b.id === rw.id) && !ownedBoost.has(rw.id)) {
        ownedBoost.add(rw.id);
        saveBoost();
      }
    } else if (kind === 'title') {
      if (rw.id && Cosmetics.itemByRef('title', rw.id)) {
        if (grantItem('title', rw.id)) {
          if (!quiet) showToast('title earned: ' + rw.name + ' — equip it in the wardrobe', 4);
        } else {
          const bonus = Cosmetics.duplicateFrost('rare');
          addFrost(bonus);
          if (!quiet) showToast('title already owned: ' + rw.name + ' → +' + bonus + ' ✦', 3.5);
        }
      }
    } else if (kind === 'cosmetic') {
      grantCosmeticRef(rw.id, quiet);
    } else if (kind === 'unlock') {
      hubApplyUnlock(rw.id);
    }
  }

  function claimHubPass() {
    const res = Quests.claimPass(hubQuests);
    hubQuests = res.state;
    if (!res.claimed.length) { showToast('no Snow Pass tiers ready to claim', 2.5); return; }
    for (const c of res.claimed) grantPassReward(c.reward, true);
    hubEvent(q_noopEvent());
    syncPass(); saveQuests(); updateHubTop();
    snowAudio.play('fanfare', { volume: 0.7 });
    hubShowBanner('Snow Pass rewards claimed', res.claimed.length + ' tier' + (res.claimed.length === 1 ? '' : 's') + ' — check your wardrobe & boost colours', 4.5);
    renderLedger();
  }

  // A harmless event that lets the quest engine re-evaluate without changing stats.
  function q_noopEvent() { return { type: 'biome', biome: hubLastBiome ? (HUB_QUEST_BIOME[hubLastBiome] || hubLastBiome) : 'village' }; }

  // ── Village map & minimap ──────────────────────────────────────────────────

  function openHubMap() {
    if (!hub_running || !hubSave) return;
    hubMapOpen = true;
    hubEls.mapEl.hidden = false;
    pointerDown = false; activePointer = null; keys.clear();
    snowAudio.play('whoosh', { volume: 0.4, throttleMs: 100 });
    renderHubMap();
  }
  function closeHubMap() {
    hubMapOpen = false;
    if (hubEls.mapEl) hubEls.mapEl.hidden = true;
  }
  function renderHubMap() {
    if (!hubMapOpen || !hubSave) return;
    drawHubMapInto(hubEls.mapCanvas, true, false);
    const biome = Village.BIOMES.find((b) => b.id === hubLastBiome);
    hubEls.mapCoord.textContent = Math.round(shovel.x) + ', ' + Math.round(shovel.y) + ' · ' + (biome ? biome.name : 'Village');
    let seen = 0;
    for (let i = 0; i < hubFog.length; i++) if (hubFog[i]) seen++;
    const pct = Math.round((seen / Math.max(1, hubFog.length)) * 100);
    const rest = Hub.hubPerks(hubSave, Date.now()).restored;
    const monSeen = Object.keys(hubSave.monumentsSeen || {}).length;
    hubEls.mapNote.textContent = 'explored ' + pct + '% · monuments ' + monSeen + '/' + Village.MONUMENTS.length +
      ' · buildings restored ' + rest + '/' + Village.BUILDINGS.length +
      ' · blue dashed = ski trails (skis ×' + Village.SKIS.trailSpeedMult + ' on them) · gold = restored, grey = waiting · blue ring = you · bright dots = other shovelers';
  }

  // Shared renderer for the full map and corner minimap.
  function drawHubMapInto(canvas, full, mini) {
    if (!canvas || !hubFog || !hubSave) return;
    const g = canvas.getContext('2d');
    const cw = canvas.width, ch = canvas.height;
    const sx = cw / Village.HUB_W, sy = ch / Village.HUB_H;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cw, ch);
    g.fillStyle = '#5f7ccf';
    g.fillRect(0, 0, cw, ch);
    // biome patches
    for (const b of Village.BIOMES) {
      const rx = b.rx * sx, ry = b.ry * sy;
      g.save();
      g.translate(b.cx * sx, b.cy * sy);
      g.scale(1, ry / Math.max(1, rx));
      g.globalAlpha = 0.5;
      g.fillStyle = b.palette.ground;
      g.beginPath();
      g.arc(0, 0, rx, 0, TAU);
      g.fill();
      g.restore();
    }
    // ski trails
    if (!mini) {
      g.strokeStyle = 'rgba(120, 210, 255, 0.65)';
      g.lineWidth = Math.max(1, cw / 520);
      g.setLineDash([cw / 130, cw / 170]);
      for (const tr of Village.SKI_TRAILS) {
        g.beginPath();
        tr.points.forEach(([x, y], i) => { if (i) g.lineTo(x * sx, y * sy); else g.moveTo(x * sx, y * sy); });
        g.stroke();
      }
      g.setLineDash([]);
    }
    // buildings
    const now = Date.now();
    for (const b of Village.BUILDINGS) {
      const st = hubSave.buildings[b.id];
      const done = st && now >= st.doneAt;
      const building = st && now < st.doneAt;
      const r = mini ? 5 : 13;
      g.fillStyle = done ? '#ffd75e' : building ? '#ff9a4a' : 'rgba(170, 184, 210, 0.65)';
      g.beginPath();
      g.arc(b.x * sx, b.y * sy, r, 0, TAU);
      g.fill();
      if (!mini && !done && !building) {
        g.strokeStyle = 'rgba(8, 12, 28, 0.9)';
        g.lineWidth = 1.6;
        g.stroke();
      }
    }
    // monuments seen
    for (const m of Village.MONUMENTS) {
      if (!hubSave.monumentsSeen || !hubSave.monumentsSeen[m.id]) continue;
      g.fillStyle = '#ffe9a8';
      g.beginPath();
      g.arc(m.x * sx, m.y * sy, mini ? 4 : 10, 0, TAU);
      g.fill();
      if (!mini) {
        g.strokeStyle = 'rgba(255, 233, 168, 0.5)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(m.x * sx, m.y * sy, 17, 0, TAU);
        g.stroke();
      }
    }
    // fog of war
    const fw = cw / Hub.FOG_COLS, fh = ch / Hub.FOG_ROWS;
    g.fillStyle = '#182a6b';
    for (let gy = 0; gy < Hub.FOG_ROWS; gy++) {
      const row = gy * Hub.FOG_COLS;
      for (let gx = 0; gx < Hub.FOG_COLS; gx++) {
        if (!hubFog[row + gx]) g.fillRect(gx * fw, gy * fh, fw + 0.8, fh + 0.8);
      }
    }
    // Uncle Fred: pinned once the story reveals him (and met when you reach his cabin)
    if (hubFredRevealed()) {
      g.fillStyle = '#ff9a6a';
      g.beginPath();
      g.arc(Village.FRED.x * sx, Village.FRED.y * sy, mini ? 5 : 13, 0, TAU);
      g.fill();
      if (!mini) {
        g.fillStyle = '#1c2440';
        g.font = '700 18px Andika, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('F', Village.FRED.x * sx, Village.FRED.y * sy + 0.5);
      }
    }
    // other players in the shared village room
    for (const rp of hubRemotes.values()) {
      g.fillStyle = rp.color || '#ffd75e';
      g.beginPath();
      g.arc(rp.x * sx, rp.y * sy, mini ? 5 : 11, 0, TAU);
      g.fill();
      if (!mini) {
        g.strokeStyle = 'rgba(8, 12, 28, 0.75)';
        g.lineWidth = 1.2;
        g.stroke();
      }
    }
    // player
    const px = shovel.x * sx, py = shovel.y * sy;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(px, py, mini ? 7 : 14, 0, TAU);
    g.fill();
    g.strokeStyle = '#36c5ff';
    g.lineWidth = mini ? 3 : 6;
    g.stroke();
    // biome names on the full map
    if (full) {
      g.font = '700 22px Andika, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const b of Village.BIOMES) {
        if (!Hub.fogAt(hubFog, b.cx, b.cy)) continue;
        g.fillStyle = 'rgba(16, 24, 48, 0.72)';
        const tw = g.measureText(b.name).width;
        const tx = b.cx * sx, ty = b.cy * sy - b.ry * sy * 0.15;
        g.fillRect(tx - tw / 2 - 9, ty - 15, tw + 18, 30);
        g.fillStyle = 'rgba(240, 246, 255, 0.9)';
        g.fillText(b.name, tx, ty);
      }
    }
  }

  // ── Uncle Fred's emporium ──────────────────────────────────────────────────

  function openFred() {
    if (!hub_running || !hubSave) return;
    fredOpen = true;
    hubEls.fredEl.hidden = false;
    pointerDown = false; activePointer = null; keys.clear();
    snowAudio.play('bell', { volume: 0.45, throttleMs: 150 });
    renderFred();
  }
  function closeFred() {
    fredOpen = false;
    if (hubEls.fredEl) hubEls.fredEl.hidden = true;
  }

  function fredCard(title, desc, foot, btn) {
    return '<div class="fred-item"><h4>' + escHtml(title) + '</h4><p>' + escHtml(desc) + '</p><div class="fred-foot"><span class="price">' + foot + '</span>' + btn + '</div></div>';
  }

  function fredQuipText() {
    const lines = Village.FRED.lines || [];
    if (!lines.length) return Village.FRED.desc;
    const idx = Math.floor(time / 5) % lines.length;
    return '"' + lines[idx] + '"';
  }

  function fredTravelLabel(info) {
    const mult = '×' + (Number(info.mult) || 1).toFixed(2);
    if (info.mode === 'snowmobile') return 'old snowmobile ' + mult;
    if (info.mode === 'sled') {
      const sled = Village.VEHICLES.sleds.find((s) => s.id === info.vehicle || s.id === hubSave.sledId);
      return (sled ? sled.name : 'sled') + ' ' + mult;
    }
    if (info.mode === 'skis') return 'skis ' + mult;
    return 'boots ' + mult;
  }

  function fredTravelNote(now) {
    const info = Hub.travelInfo(hubSave, shovel.x, shovel.y, now);
    return 'euros € only · Forge restored = −' + Math.round(((Hub.hubPerks(hubSave, now).discount) || 0) * 100) + '% on everything here · current travel: ' +
      fredTravelLabel(info) + (info.onTrail ? ' · on trail' : '') + ' · pick a mount above';
  }

  let fredLastQuip = '', fredLastNote = '';
  function refreshFredLive(now) {
    if (!fredOpen || !hubSave || !hubEls.fredLine) return;
    const q = fredQuipText(), n = fredTravelNote(now);
    if (q !== fredLastQuip) { fredLastQuip = q; hubEls.fredLine.textContent = q; }
    if (hubEls.fredNote && n !== fredLastNote) { fredLastNote = n; hubEls.fredNote.textContent = n; }
  }

  function mountButton(label, arg, active, disabled) {
    return '<button type="button" data-fred="mount" data-arg="' + escHtml(arg) + '"' + (disabled ? ' disabled' : '') + '>' +
      (active ? 'current' : escHtml(label)) + '</button>';
  }

  function renderFred() {
    if (!fredOpen || !hubSave) return;
    const now = Date.now();
    const perks = Hub.hubPerks(hubSave, now);
    const euros = Number(hubSave.euros) || 0;
    const travel = Hub.travelInfo(hubSave, shovel.x, shovel.y, now);
    const smActive = !!(hubSave.snowmobile && hubSave.snowmobileEquipped !== false);
    const sledsOwned = Array.isArray(hubSave.sledsOwned) ? hubSave.sledsOwned : [];
    hubEls.fredEuros.textContent = fmtNum(euros);
    fredLastQuip = fredQuipText();
    fredLastNote = fredTravelNote(now);
    hubEls.fredLine.textContent = fredLastQuip;
    hubEls.fredNote.textContent = fredLastNote;
    const html = [];

    // current mount selector — boots/skis, owned sleds, or the snowmobile
    let mountBtns = mountButton(hubSave.travelTier > 0 ? 'boots & skis' : 'boots', 'boots', travel.mode === 'boots' || travel.mode === 'skis', travel.mode === 'boots' || travel.mode === 'skis');
    for (const sled of Village.VEHICLES.sleds) {
      if (!sledsOwned.includes(sled.id)) continue;
      const active = travel.mode === 'sled' && hubSave.sledId === sled.id;
      mountBtns += mountButton(sled.name, sled.id, active, active);
    }
    if (hubSave.snowmobile) mountBtns += mountButton('snowmobile', 'snowmobile', travel.mode === 'snowmobile', travel.mode === 'snowmobile');
    html.push('<div class="fred-item" style="grid-column:1/-1"><h4>Current mount — ' + escHtml(fredTravelLabel(travel)) + (travel.onTrail ? ' · on trail' : '') + '</h4>' +
      '<p>Switch for free between anything you own. Boots also wear skis automatically on blue ski trails once skis are unlocked.</p>' +
      '<div class="fred-foot"><span class="price">' + (smActive ? 'snowmobile equipped' : hubSave.sledId ? 'sled equipped' : 'on foot' + (hubSave.skis ? ' · skis ready' : '')) + '</span>' +
      '<span style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">' + mountBtns + '</span></div></div>');

    // travel tiers
    const next = Hub.nextTravelTier(hubSave);
    if (!next) {
      html.push(fredCard('Travel — maxed out', 'Chemin du Roy: nothing on foot is faster.', '✓ owned', '<button type="button" disabled>maxed</button>'));
    } else {
      let foot = '', can = false, extra = '';
      if (next.cost != null) {
        const cost = Hub.applyDiscount(next.cost, perks);
        foot = '€' + fmtNum(cost);
        can = euros >= cost;
        if (perks.discount) extra = ' Forge discount applied (was €' + fmtNum(next.cost) + ').';
      } else if (next.unlock && next.unlock.type === 'quest') {
        const done = hubHasQuest(next.unlock.id);
        const qd = Quests.STORY_QUESTS.find((q) => q.id === next.unlock.id);
        foot = done ? 'free' : 'locked';
        can = done;
        if (!done) extra = ' Needs story quest: ' + (qd ? qd.title : next.unlock.id) + '.';
      } else if (next.unlock && next.unlock.type === 'xp') {
        const lvl = Number(next.unlock.level) || 15;
        can = passTier >= lvl;
        foot = can ? 'free' : 'tier ' + lvl;
        if (!can) extra = ' Needs Snow Pass tier ' + lvl + ' (you are tier ' + passTier + ').';
      }
      html.push(fredCard('Travel tier ' + next.tier + ' — ' + next.name + ' ×' + next.mult,
        next.desc + extra, foot,
        '<button type="button" data-fred="travel"' + (can ? '' : ' disabled') + '>' + (next.cost != null ? 'buy' : 'claim') + '</button>'));
    }

    // skis — granted by the chapter-2 questline (s2_3), claimable if s2_4 finished first
    if (hubSkisUnlocked()) {
      if (!hubSave.skis) hubSave.skis = true;
      html.push(fredCard(Village.SKIS.name + ' — ×' + Village.SKIS.trailSpeedMult + ' on blue trails', Village.SKIS.desc, '✓ owned', '<button type="button" disabled>owned</button>'));
    } else {
      const qd = Quests.STORY_QUESTS.find((q) => q.id === 's2_3');
      html.push(fredCard(Village.SKIS.name + ' — ×' + Village.SKIS.trailSpeedMult + ' on ski trails',
        Village.SKIS.desc + ' Free with story quest: ' + (qd ? qd.title : 's2_3') + ' (Chapter 2).',
        'quest locked', '<button type="button" data-fred="claimSkis" disabled>quest locked</button>'));
    }

    // sleds — owned sleds can be equipped; buying is disabled while the snowmobile is equipped
    for (const sled of Village.VEHICLES.sleds) {
      const owned = sledsOwned.includes(sled.id);
      const riding = owned && hubSave.sledId === sled.id && !smActive;
      const cost = Hub.applyDiscount(sled.price, perks);
      let foot = '✓ owned', btn;
      if (riding) {
        foot = '✓ riding it'; btn = '<button type="button" disabled>riding</button>';
      } else if (owned) {
        btn = '<button type="button" data-fred="sled" data-arg="' + sled.id + '">equip</button>';
      } else if (smActive) {
        foot = '€' + fmtNum(cost) + ' · snowmobile active';
        btn = '<button type="button" disabled>put snowmobile away</button>';
      } else {
        const can = euros >= cost;
        foot = '€' + fmtNum(cost);
        btn = '<button type="button" data-fred="sled" data-arg="' + sled.id + '"' + (can ? '' : ' disabled') + '>buy</button>';
      }
      html.push(fredCard(sled.name + ' — ×' + sled.speedMult + ' anywhere', sled.desc + (owned ? ' Owned — equip it any time from the mount selector.' : ''), foot, btn));
    }

    // snowmobile
    const smQuestDone = hubSnowmobileUnlocked();
    if (!hubSave.snowmobile) {
      const smQd = Quests.STORY_QUESTS.find((q) => q.id === Village.VEHICLES.snowmobile.unlockQuest);
      html.push(fredCard(Village.VEHICLES.snowmobile.name + ' — ×2.4 anywhere', Village.VEHICLES.snowmobile.desc + (smQuestDone ? ' Fred owes you a favour — take the keys.' : ' Meet Fred once the story points him out: ' + (smQd ? smQd.title : 's3_4') + ' (Chapter 3).'),
        smQuestDone ? 'free' : 'quest locked', '<button type="button" data-fred="claimSm"' + (smQuestDone ? '' : ' disabled') + '>' + (smQuestDone ? 'claim keys' : 'locked') + '</button>'));
    } else {
      const up = Hub.snowmobileUpgradeCost(hubSave, now);
      const lvl = clamp(Math.round(Number(hubSave.snowmobileLevel) || 0), 0, 5);
      if (!up) {
        html.push(fredCard(Village.VEHICLES.snowmobile.name + ' — full racing rebuild', 'Stage 5/5: ×' + (2.4 + 0.15 * lvl).toFixed(2) + ' anywhere. It does not go faster than the wind; it negotiates.', '✓ maxed', '<button type="button" disabled>maxed</button>'));
      } else {
        html.push(fredCard(Village.VEHICLES.snowmobile.name + ' — stage ' + up.level + '/5 (×' + (2.4 + 0.15 * up.level).toFixed(2) + ')',
          up.desc + ' Currently stage ' + lvl + '/5 (×' + (2.4 + 0.15 * lvl).toFixed(2) + ').', '€' + fmtNum(up.cost),
          '<button type="button" data-fred="smUp"' + (euros >= up.cost ? '' : ' disabled') + '>tune up</button>'));
      }
    }

    // gadgets (tech nodes bought with euros here or in the workshop)
    for (const id of ['gadget_sweep', 'gadget_sweep_big', 'gadget_uav', 'gadget_plow', 'gadget_lantern']) {
      const node = Tech.nodeById(id);
      if (!node) continue;
      const st = Tech.nodeState(techOwned, id, techCtx());
      const cost = Hub.techEuroCost(node, now, hubSave);
      const can = st === 'available' && euros >= cost;
      let foot = '✓ owned';
      if (st !== 'owned') foot = st === 'locked' ? 'previous tier' : st === 'gated' ? 'pass tier ' + node.gate.tier : '€' + fmtNum(cost);
      const need = st === 'locked' ? ' Needs the previous Gadgets tier first — buy it here or in the workshop.' :
        st === 'gated' ? ' Needs Snow Pass tier ' + node.gate.tier + ' (you are tier ' + passTier + ').' : '';
      html.push(fredCard(node.name, node.desc + need, foot,
        '<button type="button" data-fred="tech" data-arg="' + id + '"' + (can ? '' : ' disabled') + '>' + (st === 'owned' ? 'owned' : 'buy') + '</button>'));
    }

    hubEls.fredList.innerHTML = html.join('');
  }

  function fredAction(action, arg) {
    if (!hub_running || !hubSave) return;
    const now = Date.now();
    if (action === 'tech') { hubTechPurchase(arg); renderFred(); return; }
    let okMsg = null, failMsg = null, snd = 'coin';
    if (action === 'mount') {
      const res = Hub.equipMount(hubSave, arg);
      if (res.ok) {
        const info = Hub.travelInfo(hubSave, shovel.x, shovel.y, now);
        okMsg = ['mount switched — ' + fredTravelLabel(info), '×' + (Number(info.mult) || 1).toFixed(2) + (info.onTrail ? ' · on trail' : '')];
      } else failMsg = res.reason === 'not-owned' ? 'you do not own that mount yet' : 'cannot equip that mount';
    } else if (action === 'travel') {
      const res = Hub.buyTravelTier(hubSave, { passXp, passTier }, now, hubQuests.storyDone);
      if (res.ok) {
        if (res.cost) hubEvent(Quests.EVENTS.eurosSpent(res.cost));
        okMsg = ['travel upgraded — ' + res.tier.name, '×' + res.tier.mult + ' on foot · ' + res.tier.desc];
      } else failMsg = res.reason === 'euros' ? 'need €' + fmtNum((res.cost || 0) - (Number(hubSave.euros) || 0)) + ' more' : res.reason === 'max' ? 'already maxed' : 'that tier is still locked';
    } else if (action === 'sled') {
      const res = Hub.buySled(hubSave, arg, now);
      if (res.ok) {
        hubEvent(Quests.EVENTS.eurosSpent(res.cost));
        hubEvent(Quests.EVENTS.vehicleOwned(arg));
        okMsg = [res.sled.name + ' bought', '×' + res.sled.speedMult + ' anywhere — ' + res.sled.desc]; snd = 'fanfare';
      } else if (res.reason === 'owned') {
        okMsg = [res.sled.name + ' equipped', '×' + res.sled.speedMult + ' anywhere — switched for free'];
      } else if (res.reason === 'snowmobile') {
        failMsg = 'put the snowmobile away (mount selector) before taking a sled';
      } else failMsg = res.reason === 'euros' ? 'not enough euros for that sled' : 'Fred squints at the paperwork';
    } else if (action === 'smUp') {
      const res = Hub.buySnowmobileUpgrade(hubSave, now);
      if (res.ok) {
        hubEvent(Quests.EVENTS.eurosSpent(res.cost));
        okMsg = ['snowmobile tuned — stage ' + res.level, 'now ×' + (2.4 + 0.15 * res.level).toFixed(2) + ' anywhere'];
      } else failMsg = res.reason === 'euros' ? 'not enough euros for that upgrade' : res.reason === 'locked' ? 'you need the snowmobile first' : 'already fully tuned';
    } else if (action === 'claimSm') {
      if (hubSnowmobileUnlocked()) {
        hubSave.snowmobile = true;
        hubSave.snowmobileEquipped = true;
        hubSave.fredRevealed = true;
        hubEvent(Quests.EVENTS.vehicleOwned('old_snowmobile'));
        okMsg = ["Fred's old snowmobile is yours", '×2.4 anywhere · tune it up in five stages below']; snd = 'fanfare';
      } else failMsg = 'finish the Chapter 3 story quest first';
    } else if (action === 'claimSkis') {
      if (hubSkisUnlocked()) {
        hubSave.skis = true;
        hubEvent(Quests.EVENTS.vehicleOwned('skis'));
        okMsg = ['cross-country skis claimed', Village.SKIS.desc];
      } else failMsg = 'finish the chapter 2 ski questline first';
    }
    if (failMsg) { showToast(failMsg, 3); snowAudio.play('bell', { volume: 0.3 }); return; }
    if (okMsg) { hubShowBanner(okMsg[0], okMsg[1], 4); snowAudio.play(snd, { volume: 0.7 }); }
    hubTravelTick = 0;
    hubPerksCache = Hub.hubPerks(hubSave, now);
    saveHub(); updateHubTop(); hubHudTick = 0;
    renderFred();
  }

  // ── Hub simulation loop ────────────────────────────────────────────────────

  function updateHub(dt) {
    if (!hub_running || !hubSave) return;
    const nowMs = Date.now();
    hubClock += dt;
    hubCycle = Hub.cycleAt(hubClock);
    snowAudio.setPhase(hubMusicPhase(hubCycle.id));
    hubSave.playSeconds = (Number(hubSave.playSeconds) || 0) + dt;
    const lock = inputLocked();

    const tcx = clampViewCenter(shovel.x, W, Village.HUB_W);
    const tcy = clampViewCenter(shovel.y, H, Village.HUB_H);
    if (dt > 0) {
      const kc = 1 - Math.exp(-dt * 6.5);
      viewCX += (tcx - viewCX) * kc;
      viewCY += (tcy - viewCY) * kc;
    } else { viewCX = tcx; viewCY = tcy; }
    zoom = 1;
    viewCamX = viewCX - W / 2;
    viewCamY = viewCY - H / 2;

    let steerX = 0, steerY = 0, digHeld = false;
    if (!lock) {
      if (moveMode === 'mouse' && !keys.size) {
        if (pointer.has) {
          const anchorX = clamp(shovel.x - viewCamX, 0, W);
          const anchorY = clamp(shovel.y - viewCamY, 0, H);
          const dx = pointer.x - anchorX, dy = pointer.y - anchorY;
          const mag = Math.hypot(dx, dy);
          if (mag > 34) {
            const sp = Math.min(1, (mag - 20) / 190);
            steerX += (dx / mag) * sp;
            steerY += (dy / mag) * sp;
          }
        }
      } else {
        let kx = 0, ky = 0;
        if (keys.has('left')) kx -= 1;
        if (keys.has('right')) kx += 1;
        if (keys.has('up')) ky -= 1;
        if (keys.has('down')) ky += 1;
        const km = Math.hypot(kx, ky);
        if (km > 0) { steerX += (kx / km) * 1.05; steerY += (ky / km) * 1.05; }
      }
      const sm = Math.hypot(steerX, steerY);
      if (sm > 1) { steerX /= sm; steerY /= sm; }
      digHeld = pointerDown;
    }

    hubTravelTick -= dt;
    if (hubTravelTick <= 0) {
      hubTravelTick = 0.16;
      hubTravel = Hub.travelInfo(hubSave, shovel.x, shovel.y, nowMs);
      hubPerksCache = Hub.hubPerks(hubSave, nowMs);
      hubSpeedMult = hubTravel.mult * fxDerived.speedMult;
      hubTravelMode = hubTravel.mode;
      hubOnTrail = hubTravel.onTrail;
    }

    const prevX = shovel.x, prevY = shovel.y;
    const ks = dt > 0 ? 1 - Math.exp(-dt * SHOVEL_ACCEL) : 1;
    const moveSpeed = HUB_BASE_SPEED * hubSpeedMult;
    shovel.sx += (steerX * moveSpeed - shovel.sx) * ks;
    shovel.sy += (steerY * moveSpeed - shovel.sy) * ks;
    if (dt > 0) {
      shovel.x = clamp(shovel.x + shovel.sx * dt, 36, Village.HUB_W - 36);
      shovel.y = clamp(shovel.y + shovel.sy * dt, 36, Village.HUB_H - 36);
      hubCollide();
    }
    shovel.vx = dt > 0 ? (shovel.x - prevX) / dt : 0;
    const targetAngle = digHeld ? clamp(shovel.vx * 0.0009, -0.3, 0.3) : 0;
    shovel.angle += (targetAngle - shovel.angle) * Math.min(1, dt * 14);
    const speedNow = dt > 0 ? Math.hypot(shovel.x - prevX, shovel.y - prevY) / dt : 0;

    // equipped trail ribbon
    const trailKind = loadout.trail || TRAIL_KINDS[currentSkin] || null;
    if (trailKind && !lock && dt > 0 && speedNow > 25) {
      const last = trail.length ? trail[trail.length - 1] : null;
      if (!last || last.kind !== trailKind) {
        trail.length = 0;
        trail.push(makeTrailNode(shovel.x, shovel.y, trailKind));
      } else {
        const gx = shovel.x - last.x, gy = shovel.y - last.y;
        const dist = Math.hypot(gx, gy);
        if (dist > 140) trail.length = 0;
        else if (dist >= 10) {
          const steps = Math.min(6, Math.floor(dist / 10));
          for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            trail.push(makeTrailNode(last.x + gx * t, last.y + gy * t, trailKind));
          }
        }
      }
    }
    for (let i = trail.length - 1; i >= 0; i--) {
      const node = trail[i];
      node.life -= node.kind === trailKind ? dt : dt * 6;
      if (node.life <= 0) trail.splice(i, 1);
    }
    if (trail.length > 80) trail.splice(0, trail.length - 80);

    // equipped boost colour sparks while moving
    const boostItem = boostColorId ? Cosmetics.BOOST_COLORS.find((b) => b.id === boostColorId) : null;
    if (boostItem && speedNow > 45 && dt > 0) {
      hubBoostAccum += dt;
      if (hubBoostAccum >= 0.035 && hubParticles.length < 240) {
        hubBoostAccum = 0;
        hubParticles.push({
          x: prevX + rnd(-9, 9), y: prevY + rnd(-9, 9),
          vx: -shovel.sx * 0.12 + rnd(-18, 18), vy: -shovel.sy * 0.12 - rnd(4, 26),
          life: 0.45, max: 0.45, size: rnd(1.8, 3.4),
          color: Math.random() < 0.5 ? boostItem.color : boostItem.color2, kind: 'spark',
        });
      }
    }

    // dig: clear a capsule in the hub snow grid (stays clear; more snow never refills)
    if (digHeld && dt > 0) {
      let res = Hub.clearCapsule(hubSnow, prevX, prevY, shovel.x, shovel.y, R);
      if (res.cells === 0) res = Hub.clearCapsule(hubSnow, shovel.x, shovel.y, shovel.x, shovel.y, R);
      if (res.cells > 0) {
        const n = Math.min(10, 1 + ((res.cells * 0.7) | 0));
        for (let i = 0; i < n && puffs.length < 420; i++) {
          const a = rnd(0, TAU), d = R * rnd(0.4, 1.05);
          const life = rnd(0.3, 0.75);
          const sp = rnd(40, 160);
          puffs.push({
            x: shovel.x + Math.cos(a) * d, y: shovel.y + Math.sin(a) * d,
            vx: Math.cos(a) * sp + rnd(-25, 25), vy: Math.sin(a) * sp - rnd(30, 120),
            r: rnd(1.6, 4.2), life, max: life,
          });
        }
      }
    }
    snowAudio.setLoop('dig-loop', !!(digHeld && !lock && hub_running));

    // snow spray puffs
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.life -= dt;
      if (p.life <= 0) { puffs[i] = puffs[puffs.length - 1]; puffs.pop(); continue; }
      p.vy += 340 * dt;
      const drag = Math.pow(0.93, dt * 60);
      p.vx *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // floating texts & bursts
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].life -= dt; floaters[i].y -= 34 * dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }
    for (let i = flagFx.length - 1; i >= 0; i--) {
      flagFx[i].life -= dt;
      if (flagFx[i].life <= 0) flagFx.splice(i, 1);
    }
    for (let i = sweepsFx.length - 1; i >= 0; i--) {
      sweepsFx[i].life -= dt;
      if (sweepsFx[i].life <= 0) sweepsFx.splice(i, 1);
    }
    for (let i = hubParticles.length - 1; i >= 0; i--) {
      const p = hubParticles[i];
      p.life -= dt;
      if (p.life <= 0) { hubParticles.splice(i, 1); continue; }
      if (p.kind === 'confetti') p.vy += 140 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.96, dt * 60);
    }

    if (sweepCooldown > 0) sweepCooldown = Math.max(0, sweepCooldown - dt);
    if (hubPlowCd > 0) hubPlowCd = Math.max(0, hubPlowCd - dt);

    // crates (Free Play only)
    if (crate) {
      if (crate.opening >= 0) {
        crate.opening += dt;
        if (crate.opening >= 0.8) {
          crate = null;
          hubScheduleCrate(rnd(60, 120));
        }
      } else if (time > crate.expiresAt) {
        crate = null;
        hubScheduleCrate(rnd(40, 80));
        showToast('the crate sank back under the snow — another will turn up', 3);
      } else if (dt > 0 && !lock && Hub.snowClearedRatio(hubSnow, crate.x, crate.y - 16, 40 + (Number(fxDerived.crateMagnet) || 0) * 16) >= 0.55) {
        openHubCrate();
      }
    } else if (dt > 0 && !lock && time >= nextCrateAt) {
      spawnHubCrate();
    }

    if (dt > 0 && !lock) hubCollect(nowMs);

    hubSlowTick -= dt;
    if (hubSlowTick <= 0) {
      hubSlowTick = 0.28;
      hubCheckBiome();
      hubCheckMonuments();
      hubCheckFred();
      hubFinishBuildings(nowMs);
      hubCheckHidden(nowMs);
      Hub.revealFog(hubFog, shovel.x, shovel.y, 460);
    }

    hubUpdateRemotes(dt);
    hubStateTick -= dt;
    if (hubStateTick <= 0) {
      hubStateTick = 0.1;
      if (hubNet && hubNet.connected) {
        hubNet.sendState({ x: shovel.x, y: shovel.y, mode: hubTravelMode, vehicle: hubCurrentVehicle(), down: !!pointerDown && !lock });
      }
    }

    hubSaveTick -= dt;
    if (hubSaveTick <= 0) {
      hubSaveTick = 1.6;
      saveHub();
    }

    updateHunt(dt);
    updateHubHud(dt, false);
    if (toastUntil > 0 && time >= toastUntil) { toastUntil = 0; toastEl.classList.remove('show'); }
  }

  function updateHubHud(dt, force) {
    if (!hub_running || !hubSave) return;
    hubHudTick -= dt || 0;
    if (hubHudTick > 0 && !force) return;
    hubHudTick = 0.12;
    hubEls.euros.textContent = fmtNum(hubSave.euros);
    hubEls.frost.textContent = fmtNum(frost);
    const biome = Village.BIOMES.find((b) => b.id === hubLastBiome) || Village.BIOMES[0];
    hubEls.biome.textContent = biome ? biome.name : 'Village Centre';
    const hoursF = (6 + hubCycle.progress * 24) % 24;
    const hh = Math.floor(hoursF), mm = Math.floor((hoursF - hh) * 60);
    hubEls.clock.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    const modeLabel = HUB_FLAVOR[hubTravelMode] || hubTravelMode;
    hubEls.sub.textContent = (modeLabel === 'boots' ? 'On foot' : 'On your ' + modeLabel) + (hubOnTrail ? ', on a fast ski trail' : '') + (hubPlowCd > 0 ? ', plow ready in ' + Math.ceil(hubPlowCd) + 's' : '');
    hubEls.phase.classList.toggle('phase-night', hubCycle.id === 'night');
    updateHubOnlineLabel();
    if (time > hubBannerUntil) { if (bannerQueue.length) putBanner(bannerQueue.shift()); else hubEls.banner.hidden = true; }
    if (fredOpen) refreshFredLive(Date.now());
    const near = hubNearbyInfo();
    hubNearby = near;
    const prompt = hubPromptText(near);
    const hintHtml = prompt || (TOUCH ? (sweepOwned && sweepCooldown <= 0 ? '<b>E</b> Sweep the snow' : '') : MOVE_MODES[moveMode].hint + (sweepOwned ? ', E to sweep' : '') + (plowerOwned ? ', P for the plow' : ''));
    if (hintHtml !== hubLastHintHtml) { hubLastHintHtml = hintHtml; hubEls.hint.innerHTML = hintHtml; hubEls.hint.classList.toggle('go', hintHtml.startsWith('<b>E')); }
    const claim = hubClaimableCount();
    hubEls.ledger.innerHTML = 'Ledger' + (claim > 0 ? ' (' + claim + ')' : '') + '<kbd>J</kbd>';
    hubMiniTick -= 0.12;
    if (hubMiniTick <= 0) {
      hubMiniTick = 0.24;
      if (hubEls.mini && hubFog && hubSave) drawHubMapInto(hubEls.mini, false, true);
    }
  }

  // ── Hub rendering ──────────────────────────────────────────────────────────



  // Ground layer: exposed winter terrain under the snow blanket — pastel biome
  // colour fields, village cobbles, sparse grass/pebble flecks and soft drift
  // light. Shown wherever snow has been cleared or blown bare.
  // Always fills the whole viewport so stale frames cannot ghost.

  // Surfaced paths drawn over the snow blanket: village square ring + ski trails.









  function wrapCanvasLines(g, text, maxW) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? cur + ' ' + w : w;
      if (g.measureText(next).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = next;
    }
    if (cur) lines.push(cur);
    return lines;
  }




  // skis / sled / snowmobile drawn on the ground under a player's shovel (local + remote)

  // other players in the shared village room, with their vehicles, looks & emotes


  // Workshop / Fred gadget purchase in Free Play (euros instead of ◆)
  function hubTechPurchase(id) {
    if (!hub_running || !hubSave) return false;
    const node = Tech.nodeById(id);
    if (!node) return false;
    const st = Tech.nodeState(techOwned, id, techCtx());
    if (st === 'owned') { showToast('already unlocked in the workshop', 2.5); return false; }
    if (st === 'locked') { showToast('unlock the previous tier first', 3); return false; }
    if (st === 'gated') { showToast('needs Snow Pass tier ' + (node.gate ? node.gate.tier : '?') + ' (you are tier ' + passTier + ')', 3); return false; }
    const cost = Hub.techEuroCost(node, Date.now(), hubSave);
    if ((Number(hubSave.euros) || 0) < cost) {
      snowAudio.play('bell', { volume: 0.3 });
      showToast('need €' + fmtNum(cost - (Number(hubSave.euros) || 0)) + ' more for ' + node.name, 3);
      return false;
    }
    hubSave.euros = Number(hubSave.euros) - cost;
    hubEvent(Quests.EVENTS.eurosSpent(cost));
    techOwned = [...techOwned, id];
    hubSave.techOwned = [...techOwned];
    applyUpgrades();
    selectedTechId = id;
    saveHub(); updateHubTop(); hubHudTick = 0;
    renderShop();
    snowAudio.play('coin', { volume: 0.8 });
    let extra = '';
    if (id === 'gadget_sweep') extra = ' — press E in the village to sweep';
    else if (id === 'gadget_plow') extra = ' — press P to call the plow (45 s cooldown)';
    else if (id === 'gadget_uav') extra = ' — radar ring now marks the nearest buried flag';
    showToast(node.name + ' unlocked' + extra, 4.5);
    if (fredOpen) renderFred();
    return true;
  }


  /* ---------- main loop ---------- */

  function frame(now) {
    const dtMs = Math.min(Math.max(now - last, 0), 50);
    last = now;
    const dt = dtMs / 1000;
    time += dt; lastFrameMs = dtMs; shakeT = Math.max(0, shakeT - dt * 1.6);
    if (document.visibilityState === 'visible') snowGL.pace(dtMs);

    if (scene.on && !hub_running) { scene.draw(dt); if (toastUntil > 0 && time >= toastUntil) { toastUntil = 0; toastEl.classList.remove('show'); } }
    else if (hub_running) {
      updateHub(dt);
      renderHub();
    } else {
      update(dt);
      render();
    }
    snowAudio.update(dt);

    requestAnimationFrame(frame);
  }

  /* ---------- room state, HUD, leaderboard & lobby screens ---------- */

  let netToken = 0;
  let closeReasonOverride = '';
  let moveAccum = 1;
  let lastXpSession = 0;

  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtDuration(sec) {
    const m = Number(sec) / 60;
    return (Math.abs(m - Math.round(m)) < 1e-9 ? String(Math.round(m)) : m.toFixed(1)) + ' min';
  }

  // Snow Pass: XP earned in any mode pushes a persistent cosmetic/gate pass
  function passTierForXp(xp) { return Quests.passTierFor(xp); }
  function saveQuests() {
    try { localStorage.setItem('snowgame.quests', JSON.stringify(hubQuests)); localStorage.setItem('snowgame.passXp', String(passXp)); } catch (_) {}
  }
  function syncPass() {
    passXp = Math.max(0, Number(hubQuests.passXp) || 0);
    passTier = passTierForXp(passXp);
  }
  function awardPassXp(n) {
    const add = Math.max(0, Math.round(Number(n) || 0));
    if (!add) return;
    const before = passTier;
    hubQuests = Quests.addPassXp(hubQuests, add);
    syncPass();
    saveQuests();
    if (passTier > before) {
      showToast('Snow Pass tier ' + passTier + ' reached! Open the ledger to claim rewards', 4);
      snowAudio.play('fanfare', { volume: 0.6 });
    }
    if (shopOpen) renderShop();
  }

  // room settings arrive on welcome, session, clock and room broadcasts
  function applyRoomSettings(msg) {
    if (!msg) return;
    if (typeof msg.durationSec === 'number' && Number.isFinite(msg.durationSec)) {
      durationSec = Rules.clampDurationSec ? Rules.clampDurationSec(msg.durationSec) : msg.durationSec;
    }
    if (typeof msg.lateJoin === 'boolean') lateJoin = msg.lateJoin;
    if (typeof msg.catchup === 'boolean') catchup = msg.catchup;
    if (Array.isArray(msg.votes)) {
      roomVotes = msg.votes
        .filter((v) => v && Number.isFinite(Number(v.seconds)))
        .map((v) => ({ seconds: Number(v.seconds), count: Number(v.count) || 0 }))
        .sort((a, b) => a.seconds - b.seconds);
      // Ballots clear when the host sets a length or the lobby resets.
      if (myDurationVote && roomVotes.length === 0) myDurationVote = 0;
    }
  }

  function sortedPlayers() {
    return [...players.values()].sort((a, b) => b.score - a.score || String(a.name).localeCompare(String(b.name)));
  }

  function applyPlayers(list) {
    players.clear();
    if (Array.isArray(list)) {
      for (const p of list) {
        if (!p || !p.id) continue;
        players.set(p.id, {
          id: p.id,
          name: p.name || 'Shoveler',
          color: Rules.PLAYER_COLORS.includes(p.color) ? p.color : '#ffd75e',
          skin: p.skin || 'classic',
          score: Number(p.score) || 0,
          streak: Number(p.streak) || 0,
          finds: Number(p.finds) || 0,
          golden: Number(p.golden) || 0,
          bestStreak: Number(p.bestStreak) || 0,
          plowed: Number(p.plowed) || 0,
          look: p.look && typeof p.look === 'object' ? p.look : null,
        });
      }
    }
    if (myId && players.has(myId)) {
      const me = players.get(myId);
      score = me.score;
      myName = me.name;
      myColor = me.color;
      updatePointsUI();
    }
    renderLeaderboard();
    if (!lobbyEl.hidden && !lobbyRoomEl.hidden) renderLobbyRoom();
    if (!resultsEl.hidden) { renderResults(); }
  }

  function renderLeaderboard() {
    if (roomStatus !== 'running' || players.size === 0) {
      leaderboardEl.hidden = true;
      leaderboardEl.innerHTML = '';
      return;
    }
    const list = sortedPlayers();
    const max = 8;
    let html = '<div class="lb-title">Leaderboard</div>';
    const row = (p, rank) => '<div class="lb-row' + (p.id === myId ? ' me' : '') + '">' +
      '<span class="lb-rank">' + rank + '</span>' +
      '<span class="lb-dot" style="background:' + escHtml(p.color) + '"></span>' +
      '<span class="lb-name">' + escHtml(p.name) + '</span>' +
      '<span class="lb-score">' + fmtNum(p.score) + '</span></div>';
    for (let i = 0; i < Math.min(max, list.length); i++) html += row(list[i], i + 1);
    if (list.length > max) {
      const meIdx = list.findIndex((p) => p.id === myId);
      if (meIdx >= max) html += row(list[meIdx], meIdx + 1);
    }
    leaderboardEl.innerHTML = html;
    leaderboardEl.hidden = false;
  }

  function renderDurationVotes() {
    if (!durationVotesEl) return;
    let html = '';
    for (const mins of DURATION_CHOICES) {
      const sec = mins * 60;
      const tally = roomVotes.find((v) => v.seconds === sec);
      const count = tally ? tally.count : 0;
      const total = [...players.values()].length || 1;
      html += '<button class="dur-chip' + (count > total / 2 ? ' leading' : '') + (sec === myDurationVote ? ' voted' : '') +
        '" type="button" data-vote="' + sec + '" aria-pressed="' + (sec === myDurationVote ? 'true' : 'false') +
        '" title="vote for a ' + mins + ' minute round">' +
        mins + 'm' + (count > 0 ? '<b>' + count + '</b>' : '') + '</button>';
    }
    durationVotesEl.innerHTML = html;
  }

  function renderLobbyRoom() {
    roomCodeViewEl.value = roomCode;
    const list = [...players.values()];
    lobbyPlayersLabelEl.textContent = 'In the room: ' + list.length + ' of ' + Rules.MAX_PLAYERS;
    if (!list.length) {
      lobbyPlayersEl.innerHTML = '<div class="lobby-player">waiting for the room…</div>';
    } else {
      let html = '';
      for (const p of list) {
        const tags = [];
        if (p.id === myId) tags.push('<span class="tag">you</span>');
        if (p.id === hostId) tags.push('<span class="tag host">host</span>');
        html += '<div class="lobby-player' + (p.id === myId ? ' me' : '') + '">' +
          '<span style="width:8px;height:8px;border-radius:50%;flex:none;display:inline-block;background:' + escHtml(p.color) + '"></span>' +
          '<span>' + escHtml(p.name) + '</span>' + tags.join('') + '</div>';
      }
      lobbyPlayersEl.innerHTML = html;
    }
    const isHost = hostId === myId;
    startBtnEl.hidden = !isHost;
    startBtnEl.disabled = !isHost;
    startBtnEl.textContent = 'start the round';
    // round length + host controls
    if (durationViewEl) durationViewEl.textContent = fmtDuration(durationSec);
    if (durationHostRowEl) durationHostRowEl.hidden = !isHost;
    if (durationInputEl) {
      durationInputEl.disabled = !isHost;
      if (document.activeElement !== durationInputEl) durationInputEl.value = String(Math.round(durationSec / 6) / 10);
    }
    if (durationSetBtnEl) durationSetBtnEl.disabled = !isHost;
    renderDurationVotes();
    if (durationNoteEl) {
      durationNoteEl.innerHTML = isHost
        ? 'From 1 to 120 minutes. Players can also vote with the buttons above.'
        : 'Tap a length to vote. It changes when more than half the room agrees.';
    }
    if (roomTogglesEl) {
      for (const btn of roomTogglesEl.querySelectorAll('button[data-toggle]')) {
        const key = btn.dataset.toggle;
        const on = key === 'lateJoin' ? lateJoin : catchup;
        btn.classList.toggle('on', on);
        const small = btn.querySelector('small');
        if (small) small.textContent = on ? 'on' : 'off';
        btn.disabled = !isHost;
      }
    }
    lobbyWaitNoteEl.innerHTML = isHost
      ? 'You are the host. Share the room code, then start when everyone is in.'
      : 'Waiting for the host to start.';
  }

  // end-of-round awards, finest snow-shovelling honours
  function computeAwards(list) {
    const out = [];
    if (!list.length) return out;
    if (list[0].score > 0) out.push({ name: 'Champion', player: list[0].name, detail: '★ ' + fmtNum(list[0].score) });
    const topBy = (key) => [...list].sort((a, b) => (b[key] || 0) - (a[key] || 0))[0];
    const magnet = topBy('finds');
    if (magnet && magnet.finds > 0) out.push({ name: 'Flag Magnet', player: magnet.name, detail: fmtNum(magnet.finds) + ' flags' });
    const golden = topBy('golden');
    if (golden && golden.golden > 0) out.push({ name: 'Golden Touch', player: golden.name, detail: fmtNum(golden.golden) + ' golden' });
    const streak = topBy('bestStreak');
    if (streak && streak.bestStreak > 1) out.push({ name: 'Hot Streak', player: streak.name, detail: '×' + streak.bestStreak + ' best' });
    const plow = topBy('plowed');
    if (plow && plow.plowed > 0) out.push({ name: 'Snowplow', player: plow.name, detail: fmtNum(plow.plowed) + ' plowed' });
    return out;
  }

  function renderResults() {
    const list = sortedPlayers();
    // podium: 2nd, 1st, 3rd (only places that exist)
    const top = list.slice(0, 3);
    const order = top.length === 3 ? [1, 0, 2] : top.length === 2 ? [1, 0] : [0];
    let pod = '';
    for (const i of order) {
      const p = top[i];
      if (!p) continue;
      pod += '<div class="podium-col p' + (i + 1) + '">' +
        '<div class="podium-name">' + escHtml(p.name) + (p.id === myId ? ' (you)' : '') + '</div>' +
        '<div class="podium-block">' + (i + 1) + '</div>' +
        '<div class="podium-score">★ ' + fmtNum(p.score) + '</div></div>';
    }
    resultsPodiumEl.innerHTML = pod;
    const awards = computeAwards(list);
    resultsAwardsEl.innerHTML = awards.map((a) =>
      '<span class="award"><b>' + escHtml(a.name) + '</b> ' + escHtml(a.player) + (a.detail ? '<small>' + escHtml(a.detail) + '</small>' : '') + '</span>'
    ).join('');
    let html = '';
    list.forEach((p, i) => {
      html += '<div class="results-row' + (p.id === myId ? ' me' : '') + (i === 0 ? ' top1' : '') + '">' +
        '<span class="results-rank">' + (i + 1) + '</span>' +
        '<span style="width:8px;height:8px;border-radius:50%;flex:none;display:inline-block;background:' + escHtml(p.color) + '"></span>' +
        '<span class="results-name">' + escHtml(p.name) + (p.id === myId ? ' (you)' : '') + '</span>' +
        '<span class="results-score">★ ' + fmtNum(p.score) + '</span></div>';
    });
    resultsListEl.innerHTML = html || '<div class="results-row">no shovelers scored this round</div>';
    const isHost = hostId === myId;
    resultsSubEl.textContent = fmtDuration(durationSec) + ' round, ' + players.size + (players.size === 1 ? ' player' : ' players');
    resultsLobbyBtnEl.hidden = !isHost;
    resultsLobbyBtnEl.disabled = !isHost;
    if (resultsRematchBtnEl) {
      resultsRematchBtnEl.hidden = !isHost;
      resultsRematchBtnEl.disabled = !isHost;
    }
    resultsNoteEl.innerHTML = isHost
      ? ''
      : 'Waiting for the host to start the next round.';
  }

  function showLobbyJoin() { setJoinBusy(false); showMenu(); }

  function showLobbyRoom() {
    menuEl.hidden = true; setScene(null); viewCX = shovel.x = worldW / 2; viewCY = worldH / 2 + 40; shovel.y = worldH / 2 + 150;
    lobbyEl.hidden = false;
    lobbyJoinEl.hidden = true;
    lobbyRoomEl.hidden = false;
    renderLobbyRoom();
  }

  function hideLobby() { lobbyEl.hidden = true; }
  function hideResults() { resultsEl.hidden = true; }

  function showResults() {
    lobbyEl.hidden = true;
    resultsEl.hidden = false;
    setShop(false); setSkins(false); setSettings(false); closeCrateSpin();
    renderResults();
  }

  function setJoinBusy(busy) {
    joinBtnEl.disabled = !!busy;
    joinBtnEl.textContent = busy ? 'Connecting…' : (soloMode ? 'Play alone' : 'Join room');
  }

  function updateModeNote() {
    soloMode = !resolveServerUrl();
    if (soloMode) {
      soloBtnEl.hidden = true;
      lobbySubEl.textContent = 'Every shoveler for themselves';
      lobbyModeNoteEl.innerHTML = 'The room server is not reachable, so you will play alone.';
    } else {
      soloBtnEl.hidden = false;
      lobbySubEl.textContent = 'Every shoveler for themselves, up to ' + Rules.MAX_PLAYERS + ' in a room';
      const code = Rules.sanitizeRoom(roomInputEl.value) || 'MAIN';
      lobbyModeNoteEl.innerHTML = 'Friends who type <b>' + escHtml(code) + '</b> join the same room.';
    }
    if (!joinBtnEl.disabled) joinBtnEl.textContent = soloMode ? 'Play alone' : 'Join room';
  }

  let localServerProbed = false;
  function markNoLocalServer() {
    globalThis.__snowOffline = true; // remembered for this visit only, so a reload tries the server again
    updateModeNote();
    // A join attempt already in flight on the dead remote transport falls back to solo.
    if (net && net.mode === 'remote' && myId === null) connectToRoom(roomCode || 'MAIN');
    if (hub_running && hubNet && hubNetStatus !== 'local') hubStartNet();
  }

  // One fast same-origin health probe so a plain static server (no Worker)
  // lands in solo instead of burning six reconnect attempts on /ws and /hub-ws.
  function probeLocalServer() {
    if (localServerProbed) return;
    localServerProbed = true;
    if (soloMode) return; // already solo (solo=1, GitHub Pages, file://, no URL)
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    const params = new URLSearchParams(location.search);
    if (params.get('server') || params.get('hubserver')) return; // explicit override: trust it
    if (typeof fetch !== 'function') return;
    let timer = 0;
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 1800);
      fetch(location.origin + '/api/health', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
        .then((res) => (res && res.ok ? res.json() : null))
        .then((j) => { if (!(j && j.ok && j.rooms)) markNoLocalServer(); })
        .catch(() => markNoLocalServer())
        .then(() => clearTimeout(timer));
    } catch (_) {
      markNoLocalServer();
    }
  }

  // reset everything that belongs to one round (fresh score, ◆ budget, tech tree, snow)
  function resetHourLocals() {
    bank = 0;
    score = 0;
    bestMultRound = 0;
    techOwned = [];
    selectedTechId = null;
    plowUsed = false;
    plowerBonus = false;
    plowerPending = false;
    plower = null;
    sweepCooldown = 0;
    uavRing = null;
    crate = null;
    floaters = [];
    flagFx = [];
    pendingFlags = [];
    trail = [];
    puffs = [];
    sweepsFx = [];
    pointerDown = false;
    activePointer = null;
    keys.clear();
    promptFoundUntil = 0;
    myDurationVote = 0;
    resetSnowWorld();
    applyUpgrades();
    updatePointsUI();
    renderShop();
    renderSkins();
    setWatchLock(false);
    setShop(false); setSkins(false); setSettings(false); closeCrateSpin();
    snowAudio.stopLoops();
    resetPrompt();
  }

  function startLocalHour(spawnAtCenter) {
    resetHourLocals();
    const sp = spawnAtCenter ? { x: worldW / 2, y: worldH / 2 } : spawnPointFor(myId || 'local');
    shovel.x = sp.x;
    shovel.y = sp.y;
    shovel.sx = 0; shovel.sy = 0; shovel.vx = 0; shovel.vy = 0;
    shovel.tx = sp.x; shovel.ty = sp.y;
    lastStrokeX = sp.x;
    lastStrokeY = sp.y;
    viewCX = clampViewCenter(shovel.x, W, worldW);
    viewCY = clampViewCenter(shovel.y, H, worldH);
    viewCamX = viewCX - W / 2;
    viewCamY = viewCY - H / 2;
    phaseInfo = Rules.phaseForElapsed(0, durationSec);
    lastPhaseId = '';
    nextCrateAt = time + rnd(Rules.CRATE_SPAWN_DELAY_MIN, Rules.CRATE_SPAWN_DELAY_MAX);
    lastLbRender = 0;
    moveAccum = 1;
    reportUpgrades();
    renderLeaderboard();
    hideLobby();
    hideResults();
    resetPrompt();
  }

  const PHASE_NAMES = { day: 'Blue hour', dusk: 'Dusk', night: 'Night', whiteout: 'Whiteout', lastcall: 'Last call' };
  function updateHud(dt) {
    document.body.classList.toggle('in-round', !hub_running && !!myId && menuEl.hidden && learnEl.hidden && roomStatus !== 'lobby');
    canvas.classList.toggle('playing', hub_running || roomStatus === 'running');
    const nowMs = serverNow();
    let phase = null;
    let clockText = '--:--';
    let nameText = 'Shovel Snow';
    let subText = 'join a room to start';
    if (roomStatus === 'running' && startedAt) {
      const elapsed = Math.max(0, (nowMs - startedAt) / 1000);
      const remaining = Math.max(0, (endsAt - nowMs) / 1000);
      phase = Rules.phaseForElapsed(elapsed, durationSec);
      clockText = Rules.fmtClock(remaining);
      nameText = PHASE_NAMES[phase.id] || phase.name;
      subText = ({ day: 'Follow the glow under the snow', dusk: 'Follow the glow under the snow', night: 'Your lantern lights the way', whiteout: 'Double points', lastcall: 'Triple points and golden flags' })[phase.id];
    } else if (roomStatus === 'results') {
      nameText = 'results';
      clockText = '--:--';
      subText = 'the round is over · ' + fmtDuration(durationSec) + ' round';
    } else if (myId) {
      nameText = 'lobby';
      clockText = fmtDuration(durationSec);
      subText = hostId === myId ? 'press start when everyone is in' : 'waiting for the host to start';
    }
    phaseInfo = roomStatus === 'running' ? phase : null;

    const pid = phase ? phase.id : (roomStatus === 'results' ? 'results' : 'lobby');
    if (pid !== lastPhaseId) {
      const prev = lastPhaseId;
      lastPhaseId = pid;
      if (roomStatus === 'running' && phase) {
        snowAudio.setPhase(phase.id);
        if (prev && prev !== 'lobby' && prev !== 'results') {
          showToast(({ dusk: 'The sun is going down', night: 'Night has fallen. Follow your lantern.', whiteout: 'Whiteout! Every flag is worth double.', lastcall: 'Last call! Triple points and golden flags.' })[phase.id] || phase.name, 5); shake(0.3);
          snowAudio.play('bell', { volume: 0.9 });
        }
      } else if (roomStatus === 'results') {
        snowAudio.setLoop('dig-loop', false);
        snowAudio.setLoop('plow-loop', false);
        snowAudio.setPhase('lobby');
        snowAudio.play('fanfare', { volume: 0.8 });
      } else {
        snowAudio.setPhase('lobby');
      }
    }

    const key = nameText + '|' + clockText + '|' + subText;
    if (key !== lastHudText) {
      lastHudText = key;
      phaseNameEl.textContent = nameText;
      phaseTimerEl.textContent = clockText;
      phaseSubEl.textContent = subText;
      phaseHudEl.className = 'phase-hud phase-' + pid;
    }
  }

  function handleMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    switch (msg.t) {
      case 'welcome': {
        closeReasonOverride = '';
        const prevStatus = roomStatus;
        const sameRunning = prevStatus === 'running' && msg.status === 'running' && msg.sessionId === sessionId && sessionId !== 0;
        myId = msg.youId;
        if (msg.you) {
          myName = msg.you.name || myName;
          myColor = msg.you.color || myColor;
          if (msg.you.skin && msg.you.skin !== 'classic') currentSkin = msg.you.skin;
        }
        roomCode = msg.code || roomCode;
        hostId = msg.hostId || null;
        applyRoomSettings(msg);
        roomStatus = msg.status || 'lobby';
        sessionId = Number(msg.sessionId) || 0;
        startedAt = Number(msg.startedAt) || 0;
        endsAt = Number(msg.endsAt) || 0;
        resultsUntil = Number(msg.resultsUntil) || 0;
        if (typeof msg.now === 'number') clockOffset = msg.now - Date.now();
        phaseInfo = msg.phase || null;
        applyPlayers(msg.players);
        flags = Array.isArray(msg.flags) ? msg.flags.slice() : [];
        pendingFlags = [];
        setJoinBusy(false);
        lobbyErrorEl.textContent = '';
        lobbyError2El.textContent = '';
        if (roomStatus === 'running') {
          if (!sameRunning) startLocalHour(false);
          else reportUpgrades();
          if (msg.grant > 0) {
            const pct = Math.round((Rules.CATCHUP_SHARE || 0.2) * 100);
            showToast('late join bonus: +' + fmtNum(msg.grant) + ' points (' + pct + '% of the leader)', 6);
            addFloater(shovel.x, shovel.y - 84, '+' + fmtNum(msg.grant) + ' catch-up', '#ffd75e');
          }
          resetPrompt();
        } else if (roomStatus === 'results') {
          resetHourLocals();
          showResults();
          resetPrompt();
        } else {
          resetHourLocals();
          showLobbyRoom();
          resetPrompt();
        }
        renderLeaderboard();
        updatePointsUI();
        break;
      }
      case 'roster': {
        if (msg.hostId !== undefined) hostId = msg.hostId;
        applyPlayers(msg.players);
        break;
      }
      case 'session': {
        const prevStatus = roomStatus;
        const prevSession = sessionId;
        roomStatus = msg.status || roomStatus;
        sessionId = Number(msg.sessionId) || 0;
        startedAt = Number(msg.startedAt) || 0;
        endsAt = Number(msg.endsAt) || 0;
        resultsUntil = Number(msg.resultsUntil) || 0;
        if (msg.hostId !== undefined) hostId = msg.hostId;
        applyRoomSettings(msg);
        if (typeof msg.now === 'number') clockOffset = msg.now - Date.now();
        phaseInfo = msg.phase || null;
        flags = Array.isArray(msg.flags) ? msg.flags.slice() : [];
        pendingFlags = [];
        applyPlayers(msg.players);
        if (roomStatus === 'running') {
          const freshStart = prevStatus !== 'running' || prevSession !== sessionId;
          if (freshStart) {
            startLocalHour(false);
            showToast('the round begins — dig the flags out of the snow!', 4);
          }
        } else if (roomStatus === 'results') {
          showResults();
          // Snow Pass XP + quest credit: each finished Standard round feeds the pass & ledger once
          if (prevStatus !== 'results' && lastXpSession !== sessionId) {
            lastXpSession = sessionId;
            if (score > 0) awardPassXp(Math.floor(score / 500));
            const me = myId ? players.get(myId) : null;
            if (me) {
              if (me.bestStreak > 0) hubEvent(Quests.EVENTS.bestStreak(me.bestStreak));
              if (me.finds > 0) hubEvent(Quests.EVENTS.flagDug(me.finds));
              if (me.golden > 0) hubEvent(Quests.EVENTS.goldenFlag(me.golden));
            }
            if (bestMultRound > 0) hubEvent(Quests.EVENTS.bestMultiplier(Math.round(bestMultRound * 100) / 100));
          }
        } else if (roomStatus === 'lobby') {
          resetHourLocals();
          hideResults();
          showLobbyRoom();
          resetPrompt();
        }
        renderLeaderboard();
        break;
      }
      case 'room': {
        if (msg.hostId !== undefined) hostId = msg.hostId;
        applyRoomSettings(msg);
        if (!lobbyEl.hidden && !lobbyRoomEl.hidden) renderLobbyRoom();
        break;
      }
      case 'phase': {
        if (msg.phase) phaseInfo = msg.phase;
        if (typeof msg.now === 'number') clockOffset = msg.now - Date.now();
        break;
      }
      case 'clock': {
        if (msg.status) roomStatus = msg.status;
        applyRoomSettings(msg);
        if (typeof msg.now === 'number') clockOffset = msg.now - Date.now();
        if (msg.status === 'running' && typeof msg.remaining === 'number' && typeof msg.now === 'number') {
          // keep the local countdown pinned to the server's authoritative clock
          endsAt = msg.now + msg.remaining * 1000;
          startedAt = endsAt - durationSec * 1000;
        }
        if (msg.phase) phaseInfo = msg.phase;
        if (Array.isArray(msg.players)) applyPlayers(msg.players);
        break;
      }
      case 'flags': {
        flags = Array.isArray(msg.flags) ? msg.flags.slice() : [];
        pendingFlags = [];
        break;
      }
      case 'flagSpawn': {
        const f = msg.flag;
        if (f && !flags.some((x) => x.id === f.id)) {
          flags.push(f);
          addFlagFx(f.x, f.y, f.bonus);
        }
        break;
      }
      case 'flagDown': {
        const idx = flags.findIndex((f) => f.id === msg.id);
        if (idx >= 0) flags.splice(idx, 1);
        addFlagFx(msg.x, msg.y, msg.bonus);
        if (msg.by === myId) {
          const pts = Number(msg.points) || 0;
          const basePts = Math.max(1, Math.min(3, Math.round(Number(msg.value) || 1))) * (Rules.BASE_POINTS || 1);
          bestMultRound = Math.max(bestMultRound, Math.min(8, pts / basePts));
          const bud = Rules.findBudget ? Rules.findBudget(pts) : Math.max(1, Math.round(pts / 1000));
          bank += bud;
          if (players.has(myId)) {
            const me = players.get(myId);
            me.score += pts;
            me.streak = msg.streak || 0;
            me.finds = (me.finds || 0) + 1;
            if (msg.bonus) me.golden = (me.golden || 0) + 1;
            me.bestStreak = Math.max(me.bestStreak || 0, msg.streak || 0);
            score = me.score;
          } else {
            score += pts;
          }
          addFloater(msg.x, msg.y - 40, '+' + fmtNum(pts) + ' ★', msg.bonus ? '#ffd75e' : '#fff2c4');
          addFloater(msg.x, msg.y - 64, '+' + bud + ' ◆', '#8fe3ff');
          if (msg.streak > 1) addFloater(msg.x, msg.y - 88, 'Streak ×' + Rules.streakMultiplier(msg.streak).toFixed(2), '#8fe3ff');
          if (msg.trailing) addFloater(msg.x, msg.y - 112, 'Catch-up +25%', '#b6ff5e');
          showFoundPrompt(msg.bonus ? 'Golden flag!' : msg.streak > 1 ? msg.streak + ' in a row!' : 'Trouvé !', 1.8); shake(msg.bonus ? 0.55 : 0.28); bump('scorePill'); bump('bankPill');
          snowAudio.play(msg.bonus ? 'fanfare' : 'found', { throttleMs: 120 });
          updatePointsUI();
          renderLeaderboard();
        } else if (msg.by) {
          const p = players.get(msg.by);
          if (p && players.size > 1 && roomStatus === 'running') {
            addFloater(msg.x, msg.y - 40, (p.name || msg.name || '?') + ' +' + fmtNum(Number(msg.points) || 0), p.color || '#fff');
            snowAudio.play('bell', { volume: 0.3, throttleMs: 350 });
          }
        }
        if (msg.next && !flags.some((f) => f.id === msg.next.id)) {
          pendingFlags.push({ flag: msg.next, at: time + 1.2 });
        }
        break;
      }
      case 'stroke': {
        if (msg.from !== myId && roomStatus === 'running') applyRemoteStroke(msg);
        break;
      }
      case 'emote': {
        const em = Cosmetics.EMOTES.find((x) => x.key === String(msg.key));
        if (!em) break;
        if (msg.from === myId) {
          ownEmote = { text: em.text, until: time + 3.2 };
        } else if (msg.from) {
          const rp = remotePlayers.get(msg.from);
          if (rp) { rp.emote = em.text; rp.emoteUntil = time + 3.2; }
        }
        break;
      }
      case 'moves': {
        if (!Array.isArray(msg.players)) break;
        for (const m of msg.players) {
          if (!m || m.id === myId) continue;
          let rp = remotePlayers.get(m.id);
          if (!rp) { rp = { id: m.id, x: m.x, y: m.y, down: false, skin: m.skin || 'classic', look: null, seenAt: time }; remotePlayers.set(m.id, rp); }
          rp.x = Number(m.x) || rp.x;
          rp.y = Number(m.y) || rp.y;
          rp.down = !!m.down;
          if (m.skin) rp.skin = m.skin;
          if (m.look && typeof m.look === 'object') rp.look = m.look;
          rp.seenAt = time;
        }
        break;
      }
      case 'error': {
        closeReasonOverride = msg.code === 'full'
          ? 'room is full — ' + Rules.MAX_PLAYERS + ' shovelers max. try again soon or play solo.'
          : msg.code === 'late'
            ? 'the round already started and late join is off — wait for the next one.'
            : 'room error: ' + String(msg.code || 'unknown');
        if (net) net.close();
        break;
      }
      default:
        break;
    }
  }

  function onNetStatus(status, info) {
    netStatus = status;
    if (status === 'connecting') {
      setJoinBusy(true);
    } else if (status === 'reconnecting') {
      lobbyErrorEl.textContent = 'connection lost — reconnecting…';
      if (!lobbyRoomEl.hidden) lobbyError2El.textContent = 'connection lost — reconnecting…';
    } else if (status === 'closed') {
      setJoinBusy(false);
      const reason = closeReasonOverride || (info && info.error) || 'disconnected from the room';
      const wasInRoom = !!myId;
      myId = null;
      roomStatus = 'lobby';
      players.clear();
      remotePlayers.clear();
      flags = [];
      pendingFlags = [];
      lastPhaseId = '';
      closeReasonOverride = '';
      renderLeaderboard();
      resetPrompt();
      showLobbyJoin();
      lobbyErrorEl.textContent = reason;
      if (wasInRoom) showToast(reason, 5);
    }
    // 'online' / 'solo': stay busy until welcome arrives
  }

  function connectToRoom(code) {
    if (net) {
      const old = net;
      net = null;
      try { old.close(); } catch (_) {}
    }
    const token = ++netToken;
    closeReasonOverride = '';
    roomCode = Rules.sanitizeRoom(code) || 'MAIN';
    myId = null;
    hostId = null;
    roomStatus = 'lobby';
    sessionId = 0;
    startedAt = 0; endsAt = 0; resultsUntil = 0;
    durationSec = Rules.DURATION_DEFAULT_SEC;
    lateJoin = true;
    catchup = false;
    roomVotes = [];
    lastXpSession = 0;
    players.clear();
    remotePlayers.clear();
    flags = [];
    pendingFlags = [];
    floaters = [];
    flagFx = [];
    lastPhaseId = '';
    lobbyErrorEl.textContent = '';
    lobbyError2El.textContent = '';
    resetHourLocals();
    setJoinBusy(true);
    const instance = new SnowNet({
      code: roomCode,
      onMessage: (msg) => { if (token === netToken) handleMessage(msg); },
      onStatus: (status, info) => { if (token === netToken) onNetStatus(status, info); },
    });
    net = instance;
    instance.start({ name: myName, skin: currentSkin, color: coat, look: myLook() });
  }

  function joinRoom() {
    const name = Rules.sanitizeName(nameInputEl.value) || ('Shoveler' + (100 + ((Math.random() * 900) | 0)));
    myName = name;
    nameInputEl.value = name;
    const code = Rules.sanitizeRoom(roomInputEl.value) || 'MAIN';
    roomInputEl.value = code;
    try {
      localStorage.setItem('snowgame.name', name);
      localStorage.setItem('snowgame.room', code);
    } catch (_) {}
    try {
      const u = new URL(location.href);
      if (code !== 'MAIN') u.searchParams.set('room', code); else u.searchParams.delete('room');
      history.replaceState(null, '', u.toString());
    } catch (_) {}
    snowAudio.unlock();
    connectToRoom(code);
  }

  // Leave the current room from the lobby and go back to the main menu.
  function leaveRoom() {
    if (hub_running) return;
    globalThis.__snowAlone = false;
    const old = net;
    net = null;
    ++netToken; // ignore any late callbacks from the closed socket
    if (old) { try { old.close(); } catch (_) {} }
    myId = null; hostId = null; roomStatus = 'lobby'; sessionId = 0;
    startedAt = 0; endsAt = 0; resultsUntil = 0; roomVotes = [];
    players.clear(); remotePlayers.clear(); flags = []; pendingFlags = [];
    floaters = []; flagFx = [];
    lastPhaseId = ''; closeReasonOverride = '';
    lobbyErrorEl.textContent = ''; lobbyError2El.textContent = '';
    setShop(false); setSkins(false); setSettings(false); closeCrateSpin();
    hideResults();
    toastUntil = 0;
    toastEl.classList.remove('show');
    resetHourLocals();
    setJoinBusy(false);
    showLobbyJoin();
    updateHud(0);
    resetPrompt();
    renderLeaderboard();
    snowAudio.setPhase('lobby');
    snowAudio.play('whoosh', { volume: 0.5 });
  }

  /* ---------- input ---------- */

  function inputLocked() {
    return lobbyOpen() || resultsOpen() || shopOpen || skinsOpen || settingsOpen || ledgerOpen || hubMapOpen || fredOpen || !crateSpinEl.hidden || !!plower;
  }

  window.addEventListener('pointermove', (e) => {
    if (activePointer !== null && e.pointerId !== activePointer) return;
    if (e.pointerType !== 'mouse' && activePointer === null) return;
    if (keys.size || (!pointer.has && Math.hypot(e.movementX || 0, e.movementY || 0) < 2)) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.has = true;
  });

  canvas.addEventListener('pointerdown', (e) => {
    snowAudio.unlock();
    const playing = hub_running || (roomStatus === 'running' && !!myId);
    if (inputLocked() || !playing) { e.preventDefault(); return; }
    if (activePointer !== null) return;
    activePointer = e.pointerId;
    pointerDown = true;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.has = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });

  function releasePointer(e) {
    if (activePointer === null || e.pointerId !== activePointer) return;
    activePointer = null;
    pointerDown = false;
    if (e.pointerType !== 'mouse') pointer.has = false; // lifting a finger stops walking
  }

  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);

  // WASD / arrow keys steer the shovel; E fires the sweep
  const KEY_DIRS = {
    arrowleft: 'left', a: 'left',
    arrowright: 'right', d: 'right',
    arrowup: 'up', w: 'up',
    arrowdown: 'down', s: 'down',
  };
  window.addEventListener('keydown', (e) => {
    snowAudio.unlock();
    if (e.key === 'Escape') {
      if (ledgerOpen) { closeLedger(); return; }
      if (fredOpen) { closeFred(); return; }
      if (hubMapOpen) { closeHubMap(); return; }
      if (settingsOpen) { setSettings(false); return; }
      if (shopOpen) { setShop(false); return; }
      if (skinsOpen) { setSkins(false); return; }
      if (!crateSpinEl.hidden) { closeCrateSpin(); return; }
    }
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (hub_running) {
      const key = e.key.toLowerCase();
      if (!e.repeat) {
        if (key === 'j' && ledgerOpen) { closeLedger(); e.preventDefault(); return; }
        if (key === 'm' && hubMapOpen) { closeHubMap(); e.preventDefault(); return; }
      }
      if (inputLocked()) return;
      if (key === ' ') { if (activePointer === null) pointerDown = true; e.preventDefault(); return; }
      if (key === 'j') { if (!e.repeat) { openLedger(); e.preventDefault(); } return; }
      if (key === 'm') { if (!e.repeat) { openHubMap(); e.preventDefault(); } return; }
      if (key >= '1' && key <= '8') {
        if (!e.repeat && time >= emoteCooldownUntil) {
          emoteCooldownUntil = time + 1.2;
          hubSendEmote(key);
          e.preventDefault();
        }
        return;
      }
      if (key === 'e') { if (!e.repeat) { hubInteract(); e.preventDefault(); } return; }
      if (key === 'p') { if (!e.repeat) { hubPlow(); e.preventDefault(); } return; }
      const hdir = KEY_DIRS[key];
      if (hdir) {
        keys.add(hdir); pointer.has = false; e.preventDefault();
      }
      return;
    }
    if (inputLocked() || roomStatus !== 'running' || !myId) return;
    const key = e.key.toLowerCase();
    if (key === ' ') { if (activePointer === null) pointerDown = true; e.preventDefault(); return; }
    if (key >= '1' && key <= '8') {
      if (!e.repeat && time >= emoteCooldownUntil) {
        const em = Cosmetics.EMOTES.find((x) => x.key === key);
        if (em) {
          emoteCooldownUntil = time + 1.2;
          ownEmote = { text: em.text, until: time + 3.2 };
          if (net) net.send({ t: 'emote', key });
          snowAudio.play('bell', { volume: 0.35, rate: 1.35, throttleMs: 200 });
        }
        e.preventDefault();
      }
      return;
    }
    if (key === 'e') {
      if (!e.repeat && sweepOwned && sweepCooldown <= 0) {
        triggerSweep();
        e.preventDefault();
      }
      return;
    }
    if (key === 'p') {
      if (!e.repeat && plowerOwned && !plowUsed && !plower) {
        startPlower();
        e.preventDefault();
      }
      return;
    }
    const dir = KEY_DIRS[key];
    if (dir) {
      keys.add(dir); pointer.has = false; e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    const tag = e.target && e.target.tagName;
    const dir = KEY_DIRS[e.key.toLowerCase()];
    if (dir) keys.delete(dir);
    if (e.key === ' ' && activePointer === null) pointerDown = false;
  });

  window.addEventListener('blur', () => {
    pointerDown = false;
    activePointer = null;
    keys.clear();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // tech tree wiring (spending uses the round's ◆ budget)
  shopBtn.addEventListener('click', () => { snowAudio.play('whoosh', { volume: 0.5, throttleMs: 120 }); setShop(true); });
  closeShopBtn.addEventListener('click', () => setShop(false));
  shopEl.addEventListener('click', (e) => {
    if (e.target === shopEl) setShop(false);
  });
  shopListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-node]');
    if (!btn) return;
    selectedTechId = btn.dataset.node;
    snowAudio.play('whoosh', { volume: 0.45, throttleMs: 100 });
    renderShop();
  });
  shopListEl.addEventListener('mouseover', (e) => {
    const btn = e.target.closest('button[data-node]');
    if (!btn || btn.dataset.node === selectedTechId) return;
    selectedTechId = btn.dataset.node;
    for (const b of shopListEl.querySelectorAll('button[data-node]')) b.classList.toggle('selected', b.dataset.node === selectedTechId);
    renderTechCard();
  });
  techCardEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-buy]');
    if (!btn || btn.disabled) return;
    buyTech(btn.dataset.buy);
  });
  plowBtn.addEventListener('click', () => {
    if (startPlower()) snowAudio.play('whoosh', { volume: 0.6 });
  });

  // skins wiring (top-right button opens the skin switcher)
  skinsBtn.addEventListener('click', () => setSkins(true));
  closeSkinsBtn.addEventListener('click', () => setSkins(false));
  skinsEl.addEventListener('click', (e) => {
    if (e.target === skinsEl) setSkins(false);
  });
  skinListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-kind]');
    if (!btn || btn.disabled) return;
    clickWardrobeItem(btn.dataset.kind, btn.dataset.id);
  });
  wardrobeTabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-tab]');
    if (!btn) return;
    wardrobeTab = btn.dataset.tab;
    snowAudio.play('whoosh', { volume: 0.4, throttleMs: 100 });
    renderSkins();
  });
  closeCrateBtn.addEventListener('click', closeCrateSpin);
  crateSpinEl.addEventListener('click', (e) => { if (e.target === crateSpinEl) closeCrateSpin(); });

  // settings wiring (movement mode: mouse or keyboard)
  settingsBtn.addEventListener('click', () => setSettings(true));
  closeSettingsBtn.addEventListener('click', () => setSettings(false));
  settingsEl.addEventListener('click', (e) => {
    if (e.target === settingsEl) setSettings(false);
  });
  modeListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    setMoveMode(btn.dataset.mode);
    snowAudio.play('whoosh', { volume: 0.6, throttleMs: 150 });
  });

  // Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame)
  // Google sign-in sign-out buttons (lobby + settings)
  if (signOutBtnEl) signOutBtnEl.addEventListener('click', () => { snowAudio.play('whoosh', { volume: 0.4, throttleMs: 100 }); signOut(); });
  if (settingsSignOutEl) settingsSignOutEl.addEventListener('click', () => { setSettings(false); signOut(); });

  // sound toggle
  function updateMuteBtn() {
    const label = snowAudio.muted ? 'Sound off' : 'Sound on';
    muteBtn.textContent = label;
    muteBtn.classList.toggle('muted', snowAudio.muted);
    if (hubEls && hubEls.mute) hubEls.mute.textContent = label;
  }
  muteBtn.addEventListener('click', () => {
    snowAudio.unlock();
    snowAudio.toggleMuted();
    updateMuteBtn();
    if (!snowAudio.muted) snowAudio.play('bell', { volume: 0.6 });
  });

  // lobby / results wiring
  joinBtnEl.addEventListener('click', joinRoom);
  if (lobbyBackBtnEl) lobbyBackBtnEl.addEventListener('click', leaveRoom);
  nameInputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); joinRoom(); } });
  roomInputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); joinRoom(); } });
  roomInputEl.addEventListener('input', () => { if (!soloMode) updateModeNote(); });
  soloBtnEl.addEventListener('click', () => {
    globalThis.__snowAlone = true;
    updateModeNote();
    joinRoom(); // in-page solo room: no reload and no second click needed
  });

  // Free Play hub wiring
  if (hubEls.freeBtn) hubEls.freeBtn.addEventListener('click', () => { snowAudio.unlock(); enterHub(); });
  if (hubEls.leave) hubEls.leave.addEventListener('click', leaveHub);
  const hubSettingsBtn = document.getElementById('hubSettingsBtn');
  if (hubSettingsBtn) hubSettingsBtn.addEventListener('click', () => {
    if (!hub_running) return;
    setSettings(true);
    snowAudio.play('whoosh', { volume: 0.4, throttleMs: 120 });
  });
  if (hubEls.ledger) hubEls.ledger.addEventListener('click', openLedger);
  if (hubEls.mapBtn) hubEls.mapBtn.addEventListener('click', openHubMap);
  if (hubEls.techBtn) hubEls.techBtn.addEventListener('click', () => {
    if (!hub_running) return;
    setShop(true);
    snowAudio.play('whoosh', { volume: 0.4, throttleMs: 120 });
  });
  if (hubEls.wardrobeBtn) hubEls.wardrobeBtn.addEventListener('click', () => {
    if (!hub_running) return;
    setSkins(true);
    snowAudio.play('whoosh', { volume: 0.4, throttleMs: 120 });
  });
  if (hubEls.mute) hubEls.mute.addEventListener('click', () => {
    snowAudio.unlock(); snowAudio.toggleMuted();
    updateMuteBtn();
    if (!snowAudio.muted) snowAudio.play('bell', { volume: 0.5, throttleMs: 120 });
  });
  if (hubEls.closeLedger) hubEls.closeLedger.addEventListener('click', closeLedger);
  if (hubEls.ledgerEl) hubEls.ledgerEl.addEventListener('click', (e) => { if (e.target === hubEls.ledgerEl) closeLedger(); });
  if (hubEls.ledgerTabs) hubEls.ledgerTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-ltab]');
    if (!btn) return;
    hubUi.ledgerTab = btn.dataset.ltab;
    snowAudio.play('whoosh', { volume: 0.4, throttleMs: 90 });
    renderLedger();
  });
  if (hubEls.ledgerContent) hubEls.ledgerContent.addEventListener('click', (e) => {
    const filterBtn = e.target.closest('button[data-passfilter]');
    if (filterBtn) {
      hubUi.passFilter = filterBtn.dataset.passfilter === 'all' ? 'all' : 'next';
      snowAudio.play('whoosh', { volume: 0.35, throttleMs: 90 });
      renderLedger();
      return;
    }
    const btn = e.target.closest('button[data-claim]');
    if (!btn || btn.disabled) return;
    if (btn.dataset.claim === 'milestones') claimHubMilestones();
    else if (btn.dataset.claim === 'pass') claimHubPass();
  });
  if (hubEls.closeMap) hubEls.closeMap.addEventListener('click', closeHubMap);
  if (hubEls.mapEl) hubEls.mapEl.addEventListener('click', (e) => { if (e.target === hubEls.mapEl) closeHubMap(); });
  if (hubEls.closeFred) hubEls.closeFred.addEventListener('click', closeFred);
  if (hubEls.fredEl) hubEls.fredEl.addEventListener('click', (e) => { if (e.target === hubEls.fredEl) closeFred(); });
  if (hubEls.fredList) hubEls.fredList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-fred]');
    if (!btn || btn.disabled) return;
    snowAudio.unlock();
    fredAction(btn.dataset.fred, btn.dataset.arg || '');
  });
  copyLinkBtnEl.addEventListener('click', async () => {
    const u = new URL(location.href);
    u.searchParams.set('room', roomCode);
    u.hash = '';
    const link = u.toString();
    let ok = false;
    try { await navigator.clipboard.writeText(link); ok = true; } catch (_) {}
    if (!ok) {
      try { roomCodeViewEl.focus(); roomCodeViewEl.select(); document.execCommand('copy'); ok = true; } catch (_) {}
    }
    showToast(ok ? 'invite link copied' : 'invite link: ' + link, 4);
  });
  startBtnEl.addEventListener('click', () => {
    if (!net || hostId !== myId) return;
    startBtnEl.disabled = true;
    snowAudio.unlock();
    snowAudio.play('bell');
    net.send({ t: 'start' });
  });
  resultsLobbyBtnEl.addEventListener('click', () => {
    if (!net || hostId !== myId) return;
    resultsLobbyBtnEl.disabled = true;
    if (resultsRematchBtnEl) resultsRematchBtnEl.disabled = true;
    snowAudio.play('bell', { volume: 0.8 });
    net.send({ t: 'lobby' });
  });
  if (resultsRematchBtnEl) resultsRematchBtnEl.addEventListener('click', () => {
    if (!net || hostId !== myId) return;
    resultsRematchBtnEl.disabled = true;
    resultsLobbyBtnEl.disabled = true;
    snowAudio.unlock();
    snowAudio.play('bell');
    net.send({ t: 'start' });
  });
  // lobby round length: host sets it, anyone can vote it; host toggles late join & catch-up
  function sendDuration() {
    if (!net || hostId !== myId) return;
    const mins = parseFloat(durationInputEl.value);
    if (!Number.isFinite(mins)) { showToast('type a round length in minutes (1–120)', 3); return; }
    const seconds = Rules.clampDurationSec ? Rules.clampDurationSec(mins * 60) : Math.max(60, Math.min(7200, Math.round(mins * 6) * 10));
    durationInputEl.value = String(Math.round(seconds / 6) / 10);
    snowAudio.play('whoosh', { volume: 0.6 });
    net.send({ t: 'duration', seconds });
  }
  durationSetBtnEl.addEventListener('click', sendDuration);
  durationInputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendDuration(); } });
  durationVotesEl.addEventListener('click', (e) => {
    const chip = e.target.closest('button[data-vote]');
    if (!chip || !net) return;
    myDurationVote = Number(chip.dataset.vote) || 0;
    renderDurationVotes();
    snowAudio.play('whoosh', { volume: 0.5, throttleMs: 120 });
    net.send({ t: 'vote', seconds: Number(chip.dataset.vote) });
  });
  roomTogglesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-toggle]');
    if (!btn || btn.disabled || !net || hostId !== myId) return;
    const key = btn.dataset.toggle;
    const next = key === 'lateJoin' ? !lateJoin : !catchup;
    snowAudio.play('whoosh', { volume: 0.5, throttleMs: 120 });
    net.send({ t: 'settings', [key]: next });
  });

  /* ---------- menu, Learn, market, word hunts, preferences and saves ---------- */

  const menuEl = document.getElementById('menu');
  const learnEl = document.getElementById('learn');
  const marketEl = document.getElementById('market');
  const askEl = document.getElementById('ask');
  const huntEl = document.getElementById('hunt');
  const scene = new Scene(document.getElementById('scene'), art);
  const readJson = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v === null ? d : v; } catch (_) { return d; } };
  const writeJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { showToast('This browser is out of space for saves', 4); } };
  let learnState = Learn.sanitizeLearn(readJson('snowgame.learn', null));
  let myPacks = (Array.isArray(readJson('snowgame.packs', [])) ? readJson('snowgame.packs', []) : []).filter((p) => p && p.id && Array.isArray(p.words)).map((p) => { const { pack } = checkPack(p); return { ...pack, id: String(p.id), own: !!p.own, market: p.market || null, from: p.from || null }; }).filter((p) => p.words.length);
  const prefs = { low: false, calm: !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), hunts: true, ...readJson('snowgame.prefs', {}) };
  const setLearn = (s) => { learnState = s; writeJson('snowgame.learn', s); };
  const huntWords = () => [...ALL_WORDS, ...myPacks.flatMap(packWords)];

  /** A small yes / no question. Resolves true for the main button. */
  function ask(text, yes, no = 'Cancel', title = '') {
    return new Promise((done) => {
      askEl.innerHTML = '<div class="shop-panel" role="alertdialog" aria-modal="true" style="width:min(420px,100%)">' + (title ? '<h2 class="shop-title" style="margin-bottom:8px">' + escHtml(title) + '</h2>' : '') + '<p>' + text.split('\n').map(escHtml).join('<br>') + '</p><div class="shop-foot" style="justify-content:flex-end"><button class="btn line" data-a="0" type="button">' + escHtml(no) + '</button><button class="btn" data-a="1" type="button">' + escHtml(yes) + '</button></div></div>';
      askEl.hidden = false; const end = (v) => { askEl.hidden = true; askEl.innerHTML = ''; window.removeEventListener('keydown', key, true); done(v); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } };
      askEl.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) end(b.dataset.a === '1'); }; window.addEventListener('keydown', key, true); askEl.querySelector('[data-a="1"]').focus();
    });
  }

  const market = new MarketUI({ el: marketEl, get: () => myPacks, set: (p) => { myPacks = p; writeJson('snowgame.packs', p); }, toast: showToast, audio: snowAudio, online: () => !soloMode && !globalThis.__snowOffline, signedIn: () => !!authUser, playerName: () => Rules.sanitizeName(nameInputEl.value || myName) || 'Shoveler', ask, onClose: () => { if (!learnEl.hidden) learn.open(); else if (!hub_running) showMenu(); } });
  const learn = new LearnUI({ el: learnEl, get: () => learnState, set: setLearn, packs: () => myPacks, audio: snowAudio, toast: showToast, scene, onExit: showMenu, onReward: (n) => { addFrost(n); updateHubTop(); }, onMarket: () => market.open('browse') });

  function setScene(mode) { scene.show(mode); glCanvas.style.visibility = canvas.style.visibility = mode ? 'hidden' : 'visible'; }
  function showMenu() {
    learn.close(); if (!marketEl.hidden) market.close(); lobbyEl.hidden = true; menuEl.hidden = false; setScene('menu'); snowAudio.setPhase('lobby'); updateHud(0);
    const all = ALL_WORDS, due = Learn.dueWords(learnState, all, Date.now()).length, met = all.filter((w) => Learn.isMet(learnState, w.key)).length;
    document.getElementById('learnLine').textContent = due ? due + (due === 1 ? ' word is' : ' words are') + ' ready to review' : met ? met + ' words met so far. Keep going!' : 'Short lessons, one word at a time';
  }
  function openLearn() { snowAudio.unlock(); snowAudio.play('whoosh', { volume: 0.5 }); menuEl.hidden = true; setScene('road'); learn.open(); updateHud(0); }

  let huntSpots = [];
  const hunt = new WordHunt({
    art, say, canSpeak, sound: (n) => snowAudio.play(n, { volume: 0.5 }), float: (x, y, t, c) => addFloater(x, y, t, c),
    place(n, radius) {
      const out = [], a0 = Math.random() * TAU;
      for (let i = 0; i < n * 40 && out.length < n; i++) {
        const a = a0 + (out.length / n) * TAU + rnd(-0.5, 0.5) + i * 0.13, r = radius * rnd(0.72, 1.25), x = shovel.x + Math.cos(a) * r, y = shovel.y + Math.sin(a) * r * 0.78;
        if (x < 120 || y < 160 || x > Village.HUB_W - 120 || y > Village.HUB_H - 120 || out.some((q) => Math.hypot(q.x - x, q.y - y) < 150)) continue;
        if (Village.BUILDINGS.some((b) => Math.abs(x - b.x) < b.w * 0.6 + 60 && Math.abs(y - b.y) < b.h * 0.6 + 80) || Village.MONUMENTS.some((m) => Math.hypot(x - m.x, y - m.y) < 190) || [...hubTrees, ...hubProps].some((t) => Math.hypot(x - t.x, y - t.y) < 62) || (hubFredRevealed() && Math.hypot(x - Village.FRED.x, y - Village.FRED.y) < 150)) continue;
        out.push({ x, y });
      }
      // fresh snow falls on the hiding places, even where the ground was already dug
      if (out.length === n) for (const q of out) { const c = Hub.HUB_CELL; for (let gy = Math.floor((q.y - 62) / c); gy <= (q.y + 62) / c; gy++) for (let gx = Math.floor((q.x - 62) / c); gx <= (q.x + 62) / c; gx++) { const d = Math.hypot(gx * c + c / 2 - q.x, gy * c + c / 2 - q.y), i = gy * hubSnow.cols + gx; if (d < 66 && i >= 0 && i < hubSnow.snow.length) hubSnow.snow[i] = Math.max(hubSnow.snow[i], hubSnow.base[i] * clamp((66 - d) / 18, 0, 1)); } }
      return out;
    },
    onStart(h) { renderHunt(h); snowAudio.play('bell', { volume: 0.4 }); },
    onWord(w, right) { setLearn(Learn.answer(learnState, w.key, right, Date.now(), true)); },
    onDone(h) {
      renderHunt(h);
      if (h.won) { const e = hubEuroGain(h.kind === 'spell' ? 40 + 14 * h.items.length : 80 - 20 * h.misses), f = hubFrostGain(3); hubAddEuros(e, 'word'); addFrost(f); addFloater(shovel.x, shovel.y - 110, '+€' + e + '  +' + f + ' ✦', '#ffe08a'); shake(0.25); for (let i = 0; i < 26; i++) hubParticles.push({ x: shovel.x + rnd(-30, 30), y: shovel.y - 40, vx: rnd(-170, 170), vy: -rnd(90, 280), life: rnd(0.8, 1.5), max: 1.5, size: rnd(4, 7), color: ['#ffb648', '#d8353f', '#86d8ff', '#8fe0a8'][i % 4], kind: 'confetti' }); snowAudio.play('fanfare', { volume: 0.5 }); updateHubTop(); }
    },
  });
  let huntPool = null, huntKey = '';
  function updateHunt(dt) {
    if (!prefs.hunts) { if (hunt.active) hunt.stop(); huntEl.hidden = true; return; }
    if (!hunt.active && hunt.wait <= 0 && !inputLocked() && !(hubNearby && hubNearby.type)) { huntPool = huntWords(); if (!hunt.start(Learn.pickHuntWord(learnState, huntPool, Date.now(), Math.random, hunt.last), huntPool)) hunt.wait = 3; }
    hunt.update(dt, shovel.x, shovel.y, R, (x, y) => Hub.snowAt(hubSnow, x, y));
    const h = hunt.h; if (!h) { huntEl.hidden = true; huntKey = ''; return; }
    const key = h.kind + h.built + h.misses + h.ended ? h.word.key + h.built + '/' + h.misses + (h.ended ? 'e' : '') : ''; if (key !== huntKey) { huntKey = key; renderHunt(h); }
    const bar = huntEl.querySelector('.bar i'); if (bar) bar.style.transform = 'scaleX(' + clamp(h.left / (h.kind === 'spell' ? 150 : 110), 0, 1).toFixed(3) + ')';
  }
  function renderHunt(h) {
    const w = h.word, full = withArticle(w), ears = canSpeak() ? '<button class="round-btn say" type="button" data-h="say" aria-label="Hear it">' + SPEAKER + '</button>' : ''; let t;
    if (h.ended) t = '<div class="task">' + (h.won ? 'Bravo !' : 'It was') + '</div><div class="word">' + escHtml(full) + '</div><div class="row">' + escHtml(w.en) + '</div>';
    else if (h.kind === 'spell') t = '<div class="task">Dig up the letters for “' + escHtml(w.en) + '”, in order</div><div class="slots">' + [...w.fr].map((c, i) => '<span class="' + (i < h.built ? 'in' : '') + '">' + (i < h.built ? escHtml(c) : '') + '</span>').join('') + '</div>';
    else if (h.kind === 'hear') t = '<div class="task">Listen, then dig up the right thing</div><div class="row">' + ears + '<span>Play it again</span></div>';
    else t = '<div class="task">Dig up</div><div class="word">' + escHtml(full) + '</div>';
    if (!h.ended) t += '<div class="row">' + (h.kind === 'find' ? ears : '') + '<span class="bar"><i></i></span><button class="skip" type="button" data-h="skip">Skip</button></div>';
    const fresh = huntEl.hidden; huntEl.className = 'hunt paper' + (h.ended ? (h.won ? ' won' : ' lost') : ''); huntEl.innerHTML = t; if (fresh) huntEl.hidden = false;
  }
  huntEl.addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (!b || !hunt.h) return; if (b.dataset.h === 'say') say(withArticle(hunt.h.word)); else { hunt.stop(); huntEl.hidden = true; } });

  function applyPrefs() {
    reduceMotion = scene.calm = prefs.calm; document.body.classList.toggle('calm', prefs.calm); snowGL.quality = prefs.low ? 'low' : 'high';
    for (const b of document.querySelectorAll('[data-pref]')) { const on = !!prefs[b.dataset.pref]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.querySelector('small').textContent = on ? 'on' : 'off'; }
  }
  document.getElementById('prefToggles').addEventListener('click', (e) => { const b = e.target.closest('[data-pref]'); if (!b) return; prefs[b.dataset.pref] = !prefs[b.dataset.pref]; writeJson('snowgame.prefs', prefs); applyPrefs(); });

  const cloud = new Cloud({
    flush: () => { if (hub_running) { saveHub(); saveQuests(); } }, status: (t) => { document.getElementById('saveState').textContent = t; },
    ask: async (mine, theirs) => { const line = (p) => (p ? '€' + fmtNum(p.euros) + ', ' + p.houses + ' houses restored, ' + p.words + ' words met' : 'nothing yet'); return (await ask('This device: ' + line(mine) + '\nYour account: ' + line(theirs) + '\n\nThe one you don\'t pick is replaced.', 'Use my account', 'Use this device', 'Two different saves')) ? 'theirs' : 'mine'; },
  });

  document.getElementById('learnBtn').addEventListener('click', openLearn);
  document.getElementById('roundsBtn').addEventListener('click', () => { snowAudio.unlock(); snowAudio.play('whoosh', { volume: 0.5 }); updateModeNote(); menuEl.hidden = true; lobbyEl.hidden = false; lobbyJoinEl.hidden = false; lobbyRoomEl.hidden = true; });
  document.getElementById('joinBackBtn').addEventListener('click', () => { if (net) leaveRoom(); showMenu(); });
  document.getElementById('marketBtn').addEventListener('click', () => { snowAudio.unlock(); menuEl.hidden = true; market.open(); });
  document.getElementById('menuSkinsBtn').addEventListener('click', () => setSkins(true));
  document.getElementById('menuSettingsBtn').addEventListener('click', () => setSettings(true));
  document.getElementById('quitBtn').addEventListener('click', async () => { if (roomStatus !== 'running' || await ask('Leave this round? Your score is lost.', 'Leave', 'Keep playing')) leaveRoom(); });
  document.getElementById('resultsLeaveBtn').addEventListener('click', leaveRoom);
  hubEls.hint.addEventListener('click', () => { if (hubEls.hint.classList.contains('go')) hubInteract(); });
  sweepHintEl.addEventListener('click', () => { if (sweepOwned && sweepCooldown <= 0 && !inputLocked()) triggerSweep(); });
  const coatEl = document.getElementById('coatRow');
  const drawCoats = () => { coatEl.innerHTML = Rules.PLAYER_COLORS.map((c, i) => '<button type="button" data-c="' + c + '" class="' + (c === coat ? 'on' : '') + '" style="--k:' + c + '" aria-label="Coat colour ' + (i + 1) + '" aria-pressed="' + (c === coat) + '"></button>').join(''); };
  coatEl.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; coat = b.dataset.c; try { localStorage.setItem('snowgame.coat', coat); } catch (_) {} drawCoats(); if (hub_running && coat !== myColor) { myColor = coat; hubStartNet(); } }); // friends see the new coat after a quick reconnect
  drawCoats();
  const setNameEl = document.getElementById('setName');
  setNameEl.addEventListener('change', () => { const n = Rules.sanitizeName(setNameEl.value); if (n) { myName = nameInputEl.value = n; try { localStorage.setItem('snowgame.name', n); } catch (_) {} } });

  // overlay accessibility: keep focus inside the topmost open dialog, make the
  // background inert, and restore focus when the last overlay closes.
  const overlayEls = [...document.querySelectorAll('.shop-wrap')];
  const overlayFocusables = (root) => [...root.querySelectorAll('button:not([disabled]), input:not([disabled]):not([type="hidden"]), [href], [tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.getClientRects().length > 0 && !el.closest('[hidden]'));
  const visibleOverlays = () => overlayEls.filter((el) => !el.hidden);
  const topOverlay = () => { const v = visibleOverlays(); return v.length ? v[v.length - 1] : null; };
  const overlayBg = [
    canvas, document.querySelector('.vignette'), document.querySelector('.hud-left'), document.getElementById('phaseHud'),
    document.querySelector('.hud-right'), leaderboardEl, promptEl, document.querySelector('.sweep-hint'),
    document.querySelector('.emote-hint'), document.querySelector('.hint'), document.getElementById('hubHud'),
  ].filter(Boolean);
  let overlayPrevFocus = null;
  let overlayWasOpen = false;
  function syncOverlayA11y() {
    const open = visibleOverlays();
    const any = open.length > 0;
    for (const el of overlayBg) {
      try { el.inert = any; } catch (_) {}
    }
    if (any && !overlayWasOpen) {
      const ae = document.activeElement;
      overlayPrevFocus = ae && ae !== document.body ? ae : null;
      const top = topOverlay();
      const f = top ? overlayFocusables(top) : [];
      if (f.length) { try { f[0].focus({ preventScroll: true }); } catch (_) { f[0].focus(); } }
    } else if (any && overlayWasOpen) {
      const top = topOverlay();
      if (top && !top.contains(document.activeElement)) {
        const f = overlayFocusables(top);
        if (f.length) { try { f[0].focus({ preventScroll: true }); } catch (_) { f[0].focus(); } }
      }
    } else if (!any && overlayWasOpen) {
      const back = overlayPrevFocus;
      overlayPrevFocus = null;
      if (back && back.isConnected && typeof back.focus === 'function') {
        try { back.focus({ preventScroll: true }); } catch (_) { try { back.focus(); } catch (_) {} }
      }
    }
    overlayWasOpen = any;
  }
  const overlayObserver = new MutationObserver(syncOverlayA11y);
  for (const el of overlayEls) overlayObserver.observe(el, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const top = topOverlay();
    if (!top) return;
    const f = overlayFocusables(top);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1], ae = document.activeElement;
    if (!top.contains(ae)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
    if (e.shiftKey && ae === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && ae === last) { e.preventDefault(); first.focus(); }
  }, true);
  syncOverlayA11y();

  let resizeRaf = 0;
  let lastW = 0, lastH = 0, lastDPR = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (window.innerWidth === lastW && window.innerHeight === lastH && dpr === lastDPR) return;
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      lastDPR = dpr;
      resize();
    });
  });

  /* ---------- Google sign-in (Done by ViktorDas1) ---------- */
  // Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame)

  let authConfigured = false;
  let authUser = null;

  function updateAuthUI() {
    if (lobbyAuthEl) lobbyAuthEl.hidden = !authConfigured;
    if (settingsAccountLabelEl) settingsAccountLabelEl.hidden = !authConfigured;
    if (settingsAccountEl) settingsAccountEl.hidden = !authConfigured;
    const signedIn = !!(authUser && authUser.id);
    if (googleSignInEl) googleSignInEl.hidden = signedIn;
    if (lobbyAuthUserEl) lobbyAuthUserEl.hidden = !signedIn;
    if (signedIn) {
      const displayName = authUser.name || authUser.givenName || authUser.email || 'signed in';
      if (lobbyAuthNameEl) lobbyAuthNameEl.textContent = displayName;
      if (lobbyAuthEmailEl) lobbyAuthEmailEl.textContent = authUser.email || '';
      if (lobbyAuthAvatarEl) {
        if (authUser.picture) {
          lobbyAuthAvatarEl.src = authUser.picture;
          lobbyAuthAvatarEl.alt = displayName;
          lobbyAuthAvatarEl.hidden = false;
        } else {
          lobbyAuthAvatarEl.removeAttribute('src');
          lobbyAuthAvatarEl.hidden = true;
        }
      }
      if (settingsAccountTextEl) settingsAccountTextEl.textContent = 'signed in as ' + displayName;
      if (settingsSignInEl) settingsSignInEl.hidden = true;
      if (settingsSignOutEl) settingsSignOutEl.hidden = false;
    } else {
      if (settingsAccountTextEl) settingsAccountTextEl.textContent = authConfigured ? 'not signed in' : '';
      if (settingsSignInEl) settingsSignInEl.hidden = !authConfigured;
      if (settingsSignOutEl) settingsSignOutEl.hidden = true;
    }
  }

  async function loadAuth() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    if (typeof fetch !== 'function') return;
    try {
      const res = await fetch('/api/me', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
      if (!res.ok) { updateAuthUI(); return; }
      const type = res.headers.get('content-type') || '';
      if (!type.includes('application/json')) { updateAuthUI(); return; }
      const data = await res.json();
      authConfigured = !!(data && data.configured);
      authUser = (data && data.user && data.user.id) ? data.user : null;
      if (authUser) cloud.start(authUser.id);
      if (authUser) {
        const preferred = Rules.sanitizeName(authUser.givenName || authUser.name || '');
        if (preferred && preferred !== 'Shoveler' && !nameInputEl.value.trim()) nameInputEl.value = preferred;
      }
    } catch (_) { /* static host / offline: keep sign-in hidden */ }
    updateAuthUI();
  }

  async function signOut() {
    try {
      await fetch('/auth/logout', { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json' } });
    } catch (_) { /* clear local state anyway */ }
    authUser = null;
    updateAuthUI();
    showToast('signed out', 2.2);
  }

  /* ---------- boot ---------- */

  lastW = window.innerWidth;
  lastH = window.innerHeight;
  lastDPR = Math.min(window.devicePixelRatio || 1, 2);
  updateMuteBtn();
  updatePointsUI();
  resize();        // sets viewport W/H/DPR first (buildScene scales off them)
  buildSnow();
  renderShop();
  renderSkins();
  try {
    const savedMode = localStorage.getItem('snowgame.moveMode');
    if (savedMode === 'mouse' || savedMode === 'keys') moveMode = savedMode;
  } catch (_) {}
  applyMoveMode();

  // lobby prefill: ?room=CODE > last used room > MAIN
  let qs = new URLSearchParams(location.search);
  const urlRoom = Rules.sanitizeRoom(qs.get('room') || '');
  let savedName = '', savedRoom = '';
  try {
    savedName = localStorage.getItem('snowgame.name') || '';
    savedRoom = localStorage.getItem('snowgame.room') || '';
  } catch (_) {}
  nameInputEl.value = savedName;
  roomInputEl.value = Rules.sanitizeRoom(urlRoom || savedRoom || 'MAIN') || 'MAIN';
  updateModeNote();
  showLobbyJoin();

  // Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame)
  // sign-in result from /auth/google/callback (?auth=ok|cancelled|error) + signed-in state
  const authResult = qs.get('auth');
  if (authResult) {
    if (authResult === 'ok') showToast('Signed in', 3);
    else if (authResult === 'cancelled') showToast('Google sign-in cancelled', 2.4);
    else showToast('Google sign-in failed. Please try again.', 3);
    try {
      const clean = new URL(location.href);
      clean.searchParams.delete('auth');
      history.replaceState(null, '', clean.toString());
    } catch (_) {}
  }
  loadAuth();

  lastPhaseId = '';
  updateHud(0);
  resetPrompt();
  applyPrefs();
  art.ready.then(() => art.preload(['c_villager', 'c_villager_mask', 's_' + currentSkin, 'p_lamp', 't_pine_a', 't_pine_b', 't_xmas', 'i_flag', 'i_coin']));
  if (qs.get('freeplay') === '1') enterHub(); else if (qs.get('room')) document.getElementById('roundsBtn').click(); else if (qs.get('market')) market.open(qs.get('market'));

  // first gesture anywhere unlocks audio (the join button does too)
  window.addEventListener('pointerdown', () => snowAudio.unlock(), { capture: true });
  window.addEventListener('keydown', () => snowAudio.unlock(), { capture: true });

  // ?solo=1 (outside Free Play) joins the local room immediately; ?autostart=1
  // skips the lobby with the last name/room (handy for testing).
  const soloAutoJoin = false;
  if (soloAutoJoin) joinRoom();
  probeLocalServer();
  if (qs.get('autostart') === '1') {
    if (!soloAutoJoin) joinRoom();
    const autoStartTimer = setInterval(() => {
      if (roomStatus === 'lobby' && myId && hostId === myId && net) {
        clearInterval(autoStartTimer);
        net.send({ t: 'start' });
      } else if (roomStatus === 'running' || !net) {
        clearInterval(autoStartTimer);
      }
    }, 300);
  }

  // small read/debug handle (also used by the test harness)
  window.__snow = {
    get state() {
      return {
        roomStatus, roomCode, myId, myName, hostId, sessionId,
        startedAt, endsAt, resultsUntil, phase: phaseInfo ? phaseInfo.id : null,
        durationSec, lateJoin, catchup, roomVotes: roomVotes.map((v) => ({ ...v })),
        score, bank, frost, passXp, passTier, netStatus, transport: net ? net.mode : null, mode: gameMode,
        techOwned: techOwned.slice(), techFx: { ...fxDerived },
        flags: flags.map((f) => ({ id: f.id, x: f.x, y: f.y, v: f.v, bonus: !!f.bonus })),
        players: [...players.values()].map((p) => ({ ...p })),
        shovel: { x: Math.round(shovel.x), y: Math.round(shovel.y) },
        view: { cx: Math.round(viewCX), cy: Math.round(viewCY), camX: Math.round(viewCamX), camY: Math.round(viewCamY), w: W, h: H },
        crate: crate ? { x: Math.round(crate.x), y: Math.round(crate.y), opening: crate.opening } : null,
        plower: plower ? { x: Math.round(plower.x), y: Math.round(plower.y) } : null,
        upgrades: { shovelLevel, snowEffLevel, sweepOwned, sweepCooldown, sweepCooldownMax, uavOwned, plowerOwned, plowUsed, plowerBonus, plowerPending },
        moveMode,
        auth: { configured: authConfigured, user: authUser ? { ...authUser } : null },
        ui: { lobby: !lobbyEl.hidden, shop: shopOpen, skins: skinsOpen, settings: settingsOpen, results: !resultsEl.hidden },
        hub: hub_running && hubSave ? {
          euro: hubSave.euros, travelTier: hubSave.travelTier, skis: !!hubSave.skis, sledId: hubSave.sledId, sledsOwned: (hubSave.sledsOwned || []).slice(),
          snowmobile: !!hubSave.snowmobile, snowmobileEquipped: hubSave.snowmobileEquipped !== false, snowmobileLevel: hubSave.snowmobileLevel,
          crateReadyAt: hubSave.crateReadyAt || 0, nextCrateAt: Number(nextCrateAt.toFixed(1)),
          mode: hubTravelMode, mult: Number(hubSpeedMult.toFixed(3)), onTrail: !!hubOnTrail,
          biome: hubLastBiome, cycle: { id: hubCycle.id, night: hubCycle.night, progress: Number(hubCycle.progress.toFixed(3)) },
          buildings: Object.keys(hubSave.buildings || {}),
          buildingsDone: Village.BUILDINGS.filter((b) => { const st = hubSave.buildings[b.id]; return st && Date.now() >= st.doneAt; }).map((b) => b.id),
          buildingsActive: Village.BUILDINGS.filter((b) => { const st = hubSave.buildings[b.id]; return st && Date.now() < st.doneAt; }).map((b) => b.id),
          monumentsSeen: Object.keys(hubSave.monumentsSeen || {}), hiddenFound: (hubSave.hiddenFound || []).slice(),
          metFred: !!hubSave.metFred, fredRevealed: !!hubSave.fredRevealed, notes: hubSave.notesFound, coins: hubSave.coinsFound, flagsDug: hubSave.flagsDug, cratesOpened: hubSave.cratesOpened,
          net: {
            status: hubNetStatus, id: hubNet ? hubNet.id : null, room: hubNet ? hubNet.room : null,
            online: hubNet ? hubNet.online : 0, cap: hubNet ? hubNet.cap : HUB_ROOM_CAP,
            error: hubNet ? hubNet.lastError : '',
            remotes: [...hubRemotes.values()].map((r) => ({
              id: r.id, name: r.name, x: Math.round(r.x), y: Math.round(r.y), tx: Math.round(r.tx), ty: Math.round(r.ty),
              mode: r.mode, vehicle: r.vehicle, down: !!r.down, skin: r.skin, color: r.color,
              emote: r.emote && r.emoteUntil > time ? r.emote : null,
              look: r.look ? { ...r.look } : null,
            })),
          },
          items: { coins: hubItems.coins.length, flags: hubItems.flags.length,
            coinPts: hubItems.coins.slice(0, 5).map((c) => ({ x: Math.round(c.x), y: Math.round(c.y), v: c.value, big: c.big })),
            flagPts: hubItems.flags.slice(0, 5).map((f) => ({ x: Math.round(f.x), y: Math.round(f.y), bonus: f.bonus })) },
          fogPct: Math.round((hubFog.reduce((a, v) => a + (v ? 1 : 0), 0) / Math.max(1, hubFog.length)) * 100),
          nearby: hubNearby ? (hubNearby.type === 'fred' ? { type: 'fred' } : { type: 'building', id: hubNearby.b.id, state: hubNearby.state }) : null,
          overlays: { ledger: ledgerOpen, map: hubMapOpen, fred: fredOpen, shop: shopOpen, skins: skinsOpen, crateSpin: !crateSpinEl.hidden, ledgerTab: hubUi.ledgerTab },
          perks: { ...hubPerksCache },
          plowCd: hubPlowCd,
          emote: ownEmote && ownEmote.until > time ? ownEmote.text : null,
        } : null,
        quests: {
          storyDone: hubQuests.storyDone.slice(), storyActive: hubQuests.storyActive, passXp: hubQuests.passXp, passTier,
          passClaimed: hubQuests.passClaimed.slice(), claimedMilestones: hubQuests.claimedMilestones.slice(),
          hiddenFound: hubQuests.hiddenFound.slice(), hiddenDone: hubQuests.hiddenDone.slice(),
          daily: hubQuests.daily.entries.map((e) => ({ id: e.id, progress: e.progress, done: e.done })),
          weekly: hubQuests.weekly.entries.map((e) => ({ id: e.id, progress: e.progress, done: e.done })),
          stats: JSON.parse(JSON.stringify(hubQuests.stats)),
        },
      };
    },
    teleport(x, y) {
      shovel.x = clamp(Number(x) || 0, 26, worldW - 26);
      shovel.y = clamp(Number(y) || 0, 26, worldH - 26);
      shovel.sx = 0; shovel.sy = 0; shovel.vx = 0; shovel.vy = 0;
      viewCX = clampViewCenter(shovel.x, W, worldW);
      viewCY = clampViewCenter(shovel.y, H, worldH);
      lastStrokeX = shovel.x; lastStrokeY = shovel.y;
    },
    hunt, learn, market, startHunt(kind) { const w = huntWords(); hunt.stop(); hunt.wait = 0; if (kind) hunt.kindAt = kind; return hunt.start(Learn.pickHuntWord(learnState, w, Date.now()), w); },
    addBank(n) { bank = Math.max(0, bank + (Number(n) || 0)); updatePointsUI(); renderShop(); return bank; },
    setPassTier(n) { passTier = clamp(Math.round(Number(n) || 0), 0, 80); renderShop(); return passTier; },
    buyTech(id) { return buyTech(id); },
    soloRoom() { return net && net.room ? net.room : null; },
    enterHub, leaveHub, hubInteract, hubSweep, hubPlow, openLedger, closeLedger, openHubMap, closeHubMap, openFred, closeFred, hubTechPurchase,
    hubTeleport(x, y) {
      if (!hub_running) return;
      shovel.x = clamp(Number(x) || 0, 40, Village.HUB_W - 40);
      shovel.y = clamp(Number(y) || 0, 40, Village.HUB_H - 40);
      shovel.sx = 0; shovel.sy = 0; shovel.vx = 0; shovel.vy = 0;
      viewCX = clampViewCenter(shovel.x, W, Village.HUB_W);
      viewCY = clampViewCenter(shovel.y, H, Village.HUB_H);
      viewCamX = viewCX - W / 2; viewCamY = viewCY - H / 2;
      hubSlowTick = 0; hubTravelTick = 0; hubHudTick = 0;
      hubCheckBiome();
      Hub.revealFog(hubFog, shovel.x, shovel.y, 460);
    },
    hubSetEuros(n) {
      if (!hubSave) return 0;
      hubSave.euros = Math.max(0, Math.round(Number(n) || 0));
      updateHubTop(); renderShop(); if (fredOpen) renderFred(); hubHudTick = 0; saveHub();
      return hubSave.euros;
    },
    hubAddEuros(n) { if (!hubSave) return 0; hubAddEuros(n, 'coin'); updateHubTop(); hubHudTick = 0; return hubSave.euros; },
    hubSetItem(kind, id, on = true) {
      if (kind === 'boostColor') { if (on) ownedBoost.add(id); else ownedBoost.delete(id); saveBoost(); renderSkins(); return; }
      if (on) grantItem(kind, id); renderSkins();
    },
    hubSnapshot() { return hubSave ? JSON.parse(JSON.stringify(hubSave)) : null; },
    hubQuests() { return JSON.parse(JSON.stringify(hubQuests)); },
    hubSetBuildingDone(id) {
      if (!hubSave) return;
      hubSave.buildings[id] = { startedAt: Date.now() - 10000, doneAt: Date.now() - 1000 };
      hubPerksCache = Hub.hubPerks(hubSave, Date.now());
      saveHub(); updateHubTop(); hubHudTick = 0;
    },
    hubReset() {
      try { localStorage.removeItem('snowgame.hub'); } catch (_) {}
      if (hub_running) { hub_running = false; document.body.classList.remove('hub-mode'); }
      hubSave = null; enterHub();
    },
    hubClearSnow(x, y, r) { if (hubSnow) { Hub.clearCapsule(hubSnow, x, y, x, y, r || 300); hubHudTick = 0; } },
    hubEquip(kind, id) { clickWardrobeItem(kind, id); return ownsItem(kind, id); },
    hubEmote(key) {
      if (!hub_running) return false;
      return hubSendEmote(key);
    },
    hubSim(sec) {
      if (!hub_running) return false;
      const n = Math.max(1, Math.min(3600, Math.round((Number(sec) || 0) * 60)));
      for (let i = 0; i < n; i++) { time += 1 / 60; updateHub(1 / 60); }
      renderHub();
      return true;
    },
    hubSetClock(sec) {
      hubClock = Math.max(0, Number(sec) || 0);
      if (hubSave) hubSave.clock = hubClock;
      hubCycle = Hub.cycleAt(hubClock);
      hubHudTick = 0;
    },
    get hubDom() {
      return {
        euros: hubEls.euros ? hubEls.euros.textContent : null, frost: hubEls.frost ? hubEls.frost.textContent : null,
        biome: hubEls.biome ? hubEls.biome.textContent : null, clock: hubEls.clock ? hubEls.clock.textContent : null,
        sub: hubEls.sub ? hubEls.sub.textContent : null, hint: hubEls.hint ? hubEls.hint.textContent : null,
        banner: hubEls.banner && !hubEls.banner.hidden ? hubEls.banner.textContent : null,
      };
    },
  };

  last = performance.now();
  requestAnimationFrame(frame);
})();
