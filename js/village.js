// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Free Play hub data for "Shovel Snow" — pure data + geometry, zero imports, fully deterministic.
// World: 16000 x 10000 px. Biomes are ellipses; biomeAt() picks the smallest normalized distance.
// Perk values are fractional bonuses (+0.15 = +15%); `discount` is the fraction taken off prices.
// Sleds, snowmobile, skis, trails, monuments and buildings are visible to every player (shared hub).

export const HUB_W = 16000;
export const HUB_H = 10000;
export const VILLAGE_CENTER = { x: 8000, y: 5000 };

export const BIOMES = [
  {
    id: 'village',
    name: 'Village Centre',
    fr: 'Centre du Village',
    cx: 8000,
    cy: 5000,
    rx: 1500,
    ry: 1200,
    desc: 'String lights, a clocktower, and a poutine bowl big enough to swim in. Mind the cone.',
    palette: { ground: '#c9d3df', snow: '#f3f7fc', accent: '#c8283c', tree: '#2f6b4a' },
    music: 'village_waltz',
  },
  {
    id: 'pines',
    name: 'Pine Forest',
    fr: 'Forêt de Pins',
    cx: 2700,
    cy: 2000,
    rx: 2400,
    ry: 1800,
    desc: 'Ten thousand pine trees and at least one moose convinced he is a reindeer.',
    palette: { ground: '#b8c7c2', snow: '#eef5f2', accent: '#2f6b4a', tree: '#1e4d3a' },
    music: 'pine_quiet',
  },
  {
    id: 'lake',
    name: 'Frozen Lake',
    fr: 'Lac Gelé',
    cx: 8100,
    cy: 1900,
    rx: 2300,
    ry: 1550,
    desc: 'Solid enough to ski on, slippery enough to make philosophers of the uncoordinated.',
    palette: { ground: '#dbe8f0', snow: '#f8fbff', accent: '#7fb8d9', tree: '#3a6b7a' },
    music: 'lake_glide',
  },
  {
    id: 'railyard',
    name: 'Rail Yard',
    fr: 'Gare de Triage',
    cx: 5400,
    cy: 1250,
    rx: 1400,
    ry: 1050,
    desc: 'Where freight trains go to nap and the snowplow hall of fame keeps its medals polished.',
    palette: { ground: '#7d7a72', snow: '#e8e6e0', accent: '#d97b29', tree: '#4a5d4e' },
    music: 'railyard_shuffle',
  },
  {
    id: 'orchard',
    name: 'Orchard',
    fr: 'Verger',
    cx: 4900,
    cy: 5150,
    rx: 1400,
    ry: 1100,
    desc: 'Apple trees in neat little rows, all dreaming of becoming cider.',
    palette: { ground: '#c9c3a8', snow: '#f4f2e8', accent: '#c9463c', tree: '#6b5a3e' },
    music: 'orchard_ramble',
  },
  {
    id: 'mountain',
    name: 'Hillside Mountain',
    fr: 'Montagne',
    cx: 12800,
    cy: 8000,
    rx: 2800,
    ry: 1800,
    desc: 'Steep, scenic, and one bad decision away from a very fast trip to the bottom.',
    palette: { ground: '#aeb7c4', snow: '#f5f8fd', accent: '#5b7fb5', tree: '#2d4a53' },
    music: 'mountain_wind',
  },
  {
    id: 'docks',
    name: 'Frozen Docks',
    fr: 'Quais Gelés',
    cx: 8300,
    cy: 8350,
    rx: 1650,
    ry: 1300,
    desc: 'Piers frozen into the ice, and one suspiciously well-insulated fish market.',
    palette: { ground: '#8fa3b0', snow: '#e9f1f6', accent: '#1f6f8b', tree: '#35545f' },
    music: 'docks_lullaby',
  },
  {
    id: 'quarry',
    name: 'Old Quarry',
    fr: 'Vieille Carrière',
    cx: 5900,
    cy: 8300,
    rx: 1350,
    ry: 1350,
    desc: 'Big holes in the ground, even bigger machines, and a crane nobody remembers parking.',
    palette: { ground: '#6b6f78', snow: '#e3e6ea', accent: '#b0623a', tree: '#4a5450' },
    music: 'quarry_clank',
  },
  {
    id: 'maple',
    name: 'Maple Grove',
    fr: 'Érablière',
    cx: 2000,
    cy: 5000,
    rx: 1700,
    ry: 1100,
    desc: 'The sweetest place in the hub: syrup, taffy, and trees tapped like tiny banks.',
    palette: { ground: '#d3c6b0', snow: '#f8f2e6', accent: '#d1742a', tree: '#8a3b2e' },
    music: 'maple_swing',
  },
  {
    id: 'carnaval',
    name: 'Carnaval Fairground',
    fr: 'Carnaval',
    cx: 11350,
    cy: 5000,
    rx: 1600,
    ry: 1300,
    desc: 'Ice palaces, a frozen carousel, and a giant snowman judging your dance moves.',
    palette: { ground: '#b9c7dd', snow: '#f6f9ff', accent: '#2a63b8', tree: '#3c5580' },
    music: 'carnaval_fanfare',
  },
  {
    id: 'sugar',
    name: 'Sugar Shack',
    fr: 'Cabane à Sucre',
    cx: 2800,
    cy: 8050,
    rx: 2300,
    ry: 1550,
    desc: 'Wood smoke, boiling syrup, and snow taffy rolled so fresh it still has opinions.',
    palette: { ground: '#c9b8a0', snow: '#fbf4ea', accent: '#c66a1f', tree: '#5a4632' },
    music: 'sugar_shack_fiddle',
  },
  {
    id: 'tundra',
    name: 'Windswept Tundra',
    fr: 'Toundra du Nord',
    cx: 13300,
    cy: 2400,
    rx: 2500,
    ry: 2100,
    desc: 'Wide-open snow under the aurora, where the wind has no manners and Uncle Fred has fewer.',
    palette: { ground: '#c3d0da', snow: '#f4f9ff', accent: '#7fe0c3', tree: '#33505c' },
    music: 'aurora_drone',
  },
];

