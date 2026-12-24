// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Snowgame — pure cosmetics catalog (shovel skins, trails, toppers, glows,
// name colours, titles, emotes, boost themes). No DOM, no storage, no imports:
// safe to import from the browser client, the worker, and node tests alike.

// ── Rarity table ────────────────────────────────────────────────────────────

export const RARITIES = {
  common: { name: 'Common', color: '#b8c4d8', weight: 60 },
  rare: { name: 'Rare', color: '#5ec8ff', weight: 27 },
  epic: { name: 'Epic', color: '#c08bff', weight: 10 },
  legendary: { name: 'Legendary', color: '#ffd75e', weight: 2.5 },
  mythic: { name: 'Mythic', color: '#ff7bc8', weight: 0.5 },
};

// ── Shovel skins (26) ───────────────────────────────────────────────────────
// The first six entries are the original palette presets and must keep their
// exact ids, names and colours so existing saved skins keep working.

export const SHOVEL_SKINS = [
  {
    id: 'classic', name: 'classic',
    rarity: 'common', price: null, unlock: 'default',
    shaft: ['#8a5a2c', '#d9a05f', '#c98d4c', '#7c4d22'], shaftStroke: 'rgba(58, 32, 12, 0.55)', shaftLines: 'rgba(80, 45, 18, 0.28)',
    grip: '#b97c40', gripStroke: 'rgba(58, 32, 12, 0.6)', gripHi: 'rgba(255, 225, 180, 0.45)',
    collar: ['#7f96bb', '#eaf2ff', '#6d84ab'], collarStroke: 'rgba(40, 58, 92, 0.6)',
    blade: ['#eef4ff', '#c6d6ef', '#8fa7cb', '#6d84ad'], bladeStroke: '#3c5178',
    ribHi: 'rgba(255, 255, 255, 0.5)', ribLo: 'rgba(52, 74, 112, 0.28)',
    lip: ['#e9f1ff', '#a9bddd', '#5f7aa3'], lipStroke: '#3c5178',
    rivets: ['#50688f', '#50688f', '#50688f', '#50688f', '#50688f'], rivetStroke: 'rgba(255, 255, 255, 0.55)',
  },
  {
    id: 'santa', name: 'santa',
    rarity: 'rare', price: null, unlock: 'crate',
    shaft: ['#a8752f', '#ffe1a1', '#e9b96a', '#8a5a24'], shaftStroke: 'rgba(70, 40, 12, 0.55)', shaftLines: 'rgba(110, 70, 25, 0.28)',
    grip: '#c9302a', gripStroke: '#6e1616', gripHi: 'rgba(255, 225, 210, 0.55)',
    collar: ['#d9a32c', '#fff2b8', '#a97818'], collarStroke: '#6e4c10',
    blade: ['#ff9d8f', '#e8453c', '#c22f2a', '#8e1f1f'], bladeStroke: '#5e1414',
    ribHi: 'rgba(255, 228, 220, 0.55)', ribLo: 'rgba(100, 20, 20, 0.35)',
    lip: ['#ffffff', '#f4f6fb', '#c6cfdf'], lipStroke: '#8f9bb0',
    rivets: ['#ffd75e', '#ffd75e', '#ffd75e', '#ffd75e', '#ffd75e'], rivetStroke: 'rgba(255, 255, 255, 0.7)',
    emblem: 'belt',
  },
  {
    id: 'candy', name: 'candy cane',
    rarity: 'rare', price: null, unlock: 'crate',
    shaft: ['#e8453c', '#fff6f4', '#f3c7c3', '#c22f2a'], shaftStroke: 'rgba(110, 24, 24, 0.6)', shaftLines: 'rgba(255, 255, 255, 0)',
    stripes: '#ffffff',
    grip: '#ffffff', gripStroke: '#c22f2a', gripHi: 'rgba(232, 69, 60, 0.55)',
    collar: ['#e8453c', '#ffd9d6', '#b0231f'], collarStroke: '#6e1616',
    blade: ['#ffffff', '#ffe4e1', '#f4b3ad', '#d9776f'], bladeStroke: '#a8322c',
    ribHi: 'rgba(255, 255, 255, 0.75)', ribLo: 'rgba(168, 50, 44, 0.28)',
    lip: ['#ff8a80', '#e8453c', '#9c1f1b'], lipStroke: '#6e1616',
    rivets: ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'], rivetStroke: 'rgba(168, 50, 44, 0.6)',
  },
  {
    id: 'elf', name: 'elf',
    rarity: 'common', price: null, unlock: 'crate',
    shaft: ['#7a5a2c', '#e0b877', '#c69a55', '#6b4c22'], shaftStroke: 'rgba(48, 34, 12, 0.6)', shaftLines: 'rgba(70, 50, 18, 0.28)',
    grip: '#2f8f46', gripStroke: '#144a22', gripHi: 'rgba(214, 255, 210, 0.5)',
    collar: ['#d9a32c', '#fff2b8', '#a97818'], collarStroke: '#6e4c10',
    blade: ['#b4eca6', '#56b85c', '#2f8f46', '#1b5a2c'], bladeStroke: '#123f1e',
    ribHi: 'rgba(236, 255, 226, 0.55)', ribLo: 'rgba(16, 60, 28, 0.35)',
    lip: ['#fff6c2', '#ffd75e', '#c4921c'], lipStroke: '#7a5a12',
    rivets: ['#ffd75e', '#ffd75e', '#ffd75e', '#ffd75e', '#ffd75e'], rivetStroke: 'rgba(255, 255, 255, 0.6)',
    emblem: 'star',
  },
  {
    id: 'frost', name: 'frost',
    rarity: 'epic', price: null, unlock: 'crate',
    shaft: ['#6f87a6', '#eaf6ff', '#b9d6ef', '#4f6a8c'], shaftStroke: 'rgba(30, 52, 82, 0.6)', shaftLines: 'rgba(60, 90, 126, 0.25)',
    grip: '#8fc0e8', gripStroke: '#2f5d88', gripHi: 'rgba(255, 255, 255, 0.7)',
    collar: ['#6fa6d6', '#f2fbff', '#4a7fae'], collarStroke: 'rgba(26, 60, 96, 0.6)',
    blade: ['#ffffff', '#d6efff', '#9bd0f5', '#5a95cf'], bladeStroke: '#2f6398',
    ribHi: 'rgba(255, 255, 255, 0.75)', ribLo: 'rgba(47, 99, 152, 0.3)',
    lip: ['#ffffff', '#c9e9ff', '#6fa9d8'], lipStroke: '#2f6398',
    rivets: ['#2f6398', '#2f6398', '#2f6398', '#2f6398', '#2f6398'], rivetStroke: 'rgba(255, 255, 255, 0.7)',
    emblem: 'snowflake',
  },
  {
    id: 'ginger', name: 'gingerbread',
    rarity: 'rare', price: null, unlock: 'crate',
    shaft: ['#9a6a34', '#f3d3a1', '#d9ab6c', '#7c5226'], shaftStroke: 'rgba(62, 38, 14, 0.6)', shaftLines: 'rgba(90, 60, 24, 0.28)',
    grip: '#2f8f46', gripStroke: '#144a22', gripHi: 'rgba(255, 240, 210, 0.5)',
    collar: ['#c98a4a', '#ffe9c6', '#8f5a2a'], collarStroke: '#5a3416',
    blade: ['#eec086', '#d19a5b', '#a56b36', '#7a4a22'], bladeStroke: '#4f2e12',
    ribHi: 'rgba(255, 240, 214, 0.5)', ribLo: 'rgba(90, 52, 20, 0.35)',
    lip: ['#ffffff', '#f6f0e6', '#dccdb8'], lipStroke: '#8f7a5c',
    rivets: ['#e8453c', '#2f9e4f', '#ffd75e', '#e8453c', '#2f9e4f'], rivetStroke: 'rgba(255, 255, 255, 0.6)',
    emblem: 'icing',
  },

  // Québec winter village collection.
  {
    id: 'fleur', name: 'Fleur-de-Lis',
    rarity: 'legendary', price: 520, unlock: 'gallery',
    shaft: ['#1d4f9c', '#6aa7e8', '#3f7fd0', '#143a78'], shaftStroke: 'rgba(10, 30, 66, 0.7)', shaftLines: 'rgba(220, 236, 255, 0.3)',
    grip: '#f4f8ff', gripStroke: '#1d4f9c', gripHi: 'rgba(106, 167, 232, 0.55)',
    collar: ['#e8f1ff', '#ffffff', '#9dbde6'], collarStroke: '#2a5a9e',
    blade: ['#f6faff', '#d3e4fb', '#7fb0ea', '#2f6bc0'], bladeStroke: '#163f80',
    ribHi: 'rgba(255, 255, 255, 0.75)', ribLo: 'rgba(22, 63, 128, 0.3)',
    lip: ['#ffffff', '#c9ddf8', '#4f86d4'], lipStroke: '#163f80',
    rivets: ['#ffd75e', '#ffd75e', '#ffd75e', '#ffd75e', '#ffd75e'], rivetStroke: 'rgba(255, 255, 255, 0.75)',
    emblem: 'fleur', glow: '#7fb8ff',
  },
  {
    id: 'maple', name: 'Maple',
    rarity: 'legendary', price: 480, unlock: 'gallery',
    shaft: ['#8a2a1c', '#f08a4b', '#d95b2b', '#6e1e14'], shaftStroke: 'rgba(58, 16, 10, 0.7)', shaftLines: 'rgba(255, 210, 150, 0.28)',
    grip: '#b23a1f', gripStroke: '#5a1810', gripHi: 'rgba(255, 220, 170, 0.5)',
    collar: ['#e07a2f', '#ffd9a0', '#a84a1c'], collarStroke: '#5a2410',
    blade: ['#fff1d6', '#ffc36b', '#f2742e', '#a8361a'], bladeStroke: '#5e1c0e',
    ribHi: 'rgba(255, 245, 220, 0.7)', ribLo: 'rgba(94, 28, 14, 0.35)',
    lip: ['#ffe2a8', '#ff9a3e', '#c04a1a'], lipStroke: '#6e220e',
    rivets: ['#ffd75e', '#ffe9a8', '#ffd75e', '#ffe9a8', '#ffd75e'], rivetStroke: 'rgba(255, 240, 210, 0.7)',
    emblem: 'maple', glow: '#ff8a3c',
  },
  {
    id: 'poutine', name: 'Poutine',
    rarity: 'rare', price: 150, unlock: 'gallery',
    shaft: ['#6b4423', '#d9a45f', '#b07a3a', '#4f3016'], shaftStroke: 'rgba(40, 24, 10, 0.7)', shaftLines: 'rgba(255, 225, 160, 0.28)',
    stripes: '#b07a3a',
    grip: '#8a5a2c', gripStroke: '#3e2410', gripHi: 'rgba(255, 220, 150, 0.5)',
    collar: ['#e8b84a', '#fff0b8', '#b8862a'], collarStroke: '#5e4210',
    blade: ['#fff4d0', '#ffd76e', '#d99a3e', '#8a5a22'], bladeStroke: '#4f2e10',
    ribHi: 'rgba(255, 248, 220, 0.7)', ribLo: 'rgba(80, 46, 16, 0.35)',
    lip: ['#fff0b0', '#e8b84a', '#9a6a22'], lipStroke: '#5e3c10',
    rivets: ['#fff0b8', '#ffd75e', '#fff0b8', '#ffd75e', '#fff0b8'], rivetStroke: 'rgba(90, 56, 16, 0.6)',
  },
  {
    id: 'caribou', name: 'Caribou',
    rarity: 'rare', price: 130, unlock: 'gallery',
    shaft: ['#7a5a3a', '#e8d2ac', '#c4a274', '#5a3e24'], shaftStroke: 'rgba(48, 32, 16, 0.65)', shaftLines: 'rgba(255, 240, 210, 0.25)',
    grip: '#d8c09a', gripStroke: '#6e5230', gripHi: 'rgba(255, 245, 225, 0.6)',
    collar: ['#9a7448', '#f0e2c4', '#6e5230'], collarStroke: '#46301a',
    blade: ['#fff8e8', '#ecd9b4', '#c4a274', '#8a6a44'], bladeStroke: '#5a3e24',
    ribHi: 'rgba(255, 250, 235, 0.65)', ribLo: 'rgba(70, 48, 26, 0.3)',
    lip: ['#f4e6c8', '#c9aa7c', '#7e5e3a'], lipStroke: '#4a3018',
    rivets: ['#5a3e24', '#5a3e24', '#5a3e24', '#5a3e24', '#5a3e24'], rivetStroke: 'rgba(255, 245, 220, 0.6)',
  },
  {
    id: 'hockey', name: 'Hockey',
    rarity: 'epic', price: 280, unlock: 'gallery',
    shaft: ['#1a3a7a', '#e8453c', '#ffffff', '#122a5c'], shaftStroke: 'rgba(8, 18, 44, 0.7)', shaftLines: 'rgba(255, 255, 255, 0.28)',
    stripes: '#e8453c',
    grip: '#16203a', gripStroke: '#0a1022', gripHi: 'rgba(255, 255, 255, 0.4)',
    collar: ['#e8453c', '#ffffff', '#b3261f'], collarStroke: '#6e1612',
    blade: ['#ffffff', '#f2f6ff', '#c9d6ee', '#8496bd'], bladeStroke: '#243a6e',
    ribHi: 'rgba(255, 255, 255, 0.8)', ribLo: 'rgba(36, 58, 110, 0.35)',
    lip: ['#ffd9d6', '#e8453c', '#a3241d'], lipStroke: '#6e1612',
    rivets: ['#ffd75e', '#ffffff', '#ffd75e', '#ffffff', '#ffd75e'], rivetStroke: 'rgba(255, 255, 255, 0.75)',
    emblem: 'star', glow: '#ff7a6a',
  },
  {
    id: 'tuque', name: 'Tuque',
    rarity: 'common', price: 60, unlock: 'gallery',
    shaft: ['#2f7a46', '#e8453c', '#ffffff', '#1f5a32'], shaftStroke: 'rgba(14, 40, 22, 0.7)', shaftLines: 'rgba(255, 255, 255, 0.25)',
    stripes: '#ffffff',
    grip: '#e8453c', gripStroke: '#8a1f1a', gripHi: 'rgba(255, 225, 220, 0.55)',
    collar: ['#ffffff', '#f2f4f8', '#c4ccd8'], collarStroke: '#6e7480',
    blade: ['#f6fff8', '#c8efd2', '#6fbf86', '#2f7a46'], bladeStroke: '#1a4a2a',
    ribHi: 'rgba(255, 255, 255, 0.7)', ribLo: 'rgba(26, 74, 42, 0.3)',
    lip: ['#ffffff', '#e8453c', '#a3241d'], lipStroke: '#6e1612',
    rivets: ['#ffffff', '#e8453c', '#ffffff', '#e8453c', '#ffffff'], rivetStroke: 'rgba(47, 122, 70, 0.6)',
  },
  {
    id: 'cabane', name: 'Cabane à Sucre',
    rarity: 'common', price: 70, unlock: 'gallery',
    shaft: ['#7a4a24', '#e0b06a', '#c08a44', '#5e3616'], shaftStroke: 'rgba(44, 24, 8, 0.7)', shaftLines: 'rgba(255, 220, 160, 0.25)',
    grip: '#a8622a', gripStroke: '#4e2a0e', gripHi: 'rgba(255, 214, 150, 0.5)',
    collar: ['#c98a3a', '#ffe2a4', '#8a5a22'], collarStroke: '#4e300e',
    blade: ['#ffe9c2', '#f0b860', '#c2822e', '#7a4a1a'], bladeStroke: '#4a2a0c',
    ribHi: 'rgba(255, 238, 200, 0.65)', ribLo: 'rgba(74, 42, 12, 0.35)',
    lip: ['#fff0d0', '#d99a44', '#8a5a22'], lipStroke: '#4e300e',
    rivets: ['#ffe2a4', '#ffe2a4', '#ffe2a4', '#ffe2a4', '#ffe2a4'], rivetStroke: 'rgba(78, 48, 14, 0.6)',
  },
  {
    id: 'horse', name: 'Ice-Fishing Horse',
    rarity: 'common', price: null, unlock: 'quest',
    shaft: ['#5f3a22', '#c98f5a', '#9a6638', '#432614'], shaftStroke: 'rgba(30, 16, 6, 0.7)', shaftLines: 'rgba(255, 220, 180, 0.22)',
    grip: '#2e2620', gripStroke: '#120e0a', gripHi: 'rgba(255, 220, 180, 0.4)',
    collar: ['#c9302a', '#ffd75e', '#8f1f1a'], collarStroke: '#5a1210',
    blade: ['#f2ece2', '#d6c4aa', '#a88e6c', '#6e563a'], bladeStroke: '#463222',
    ribHi: 'rgba(255, 245, 230, 0.6)', ribLo: 'rgba(70, 50, 34, 0.32)',
    lip: ['#ffe9c8', '#c9a26a', '#7e5a2e'], lipStroke: '#4a3014',
    rivets: ['#ffd75e', '#ffd75e', '#ffd75e', '#ffd75e', '#ffd75e'], rivetStroke: 'rgba(255, 240, 190, 0.65)',
    emblem: 'belt',
  },
  {
    id: 'bonhomme', name: 'Bonhomme',
    rarity: 'epic', price: null, unlock: 'pass',
    shaft: ['#3f6fb0', '#eaf6ff', '#9cc8ee', '#274a80'], shaftStroke: 'rgba(14, 32, 62, 0.7)', shaftLines: 'rgba(255, 255, 255, 0.3)',
    grip: '#e8453c', gripStroke: '#8a1f1a', gripHi: 'rgba(255, 235, 225, 0.6)',
    collar: ['#ffffff', '#eaf6ff', '#a8c8e8'], collarStroke: '#3f6fb0',
    blade: ['#ffffff', '#dcf1ff', '#8fc4ee', '#3f7ab8'], bladeStroke: '#1e4678',
    ribHi: 'rgba(255, 255, 255, 0.8)', ribLo: 'rgba(30, 70, 120, 0.3)',
    lip: ['#ffffff', '#bfe3ff', '#4f86c4'], lipStroke: '#1e4678',
    rivets: ['#e8453c', '#ffffff', '#e8453c', '#ffffff', '#e8453c'], rivetStroke: 'rgba(255, 255, 255, 0.75)',
    emblem: 'snowflake', glow: '#9ee8ff',
  },
  {
    id: 'nordique', name: 'Nordique',
    rarity: 'common', price: 55, unlock: 'gallery',
    shaft: ['#2a3a52', '#8fa8c4', '#5f7694', '#1a2638'], shaftStroke: 'rgba(8, 14, 24, 0.75)', shaftLines: 'rgba(200, 220, 245, 0.25)',
    grip: '#152030', gripStroke: '#080e18', gripHi: 'rgba(180, 205, 235, 0.4)',
    collar: ['#8fa8c4', '#e6f0fb', '#5f7694'], collarStroke: '#1a2638',
    blade: ['#f4f8fd', '#d2deec', '#9fb4cd', '#647a96'], bladeStroke: '#2c3e56',
    ribHi: 'rgba(255, 255, 255, 0.7)', ribLo: 'rgba(44, 62, 86, 0.3)',
    lip: ['#eef4fb', '#a9bdd4', '#566d8a'], lipStroke: '#26374d',
    rivets: ['#152030', '#152030', '#152030', '#152030', '#152030'], rivetStroke: 'rgba(230, 240, 251, 0.65)',
  },
  {
    id: 'boreal', name: 'Boréale',
    rarity: 'rare', price: null, unlock: 'crate',
    shaft: ['#1f5a4a', '#5ee6b0', '#3a9a8a', '#133a30'], shaftStroke: 'rgba(6, 24, 20, 0.7)', shaftLines: 'rgba(190, 255, 230, 0.25)',
    grip: '#2c3a5a', gripStroke: '#121a2e', gripHi: 'rgba(150, 200, 255, 0.45)',
    collar: ['#5ee6b0', '#d8fff0', '#2a8a78'], collarStroke: '#0e3a32',
    blade: ['#effff8', '#b4f7dc', '#5ed6b0', '#2a8a78'], bladeStroke: '#0e4a3e',
    ribHi: 'rgba(255, 255, 255, 0.75)', ribLo: 'rgba(14, 74, 62, 0.3)',
    lip: ['#e6fff4', '#7de8c4', '#2a8a78'], lipStroke: '#0e4a3e',
    rivets: ['#b4a0ff', '#7de8c4', '#ffe27a', '#7de8c4', '#b4a0ff'], rivetStroke: 'rgba(255, 255, 255, 0.7)',
    glow: '#5ee6b0',
  },
  {
    id: 'aero', name: 'Aero (Hydro Outage)',
    rarity: 'epic', price: 260, unlock: 'gallery',
    shaft: ['#2a2a2e', '#ffd75e', '#4a4a52', '#17171a'], shaftStroke: 'rgba(8, 8, 10, 0.8)', shaftLines: 'rgba(255, 215, 94, 0.4)',
    stripes: '#ffd75e',
    grip: '#17171a', gripStroke: '#000000', gripHi: 'rgba(255, 215, 94, 0.45)',
    collar: ['#ffd75e', '#fff3bf', '#b8961e'], collarStroke: '#4a3c08',
    blade: ['#f4f6fa', '#dfe5ee', '#aab6c8', '#5a667a'], bladeStroke: '#22262e',
    ribHi: 'rgba(255, 255, 255, 0.7)', ribLo: 'rgba(34, 38, 46, 0.4)',
    lip: ['#ffe27a', '#ffd75e', '#c49a1a'], lipStroke: '#4a3a08',
    rivets: ['#ffd75e', '#2a2a2e', '#ffd75e', '#2a2a2e', '#ffd75e'], rivetStroke: 'rgba(255, 243, 191, 0.7)',
    glow: '#ffd75e',
  },
  {
    id: 'milice', name: 'Milice',
    rarity: 'common', price: null, unlock: 'quest',
    shaft: ['#4a3e2a', '#a89260', '#7e6a44', '#332a1c'], shaftStroke: 'rgba(20, 16, 8, 0.75)', shaftLines: 'rgba(230, 214, 170, 0.22)',
    grip: '#5a4630', gripStroke: '#241c10', gripHi: 'rgba(240, 220, 180, 0.4)',
    collar: ['#7a7f88', '#d6dbe2', '#4e545e'], collarStroke: '#24282e',
    blade: ['#eef0ee', '#ccd2cc', '#98a29a', '#5a665e'], bladeStroke: '#2e382f',
    ribHi: 'rgba(255, 255, 250, 0.6)', ribLo: 'rgba(46, 56, 47, 0.32)',
    lip: ['#e2e6e0', '#9aa49c', '#56625a'], lipStroke: '#2a342c',
    rivets: ['#7a7f88', '#7a7f88', '#7a7f88', '#7a7f88', '#7a7f88'], rivetStroke: 'rgba(240, 244, 248, 0.6)',
    emblem: 'fleur',
  },
  {
    id: 'orignal', name: 'Orignal',
    rarity: 'rare', price: null, unlock: 'crate',
    shaft: ['#3e2a1c', '#8a6a4a', '#6a4a30', '#2a1a10'], shaftStroke: 'rgba(14, 8, 4, 0.8)', shaftLines: 'rgba(220, 196, 160, 0.22)',
    grip: '#2a1c12', gripStroke: '#100a06', gripHi: 'rgba(220, 190, 150, 0.35)',
    collar: ['#b89a6a', '#f0e2c4', '#7a6040'], collarStroke: '#3e2c18',
    blade: ['#f4efe4', '#d8cbb0', '#a8967a', '#6a5a44'], bladeStroke: '#3e3224',
    ribHi: 'rgba(255, 248, 230, 0.65)', ribLo: 'rgba(62, 50, 36, 0.35)',
    lip: ['#ede2c8', '#b8a480', '#6e5c40'], lipStroke: '#3a2e1e',
    rivets: ['#f0e2c4', '#8a6a4a', '#f0e2c4', '#8a6a4a', '#f0e2c4'], rivetStroke: 'rgba(255, 248, 230, 0.6)',
  },
  {
    id: 'harfang', name: 'Harfang',
    rarity: 'epic', price: 300, unlock: 'gallery',
    shaft: ['#d8d2c2', '#fffdf4', '#f0e2b8', '#a89c7c'], shaftStroke: 'rgba(70, 62, 40, 0.65)', shaftLines: 'rgba(160, 140, 90, 0.3)',
    grip: '#c9a94a', gripStroke: '#6e5a1e', gripHi: 'rgba(255, 248, 214, 0.65)',
    collar: ['#e8d48a', '#fffbe6', '#b89a46'], collarStroke: '#5e4c16',
    blade: ['#ffffff', '#f6f0dc', '#e2d4a4', '#b8a468'], bladeStroke: '#5e5230',
    ribHi: 'rgba(255, 255, 255, 0.85)', ribLo: 'rgba(94, 82, 48, 0.3)',
    lip: ['#fffbe6', '#ecd68a', '#a8862e'], lipStroke: '#5e4812',
    rivets: ['#e8c44a', '#fff6d0', '#e8c44a', '#fff6d0', '#e8c44a'], rivetStroke: 'rgba(94, 72, 18, 0.6)',
    glow: '#ffe9a8',
  },
  {
    id: 'cerf', name: 'Cerf',
    rarity: 'common', price: 50, unlock: 'gallery',
    shaft: ['#5a4a2e', '#c9a86a', '#9a7e48', '#3e3220'], shaftStroke: 'rgba(24, 18, 8, 0.72)', shaftLines: 'rgba(240, 224, 180, 0.24)',
    grip: '#3f6a3a', gripStroke: '#1a3018', gripHi: 'rgba(210, 240, 190, 0.45)',
    collar: ['#8a7a4a', '#e8dcb4', '#5e5230'], collarStroke: '#2e2814',
    blade: ['#f6f4e8', '#dcd4b4', '#b0a47a', '#726844'], bladeStroke: '#3e3824',
    ribHi: 'rgba(255, 252, 236, 0.65)', ribLo: 'rgba(62, 56, 36, 0.32)',
    lip: ['#efe8c8', '#c0b484', '#6e6440'], lipStroke: '#38321c',
    rivets: ['#3f6a3a', '#3f6a3a', '#3f6a3a', '#3f6a3a', '#3f6a3a'], rivetStroke: 'rgba(240, 236, 210, 0.6)',
  },
  {
    id: 'tempete', name: 'Tempête',
    rarity: 'common', price: null, unlock: 'pass',
    shaft: ['#4a5a70', '#c4d4e6', '#8a9cb4', '#2e3a4c'], shaftStroke: 'rgba(12, 18, 28, 0.75)', shaftLines: 'rgba(230, 240, 250, 0.26)',
    grip: '#3a4a60', gripStroke: '#161e2c', gripHi: 'rgba(200, 220, 245, 0.45)',
    collar: ['#8a9cb4', '#e6eef8', '#5a6c86'], collarStroke: '#263244',
    blade: ['#fafcff', '#e2ebf5', '#b4c4d8', '#7a8ca6'], bladeStroke: '#3a4c66',
    ribHi: 'rgba(255, 255, 255, 0.75)', ribLo: 'rgba(58, 76, 102, 0.32)',
    lip: ['#f0f5fb', '#b8c8dc', '#6e82a0'], lipStroke: '#34465e',
    rivets: ['#2e3a4c', '#2e3a4c', '#2e3a4c', '#2e3a4c', '#2e3a4c'], rivetStroke: 'rgba(240, 246, 252, 0.65)',
    emblem: 'snowflake',
  },
  {
    id: 'lumiere', name: 'Lumière',
    rarity: 'mythic', price: null, unlock: 'hidden',
    shaft: ['#7a5ad0', '#fff2c4', '#ffd75e', '#4a3490'], shaftStroke: 'rgba(30, 18, 70, 0.7)', shaftLines: 'rgba(255, 244, 210, 0.4)',
    grip: '#f4e6ff', gripStroke: '#6e4ab8', gripHi: 'rgba(255, 240, 180, 0.7)',
    collar: ['#ffd75e', '#fffbe6', '#c08bff'], collarStroke: '#5a3a9e',
    blade: ['#ffffff', '#fff6d6', '#ffe08a', '#e0b6ff'], bladeStroke: '#7a52c4',
    ribHi: 'rgba(255, 255, 255, 0.9)', ribLo: 'rgba(122, 82, 196, 0.3)',
    lip: ['#fffbe6', '#ffd75e', '#c08bff'], lipStroke: '#6e46b4',
    rivets: ['#ffffff', '#ffd75e', '#c08bff', '#ffd75e', '#ffffff'], rivetStroke: 'rgba(255, 250, 230, 0.8)',
    emblem: 'snowflake', glow: '#ffe9a0',
  },
  // Snow Pass collection rewards (unlocked by tier, never crate drops or gallery stock).
  {
    id: 'carved_paddle', name: 'Carved Paddle',
    rarity: 'rare', price: null, unlock: 'pass',
    shaft: ['#6b4524', '#d9a867', '#b07f45', '#4a2e16'], shaftStroke: 'rgba(34, 20, 8, 0.72)', shaftLines: 'rgba(255, 226, 176, 0.26)',
    grip: '#8a5a2c', gripStroke: '#3e2410', gripHi: 'rgba(255, 224, 170, 0.5)',
    collar: ['#c98a3a', '#ffe6b8', '#8a5a22'], collarStroke: '#4e300e',
    blade: ['#fff0cc', '#e8c48a', '#c2924e', '#8a5a2c'], bladeStroke: '#4a2c12',
    ribHi: 'rgba(255, 246, 220, 0.68)', ribLo: 'rgba(74, 44, 18, 0.34)',
    lip: ['#ffe8b8', '#d0a05c', '#865a2a'], lipStroke: '#4a2c12',
    rivets: ['#d9a867', '#8a5a2c', '#d9a867', '#8a5a2c', '#d9a867'], rivetStroke: 'rgba(255, 232, 190, 0.65)',
    emblem: 'maple',
  },
  {
    id: 'galvanized_legend', name: 'Galvanized Legend',
    rarity: 'legendary', price: null, unlock: 'pass',
    shaft: ['#5f6e7e', '#e8f1f8', '#aebfd0', '#3e4a58'], shaftStroke: 'rgba(18, 24, 34, 0.75)', shaftLines: 'rgba(240, 250, 255, 0.3)',
    grip: '#788a9c', gripStroke: '#2e3844', gripHi: 'rgba(240, 250, 255, 0.55)',
    collar: ['#9fb2c4', '#f4fbff', '#63778a'], collarStroke: '#26323e',
    blade: ['#ffffff', '#e2eef8', '#b4c8dc', '#7a90a8'], bladeStroke: '#33475c',
    ribHi: 'rgba(255, 255, 255, 0.8)', ribLo: 'rgba(46, 64, 84, 0.3)',
    lip: ['#f2f9ff', '#b8ccdf', '#6e859c'], lipStroke: '#33475c',
    rivets: ['#ffd75e', '#e2eef8', '#ffd75e', '#e2eef8', '#ffd75e'], rivetStroke: 'rgba(255, 255, 255, 0.8)',
    emblem: 'star', glow: '#bfe4ff',
  },
];