// Normalized squared ellipse distance; nearest biome wins, ties go to the earlier entry.
export function biomeAt(x, y) {
  let bestId = BIOMES[0].id;
  let bestD = Infinity;
  for (const b of BIOMES) {
    const nx = (x - b.cx) / b.rx;
    const ny = (y - b.cy) / b.ry;
    const d = nx * nx + ny * ny;
    if (d < bestD) {
      bestD = d;
      bestId = b.id;
    }
  }
  return bestId;
}

export function inHub(x, y) {
  return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= HUB_W && y >= 0 && y <= HUB_H;
}

export const MONUMENTS = [
  {
    id: 'poutine_bowl',
    name: 'The Giant Poutine Bowl',
    fr: 'Le Bol de Poutine Géant',
    biome: 'village',
    x: 7350,
    y: 4700,
    r: 140,
    desc: 'A bowl of poutine the size of a barn. The curds squeak in a minor key.',
    note: '"Free refills. Please do not swim in the gravy."',
  },
  {
    id: 'eternal_cone',
    name: 'The Eternal Traffic Cone',
    fr: 'Le Cône de Circulation Éternel',
    biome: 'village',
    x: 9020,
    y: 5780,
    r: 100,
    desc: 'Nobody knows who put it there. Nobody dares move it. Construction crews salute it.',
    note: '"Reserved parking: forever."',
  },
  {
    id: 'bonhomme',
    name: 'Bonhomme Ice Statue',
    fr: 'La Statue de Bonhomme',
    biome: 'carnaval',
    x: 11050,
    y: 4750,
    r: 140,
    desc: 'The official mascot of winter, carved from a single block of ice and one very large tuque.',
    note: '"He is not cold. He is Canadian."',
  },
  {
    id: 'frozen_carousel',
    name: 'The Frozen Carousel',
    fr: 'Le Carrousel Gelé',
    biome: 'carnaval',
    x: 11650,
    y: 5300,
    r: 130,
    desc: 'A carousel mid-spin, frozen solid one January midnight. The horses look thrilled.',
    note: '"Please do not lick the carousel. We know who you are."',
  },
  {
    id: 'taffy_fountain',
    name: 'Maple Taffy Fountain',
    fr: "La Fontaine de Tire d'Érable",
    biome: 'maple',
    x: 2100,
    y: 5000,
    r: 130,
    desc: 'A fountain of warm taffy that pours all year and cools on contact with the snow.',
    note: '"Dip your stick. Roll your taffy. Do not dip anything else."',
  },
  {
    id: 'great_snowblower',
    name: 'The Great Snowblower',
    fr: 'Le Grand Souffleur',
    biome: 'pines',
    x: 3000,
    y: 2200,
    r: 150,
    desc: 'A municipal snowblower the size of a locomotive. It has never lost a fight with the sky.',
    note: '"Warning: loud enough to start spring."',
  },
  {
    id: 'largest_tuque',
    name: "World's Largest Tuque",
    fr: 'Le Plus Grand Tuque du Monde',
    biome: 'tundra',
    x: 13200,
    y: 2300,
    r: 140,
    desc: 'Forty feet of knitted wool perched on a hill, keeping the whole ridge warm.',
    note: '"Hand-knitted by 3,000 grandmas. Please do not unravel."',
  },
  {
    id: 'hockey_stick',
    name: 'The Giant Hockey Stick',
    fr: 'La Crosse de Hockey Géante',
    biome: 'lake',
    x: 8100,
    y: 2000,
    r: 150,
    desc: 'Taller than the treeline and angled at the sky, waiting for a pass from the aurora.',
    note: '"In case of overtime, break glass."',
  },
  {
    id: 'snowplow_hall',
    name: 'Municipal Snowplow Hall of Fame',
    fr: 'Temple de la Renommée des Chasse-Neige',
    biome: 'railyard',
    x: 5650,
    y: 1050,
    r: 160,
    desc: 'Eleven legendary plows, each with a name, a record, and a dent it refuses to explain.',
    note: '"None of these trucks ever lost a driveway."',
  },
  {
    id: 'quarry_crane',
    name: 'The Rusty Crane',
    fr: 'La Grue Rouillée',
    biome: 'quarry',
    x: 5900,
    y: 8300,
    r: 150,
    desc: "The oldest resident of the quarry. It has not lifted a stone since the great snow of '98, but it still waves.",
    note: '"Do not feed the crane. It is watching."',
  },
  {
    id: 'icebound_schooner',
    name: 'The Icebound Schooner',
    fr: 'La Goélette Prisonnière des Glaces',
    biome: 'docks',
    x: 8300,
    y: 8400,
    r: 140,
    desc: 'A three-masted schooner frozen in for the season. Legend says her cargo is pure maple syrup.',
    note: '"Gone fishing. Back in spring. — The Captain (probably)"',
  },
  {
    id: 'syrup_cauldron',
    name: 'The Bubbling Cauldron',
    fr: 'Le Chaudron Bouillonnant',
    biome: 'sugar',
    x: 2900,
    y: 8050,
    r: 120,
    desc: 'A hundred-year-old sugar cauldron, forever at a rolling boil. The air around it smells like breakfast.',
    note: '"Stir counter-clockwise. Clockwise is for troublemakers."',
  },
  {
    id: 'golden_apple',
    name: 'The Golden Apple',
    fr: "La Pomme d'Or",
    biome: 'orchard',
    x: 4850,
    y: 5150,
    r: 110,
    desc: 'A five-metre brass apple awarded to the orchard that survived the worst winter on record.',
    note: '"Not edible. We checked. Twice."',
  },
  {
    id: 'summit_bell',
    name: 'The Summit Bell',
    fr: 'La Cloche du Sommet',
    biome: 'mountain',
    x: 12800,
    y: 8100,
    r: 130,
    desc: 'Ring it once for good snow, twice for a snow day, and three times to annoy the whole mountain.',
    note: '"Ringing after midnight is considered a snow sport."',
  },
];