// ── Trails (13) ─────────────────────────────────────────────────────────────

export const TRAILS = [
  { id: 'ice', name: 'Ice Shavings', rarity: 'rare', price: null, unlock: 'crate', desc: 'A scuffed ribbon of ice chips and frost dust.' },
  { id: 'candy', name: 'Peppermint Twist', rarity: 'common', price: null, unlock: 'crate', desc: 'Red-and-white peppermint swirls left in the snow.' },
  { id: 'maple', name: 'Falling Maple', rarity: 'rare', price: 140, unlock: 'gallery', desc: 'Red and orange maple leaves tumbling out behind you.' },
  { id: 'gold', name: 'Gold Dust', rarity: 'epic', price: 260, unlock: 'gallery', desc: 'A sparkling wake of warm gold dust.' },
  { id: 'flurries', name: 'Flurries', rarity: 'common', price: 50, unlock: 'gallery', desc: 'Tiny snowflakes swirling in your tracks.' },
  // hidden quest / Snow Pass trails
  { id: 'ink_streak', name: 'Ink Streak', rarity: 'rare', price: null, unlock: 'hidden', desc: 'A streak of Caretaker ink and gold nib-flecks.' },
  { id: 'frozen_light', name: 'Frozen Light', rarity: 'epic', price: null, unlock: 'hidden', desc: 'Pale light caught in ice along every step.' },
  { id: 'northern_lights', name: 'Northern Lights', rarity: 'legendary', price: null, unlock: 'hidden', desc: 'An aurora ribbon rippling green, violet and rose.' },
  { id: 'woodsmoke', name: 'Woodsmoke', rarity: 'rare', price: null, unlock: 'pass', desc: 'Soft chimney smoke curling with ember sparks.' },
  { id: 'maple_sap', name: 'Maple Sap Trail', rarity: 'rare', price: null, unlock: 'pass', desc: 'Amber sap beading up in your tracks.' },
  { id: 'snow_angel', name: 'Snow Angel', rarity: 'epic', price: null, unlock: 'pass', desc: 'Wing-swept arcs of powder fanning behind you.' },
  { id: 'sugar_moon', name: 'Sugar Moon', rarity: 'legendary', price: null, unlock: 'pass', desc: 'Creamy moonlight dusted with maple sugar.' },
  { id: 'blackout_sparks', name: 'Blackout Sparks', rarity: 'epic', price: null, unlock: 'pass', desc: 'Hydro-failure static and snapping yellow sparks.' },
];