// Restorable buildings. `job` is unique per building: one worker job (one animation) per site.
// workerHome is the spot craftsmen walk out from (180–320 px from the door, clear of every footprint).
export const BUILDINGS = [
  {
    id: 'boulangerie',
    name: 'Boulangerie',
    fr: 'La Boulangerie',
    biome: 'village',
    x: 7700,
    y: 4600,
    w: 180,
    h: 130,
    cost: 600,
    buildSeconds: 90,
    workers: 2,
    workerHome: { x: 7520, y: 4740 },
    job: 'job_boulangerie',
    perk: {
      type: 'euroMult',
      value: 0.15,
      name: 'Fresh Bread Aroma',
      desc: '+15% euros from shovelling — the whole village smells like warm baguette.',
    },
    desc: 'Restore the village bakery and its wood-fired oven. The croissants will be ready before the mortar is dry.',
  },
  {
    id: 'cafe',
    name: 'Café',
    fr: 'Le Café',
    biome: 'village',
    x: 8300,
    y: 4700,
    w: 160,
    h: 120,
    cost: 1300,
    buildSeconds: 120,
    workers: 2,
    workerHome: { x: 8460, y: 4810 },
    job: 'job_cafe',
    perk: {
      type: 'lantern',
      value: 0.2,
      name: 'Steaming Windows',
      desc: '+20% lantern radius — the windows glow from a block away, and so do you.',
    },
    desc: 'A corner café with frost on the glass and a wood stove inside. Fix the roof and the espresso machine roars back to life.',
  },
  {
    id: 'forge',
    name: 'The Old Forge',
    fr: 'La Vieille Forge',
    biome: 'village',
    x: 8650,
    y: 5200,
    w: 170,
    h: 140,
    cost: 1700,
    buildSeconds: 150,
    workers: 2,
    workerHome: { x: 8500, y: 5330 },
    job: 'job_forge',
    perk: {
      type: 'discount',
      value: 0.1,
      name: 'Honest Iron',
      desc: '10% off travel tiers, vehicles and workshop upgrades — the blacksmith drives a hard, fair bargain.',
    },
    desc: 'Rebuild the stone forge at the edge of the square. The bellows wheeze, the anvil sings, and prices somehow drop.',
  },
  {
    id: 'marche',
    name: 'Marché Public',
    fr: 'Le Marché Public',
    biome: 'village',
    x: 7500,
    y: 5700,
    w: 240,
    h: 160,
    cost: 2200,
    buildSeconds: 180,
    workers: 3,
    workerHome: { x: 7700, y: 5820 },
    job: 'job_marche',
    perk: {
      type: 'euroMult',
      value: 0.2,
      name: 'Market Day Hustle',
      desc: '+20% euros — vendors pay in coins, and some of them roll your way.',
    },
    desc: 'Stalls, crates and a suspiciously cheerful fishmonger. Restore the market roof before the first blizzard of the season.',
  },
  {
    id: 'ecole',
    name: 'École du Village',
    fr: "L'École du Village",
    biome: 'village',
    x: 8850,
    y: 4400,
    w: 200,
    h: 150,
    cost: 1400,
    buildSeconds: 165,
    workers: 2,
    workerHome: { x: 8700, y: 4250 },
    job: 'job_ecole',
    perk: {
      type: 'sweep',
      value: 0.12,
      name: 'Yard Duty',
      desc: '+12% shovel sweep width — the kids show you how the pros clear a rink.',
    },
    desc: 'A two-room schoolhouse with a bell rope and a boot rack. Repair it and recess becomes a masterclass in snow clearing.',
  },
  {
    id: 'rink',
    name: 'Patinoire',
    fr: 'La Patinoire',
    biome: 'village',
    x: 6850,
    y: 5000,
    w: 260,
    h: 180,
    cost: 2900,
    buildSeconds: 210,
    workers: 3,
    workerHome: { x: 7020, y: 5180 },
    job: 'job_rink',
    perk: {
      type: 'vehicleSpeed',
      value: 0.15,
      name: 'Zamboni Smooth',
      desc: '+15% vehicle speed — a freshly flooded ice lane runs right out of town.',
    },
    desc: 'Flood it, freeze it, lace up. A proper outdoor rink with boards, lights and a snowbank for spectators.',
  },
  {
    id: 'auberge',
    name: 'Auberge du Nord',
    fr: "L'Auberge du Nord",
    biome: 'village',
    x: 7150,
    y: 4300,
    w: 210,
    h: 160,
    cost: 3200,
    buildSeconds: 240,
    workers: 3,
    workerHome: { x: 7300, y: 4440 },
    job: 'job_auberge',
    perk: {
      type: 'travel',
      value: 0.12,
      name: 'Warm Beds, Hot Coffee',
      desc: "+12% travel speed — a good night's sleep makes the boots lighter.",
    },
    desc: 'A stone inn with a steep roof and a porch that faces the sunrise. Restore the rooms and travellers wake up ready to go.',
  },
  {
    id: 'clocktower',
    name: "Tour de l'Horloge",
    fr: "La Tour de l'Horloge",
    biome: 'village',
    x: 8000,
    y: 5350,
    w: 150,
    h: 150,
    cost: 4800,
    buildSeconds: 330,
    workers: 3,
    workerHome: { x: 8180, y: 5480 },
    job: 'job_clocktower',
    perk: {
      type: 'nightBonus',
      value: 0.25,
      name: 'Moonlit Chimes',
      desc: '+25% night earnings — the clock chimes and the whole night shift looks up.',
    },
    desc: 'The heart of the village. Fix the great clock and it will keep time for every lantern on the map.',
  },
  {
    id: 'bibliotheque',
    name: 'Bibliothèque',
    fr: 'La Bibliothèque',
    biome: 'orchard',
    x: 4900,
    y: 5600,
    w: 190,
    h: 150,
    cost: 2800,
    buildSeconds: 225,
    workers: 2,
    workerHome: { x: 4720, y: 5720 },
    job: 'job_bibliotheque',
    perk: {
      type: 'sweep',
      value: 0.18,
      name: 'Snow-Clearing Manuals',
      desc: '+18% shovel sweep width — someone finally read the instructions.',
    },
    desc: 'A stone library tucked between the apple rows. Restore the reading room and the stacks of snow-removal manuals.',
  },
  {
    id: 'chapelle',
    name: "Chapelle de l'Érable",
    fr: "La Chapelle de l'Érable",
    biome: 'maple',
    x: 2300,
    y: 5500,
    w: 160,
    h: 220,
    cost: 3600,
    buildSeconds: 270,
    workers: 3,
    workerHome: { x: 2470, y: 5620 },
    job: 'job_chapelle',
    perk: {
      type: 'frostMult',
      value: 0.12,
      name: 'Quiet Sanctuary',
      desc: '+12% Frost — a moment of peace makes the cold feel earned.',
    },
    desc: 'A little wooden chapel with a maple-leaf steeple. Ring the bell and the whole grove seems warmer.',
  },
  {
    id: 'caserne',
    name: 'Caserne de Pompiers',
    fr: 'La Caserne de Pompiers',
    biome: 'railyard',
    x: 5200,
    y: 1500,
    w: 200,
    h: 170,
    cost: 4200,
    buildSeconds: 285,
    workers: 3,
    workerHome: { x: 5050, y: 1650 },
    job: 'job_caserne',
    perk: {
      type: 'travel',
      value: 0.08,
      name: 'Heated Garage',
      desc: '+8% travel speed — the fire hall lends its hot cocoa and its hot tires.',
    },
    desc: 'Red doors, a brass pole, one very old fire engine. Restore the hall so the volunteers have somewhere to run from.',
  },
  {
    id: 'cabane',
    name: 'Cabane à Sucre',
    fr: 'La Cabane à Sucre',
    biome: 'sugar',
    x: 3350,
    y: 8350,
    w: 220,
    h: 160,
    cost: 4800,
    buildSeconds: 315,
    workers: 4,
    workerHome: { x: 3560, y: 8470 },
    job: 'job_cabane',
    perk: {
      type: 'nightBonus',
      value: 0.12,
      name: 'Sugar Rush',
      desc: "+12% night earnings — one spoonful of taffy and the dark doesn't stand a chance.",
    },
    desc: 'A cedar sugar shack with a steam chimney and benches outside. Fix the evaporator and the whole hub gets sweeter.',
  },
  {
    id: 'poissonnerie',
    name: 'Poissonnerie',
    fr: 'La Poissonnerie',
    biome: 'docks',
    x: 7950,
    y: 8100,
    w: 200,
    h: 140,
    cost: 6800,
    buildSeconds: 360,
    workers: 4,
    workerHome: { x: 7780, y: 8240 },
    job: 'job_poissonnerie',
    perk: {
      type: 'euroMult',
      value: 0.1,
      name: 'Frozen-Fresh Daily',
      desc: '+10% euros — the fish is fresh, the prices are fresh, the customers pay in crisp bills.',
    },
    desc: 'A blue clapboard fish market on the frozen docks. Rebuild the counter and the morning catch finds its way back.',
  },
  {
    id: 'cinema',
    name: 'Cinéma du Sommet',
    fr: 'Le Cinéma du Sommet',
    biome: 'mountain',
    x: 12200,
    y: 7600,
    w: 240,
    h: 170,
    cost: 8500,
    buildSeconds: 420,
    workers: 4,
    workerHome: { x: 12000, y: 7440 },
    job: 'job_cinema',
    perk: {
      type: 'lantern',
      value: 0.18,
      name: 'Marquee Lights',
      desc: '+18% lantern radius — the old sign still knows how to light up the hillside.',
    },
    desc: 'A hilltop movie palace with a hand-painted marquee. Restore the projector and the whole mountain gets a night light.',
  },
];