// ── Toppers (16) ────────────────────────────────────────────────────────────

export const TOPPERS = [
  { id: 'beaver', name: 'Beaver', rarity: 'common', price: 55, unlock: 'gallery', desc: 'A busy beaver perched on top, tail and all.' },
  { id: 'snowman', name: 'Snowman', rarity: 'rare', price: 120, unlock: 'gallery', desc: 'A tiny three-ball snowman riding shotgun.' },
  { id: 'maple_leaf', name: 'Maple Leaf', rarity: 'rare', price: 140, unlock: 'gallery', desc: 'A bright maple leaf spinning above the handle.' },
  { id: 'star', name: 'Star', rarity: 'epic', price: 240, unlock: 'gallery', desc: 'A golden star that twinkles over the blade.' },
  { id: 'tuque', name: 'Tuque', rarity: 'common', price: null, unlock: 'crate', desc: 'A knitted tuque with a pom-pom, keeping the handle cozy.' },
  // hidden quest / Snow Pass toppers
  { id: 'ledger_book', name: "Caretaker's Ledger", rarity: 'rare', price: null, unlock: 'hidden', desc: 'A tiny damp notebook that keeps its own hours.' },
  { id: 'archive_rat', name: 'Archive Rat', rarity: 'rare', price: null, unlock: 'hidden', desc: 'A library rat who has read every deed and eaten one.' },
  { id: 'curd_crown', name: 'Curd Crown', rarity: 'rare', price: null, unlock: 'hidden', desc: 'A crown of squeaky cheese curds. Slightly warm.' },
  { id: 'bakers_hat', name: "Baker's Hat", rarity: 'common', price: null, unlock: 'hidden', desc: 'A tall white toque dusted with flour.' },
  { id: 'bonhomme_sash', name: 'Bonhomme Sash', rarity: 'epic', price: null, unlock: 'pass', desc: 'A woven ceinture fléchée that ties itself.' },
  { id: 'snow_globe', name: 'Snow Globe', rarity: 'common', price: null, unlock: 'pass', desc: 'A tiny village under glass that is always mid-storm.' },
  { id: 'poutine_crown', name: 'Poutine Crown', rarity: 'rare', price: null, unlock: 'pass', desc: 'Gravy-glazed fries and curds, worn with dignity.' },
  { id: 'ice_crown', name: 'Ice Crown', rarity: 'epic', price: null, unlock: 'pass', desc: 'A circlet of clear blue lake ice that never melts.' },
  { id: 'cast_iron_pan', name: 'Cast-Iron Pan', rarity: 'rare', price: null, unlock: 'pass', desc: "Grand-mère's skillet, seasoned since 1962." },
  { id: 'plow_halo', name: 'Plow Halo', rarity: 'legendary', price: null, unlock: 'pass', desc: 'A ring of orange beacon light that clears the room.' },
  { id: 'northern_throne', name: 'Northern Throne', rarity: 'legendary', price: null, unlock: 'pass', desc: 'A little ice throne with aurora upholstery.' },
];

// ── Blade glows (8) ─────────────────────────────────────────────────────────

export const BLADE_GLOWS = [
  { id: 'frost', name: 'Frost Glow', rarity: 'common', price: null, unlock: 'crate', color: '#bfe9ff' },
  { id: 'maple', name: 'Maple Glow', rarity: 'common', price: 50, unlock: 'gallery', color: '#ff8a4a' },
  { id: 'gold', name: 'Gold Glow', rarity: 'rare', price: 120, unlock: 'gallery', color: '#ffd75e' },
  { id: 'violet', name: 'Violet Glow', rarity: 'rare', price: 130, unlock: 'gallery', color: '#b07bff' },
  { id: 'aurora', name: 'Aurora Glow', rarity: 'epic', price: 250, unlock: 'gallery', color: '#7dffb2' },
  { id: 'copper', name: 'Copper Glow', rarity: 'rare', price: null, unlock: 'hidden', color: '#ff9a5a' },
  { id: 'aurora_edge', name: 'Aurora Edge', rarity: 'epic', price: null, unlock: 'pass', color: '#6fffc4' },
  { id: 'frozen_heart', name: 'Frozen Heart', rarity: 'epic', price: null, unlock: 'pass', color: '#9fe0ff' },
];

// ── Lantern glows (6) ───────────────────────────────────────────────────────