export const FRED = {
  id: 'uncle_fred',
  name: 'Uncle Fred',
  fr: 'Mononcle Fred',
  biome: 'tundra',
  x: 14200,
  y: 1200,
  revealQuest: 's3_4',
  desc: 'Retired snowmobile racer, self-declared entrepreneur, and the only man in the tundra who owes everybody money.',
  lines: [
    "Tabarnouche, a visitor! Bienvenue! I was just teachin' my snowmobile to fetch — she mostly brings back poutine, which is fine.",
    "Mononcle Fred knows a guy who knows a guy. For five hundred euros I sell you the other half of the map. Non? Okay, three hundred.",
    "My ex-wife's brother, he win the lottery, eh? He buy a whole sugar shack and don't invite nobody. Family, tabarnouche. Now he owe me fifty bucks for the syrup.",
    "You shovel like a tourist, mon ami. Put your hips in it — like paddlin' a canoe through a poutine! Voilà.",
    "One day I get rich, I buy the aurora and charge admission. Five euros a look, eh? Snowmobile parts don't pay for themselves, and I got one expensive snowmobile.",
  ],
};

// Shovel travel tiers. Bought with euros OR gated behind story quests / XP — never both.
export const TRAVEL_TIERS = [
  {
    tier: 1,
    name: 'Snow Boots',
    fr: 'Bottines de Neige',
    mult: 1.15,
    cost: 900,
    unlock: null,
    desc: 'A decent pair of lined boots. You walk 15% faster and complain 40% less.',
  },
  {
    tier: 2,
    name: 'Village Express',
    fr: "L'Express du Village",
    mult: 1.35,
    cost: 3200,
    unlock: null,
    desc: 'Waxed laces, a thermos, and a route you know by heart: 35% faster between shovels.',
  },
  {
    tier: 3,
    name: 'Moose-Track Stride',
    fr: "Foulée d'Orignal",
    mult: 1.6,
    cost: null,
    unlock: { type: 'quest', id: 's2_3' },
    desc: 'You have learned to step where the moose step. 60% faster, with antler-level confidence.',
  },
  {
    tier: 4,
    name: 'North Wind Legs',
    fr: 'Jambes de Vent du Nord',
    mult: 1.9,
    cost: null,
    unlock: { type: 'xp', level: 15 },
    desc: 'The north wind pushes your back, not your face. 90% faster once you have the experience.',
  },
  {
    tier: 5,
    name: 'Chemin du Roy',
    fr: 'La Grand-Vitesse',
    mult: 2.2,
    cost: null,
    unlock: { type: 'quest', id: 's4_3' },
    desc: "The old king's road, claimed for shovelling. 2.2x speed — you arrive before your snowflakes do.",
  },
];