export const LANTERN_GLOWS = [
  { id: 'amber', name: 'Amber Lantern', rarity: 'common', price: 45, unlock: 'gallery', color: '#ffb45e' },
  { id: 'moon', name: 'Moonlight', rarity: 'common', price: 55, unlock: 'gallery', color: '#cfe0ff' },
  { id: 'rose', name: 'Rose Lantern', rarity: 'rare', price: 120, unlock: 'gallery', color: '#ff8fb8' },
  { id: 'teal', name: 'Teal Lantern', rarity: 'rare', price: null, unlock: 'crate', color: '#5ee6d0' },
  { id: 'aurora', name: 'Aurora Lantern', rarity: 'epic', price: 255, unlock: 'gallery', color: '#7dffb2' },
  { id: 'red', name: 'Red Lantern', rarity: 'rare', price: null, unlock: 'pass', color: '#ff6a5a' },
];

// ── Name colours (6) ────────────────────────────────────────────────────────

export const NAME_COLORS = [
  { id: 'maple', name: 'Maple Red', rarity: 'common', price: 50, unlock: 'gallery', color: '#ff7a4a' },
  { id: 'mint', name: 'Mint', rarity: 'common', price: null, unlock: 'crate', color: '#8ff0b5' },
  { id: 'frost', name: 'Frost Blue', rarity: 'rare', price: 130, unlock: 'gallery', color: '#9bdcff' },
  { id: 'rose', name: 'Rose', rarity: 'rare', price: 120, unlock: 'gallery', color: '#ff8fb8' },
  { id: 'gold', name: 'Gold', rarity: 'epic', price: 240, unlock: 'gallery', color: '#ffd75e' },
  { id: 'violet', name: 'Violet', rarity: 'epic', price: 250, unlock: 'gallery', color: '#c08bff' },
];

// ── Emotes (8) — French-Canadian speech bubble quips, keys 1..8 ─────────────

export const EMOTES = [
  { id: 'bonjour_hi', key: '1', label: 'Bonjour-hi!', text: 'Bonjour-hi!' },
  { id: 'frette', key: '2', label: "C'est frette!", text: "C'est frette!" },
  { id: 'poutine', key: '3', label: 'Poutine break!', text: 'Poutine break!' },
  { id: 'merci', key: '4', label: 'Merci là!', text: 'Merci là!' },
  { id: 'tabarnouche', key: '5', label: 'Tabarnouche!', text: 'Tabarnouche!' },
  { id: 'bravo', key: '6', label: 'Bravo!', text: 'Bravo!' },
  { id: 'oh_la_la', key: '7', label: 'Oh là là!', text: 'Oh là là!' },
  { id: 'bonne_nuit', key: '8', label: 'Bonne nuit!', text: 'Bonne nuit!' },
];

// ── Titles (16) ─────────────────────────────────────────────────────────────

export const TITLES = [
  { id: 'chief_snow_officer', name: 'Chief Snow Officer', rarity: 'epic', unlock: 'pass', price: null, desc: 'Signed every snowbank in the village.' },
  { id: 'caretakers_apprentice', name: "Caretaker's Apprentice", rarity: 'common', unlock: 'quest', price: null, desc: 'Learned which shovel leans where.' },
  { id: 'maple_baron', name: 'Maple Baron', rarity: 'legendary', unlock: 'gallery', price: 520, desc: 'Owns more syrup than trees.' },
  { id: 'tourtiere_critic', name: 'Tourtière Critic', rarity: 'rare', unlock: 'quest', price: null, desc: 'Has opinions about crust.' },
  { id: 'uncle_freds_favourite', name: "Uncle Fred's Favourite", rarity: 'rare', unlock: 'hidden', price: null, desc: 'Nobody knows how this got on the board.' },
  { id: 'mayor_of_nowhere', name: 'Mayor of Nowhere', rarity: 'epic', unlock: 'hidden', price: null, desc: 'Presides over a village that is not on the map.' },
  { id: 'flag_magnet', name: 'Flag Magnet', rarity: 'common', unlock: 'milestone', price: null, desc: 'Did someone hang a flag here?' },
  { id: 'poutine_diplomat', name: 'Poutine Diplomat', rarity: 'rare', unlock: 'gallery', price: 150, desc: 'Keeps the curds squeaky and the peace.' },
  { id: 'hydro_survivor', name: 'Hydro Survivor', rarity: 'rare', unlock: 'quest', price: null, desc: 'Shovelled through the outage by candlelight.' },
  { id: 'snowplow_poet', name: 'Snowplow Poet', rarity: 'epic', unlock: 'pass', price: null, desc: 'Every cleared lane is a verse.' },
  { id: 'frette_certified', name: 'Frette Certified', rarity: 'common', unlock: 'quest', price: null, desc: 'It is officially cold enough.' },
  { id: 'cabane_legend', name: 'Cabane Legend', rarity: 'rare', unlock: 'gallery', price: 140, desc: 'Rolled taffy on snow and won.' },
  { id: 'midnight_shoveller', name: 'Midnight Shoveller', rarity: 'common', unlock: 'hidden', price: null, desc: 'The snow is quieter at 3 a.m.' },
  { id: 'blizzard_whisperer', name: 'Blizzard Whisperer', rarity: 'epic', unlock: 'gallery', price: 280, desc: 'Told the storm to keep it down.' },
  { id: 'six_inch_scholar', name: 'Six-Inch Scholar', rarity: 'common', unlock: 'milestone', price: null, desc: 'Knows exactly how much fell overnight.' },
  { id: 'sentier_keeper', name: 'Sentier Keeper', rarity: 'legendary', unlock: 'gallery', price: 540, desc: 'Every trail in the village stays clear because of you.' },
];