// Multiplier for a shovel travel tier (number or tier object); unknown tiers fall back to 1.
export function shovelSpeedMult(tier) {
  const n = typeof tier === 'object' && tier !== null ? tier.tier : tier;
  const entry = TRAVEL_TIERS.find((t) => t.tier === n);
  return entry ? entry.mult : 1;
}

export const SKIS = {
  id: 'skis',
  name: 'Cross-Country Skis',
  fr: 'Skis de Fond',
  unlockQuest: 's2_4',
  trailSpeedMult: 1.9,
  desc: 'Shared on the trails only: 1.9x speed while skiing a marked trail, normal boot speed everywhere else.',
};

function round1(value) {
  return Math.round(value * 10) / 10;
}

function trailLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return round1(total);
}

function makeTrail(id, name, biome, points) {
  return { id, name, biome, points, length: trailLength(points) };
}

// Shared ski trails: every player sees the same tracks; skis make them fast.
export const SKI_TRAILS = [
  makeTrail('sentier_des_pins', 'Sentier des Pins', 'pines', [
    [1200, 900],
    [1900, 1300],
    [2600, 1000],
    [3300, 1300],
    [3900, 1000],
    [4400, 1500],
    [4000, 2100],
    [3300, 2500],
    [2650, 3050],
    [1900, 3400],
  ]),
  makeTrail('boucle_du_lac', 'Boucle du Lac', 'lake', [
    [6500, 1200],
    [7300, 900],
    [8150, 780],
    [9000, 950],
    [9800, 1300],
    [10000, 2000],
    [9500, 2700],
    [8700, 3100],
    [7900, 3050],
    [7100, 2800],
    [6600, 2200],
    [6400, 1600],
  ]),
  makeTrail('traverse_du_village', 'Traverse du Village', 'village', [
    [5900, 4900],
    [6500, 4800],
    [7100, 4950],
    [7600, 5150],
    [8150, 5000],
    [8700, 4900],
    [9200, 5050],
    [9700, 4950],
    [10300, 5100],
  ]),
  makeTrail('descente_du_verger', 'Descente du Verger', 'orchard', [
    [3800, 4700],
    [4300, 4900],
    [4800, 4700],
    [5400, 5000],
    [5800, 5500],
    [5300, 5800],
    [4700, 5600],
    [4100, 5800],
  ]),
  makeTrail('piste_de_l_aurore', "Piste de l'Aurore", 'tundra', [
    [11800, 1500],
    [12500, 1200],
    [13200, 900],
    [14000, 1200],
    [14600, 800],
    [15100, 1300],
    [14800, 2100],
    [14200, 2700],
    [13500, 3200],
    [12700, 3400],
  ]),
  makeTrail('route_des_erables', 'Route des Érables', 'maple', [
    [2500, 4700],
    [3300, 5000],
    [4100, 4900],
    [4900, 5100],
    [5700, 4900],
    [6500, 4900],
    [7300, 5100],
    [8000, 5000],
    [8700, 5100],
    [9400, 5000],
    [10100, 5100],
    [10900, 5300],
    [11700, 5700],
    [12300, 6350],
    [12700, 7100],
    [13000, 7750],
  ]),
];