// ── Snow Pass speed-burst colour themes (8) ────────────────────────────────

export const BOOST_COLORS = [
  { id: 'maple', name: 'Maple', color: '#ff7a4a', color2: '#ffd75e' },
  { id: 'aurora', name: 'Aurora', color: '#6fffb0', color2: '#8a7bff' },
  { id: 'frost', name: 'Frost', color: '#cfefff', color2: '#5ec8ff' },
  { id: 'candy', name: 'Candy', color: '#ff7a8a', color2: '#ffffff' },
  { id: 'gold', name: 'Gold', color: '#ffd75e', color2: '#fff2b8' },
  { id: 'hydro', name: 'Hydro', color: '#ffe66d', color2: '#4fc3ff' },
  { id: 'emerald', name: 'Emerald', color: '#2fbf71', color2: '#b8ffd6' },
  { id: 'violet', name: 'Violet', color: '#b07bff', color2: '#ff7bc8' },
];

// ── Defaults ────────────────────────────────────────────────────────────────

export const DEFAULT_LOADOUT = {
  skin: 'classic',
  trail: null,
  topper: null,
  bladeGlow: null,
  lanternGlow: null,
  nameColor: null,
  title: null,
};

// ── Lookups & helpers ───────────────────────────────────────────────────────

const CATALOG_BY_KIND = {
  skin: SHOVEL_SKINS,
  trail: TRAILS,
  topper: TOPPERS,
  bladeGlow: BLADE_GLOWS,
  lanternGlow: LANTERN_GLOWS,
  nameColor: NAME_COLORS,
  title: TITLES,
};

const RARITY_KEYS = ['common', 'rare', 'epic', 'legendary', 'mythic'];

// Items that can drop from a dug-up crate (the original festive crate skins
// plus every item explicitly tagged unlock: 'crate').
export const CRATE_ELIGIBLE = [
  ...SHOVEL_SKINS,
  ...TRAILS,
  ...TOPPERS,
  ...BLADE_GLOWS,
  ...LANTERN_GLOWS,
  ...NAME_COLORS,
]
  .filter((item) => item.unlock === 'crate')
  .map((item) => {
    const kind = Object.keys(CATALOG_BY_KIND).find((k) => CATALOG_BY_KIND[k].includes(item));
    return { kind, id: item.id, rarity: item.rarity };
  });

const CRATE_POOLS = new Map();
for (const entry of CRATE_ELIGIBLE) {
  if (!CRATE_POOLS.has(entry.rarity)) CRATE_POOLS.set(entry.rarity, []);
  CRATE_POOLS.get(entry.rarity).push(entry);
}

export function itemByRef(kind, id) {
  const list = CATALOG_BY_KIND[kind];
  if (!list) return null;
  return list.find((entry) => entry.id === id) || null;
}

// Resolve a quest / Snow Pass cosmetic reward ref ("trail_maple", "glow_copper",
// "skin_carved_paddle", ...) to every catalog entry it could mean, in priority order.
export function cosmeticRefCandidates(ref) {
  const s = String(ref || '');
  if (!s) return [];
  const rules = [];
  for (const [kind, prefix] of [['topper', 'topper_'], ['trail', 'trail_'], ['skin', 'skin_']]) {
    if (s.startsWith(prefix)) rules.push([kind, s.slice(prefix.length)]);
  }
  if (s.startsWith('glow_')) {
    const id = s.slice(5);
    rules.push(['bladeGlow', id], ['lanternGlow', id], ['bladeGlow', id.split('_').pop()], ['lanternGlow', id.split('_').pop()]);
  }
  rules.push(['skin', s], ['topper', s], ['trail', s], ['bladeGlow', s], ['lanternGlow', s]);
  const out = [];
  const seen = new Set();
  for (const [kind, id] of rules) {
    if (!id) continue;
    const key = kind + ':' + id;
    if (seen.has(key)) continue;
    seen.add(key);
    const item = itemByRef(kind, id);
    if (item) out.push({ kind, id, item });
  }
  return out;
}

export function galleryItems() {
  const items = [];
  for (const [kind, list] of Object.entries(CATALOG_BY_KIND)) {
    for (const entry of list) {
      if (entry.unlock !== 'gallery') continue;
      const out = { kind, id: entry.id, name: entry.name, rarity: entry.rarity, price: entry.price };
      if (typeof entry.color === 'string') out.color = entry.color;
      items.push(out);
    }
  }
  return items.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind < b.kind ? -1 : 1;
    return a.price - b.price;
  });
}

export function duplicateFrost(rarity) {
  const table = { common: 15, rare: 35, epic: 90, legendary: 220, mythic: 600 };
  return Object.prototype.hasOwnProperty.call(table, rarity) ? table[rarity] : table.common;
}

// Effective drop odds: weights normalised across rarities that actually have
// crate items (legendary/mythic weights never silently inflate epic).
export function crateOdds() {
  const total = RARITY_KEYS.reduce((sum, key) => sum + (CRATE_POOLS.has(key) ? RARITIES[key].weight : 0), 0);
  const out = {};
  for (const key of RARITY_KEYS) if (CRATE_POOLS.has(key) && total > 0) out[key] = RARITIES[key].weight / total;
  return out;
}

export function rollCrate(rand = Math.random) {
  const keys = RARITY_KEYS.filter((key) => CRATE_POOLS.has(key));
  const total = keys.reduce((sum, key) => sum + RARITIES[key].weight, 0);
  let pick = rand() * total;
  let rarity = keys[keys.length - 1];
  for (const key of keys) {
    pick -= RARITIES[key].weight;
    if (pick < 0) { rarity = key; break; }
  }
  const pool = CRATE_POOLS.get(rarity) || CRATE_POOLS.get('common');
  const index = Math.min(pool.length - 1, Math.max(0, Math.floor(rand() * pool.length)));
  const entry = pool[index];
  return { kind: entry.kind, id: entry.id, rarity: entry.rarity };
}