// Vehicles are part of the shared hub: everyone sees every sled and the snowmobile.
// Sleds work anywhere; the snowmobile is unlocked by the s3_4 parts quest.
// Each snowmobile upgrade adds +0.15 to speedMult; `speedMult` on an upgrade is that increment
// and `totalSpeedMult` is baseSpeedMult + 0.15 * level after buying it.
export const VEHICLES = {
  sleds: [
    {
      id: 'wooden_sled',
      name: 'Wooden Sled',
      fr: 'Traineau en Bois',
      price: 8000,
      speedMult: 1.35,
      desc: 'Grand-père built it from ash and stubbornness. Waxed runners, 1.35x speed on any snow.',
    },
    {
      id: 'racer_sled',
      name: 'Coureur Sled',
      fr: 'Traineau de Course',
      price: 12000,
      speedMult: 1.55,
      desc: 'Low, sleek and painted racing red. 1.55x speed on any snow, slight risk of joy.',
    },
    {
      id: 'golden_sled',
      name: 'Golden Sled',
      fr: 'Traineau Doré',
      price: 15000,
      speedMult: 1.8,
      desc: 'Brass runners, velvet seat, absurd on a hill. 1.8x speed on any snow and worth every euro.',
    },
  ],
  snowmobile: {
    id: 'old_snowmobile',
    name: 'Old Snowmobile',
    fr: 'La Vieille Motoneige',
    unlockQuest: 's3_4',
    baseSpeedMult: 2.4,
    desc: "Uncle Fred's retired racing snowmobile: 2.4x base speed anywhere, tuned up in five stages of questionable engineering.",
    upgrades: [
      {
        level: 1,
        cost: 10000,
        speedMult: 0.15,
        totalSpeedMult: 2.55,
        desc: 'Fresh spark plugs and a belt that no longer doubles as a skipping rope.',
      },
      {
        level: 2,
        cost: 18000,
        speedMult: 0.15,
        totalSpeedMult: 2.7,
        desc: 'Carburetor cleaned by Fred himself. It only backfires when it is embarrassed.',
      },
      {
        level: 3,
        cost: 28000,
        speedMult: 0.15,
        totalSpeedMult: 2.85,
        desc: 'Studded track. Now it climbs hillsides and grudges with equal ease.',
      },
      {
        level: 4,
        cost: 38000,
        speedMult: 0.15,
        totalSpeedMult: 3.0,
        desc: 'Engine bored out over a quart of maple syrup. Runs sweet, smells sweeter.',
      },
      {
        level: 5,
        cost: 50000,
        speedMult: 0.15,
        totalSpeedMult: 3.15,
        desc: 'Full racing rebuild. It does not go faster than the wind; it negotiates.',
      },
    ],
  },
};

export const COIN_CACHES = [
  {
    id: 'lucky_loonie',
    name: 'Lucky Loonie Cache',
    fr: 'La Cagnotte du Huard Chanceux',
    chanceText: '1 in 10,000',
    oneIn: 10000,
    euros: 5000,
    frost: 25,
    desc: 'A golden coin buried under a snowbank. Rare, shiny, and worth a month of shovelling.',
  },
  {
    id: 'bonhomme_vault',
    name: "Bonhomme's Vault",
    fr: 'Le Coffre de Bonhomme',
    chanceText: '1 in 100,000',
    oneIn: 100000,
    euros: 50000,
    frost: 150,
    desc: 'A golden cache sealed in ice with a tuque-shaped lock. The single biggest frozen payday.',
  },
  {
    id: 'aurora_treasury',
    name: 'Aurora Treasury',
    fr: 'Le Trésor de l’Aurore',
    chanceText: '1 in 1,000,000',
    oneIn: 1000000,
    euros: 500000,
    frost: 1000,
    desc: 'The myth among myths: a mythic golden hoard that only appears under the northern lights. Legend says it pays for the whole village.',
  },
];

// ---- Deterministic buried collectibles (48 notes + 24 odd coins) ----
// Local mulberry32: village.js never imports rules.js so it stays pure data.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SPOT_COUNT = 72;
const SPOT_NOTE_COUNT = 48;
const SPOT_EDGE_MARGIN = 300;
const SPOT_SAFE_GAP = 360; // spec requires >= 350; 10 px slack for rounding
const SPOT_SAFE_BUILDING_MARGIN = 130; // spec requires outside footprint + 120; 10 px slack

function nearAnyBuilding(x, y, margin) {
  for (const b of BUILDINGS) {
    if (Math.abs(x - b.x) <= b.w / 2 + margin && Math.abs(y - b.y) <= b.h / 2 + margin) return true;
  }
  return false;
}

function buildHiddenSpots() {
  const rng = mulberry32(0x5f0a51);
  const placed = [];

  const isValid = (x, y) => {
    if (x < SPOT_EDGE_MARGIN || x > HUB_W - SPOT_EDGE_MARGIN) return false;
    if (y < SPOT_EDGE_MARGIN || y > HUB_H - SPOT_EDGE_MARGIN) return false;
    for (const p of placed) {
      const dx = x - p.x;
      const dy = y - p.y;
      if (dx * dx + dy * dy < SPOT_SAFE_GAP * SPOT_SAFE_GAP) return false;
    }
    return !nearAnyBuilding(x, y, SPOT_SAFE_BUILDING_MARGIN);
  };

  // Pass 1: seed every biome with up to 3 spots inside its own ellipse.
  for (const biome of BIOMES) {
    for (let n = 0; n < 3; n++) {
      for (let attempt = 0; attempt < 600; attempt++) {
        const angle = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * 0.92;
        const x = Math.round(biome.cx + Math.cos(angle) * rad * biome.rx);
        const y = Math.round(biome.cy + Math.sin(angle) * rad * biome.ry);
        if (isValid(x, y)) {
          placed.push({ x, y });
          break;
        }
      }
    }
  }

  // Pass 2: fill the rest uniformly across the map (rejection sampling).
  let guard = 0;
  while (placed.length < SPOT_COUNT && guard < 60000) {
    guard++;
    const x = Math.round(SPOT_EDGE_MARGIN + rng() * (HUB_W - SPOT_EDGE_MARGIN * 2));
    const y = Math.round(SPOT_EDGE_MARGIN + rng() * (HUB_H - SPOT_EDGE_MARGIN * 2));
    if (isValid(x, y)) placed.push({ x, y });
  }

  // Kinds: 48 notes + 24 odd coins, Fisher-Yates shuffled on the same deterministic stream.
  const kinds = [];
  for (let i = 0; i < SPOT_NOTE_COUNT; i++) kinds.push('note');
  for (let i = SPOT_NOTE_COUNT; i < SPOT_COUNT; i++) kinds.push('coin');
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = kinds[i];
    kinds[i] = kinds[j];
    kinds[j] = tmp;
  }

  const counts = { note: 0, coin: 0 };
  return placed.map((p, i) => {
    const kind = kinds[i];
    counts[kind] += 1;
    return { id: `${kind}_${counts[kind]}`, kind, x: p.x, y: p.y, biome: biomeAt(p.x, p.y) };
  });
}

export const HIDDEN_SPOTS = buildHiddenSpots();

// Buried spots within `radius` of (x, y), nearest first.
export function hiddenSpotsNear(x, y, radius) {
  const r2 = radius * radius;
  return HIDDEN_SPOTS.map((spot) => ({
    spot,
    d2: (spot.x - x) * (spot.x - x) + (spot.y - y) * (spot.y - y),
  }))
    .filter((e) => e.d2 <= r2)
    .sort((a, b) => a.d2 - b.d2 || a.spot.id.localeCompare(b.spot.id))
    .map((e) => e.spot);
}

const TOTAL_BUILDING_COST = BUILDINGS.reduce((sum, b) => sum + b.cost, 0);
const TOTAL_BUILD_SECONDS = BUILDINGS.reduce((sum, b) => sum + b.buildSeconds, 0);
const TOTAL_TRAIL_LENGTH = round1(SKI_TRAILS.reduce((sum, t) => sum + t.length, 0));

// Restoration wall-clock estimate (hours), a documented floor:
//   hours ≈ Σ buildSeconds / 3600 / avgConcurrency(2.5 crews working in parallel)
//         + Σ building costs / EURO_PACE_PER_HOUR(9,500 €/h designed casual pace)
// Travel between sites and quest gates are excluded on purpose.
const AVG_CONCURRENCY = 2.5;
const EURO_PACE_PER_HOUR = 9500;

export function restorationEstimateHours() {
  const buildHours = TOTAL_BUILD_SECONDS / 3600 / AVG_CONCURRENCY;
  const grindHours = TOTAL_BUILDING_COST / EURO_PACE_PER_HOUR;
  return Math.round((buildHours + grindHours) * 100) / 100;
}

export function hubStats() {
  return {
    biomes: BIOMES.length,
    monuments: MONUMENTS.length,
    buildings: BUILDINGS.length,
    hiddenSpots: HIDDEN_SPOTS.length,
    totalBuildingCost: TOTAL_BUILDING_COST,
    skiTrailLength: TOTAL_TRAIL_LENGTH,
  };
}
