// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Snow Shovel — Caretaker's Ledger: pure quest book data + logic.
// No DOM, no localStorage, no imports. Every state transition is pure:
// inputs are never mutated, a fresh state object is always returned.
// ES module, deterministic (seeded PRNG for daily/weekly picks).

// ── Snow Pass speed-burst colour themes (ids shared with cosmetics) ─────────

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

// ── World reference ids (used by biome goals and hidden discovery) ──────────

export const BIOMES = [
  { id: 'village', name: 'Village Square' },
  { id: 'maple_grove', name: 'Maple Grove' },
  { id: 'frozen_lake', name: 'Lac Gelé' },
  { id: 'sugar_shack', name: 'Cabane à Sucre' },
  { id: 'hydro_fields', name: 'Hydro Fields' },
  { id: 'ski_hill', name: 'Ski Hill' },
  { id: 'carnival_grounds', name: 'Carnival Grounds' },
  { id: 'old_fort', name: 'Vieux Fort' },
  { id: 'rail_yard', name: 'Rail Yard' },
  { id: 'backwoods', name: 'Backwoods' },
  { id: 'poutine_row', name: 'Poutine Row' },
  { id: 'windmill_flats', name: 'Windmill Flats' },
];

export const MONUMENTS = [
  { id: 'ice_palace', name: 'Ice Palace', biome: 'carnival_grounds' },
  { id: 'giant_poutine', name: 'Giant Poutine', biome: 'poutine_row' },
  { id: 'plow_obelisk', name: 'Plow Obelisk', biome: 'village' },
  { id: 'frozen_fountain', name: 'Frozen Fountain', biome: 'village' },
  { id: 'maple_statue', name: 'Maple Statue', biome: 'maple_grove' },
  { id: 'old_bell_tower', name: 'Old Bell Tower', biome: 'old_fort' },
  { id: 'hydro_turbine', name: 'Hydro Turbine', biome: 'hydro_fields' },
  { id: 'sugar_kettle', name: 'Giant Sugar Kettle', biome: 'sugar_shack' },
  { id: 'hockey_boot', name: 'Bronze Skate', biome: 'frozen_lake' },
  { id: 'windmill_vanes', name: 'Windmill Vanes', biome: 'windmill_flats' },
];

export const NPCS = [
  { id: 'caretaker', name: 'The Caretaker' },
  { id: 'uncle_fred', name: 'Uncle Fred' },
  { id: 'mayor', name: 'The Mayor' },
  { id: 'baker', name: 'The Baker' },
  { id: 'quam', name: 'Quam' },
  { id: 'bonhomme', name: 'Bonhomme' },
  { id: 'madame_plow', name: 'Madame Plow' },
  { id: 'old_fisher', name: 'Le Vieux Pêcheur' },
];

// ── Lifetime stats (defaults). Numeric counters or distinct-key maps. ───────
//
// Numeric counters:
//   flagsDug           flags uncovered, any mode
//   goldenFlags        golden bonus flags uncovered
//   bestMultiplier     best score multiplier reached in a single round (best*)
//   bestStreak         best consecutive-find streak in a single round (best*)
//   eurosEarned        euros earned lifetime
//   eurosSpent         euros spent lifetime
//   cratesOpened       crates opened
//   buildingsRestored  buildings restored (distinct when sent with a `distinct` key)
//   notesFound         Caretaker notes found
//   coinsFound         odd coins found
//   monumentsSeen      distinct monuments visited
//   hiddenQuestsDone   hidden quests completed
//   vehiclesOwned      vehicles owned (distinct when sent with a `distinct` key)
//   skisUnlocked       skis unlocked (0/1)
//   questsDone         quests completed across all scopes
//   npcsMet            distinct NPCs met (derived from the `npcs` map)
//   poutineEaten       poutines eaten
//   taffyRolled        maple taffy rolls rolled on snow
//   hockeyGoals        pond-hockey goals scored
//   hydroOutages       Hydro outages survived
//   snowballFights     snowball fights finished (won or not)
//   tourtiereSlices    slices of tourtière eaten
//   selfiesTaken       photos taken with Bonhomme
//
// Distinct-key maps (object of `{ [key]: 1 }`):
//   biomes             visited biome ids (see BIOMES)
//   buildings          restored building ids
//   vehicles           owned vehicle ids
//   monuments          seen monument ids (see MONUMENTS)
//   npcs               met NPC ids (see NPCS)
//   questTags          story/scene flags (e.g. 'cartel_meeting')
export const STATS = {
  flagsDug: 0,
  goldenFlags: 0,
  bestMultiplier: 0,
  bestStreak: 0,
  eurosEarned: 0,
  eurosSpent: 0,
  cratesOpened: 0,
  buildingsRestored: 0,
  notesFound: 0,
  coinsFound: 0,
  monumentsSeen: 0,
  hiddenQuestsDone: 0,
  vehiclesOwned: 0,
  skisUnlocked: 0,
  questsDone: 0,
  npcsMet: 0,
  poutineEaten: 0,
  taffyRolled: 0,
  hockeyGoals: 0,
  hydroOutages: 0,
  snowballFights: 0,
  tourtiereSlices: 0,
  selfiesTaken: 0,
  questTags: {},
  biomes: {},
  buildings: {},
  vehicles: {},
  monuments: {},
  npcs: {},
};

// ── Chapters ────────────────────────────────────────────────────────────────

export const CHAPTERS = [
  {
    id: 'chapter_1',
    number: 1,
    title: 'A Village Under Snow',
    blurb: "The plow came, the plow left, and somehow it snowed harder. The Caretaker hands you a shovel, a damp notebook, and a look that says 'you'll do.' Welcome to the village. Nobody here agrees on what it's called, but everybody agrees the sidewalks are your problem now.",
  },
  {
    id: 'chapter_2',
    number: 2,
    title: 'The Cross-Country Conspiracy',
    blurb: "Uncle Fred has acquired a shed full of 'slightly used' skis and a business plan written on a napkin. The trails beyond the church steeple are calling, the wax is suspicious, and Quam is charging admission to a hill that belongs to the Crown.",
  },
  {
    id: 'chapter_3',
    number: 3,
    title: 'The Maple Cartel',
    blurb: "They meet on Tuesdays. They control the syrup. They claim to be a cooperative, which is what a cartel calls itself when it wants a grant. The Baker is asking questions, Quam is asking for a cut, and Uncle Fred is asking for investors.",
  },
  {
    id: 'chapter_4',
    number: 4,
    title: 'The Snowplow Papers',
    blurb: "The municipal snowplow contracts have leaked, and they are written in crayon. The Mayor is holding a press conference in a snowbank. The rail yard is frozen solid, and Uncle Fred's name is on a document he insists is a grocery list.",
  },
  {
    id: 'chapter_5',
    number: 5,
    title: 'Carnival of Ice',
    blurb: "Bonhomme is here, he is not blinking, and he has opinions about your posture. Tourists are arriving by the busload, the signs are getting a second language out of pure spite, and Hydro has announced that power will return 'soon,' which is a word with no legal meaning.",
  },
  {
    id: 'chapter_6',
    number: 6,
    title: "The Caretaker's Last Shovel",
    blurb: "The Ledger is nearly full. Uncle Fred has one final prospectus, the Maple Cartel is down to its last barrel, and somebody has to dig up every golden flag this village ever lost. The Caretaker is watching. She is always watching. She has a thermos.",
  },
];

// ── Story quests (36: 6 chapters × 6, order 1..6) ───────────────────────────
// goal variants:
//   { type: 'counter',  stat, target, label }   stat value reaches target
//   { type: 'distinct', stat, target, label }   number of keys in a map stat
//   { type: 'single',   stat, value,  label }   one-event best/threshold
//   { type: 'biome',    biome,        label }   visited a biome id
//   { type: 'quest_tag', tag,         label }   a scene tag was set

export const STORY_QUESTS = [
  // ── Chapter 1 — A Village Under Snow ──────────────────────────────────────
  {
    id: 's1_1', chapter: 1, order: 1, giver: 'caretaker', title: 'First Flag of the Season',
    text: "Welcome to the village. The plow buried the sidewalk, the sidewalk buried the flags, and the Mayor is already calling it 'a banner year for snow.' Dig up five flags and we'll pretend this is a job with a pension.",
    goal: { type: 'counter', stat: 'flagsDug', target: 5, label: 'Dig up 5 flags' },
    rewards: { euros: 25, frost: 5, xp: 20 },
  },
  {
    id: 's1_2', chapter: 1, order: 2, giver: 'caretaker', title: 'Couch Cushion Economy',
    text: "Every winter the village loses a fortune in loose change under the snow, and every spring the potholes eat what's left. Find three odd coins before the potholes do. They are not 'just coins,' they are municipal heritage.",
    goal: { type: 'counter', stat: 'coinsFound', target: 3, label: 'Find 3 odd coins' },
    rewards: { euros: 30, frost: 5, xp: 25 },
  },
  {
    id: 's1_3', chapter: 1, order: 3, giver: 'mayor', title: 'The Plow Ate My Sidewalk',
    text: "As Mayor, I promised to clear every street by Friday. It is Friday. I have instead commissioned a study on whether snow is 'technically' a road hazard. Clear twelve more flags and I'll consider the study complete.",
    goal: { type: 'counter', stat: 'flagsDug', target: 12, label: 'Dig up 12 flags' },
    rewards: { euros: 45, frost: 8, xp: 35 },
  },
  {
    id: 's1_4', chapter: 1, order: 4, giver: 'baker', title: 'A Note With My Croissant',
    text: "The Caretaker leaves notes in the snowdrifts like a squirrel with a filing system. I found two tucked in my flour delivery and one of them was a recipe for 'patience.' Find a couple before they pulp in the thaw, mon ami.",
    goal: { type: 'counter', stat: 'notesFound', target: 2, label: 'Find 2 Caretaker notes' },
    rewards: { euros: 50, frost: 10, xp: 40 },
  },
  {
    id: 's1_5', chapter: 1, order: 5, giver: 'uncle_fred', title: "Fred's Almost-Legal First Venture",
    text: "Nephew! I have invented a service called 'Pre-Owned Snow.' People give me money, I give them snow, everybody wins. So far I have made zero euros, which my accountant calls 'room to grow.' Earn 150 euros so I can afford an accountant.",
    goal: { type: 'counter', stat: 'eurosEarned', target: 150, label: 'Earn 150 euros' },
    rewards: { euros: 75, frost: 12, xp: 50, unlock: 'shovel_tier_2' },
  },
  {
    id: 's1_6', chapter: 1, order: 6, giver: 'caretaker', title: 'The Ledger Opens',
    text: "Five entries and the ink is already frozen. You've got the hang of it: dig, find, hand over, don't ask about the goat in the church basement. Close five entries in this Ledger and I'll show you where Fred hides the skis.",
    goal: { type: 'counter', stat: 'questsDone', target: 5, label: 'Close 5 quests in the Ledger' },
    rewards: { euros: 100, frost: 15, xp: 60, unlock: 'skis_questline' },
  },

  // ── Chapter 2 — The Cross-Country Conspiracy ──────────────────────────────
  {
    id: 's2_1', chapter: 2, order: 1, giver: 'uncle_fred', title: "Fred's Used Ski Emporium",
    text: "Grand Opening! Every pair of skis in this shed is 'gently loved' and 'only used downhill' — I don't know how they got uphill, don't ask questions. Dig 25 flags to pay for the grand-opening banner I already ordered.",
    goal: { type: 'counter', stat: 'flagsDug', target: 25, label: 'Dig up 25 flags' },
    rewards: { euros: 140, frost: 18, xp: 70 },
  },
  {
    id: 's2_2', chapter: 2, order: 2, giver: 'baker', title: 'Trail Mix for the Trail',
    text: "You cannot outrun winter, but you can out-snack it. Take some tourtière crumbs and see three different corners of the village. The map says they have names; the map is being optimistic.",
    goal: { type: 'distinct', stat: 'biomes', target: 3, label: 'Visit 3 different biomes' },
    rewards: { euros: 170, frost: 20, xp: 80 },
  },
  {
    id: 's2_3', chapter: 2, order: 3, giver: 'quam', title: 'Wax On, Wax Off, Pay Up',
    text: "I invented cross-country skiing, or I will have invented it by Thursday. The old man's crates hold the good wax — the kind that doesn't smell like a snowmobile's regrets. Crack open five crates and you can borrow a pair of skis.",
    goal: { type: 'counter', stat: 'cratesOpened', target: 5, label: 'Open 5 crates' },
    rewards: { euros: 200, frost: 25, xp: 95, unlock: 'skis' },
  },
  {
    id: 's2_4', chapter: 2, order: 4, giver: 'caretaker', title: 'Beyond the Church Steeple',
    text: "When you can see the steeple, you're still in the village; when you can't, you're in the Ski Hill and it's a different municipality with different bylaws. Go up there and wave so I know the trail is still where I drew it. Bring the skis. And a snack, the snack is not optional.",
    goal: { type: 'biome', biome: 'ski_hill', label: 'Reach the Ski Hill' },
    rewards: { euros: 240, frost: 28, xp: 110 },
  },
  {
    id: 's2_5', chapter: 2, order: 5, giver: 'mayor', title: 'A Ribbon for the Ski Hill',
    text: "The Ski Hill ribbon-cutting has been postponed because the ribbon froze to the scissors. In the meantime, the Council would like to see 'enthusiasm.' Hit a 4-find streak in a single round and we'll call it a tourist attraction.",
    goal: { type: 'single', stat: 'bestStreak', value: 4, label: 'Hit a 4-find streak in one round' },
    rewards: { euros: 280, frost: 32, xp: 125 },
  },
  {
    id: 's2_6', chapter: 2, order: 6, giver: 'caretaker', title: 'The Long Glide',
    text: "The trails are open, the wax is holding, and Fred has already sold three maps to the same tourist. Dig 60 flags and we'll call the season officially under way. Fred says he has 'big news' coming — when Fred has big news, hide your wallet and read the fine print on your boots.",
    goal: { type: 'counter', stat: 'flagsDug', target: 60, label: 'Dig up 60 flags' },
    rewards: { euros: 340, frost: 36, xp: 140, unlock: 'snowmobile_teaser' },
  },

  // ── Chapter 3 — The Maple Cartel ──────────────────────────────────────────
  {
    id: 's3_1', chapter: 3, order: 1, giver: 'quam', title: 'Squeaky Curds, Silent Partners',
    text: "The Maple Cartel meets Tuesdays behind the poutine stand. There is no poutine stand yet, so we meet behind where it will be. Eat five poutines and the curds will tell you everything — mostly they will tell you 'eat more poutine.'",
    goal: { type: 'counter', stat: 'poutineEaten', target: 5, label: 'Eat 5 poutines' },
    rewards: { euros: 420, frost: 40, xp: 155 },
  },
  {
    id: 's3_2', chapter: 3, order: 2, giver: 'uncle_fred', title: "Fred's Syrup Futures Fund",
    text: "Maple syrup is the new gold, except gold doesn't spoil if you leave it in a snowbank until 2029. I've started a futures fund: you give me the future, I give you a receipt. Earn 1,500 euros so I can afford to print receipts.",
    goal: { type: 'counter', stat: 'eurosEarned', target: 1500, label: 'Earn 1,500 euros' },
    rewards: { euros: 500, frost: 44, xp: 170 },
  },
  {
    id: 's3_3', chapter: 3, order: 3, giver: 'baker', title: 'Taffy on Snow, Ethics Optional',
    text: "Rolling taffy on snow is the only honest thing left in this village, unless you count the label '100% pure' on Fred's barrels, which I do not. Roll eight taffies and try to leave some snow for the rest of us, mon ami.",
    goal: { type: 'counter', stat: 'taffyRolled', target: 8, label: 'Roll 8 maple taffies' },
    rewards: { euros: 580, frost: 48, xp: 185 },
  },
  {
    id: 's3_4', chapter: 3, order: 4, giver: 'caretaker', title: 'The Cartel Meets Tuesdays',
    text: "I counted six barrels going into Quam's shack and seven coming out, which is either a miracle or accounting. Sit in on Tuesday's meeting and keep your face boring. If anyone offers you a sample, say 'I'll allow it' and write down what happens next.",
    goal: { type: 'quest_tag', tag: 'cartel_meeting', label: "Sit in on the Maple Cartel's Tuesday meeting" },
    rewards: { euros: 660, frost: 52, xp: 200 },
  },
  {
    id: 's3_5', chapter: 3, order: 5, giver: 'mayor', title: 'A Barrel of Suspicious Amber',
    text: "I have been assured the barrels are for 'road maintenance,' though I have never seen a road lick a pancake. Open fifteen crates and report anything that sloshes. If reporters ask, I was never here and I certainly never said 'sloshes.'",
    goal: { type: 'counter', stat: 'cratesOpened', target: 15, label: 'Open 15 crates' },
    rewards: { euros: 760, frost: 58, xp: 220 },
  },
  {
    id: 's3_6', chapter: 3, order: 6, giver: 'caretaker', title: 'The Amber Ledger',
    text: "You've seen eight biomes and one very suspicious barrel. The Cartel isn't a cartel, it's a family business, and that family has been Fred's family since before Fred was born — which explains the eyebrows on the syrup labels. Here's the file. Don't read the last page in front of the Baker.",
    goal: { type: 'distinct', stat: 'biomes', target: 8, label: 'Visit 8 different biomes' },
    rewards: { euros: 880, frost: 64, xp: 240, unlock: 'uncle_fred_reveal' },
  },

  // ── Chapter 4 — The Snowplow Papers ───────────────────────────────────────
  {
    id: 's4_1', chapter: 4, order: 1, giver: 'mayor', title: 'Follow the Salt Truck',
    text: "A councilor has leaked the snowplow contracts and, frankly, the crayon is doing a lot of the heavy lifting. Somebody in this village is billing the town for salting roads that were never built. Dig 120 flags while I practice saying 'no comment' in both languages.",
    goal: { type: 'counter', stat: 'flagsDug', target: 120, label: 'Dig up 120 flags' },
    rewards: { euros: 1050, frost: 68, xp: 255 },
  },
  {
    id: 's4_2', chapter: 4, order: 2, giver: 'caretaker', title: 'Route 138, Contract 000',
    text: "The rail yard has been frozen shut since the last election, which is also the last time anyone saw the plow schedule. Walk it, look at the tracks, and tell me if the grain cars are carrying grain or 'grain.' Bring a scarf. Bring two, it's the rail yard.",
    goal: { type: 'biome', biome: 'rail_yard', label: 'Reach the Rail Yard' },
    rewards: { euros: 1200, frost: 72, xp: 270 },
  },
  {
    id: 's4_3', chapter: 4, order: 3, giver: 'uncle_fred', title: "Fred's Snow Removal Empire (LLC)",
    text: "It's not a conflict of interest if you own the snow, the plow, and the councilor who signed the invoice. To properly run the empire I need you to own two different vehicles. The skidoo counts. The tobaggan does not, and I'm tired of arguing about it.",
    goal: { type: 'distinct', stat: 'vehicles', target: 2, label: 'Own 2 different vehicles' },
    rewards: { euros: 1400, frost: 78, xp: 290, unlock: 'snowmobile' },
  },
  {
    id: 's4_4', chapter: 4, order: 4, giver: 'baker', title: 'Tourtière for the Picketers',
    text: "The picketers are not angry, they are just cold and holding signs with very good lettering. Nobody knows who they work for, possibly Uncle Fred, possibly the signs themselves. Hand out ten slices of tourtière and they'll let the plow through.",
    goal: { type: 'counter', stat: 'tourtiereSlices', target: 10, label: 'Eat 10 slices of tourtière' },
    rewards: { euros: 1600, frost: 82, xp: 305 },
  },
  {
    id: 's4_5', chapter: 4, order: 5, giver: 'mayor', title: 'The Great Plow Offensive',
    text: "Our counter-offensive is simple: shovel harder than the plow can plow, and if the plow is owned by the same person, shovel twice as hard and send the bill. The Council has voted to call your best effort an 'official inquiry.' Hit a ×4 multiplier in a single round.",
    goal: { type: 'single', stat: 'bestMultiplier', value: 4, label: 'Reach a ×4 multiplier in one round' },
    rewards: { euros: 1850, frost: 88, xp: 325 },
  },
  {
    id: 's4_6', chapter: 4, order: 6, giver: 'caretaker', title: 'What Fred Buried',
    text: "Twelve notes in and the picture is clear: Fred didn't bury the plow contracts under the loyalist oak, he buried them in the barrel cellar, under the barrels, with the maple syrup. Which is a shame for the paperwork and a tragedy for the syrup. Here is the full file. Lock it in the bread box.",
    goal: { type: 'counter', stat: 'notesFound', target: 12, label: 'Find 12 Caretaker notes' },
    rewards: { euros: 2100, frost: 92, xp: 340, unlock: 'uncle_fred_reveal_full' },
  },

  // ── Chapter 5 — Carnival of Ice ───────────────────────────────────────────
  {
    id: 's5_1', chapter: 5, order: 1, giver: 'bonhomme', title: 'Bonhomme Does Not Blink',
    text: "Bonhomme is here. Bonhomme has always been here and will not discuss why the ice palace has a guest bedroom for you specifically. Take five photos with him — he suggests the left side. He has always suggested the left side.",
    goal: { type: 'counter', stat: 'selfiesTaken', target: 5, label: 'Take 5 photos with Bonhomme' },
    rewards: { euros: 2500, frost: 96, xp: 350 },
  },
  {
    id: 's5_2', chapter: 5, order: 2, giver: 'mayor', title: 'Bilingual Sign, Double the Snow',
    text: "Council voted to put a second language on the village signs. Council then voted to put the second language back, then re-voted, and the snow grew four feet during the debate. We ended up with a sign that says STOP in two languages and 'SLOW' in neither. Go and put the new sign up before anyone reads it.",
    goal: { type: 'quest_tag', tag: 'bilingual_sign', label: 'Put up the bilingual village sign' },
    rewards: { euros: 2900, frost: 100, xp: 360 },
  },
  {
    id: 's5_3', chapter: 5, order: 3, giver: 'caretaker', title: "Hydro Says 'Soon'",
    text: "The power went out at 6:14. Hydro's automated line says restoration is 'soon,' which is not a time, it's a mood. We're on candle number three and the Baker is baking by lantern light with the confidence of a woman who has done this before. Survive three outages and don't open the freezer.",
    goal: { type: 'counter', stat: 'hydroOutages', target: 3, label: 'Survive 3 Hydro outages' },
    rewards: { euros: 3300, frost: 104, xp: 368 },
  },
  {
    id: 's5_4', chapter: 5, order: 4, giver: 'bonhomme', title: 'Hockey Night on the Canal',
    text: "Bonhomme has organised a hockey game. Bonhomme does not play. Bonhomme referees. There are no penalties, only 'conversations.' Score twenty goals and do not argue with Bonhomme about the offside rule, nobody has ever won that argument.",
    goal: { type: 'counter', stat: 'hockeyGoals', target: 20, label: 'Score 20 pond-hockey goals' },
    rewards: { euros: 3800, frost: 108, xp: 376 },
  },
  {
    id: 's5_5', chapter: 5, order: 5, giver: 'baker', title: 'Maple Taffy Tourist Trap',
    text: "Tourist season has arrived: buses full of people in rented parkas paying twelve dollars for snow with syrup on it. I'm not judging, I'm selling it. Earn 9,000 euros before the tour group realises the 'authentic sugar shack experience' is Quam's garage.",
    goal: { type: 'counter', stat: 'eurosEarned', target: 9000, label: 'Earn 9,000 euros' },
    rewards: { euros: 4400, frost: 112, xp: 384 },
  },
  {
    id: 's5_6', chapter: 5, order: 6, giver: 'caretaker', title: 'The Outage Ball',
    text: "They held the Carnival Ball in the dark, and it was the best one in thirty years — mostly because nobody could see who was dancing with whom. When the lights came back, the whole village was standing in a circle around Fred. Reach a ×6 multiplier and we'll talk about what the circle means.",
    goal: { type: 'single', stat: 'bestMultiplier', value: 6, label: 'Reach a ×6 multiplier in one round' },
    rewards: { euros: 5000, frost: 116, xp: 392, unlock: 'carnival_crown' },
  },

  // ── Chapter 6 — The Caretaker's Last Shovel ───────────────────────────────
  {
    id: 's6_1', chapter: 6, order: 1, giver: 'caretaker', title: 'Golden Flags, Old Ghosts',
    text: "Before the village had a name it had golden flags, one for every winter somebody stayed instead of moving south. The plows scattered them; the winters buried them. Find twelve — they still shine if you dig close enough and believe slightly less than an economist.",
    goal: { type: 'counter', stat: 'goldenFlags', target: 12, label: 'Find 12 golden flags' },
    rewards: { euros: 5600, frost: 112, xp: 388 },
  },
  {
    id: 's6_2', chapter: 6, order: 2, giver: 'uncle_fred', title: "Fred's Final Prospectus",
    text: "Nephew, this is the big one: a village-wide syrup-and-ski conglomerate, publicly traded on a board I nailed to a tree. All it needs is working capital and one sucker with a shovel. Earn 25,000 euros and I'll cut you in for a generous two percent of whatever isn't seized.",
    goal: { type: 'counter', stat: 'eurosEarned', target: 25000, label: 'Earn 25,000 euros' },
    rewards: { euros: 6200, frost: 114, xp: 392 },
  },
  {
    id: 's6_3', chapter: 6, order: 3, giver: 'quam', title: 'The Last Barrel of Syrup',
    text: "The Cartel is down to one barrel, and it's the barrel we've all been pretending isn't the barrel. If we restore three buildings, the village will have roofs again, and a roof is the only thing a barrel respects. Pick up a hammer. Or a shovel used with hammer-like intent.",
    goal: { type: 'distinct', stat: 'buildings', target: 3, label: 'Restore 3 different buildings' },
    rewards: { euros: 6800, frost: 116, xp: 395 },
  },
  {
    id: 's6_4', chapter: 6, order: 4, giver: 'mayor', title: 'Every Street, Every Sign',
    text: "I have been mayor of this village for eleven years and I still couldn't draw you a map of it. The Council has therefore declared a 'Grand Tour of Everything,' which is like a regular tour but with paperwork. Visit all twelve biomes and I'll sign the certificate before the ink freezes.",
    goal: { type: 'distinct', stat: 'biomes', target: 12, label: 'Visit all 12 biomes' },
    rewards: { euros: 7200, frost: 118, xp: 396 },
  },
  {
    id: 's6_5', chapter: 6, order: 5, giver: 'caretaker', title: 'Forty Notes and a Funeral for a Shovel',
    text: "Forty notes. That's every scrap I ever left in a drift, every reminder I left for myself, every apology I left for the next person with a shovel. Find all forty and read them in order; it turns out the whole time I was writing a manual. Bring a tissue, the wind is strong.",
    goal: { type: 'counter', stat: 'notesFound', target: 40, label: 'Find 40 Caretaker notes' },
    rewards: { euros: 7600, frost: 120, xp: 398 },
  },
  {
    id: 's6_6', chapter: 6, order: 6, giver: 'caretaker', title: 'The Ledger Closes',
    text: "The Ledger is full, the village is standing, Fred is technically not in jail, and Bonhomme has finally blinked — once, at you, approvingly. Dig two thousand flags and the last page writes itself. Then hand me the shovel. I'll keep the thermos; you keep the village.",
    goal: { type: 'counter', stat: 'flagsDug', target: 2000, label: 'Dig up 2,000 flags' },
    rewards: { euros: 8000, frost: 120, xp: 400, unlock: 'caretakers_mantle' },
  },
];

export const totalStory = STORY_QUESTS.length;

// ── Hidden quests (24) ──────────────────────────────────────────────────────
// Discovered by an event, then tracked like any other goal.
// discover.on: 'note_found' | 'odd_coin' | 'monument' | 'npc' | 'biome'
// discover.match (optional): event id / ref / biome to match; omitted = any.
export const HIDDEN_QUESTS = [
  // note_found
  {
    id: 'h_margin_notes', title: 'Notes in the Margins',
    hint: 'Somebody has been leaving notes in the drifts. Read three.',
    discover: { on: 'note_found' },
    goal: { type: 'counter', stat: 'notesFound', target: 3, label: 'Find 3 Caretaker notes' },
    rewards: { frost: 20, xp: 40 },
  },
  {
    id: 'h_freds_math', title: "Fred's Math",
    hint: 'One note is just an IOU from Uncle Fred, written in syrup.',
    discover: { on: 'note_found', match: 'note_fred_iou' },
    goal: { type: 'counter', stat: 'notesFound', target: 10, label: 'Find 10 Caretaker notes' },
    rewards: { frost: 40, xp: 80, cosmetic: 'trail_ink_streak' },
  },
  {
    id: 'h_ledger_pages', title: 'The Torn Pages',
    hint: 'The Caretaker tore out the last page. It is still out there.',
    discover: { on: 'note_found', match: 'note_caretaker_last' },
    goal: { type: 'counter', stat: 'notesFound', target: 20, label: 'Find 20 Caretaker notes' },
    rewards: { frost: 50, xp: 120, cosmetic: 'topper_ledger_book' },
  },
  {
    id: 'h_archive_rat', title: 'Archive Rat',
    hint: 'Forty notes is not a hobby, it is a filing system.',
    discover: { on: 'note_found' },
    goal: { type: 'counter', stat: 'notesFound', target: 40, label: 'Find 40 Caretaker notes' },
    rewards: { frost: 70, xp: 200, cosmetic: 'topper_archive_rat' },
  },
  {
    id: 'h_blackout_memo', title: 'Internal Hydro Memo',
    hint: "A Hydro memo got lost in the snow. It says 'soon.'",
    discover: { on: 'note_found', match: 'note_hydro_memo' },
    goal: { type: 'counter', stat: 'hydroOutages', target: 3, label: 'Survive 3 Hydro outages' },
    rewards: { frost: 45, xp: 90 },
  },
  // odd_coin
  {
    id: 'h_lucky_loonie', title: 'Lucky Loonie',
    hint: 'Odd coins are turning up under the snow. Collect a handful.',
    discover: { on: 'odd_coin' },
    goal: { type: 'counter', stat: 'coinsFound', target: 5, label: 'Find 5 odd coins' },
    rewards: { frost: 25, xp: 50 },
  },
  {
    id: 'h_sacred_toonie', title: 'The Sacred Toonie',
    hint: 'A 1996 toonie with a bite taken out of it. Somebody kept it for luck.',
    discover: { on: 'odd_coin', match: 'coin_toonie_1996' },
    goal: { type: 'counter', stat: 'coinsFound', target: 12, label: 'Find 12 odd coins' },
    rewards: { frost: 35, xp: 70, cosmetic: 'glow_copper' },
  },
  {
    id: 'h_cartel_change', title: 'Cartel Pocket Change',
    hint: 'Twenty odd coins and the Maple Cartel will notice you noticed.',
    discover: { on: 'odd_coin' },
    goal: { type: 'counter', stat: 'coinsFound', target: 20, label: 'Find 20 odd coins' },
    rewards: { frost: 55, xp: 130 },
  },
  {
    id: 'h_fountain_wish', title: 'Frozen Fountain Wish',
    hint: 'Someone tossed a coin in the frozen fountain and made a wish for spring.',
    discover: { on: 'odd_coin', match: 'coin_fountain_wish' },
    goal: { type: 'distinct', stat: 'biomes', target: 4, label: 'Visit 4 different biomes' },
    rewards: { frost: 40, xp: 80 },
  },
  // monument
  {
    id: 'h_ice_palace', title: 'The Ice Palace',
    hint: 'Bonhomme built a palace. Bonhomme is not telling anyone how.',
    discover: { on: 'monument', match: 'ice_palace' },
    goal: { type: 'counter', stat: 'monumentsSeen', target: 3, label: 'See 3 different monuments' },
    rewards: { frost: 30, xp: 60 },
  },
  {
    id: 'h_giant_poutine', title: 'The Giant Poutine',
    hint: 'A monument to cheese curds, gravy, and municipal ambition.',
    discover: { on: 'monument', match: 'giant_poutine' },
    goal: { type: 'counter', stat: 'cratesOpened', target: 10, label: 'Open 10 crates' },
    rewards: { frost: 40, xp: 75, cosmetic: 'topper_curd_crown' },
  },
  {
    id: 'h_plow_obelisk', title: 'The Plow Obelisk',
    hint: 'The plow obelisk commemorates the Great Plow Offensive. Somebody tipped it.',
    discover: { on: 'monument', match: 'plow_obelisk' },
    goal: { type: 'counter', stat: 'eurosSpent', target: 500, label: 'Spend 500 euros' },
    rewards: { frost: 45, xp: 85 },
  },
  {
    id: 'h_maple_statue', title: 'Maple Statue',
    hint: 'The Maple Statue is gilded in something the Cartel insists is bronze.',
    discover: { on: 'monument', match: 'maple_statue' },
    goal: { type: 'counter', stat: 'taffyRolled', target: 12, label: 'Roll 12 maple taffies' },
    rewards: { frost: 40, xp: 80 },
  },
  {
    id: 'h_all_monuments', title: 'Monumental Effort',
    hint: 'Eight monuments in one village is either heritage or showing off.',
    discover: { on: 'monument' },
    goal: { type: 'counter', stat: 'monumentsSeen', target: 8, label: 'See 8 different monuments' },
    rewards: { frost: 70, xp: 180, cosmetic: 'trail_frozen_light' },
  },
  // npc
  {
    id: 'h_fred_handshake', title: "Fred's Handshake",
    hint: "Uncle Fred shook your hand. Count your fingers and your wallet.",
    discover: { on: 'npc', match: 'uncle_fred' },
    goal: { type: 'counter', stat: 'eurosEarned', target: 500, label: 'Earn 500 euros' },
    rewards: { frost: 25, xp: 45 },
  },
  {
    id: 'h_mayors_ear', title: "The Mayor's Ear",
    hint: 'The Mayor buttonholed you about snowplow contracts. Blink twice.',
    discover: { on: 'npc', match: 'mayor' },
    goal: { type: 'counter', stat: 'flagsDug', target: 50, label: 'Dig up 50 flags' },
    rewards: { frost: 30, xp: 55 },
  },
  {
    id: 'h_bakers_secret', title: "The Baker's Secret",
    hint: 'The Baker gave you a slice of tourtière and a knowing look.',
    discover: { on: 'npc', match: 'baker' },
    goal: { type: 'counter', stat: 'tourtiereSlices', target: 6, label: 'Eat 6 slices of tourtière' },
    rewards: { frost: 30, xp: 50, cosmetic: 'topper_bakers_hat' },
  },
  {
    id: 'h_quams_wisdom', title: "Quam's Wisdom",
    hint: 'Quam explained the true origin of poutine. It took forty minutes.',
    discover: { on: 'npc', match: 'quam' },
    goal: { type: 'counter', stat: 'poutineEaten', target: 8, label: 'Eat 8 poutines' },
    rewards: { frost: 35, xp: 65 },
  },
  {
    id: 'h_bonhomme_speaks', title: 'Bonhomme Speaks',
    hint: 'Bonhomme leaned in and said one word. You are not allowed to repeat it.',
    discover: { on: 'npc', match: 'bonhomme' },
    goal: { type: 'counter', stat: 'selfiesTaken', target: 3, label: 'Take 3 photos with Bonhomme' },
    rewards: { frost: 40, xp: 80, cosmetic: 'topper_bonhomme_sash' },
  },
  // biome
  {
    id: 'h_off_the_map', title: 'Off the Map',
    hint: "Step off the village square. The map's edges are more of a suggestion.",
    discover: { on: 'biome' },
    goal: { type: 'distinct', stat: 'biomes', target: 4, label: 'Visit 4 different biomes' },
    rewards: { frost: 20, xp: 40 },
  },
  {
    id: 'h_frozen_lake', title: 'The Frozen Lake',
    hint: 'Lac Gelé freezes so deep the fish have to knock first.',
    discover: { on: 'biome', match: 'frozen_lake' },
    goal: { type: 'counter', stat: 'hockeyGoals', target: 10, label: 'Score 10 pond-hockey goals' },
    rewards: { frost: 35, xp: 65 },
  },
  {
    id: 'h_sugar_shack', title: 'The Sugar Shack',
    hint: 'The smell alone adds five years to your life and two to your LDL.',
    discover: { on: 'biome', match: 'sugar_shack' },
    goal: { type: 'counter', stat: 'taffyRolled', target: 15, label: 'Roll 15 maple taffies' },
    rewards: { frost: 40, xp: 85 },
  },
  {
    id: 'h_backwoods', title: 'Backwoods Gold',
    hint: 'The Backwoods do not appear on the tourist map. That is where the golden flags went.',
    discover: { on: 'biome', match: 'backwoods' },
    goal: { type: 'counter', stat: 'goldenFlags', target: 10, label: 'Find 10 golden flags' },
    rewards: { frost: 50, xp: 110, cosmetic: 'trail_northern_lights' },
  },
  {
    id: 'h_world_tour', title: 'The Windmill Vanes',
    hint: 'The windmills on the Flats turn even when the wind stops. Nobody talks about it.',
    discover: { on: 'biome', match: 'windmill_flats' },
    goal: { type: 'distinct', stat: 'biomes', target: 10, label: 'Visit 10 different biomes' },
    rewards: { frost: 65, xp: 160 },
  },
];

// ── Daily quest templates (10, small: 5–15 min each) ────────────────────────

export const DAILY_TEMPLATES = [
  {
    id: 'd_morning_pickup', title: 'Morning Pickup',
    text: "Overnight snow is like unpaid bills — it only gets bigger while you ignore it. Dig 15 flags before lunch and the Ledger will pretend to be impressed.",
    goal: { type: 'counter', stat: 'flagsDug', target: 15, label: 'Dig up 15 flags' },
    rewards: { euros: 60, frost: 10, xp: 40 },
  },
  {
    id: 'd_couch_cushions', title: 'Couch Cushion Economy',
    text: "Three odd coins. That's a coffee, a bus transfer, and a stern look at whoever lost them.",
    goal: { type: 'counter', stat: 'coinsFound', target: 3, label: 'Find 3 odd coins' },
    rewards: { euros: 50, frost: 10, xp: 35 },
  },
  {
    id: 'd_box_cutter', title: "Box Cutter's Breakfast",
    text: "Crates do not open themselves, no matter how hard you glare at them. Three crates, and don't keep whatever smells like a garage.",
    goal: { type: 'counter', stat: 'cratesOpened', target: 3, label: 'Open 3 crates' },
    rewards: { euros: 70, frost: 12, xp: 45 },
  },
  {
    id: 'd_drift_notes', title: 'Notes From the Drift',
    text: "Two notes for the Ledger. If they are stuck together with maple taffy, that is a filing system, not a snack.",
    goal: { type: 'counter', stat: 'notesFound', target: 2, label: 'Find 2 Caretaker notes' },
    rewards: { euros: 60, frost: 12, xp: 40 },
  },
  {
    id: 'd_golden_hour', title: 'Golden Hour',
    text: "One golden flag. They don't come when called, but they do come when shovelled at.",
    goal: { type: 'counter', stat: 'goldenFlags', target: 1, label: 'Find 1 golden flag' },
    rewards: { euros: 80, frost: 15, xp: 50 },
  },
  {
    id: 'd_petty_cash', title: 'Petty Cash',
    text: "Earn 300 euros today. A village runs on small change and large opinions.",
    goal: { type: 'counter', stat: 'eurosEarned', target: 300, label: 'Earn 300 euros' },
    rewards: { euros: 60, frost: 10, xp: 40 },
  },
  {
    id: 'd_two_biome_commute', title: 'Two-Biome Commute',
    text: "Visit two different biomes. The scenery changes; the snow does not.",
    goal: { type: 'distinct', stat: 'biomes', target: 2, label: 'Visit 2 different biomes' },
    rewards: { euros: 70, frost: 12, xp: 45 },
  },
  {
    id: 'd_taffy_break', title: 'Taffy Break',
    text: "Roll four maple taffies. It's called 'quality control' and it is the only part of the job with a union.",
    goal: { type: 'counter', stat: 'taffyRolled', target: 4, label: 'Roll 4 maple taffies' },
    rewards: { euros: 55, frost: 10, xp: 35 },
  },
  {
    id: 'd_helping_hand', title: 'A Helping Hand',
    text: "Close two quests today, any quests. The Caretaker is not picky, she is merely disappointed in advance.",
    goal: { type: 'counter', stat: 'questsDone', target: 2, label: 'Complete 2 quests' },
    rewards: { euros: 80, frost: 15, xp: 50 },
  },
  {
    id: 'd_lunch_break', title: 'Lunch Break',
    text: "Eat two poutines. One for you, one for the economy.",
    goal: { type: 'counter', stat: 'poutineEaten', target: 2, label: 'Eat 2 poutines' },
    rewards: { euros: 55, frost: 10, xp: 35 },
  },
];

// ── Weekly quest templates (10, larger: 30–90 min) ──────────────────────────

export const WEEKLY_TEMPLATES = [
  {
    id: 'w_long_drift', title: 'The Long Drift',
    text: "A hundred and fifty flags in one week. The plow will file a complaint. Consider that a performance bonus.",
    goal: { type: 'counter', stat: 'flagsDug', target: 150, label: 'Dig up 150 flags' },
    rewards: { euros: 400, frost: 35, xp: 180 },
  },
  {
    id: 'w_golden_week', title: 'Golden Week',
    text: "Eight golden flags. The backwoods are lousy with them and lousy with cold, bring the thermos.",
    goal: { type: 'counter', stat: 'goldenFlags', target: 8, label: 'Find 8 golden flags' },
    rewards: { euros: 450, frost: 40, xp: 200 },
  },
  {
    id: 'w_restoration_crew', title: 'Restoration Crew',
    text: "Restore one building. Pick one with a roof; the village has enough 'open concept' for one lifetime.",
    goal: { type: 'distinct', stat: 'buildings', target: 1, label: 'Restore 1 building' },
    rewards: { euros: 500, frost: 45, xp: 220 },
  },
  {
    id: 'w_archivist', title: "Archivist's Week",
    text: "Twelve notes in seven days. Somewhere in there is a recipe, an apology, and Fred's signature on something illegal.",
    goal: { type: 'counter', stat: 'notesFound', target: 12, label: 'Find 12 Caretaker notes' },
    rewards: { euros: 400, frost: 35, xp: 190 },
  },
  {
    id: 'w_odd_change', title: 'Odd Change',
    text: "Fifteen odd coins. By Friday the potholes will be rich enough to run for council.",
    goal: { type: 'counter', stat: 'coinsFound', target: 15, label: 'Find 15 odd coins' },
    rewards: { euros: 350, frost: 30, xp: 160 },
  },
  {
    id: 'w_crate_expectations', title: 'Crate Expectations',
    text: "Twenty crates. Nobody knows who keeps restocking them in a snowstorm, and that is exactly the kind of question the Caretaker likes.",
    goal: { type: 'counter', stat: 'cratesOpened', target: 20, label: 'Open 20 crates' },
    rewards: { euros: 420, frost: 35, xp: 180 },
  },
  {
    id: 'w_payroll', title: 'Payroll Week',
    text: "Earn 3,000 euros. Rent is due, the skidoo needs gas, and Uncle Fred has started charging you for air in his shed.",
    goal: { type: 'counter', stat: 'eurosEarned', target: 3000, label: 'Earn 3,000 euros' },
    rewards: { euros: 500, frost: 40, xp: 210 },
  },
  {
    id: 'w_support_local', title: 'Support Local',
    text: "Spend 2,000 euros in the village. It counts as charity if the shopkeeper is related to the Mayor, which they all are.",
    goal: { type: 'counter', stat: 'eurosSpent', target: 2000, label: 'Spend 2,000 euros' },
    rewards: { euros: 450, frost: 35, xp: 190 },
  },
  {
    id: 'w_grand_tour', title: 'Grand Tour',
    text: "Visit eight different biomes this week. Bring the skis, the map, and a low tolerance for the wind on the Flats.",
    goal: { type: 'distinct', stat: 'biomes', target: 8, label: 'Visit 8 different biomes' },
    rewards: { euros: 380, frost: 35, xp: 170 },
  },
  {
    id: 'w_ledger_keeper', title: 'Ledger Keeper',
    text: "Close ten quests this week. The Caretaker will still find a typo, but she will find it with respect.",
    goal: { type: 'counter', stat: 'questsDone', target: 10, label: 'Complete 10 quests' },
    rewards: { euros: 480, frost: 40, xp: 200 },
  },
];

// ── Lifetime milestones (24) ────────────────────────────────────────────────

export const MILESTONES = [
  { id: 'm_snow_starter', title: 'Snow Starter', desc: 'Dig up 25 flags.', stat: 'flagsDug', target: 25, reward: { frost: 10, xp: 30 } },
  { id: 'm_century_flags', title: 'Century of Flags', desc: 'Dig up 100 flags.', stat: 'flagsDug', target: 100, reward: { frost: 20, xp: 60 } },
  { id: 'm_thousand_flags', title: 'Thousand-Flag Winter', desc: 'Dig up 1,000 flags.', stat: 'flagsDug', target: 1000, reward: { frost: 50, xp: 150, title: 'flag_magnet' } },
  { id: 'm_ten_thousand_flags', title: 'The Snow Remembers', desc: 'Dig up 10,000 flags.', stat: 'flagsDug', target: 10000, reward: { frost: 120, xp: 400, title: 'snowplow_poet' } },
  { id: 'm_gold_in_drift', title: 'Gold in the Drift', desc: 'Find 10 golden flags.', stat: 'goldenFlags', target: 10, reward: { frost: 25, xp: 80 } },
  { id: 'm_golden_hundred', title: 'Leprechaun of the Laurentians', desc: 'Find 100 golden flags.', stat: 'goldenFlags', target: 100, reward: { frost: 60, xp: 200 } },
  { id: 'm_first_grand', title: 'First Grand', desc: 'Earn 1,000 euros.', stat: 'eurosEarned', target: 1000, reward: { frost: 15, xp: 50 } },
  { id: 'm_village_treasurer', title: 'Village Treasurer', desc: 'Earn 100,000 euros.', stat: 'eurosEarned', target: 100000, reward: { frost: 75, xp: 250, title: 'maple_baron' } },
  { id: 'm_patron', title: 'Patron of the Poutine Economy', desc: 'Spend 5,000 euros.', stat: 'eurosSpent', target: 5000, reward: { frost: 30, xp: 90 } },
  { id: 'm_cardboard_connoisseur', title: 'Cardboard Connoisseur', desc: 'Open 25 crates.', stat: 'cratesOpened', target: 25, reward: { frost: 20, xp: 60 } },
  { id: 'm_crate_baron', title: 'Crate Baron', desc: 'Open 250 crates.', stat: 'cratesOpened', target: 250, reward: { frost: 60, xp: 180 } },
  { id: 'm_first_hammer', title: 'First Hammer', desc: 'Restore 1 building.', stat: 'buildingsRestored', target: 1, reward: { frost: 15, xp: 50 } },
  { id: 'm_village_carpenter', title: 'Village Carpenter', desc: 'Restore 5 buildings.', stat: 'buildingsRestored', target: 5, reward: { frost: 40, xp: 130 } },
  { id: 'm_whole_village', title: 'The Whole Village, Bob', desc: 'Restore 12 buildings.', stat: 'buildingsRestored', target: 12, reward: { frost: 90, xp: 280, title: 'caretakers_apprentice' } },
  { id: 'm_curious', title: 'Curious Shoveller', desc: 'Complete 5 hidden quests.', stat: 'hiddenQuestsDone', target: 5, reward: { frost: 25, xp: 80 } },
  { id: 'm_every_secret', title: 'Every Secret Kept', desc: 'Complete all 24 hidden quests.', stat: 'hiddenQuestsDone', target: 24, reward: { frost: 100, xp: 320, title: 'mayor_of_nowhere' } },
  { id: 'm_warm_hands', title: 'Warm Hands', desc: 'Reach a ×2 multiplier in one round.', stat: 'bestMultiplier', target: 2, reward: { frost: 10, xp: 30 } },
  { id: 'm_hot_streak', title: 'Hot Streak', desc: 'Reach a ×4 multiplier in one round.', stat: 'bestMultiplier', target: 4, reward: { frost: 25, xp: 75 } },
  { id: 'm_maximum_maple', title: 'Maximum Maple', desc: 'Reach a ×6 multiplier in one round.', stat: 'bestMultiplier', target: 6, reward: { frost: 50, xp: 150, title: 'blizzard_whisperer' } },
  { id: 'm_part_time_archivist', title: 'Part-Time Archivist', desc: 'Find 40 Caretaker notes.', stat: 'notesFound', target: 40, reward: { frost: 35, xp: 100 } },
  { id: 'm_monumental', title: 'Monumental Effort', desc: 'See 8 different monuments.', stat: 'monumentsSeen', target: 8, reward: { frost: 30, xp: 100 } },
  { id: 'm_ledger_regular', title: 'Ledger Regular', desc: 'Complete 50 quests.', stat: 'questsDone', target: 50, reward: { frost: 35, xp: 110 } },
  { id: 'm_caretakers_understudy', title: "Caretaker's Understudy", desc: 'Complete 200 quests.', stat: 'questsDone', target: 200, reward: { frost: 70, xp: 220, title: 'frette_certified' } },
  { id: 'm_squeaky_wheels', title: 'Squeaky Wheels', desc: 'Eat 25 poutines.', stat: 'poutineEaten', target: 25, reward: { frost: 25, xp: 80, title: 'poutine_diplomat' } },
];

// ── Snow Pass (80 tiers, every tier pays) ───────────────────────────────────
// XP curve: xp(t) = round(6.3291·t² + 93.671·t). Tier 1 = 100, tier 80 = 48,000.
// reward.kind ∈ 'frost' | 'cosmetic' | 'boostColor' | 'techTier' | 'title' | 'euros'

const passFrost = (amount) => ({ kind: 'frost', name: `${amount} Frost`, amount });
const passEuros = (amount) => ({ kind: 'euros', name: `${amount} Euros`, amount });
const passBoost = (id) => {
  const theme = BOOST_COLORS.find((b) => b.id === id);
  return { kind: 'boostColor', id, name: `${theme.name} Boost Theme` };
};
const passTech = (amount, label) => ({ kind: 'techTier', name: `Free Budget +${amount} ◆ — ${label}`, amount });
const passTitle = (id, name) => ({ kind: 'title', id, name });
const passCosmetic = (id, name) => ({ kind: 'cosmetic', id, name });

const PASS_REWARDS = [
  // 1–10
  passFrost(25), passEuros(100), passFrost(30), passTech(100, 'Head Start'), passBoost('maple'),
  passEuros(150), passCosmetic('topper_snow_globe', 'Snow Globe Topper'), passFrost(40),
  passTitle('six_inch_scholar', 'Six-Inch Scholar'), passTech(100, 'Warm Pockets'),
  // 11–20
  passEuros(200), passCosmetic('trail_woodsmoke', 'Woodsmoke Trail'), passFrost(50), passBoost('aurora'),
  passEuros(250), passCosmetic('glow_lantern_red', 'Red Lantern Glow'), passFrost(60),
  passTech(100, 'Snowball Fund'), passEuros(300), passCosmetic('topper_poutine_crown', 'Poutine Crown'),
  // 21–30
  passFrost(70), passTitle('frette_certified', 'Frette Certified'), passEuros(350),
  passCosmetic('trail_maple_sap', 'Maple Sap Trail'), passFrost(75), passBoost('frost'),
  passEuros(400), passTech(150, 'Frozen Assets'), passCosmetic('topper_ice_crown', 'Ice Crown'), passFrost(80),
  // 31–40
  passEuros(450), passCosmetic('glow_aurora_edge', 'Aurora Blade Glow'), passFrost(85),
  passTitle('hydro_survivor', 'Hydro Survivor'), passEuros(500),
  passCosmetic('skin_carved_paddle', 'Carved Paddle Shovel'), passFrost(90), passBoost('candy'),
  passEuros(550), passTech(200, 'Cartel Dividend'),
  // 41–50
  passCosmetic('topper_bonhomme_sash', 'Bonhomme Sash'), passFrost(100), passEuros(600),
  passCosmetic('trail_snow_angel', 'Snow Angel Trail'), passFrost(100), passTitle('flag_magnet', 'Flag Magnet'),
  passEuros(700), passCosmetic('glow_frozen_heart', 'Frozen Heart Glow'), passFrost(110), passBoost('gold'),
  // 51–60
  passEuros(800), passCosmetic('topper_cast_iron_pan', 'Cast-Iron Pan Topper'), passFrost(110),
  passTech(250, 'Plow Bribe'), passEuros(900), passCosmetic('trail_sugar_moon', 'Sugar Moon Trail'),
  passFrost(120), passTitle('snowplow_poet', 'Snowplow Poet'), passEuros(1000),
  passCosmetic('skin_galvanized_legend', 'Galvanized Legend Shovel'),
  // 61–70
  passFrost(120), passBoost('hydro'), passEuros(1100), passCosmetic('topper_plow_halo', 'Plow Halo'),
  passFrost(130), passTech(300, 'Hydro Rebate'), passEuros(1200), passTitle('sentier_keeper', 'Sentier Keeper'),
  passFrost(130), passCosmetic('trail_blackout_sparks', 'Blackout Sparks'),
  // 71–80
  passEuros(1400), passBoost('emerald'), passFrost(140), passCosmetic('topper_northern_throne', 'Northern Throne'),
  passEuros(1600), passTech(400, "Fred's Last Cheque"), passFrost(150),
  passTitle('chief_snow_officer', 'Chief Snow Officer'), passEuros(2000), passBoost('violet'),
];

export const SNOW_PASS = PASS_REWARDS.map((reward, index) => {
  const tier = index + 1;
  const xp = Math.round(6.3291 * tier * tier + 93.671 * tier);
  return { tier, xp, reward };
});

// ── Event sugar helpers ─────────────────────────────────────────────────────
// All of these are plain events for applyEvent(state, event):
//   EVENTS.flagDug(3)              -> { type:'stat', stat:'flagsDug', add:3 }
//   EVENTS.goldenFlag()            -> { type:'stat', stat:'goldenFlags', add:1 }
//   EVENTS.eurosEarned(250)        -> { type:'stat', stat:'eurosEarned', add:250 }
//   EVENTS.eurosSpent(80)          -> { type:'stat', stat:'eurosSpent', add:80 }
//   EVENTS.crateOpened()           -> { type:'stat', stat:'cratesOpened', add:1 }
//   EVENTS.buildingRestored('id')  -> { type:'stat', stat:'buildingsRestored', distinct:'id' }
//   EVENTS.vehicleOwned('id')      -> { type:'stat', stat:'vehiclesOwned', distinct:'id' }
//   EVENTS.bestMultiplier(4)       -> { type:'stat', stat:'bestMultiplier', value:4 }
//   EVENTS.bestStreak(5)           -> { type:'stat', stat:'bestStreak', value:5 }
//   EVENTS.noteFound(id?, biome?)  -> { type:'note_found', id?, biome? }
//   EVENTS.oddCoin(id?, biome?)    -> { type:'odd_coin', id?, biome? }
//   EVENTS.monumentSeen(ref)       -> { type:'monument', ref }
//   EVENTS.npcMet(ref)             -> { type:'npc', ref }
//   EVENTS.biomeVisited(biome)     -> { type:'biome', biome }
//   EVENTS.questTag(tag)           -> { type:'quest_tag', tag }
// Raw stat events: { type:'stat', stat, add?, value?, distinct? }
//   - map stats (biomes, buildings, vehicles, monuments, npcs, questTags):
//       distinct sets stats[stat][distinct] = 1.
//   - numeric stats with distinct (buildingsRestored, vehiclesOwned): records
//       the key in the companion map and adds 1 only the first time (idempotent).
//   - best* stats with value: stat = max(stat, value).
//   - anything else: stat += (add ?? value ?? 1).

export const EVENTS = {
  flagDug: (n = 1) => ({ type: 'stat', stat: 'flagsDug', add: n }),
  goldenFlag: (n = 1) => ({ type: 'stat', stat: 'goldenFlags', add: n }),
  eurosEarned: (n = 1) => ({ type: 'stat', stat: 'eurosEarned', add: n }),
  eurosSpent: (n = 1) => ({ type: 'stat', stat: 'eurosSpent', add: n }),
  crateOpened: (n = 1) => ({ type: 'stat', stat: 'cratesOpened', add: n }),
  buildingRestored: (id) => ({ type: 'stat', stat: 'buildingsRestored', distinct: id }),
  vehicleOwned: (id) => ({ type: 'stat', stat: 'vehiclesOwned', distinct: id }),
  bestMultiplier: (value) => ({ type: 'stat', stat: 'bestMultiplier', value }),
  bestStreak: (value) => ({ type: 'stat', stat: 'bestStreak', value }),
  poutineEaten: (n = 1) => ({ type: 'stat', stat: 'poutineEaten', add: n }),
  taffyRolled: (n = 1) => ({ type: 'stat', stat: 'taffyRolled', add: n }),
  tourtiereSlice: (n = 1) => ({ type: 'stat', stat: 'tourtiereSlices', add: n }),
  selfieTaken: (n = 1) => ({ type: 'stat', stat: 'selfiesTaken', add: n }),
  hydroOutage: (n = 1) => ({ type: 'stat', stat: 'hydroOutages', add: n }),
  hockeyGoal: (n = 1) => ({ type: 'stat', stat: 'hockeyGoals', add: n }),
  noteFound: (id, biome) => ({
    type: 'note_found',
    ...(id ? { id } : {}),
    ...(biome ? { biome } : {}),
  }),
  oddCoin: (id, biome) => ({
    type: 'odd_coin',
    ...(id ? { id } : {}),
    ...(biome ? { biome } : {}),
  }),
  monumentSeen: (ref) => ({ type: 'monument', ref }),
  npcMet: (ref) => ({ type: 'npc', ref }),
  biomeVisited: (biome) => ({ type: 'biome', biome }),
  questTag: (tag) => ({ type: 'quest_tag', tag }),
};

// ── Internal lookups & helpers ──────────────────────────────────────────────

function deepClone(value) {
  return typeof structuredClone === 'function'
    ? structuredClone(value)
    : JSON.parse(JSON.stringify(value));
}

const STORY_BY_ID = Object.fromEntries(STORY_QUESTS.map((q) => [q.id, q]));
const HIDDEN_BY_ID = Object.fromEntries(HIDDEN_QUESTS.map((q) => [q.id, q]));
const TEMPLATE_BY_ID = Object.fromEntries(
  [...DAILY_TEMPLATES, ...WEEKLY_TEMPLATES].map((t) => [t.id, t]),
);
const STORY_ID_SET = new Set(STORY_QUESTS.map((q) => q.id));

// Numeric counters that also log distinct keys into a companion map.
const COMPANION_MAPS = {
  buildingsRestored: 'buildings',
  vehiclesOwned: 'vehicles',
};

// Map stats that can be counted "this cycle" for daily/weekly distinct goals.
const CYCLE_MAP_STATS = new Set(['biomes', 'buildings', 'vehicles', 'monuments', 'npcs', 'questTags']);

const DISCOVER_EVENTS = new Set(['note_found', 'odd_coin', 'monument', 'npc', 'biome']);

function toDate(value) {
  if (value instanceof Date) return new Date(value.getTime());
  if (typeof value === 'number') return new Date(value);
  if (typeof value === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    // Calendar dates are interpreted in local time so dateKey('2026-12-23')
    // always round-trips to '2026-12-23' regardless of the machine's zone.
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  return new Date(value);
}

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickDistinct(pool, count, seed) {
  const rand = mulberry32(seed);
  const indices = pool.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  return indices.slice(0, Math.min(count, pool.length)).map((i) => pool[i]);
}

function statNumber(stats, stat) {
  const v = stats[stat];
  if (typeof v === 'number') return v;
  if (v && typeof v === 'object') return Object.keys(v).length;
  return 0;
}

function goalTarget(goal) {
  if (goal.type === 'counter' || goal.type === 'distinct') return goal.target;
  if (goal.type === 'single') return goal.value;
  return 1;
}

function goalProgress(stats, goal) {
  switch (goal.type) {
    case 'counter':
    case 'distinct':
      return Math.min(goal.target, Math.max(0, statNumber(stats, goal.stat)));
    case 'single':
      return Math.min(goal.value, Math.max(0, statNumber(stats, goal.stat)));
    case 'biome':
      return stats.biomes && stats.biomes[goal.biome] ? 1 : 0;
    case 'quest_tag':
      return stats.questTags && stats.questTags[goal.tag] ? 1 : 0;
    default:
      return 0;
  }
}

function goalDone(stats, goal) {
  return goalProgress(stats, goal) >= goalTarget(goal);
}

function markCycleSeen(next, stat, key) {
  if (!key || !CYCLE_MAP_STATS.has(stat)) return;
  for (const cycle of [next.daily, next.weekly]) {
    if (!cycle || !cycle.seen) continue;
    if (!cycle.seen[stat] || typeof cycle.seen[stat] !== 'object') cycle.seen[stat] = {};
    cycle.seen[stat][key] = 1;
  }
}

// Progress of a daily/weekly goal measured only since the cycle began.
function cycleGoalProgress(stats, cycle, goal) {
  const counts = cycle && cycle.counts ? cycle.counts : {};
  const seen = cycle && cycle.seen ? cycle.seen : {};
  const seenCount = (k) => (seen[k] ? Object.keys(seen[k]).length : 0);
  if (goal.type === 'counter') {
    if (CYCLE_MAP_STATS.has(goal.stat)) return Math.min(goal.target, seenCount(goal.stat));
    const base = Number(counts[goal.stat]) || 0;
    return Math.min(goal.target, Math.max(0, statNumber(stats, goal.stat) - base));
  }
  if (goal.type === 'distinct') {
    const mapKey = CYCLE_MAP_STATS.has(goal.stat) ? goal.stat : (COMPANION_MAPS[goal.stat] || null);
    const n = mapKey ? seenCount(mapKey) : Math.max(0, statNumber(stats, goal.stat) - (Number(counts[goal.stat]) || 0));
    return Math.min(goal.target, n);
  }
  if (goal.type === 'single') {
    const base = Number(counts[goal.stat]) || 0;
    return Math.min(goal.value, Math.max(0, statNumber(stats, goal.stat) - base));
  }
  return goalProgress(stats, goal);
}

// Returns the numeric amount actually added to the counter (0 when ignored/duplicate).
function applyStatEvent(stats, event) {
  const stat = event.stat;
  if (typeof stat !== 'string' || !(stat in STATS)) return 0;
  const cur = stats[stat];
  const distinct = event.distinct;
  if (distinct != null && distinct !== '') {
    if (cur && typeof cur === 'object') {
      if (cur[distinct]) return 0;
      cur[distinct] = 1;
      return 1;
    }
    const companion = COMPANION_MAPS[stat];
    if (companion && stats[companion] && typeof stats[companion] === 'object') {
      if (stats[companion][distinct]) return 0; // same key already counted
      stats[companion][distinct] = 1;
    }
    const add = event.add ?? 1;
    stats[stat] = (typeof cur === 'number' ? cur : 0) + add;
    return add;
  }
  if (stat.startsWith('best') && typeof event.value === 'number') {
    const prev = typeof cur === 'number' ? cur : 0;
    stats[stat] = Math.max(prev, event.value);
    return stats[stat] - prev;
  }
  const delta = event.add ?? event.value ?? 1;
  const prev = typeof cur === 'number' ? cur : 0;
  stats[stat] = prev + delta;
  return stats[stat] - prev;
}

// ── Date keys & deterministic rotation ──────────────────────────────────────

/** 'YYYY-MM-DD' in local calendar time (matches the Today board / midnight reset). */
export function dateKey(date = new Date()) {
  const d = toDate(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 'YYYY-Www' ISO week key for the local calendar date. */
export function weekKey(date = new Date()) {
  const d = toDate(date);
  const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = target.getUTCDay() || 7; // Monday = 1 .. Sunday = 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const isoYear = target.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(week).padStart(2, '0')}`;
}

/** Deterministic 3 distinct daily templates for a 'YYYY-MM-DD' date string. */
export function dailyFor(dateStr) {
  const dk = dateKey(toDate(dateStr));
  return pickDistinct(DAILY_TEMPLATES, 3, hashString(`daily:${dk}`));
}

/** Deterministic 5 distinct weekly templates seeded by the ISO week of dateStr. */
export function weeklyFor(dateStr) {
  const wk = weekKey(toDate(dateStr));
  return pickDistinct(WEEKLY_TEMPLATES, 5, hashString(`weekly:${wk}`));
}

// ── State ───────────────────────────────────────────────────────────────────

function dailyTemplatesForKey(key) {
  return pickDistinct(DAILY_TEMPLATES, 3, hashString(`daily:${key}`));
}

function weeklyTemplatesForKey(key) {
  return pickDistinct(WEEKLY_TEMPLATES, 5, hashString(`weekly:${key}`));
}

function numericBaselines(stats) {
  const counts = {};
  if (!stats || typeof stats !== 'object') return counts;
  for (const k of Object.keys(STATS)) {
    if (typeof STATS[k] === 'number') counts[k] = statNumber(stats, k);
  }
  return counts;
}

// counts = lifetime stat values at cycle start (progress = current - baseline)
// seen   = map-stat keys first touched during this cycle.
function freshCycle(kind, key, stats = null) {
  const tpls = kind === 'daily' ? dailyTemplatesForKey(key) : weeklyTemplatesForKey(key);
  return {
    key,
    entries: tpls.map((t) => ({ id: t.id, progress: 0, done: false })),
    counts: numericBaselines(stats),
    seen: {},
    baselined: true,
  };
}

export function makeState(now = new Date()) {
  const dk = dateKey(now);
  const wk = weekKey(now);
  const stats = deepClone(STATS);
  return {
    storyDone: [],
    storyActive: null,
    side: {},
    daily: freshCycle('daily', dk, stats),
    weekly: freshCycle('weekly', wk, stats),
    hiddenFound: [],
    hiddenDone: [],
    hiddenProgress: {},
    stats,
    claimedMilestones: [],
    passXp: 0,
    passClaimed: [],
    version: 1,
  };
}

// ── State sanitising (corrupt / partial / legacy saves) ─────────────────────

const HIDDEN_ID_SET = new Set(HIDDEN_QUESTS.map((h) => h.id));
const MILESTONE_ID_SET = new Set(MILESTONES.map((m) => m.id));
const PASS_TIER_SET = new Set(SNOW_PASS.map((t) => t.tier));
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeStats(raw) {
  const out = deepClone(STATS);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const k of Object.keys(STATS)) {
    const def = STATS[k];
    if (def && typeof def === 'object') {
      const src = raw[k];
      if (src && typeof src === 'object' && !Array.isArray(src)) {
        for (const key of Object.keys(src)) {
          if (BAD_KEYS.has(key)) continue;
          if (src[key]) out[k][key] = 1;
        }
      }
    } else {
      const n = Number(raw[k]);
      out[k] = Number.isFinite(n) && n > 0 ? n : 0;
    }
  }
  // Keep the derived distinct counters consistent with their maps.
  out.npcsMet = Object.keys(out.npcs).length;
  out.monumentsSeen = Math.max(out.monumentsSeen, Object.keys(out.monuments).length);
  out.buildingsRestored = Math.max(out.buildingsRestored, Object.keys(out.buildings).length);
  out.vehiclesOwned = Math.max(out.vehiclesOwned, Object.keys(out.vehicles).length);
  return out;
}

function sanitizeCycle(rawCycle, kind, fallbackKey) {
  const validKey = rawCycle && typeof rawCycle === 'object' && typeof rawCycle.key === 'string' &&
    (kind === 'daily' ? /^\d{4}-\d{2}-\d{2}$/.test(rawCycle.key) : /^\d{4}-W\d{2}$/.test(rawCycle.key));
  const key = validKey ? rawCycle.key : fallbackKey;
  const tpls = kind === 'daily' ? dailyTemplatesForKey(key) : weeklyTemplatesForKey(key);
  const byId = new Map();
  if (rawCycle && Array.isArray(rawCycle.entries)) {
    for (const e of rawCycle.entries) if (e && typeof e.id === 'string') byId.set(e.id, e);
  }
  const entries = tpls.map((t) => {
    const e = byId.get(t.id);
    const target = t.goal.target || t.goal.value || 1;
    const num = e ? Number(e.progress) : 0;
    return {
      id: t.id,
      progress: Number.isFinite(num) ? Math.max(0, Math.min(target, Math.round(num))) : 0,
      done: !!(e && e.done === true),
    };
  });
  const counts = {};
  if (rawCycle && rawCycle.counts && typeof rawCycle.counts === 'object' && !Array.isArray(rawCycle.counts)) {
    for (const [stat, v] of Object.entries(rawCycle.counts)) {
      if (!Object.hasOwn(STATS, stat) || typeof STATS[stat] !== 'number') continue;
      const num = Number(v);
      if (Number.isFinite(num) && num >= 0) counts[stat] = num;
    }
  }
  const seen = {};
  if (rawCycle && rawCycle.seen && typeof rawCycle.seen === 'object' && !Array.isArray(rawCycle.seen)) {
    for (const [stat, m] of Object.entries(rawCycle.seen)) {
      if (!CYCLE_MAP_STATS.has(stat) || !m || typeof m !== 'object' || Array.isArray(m)) continue;
      const keep = {};
      for (const k of Object.keys(m)) if (m[k] && !BAD_KEYS.has(k)) keep[k] = 1;
      if (Object.keys(keep).length) seen[stat] = keep;
    }
  }
  return { key, entries, counts, seen, baselined: !!(rawCycle && rawCycle.baselined === true) };
}

/** Pure: normalise any raw/partial/corrupt quest state into a valid state object. */
export function sanitizeState(raw, now = new Date()) {
  const base = makeState(now);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const next = base;
  if (Array.isArray(raw.storyDone)) {
    next.storyDone = [...new Set(raw.storyDone.filter((id) => typeof id === 'string' && STORY_ID_SET.has(id)))];
  }
  if (typeof raw.storyActive === 'string' && STORY_ID_SET.has(raw.storyActive) && !next.storyDone.includes(raw.storyActive)) {
    next.storyActive = raw.storyActive;
  }
  if (raw.side && typeof raw.side === 'object' && !Array.isArray(raw.side)) {
    for (const [id, e] of Object.entries(raw.side)) {
      if (!TEMPLATE_BY_ID[id] || !e || typeof e !== 'object') continue;
      const target = TEMPLATE_BY_ID[id].goal.target || TEMPLATE_BY_ID[id].goal.value || 1;
      const p = Number(e.progress);
      next.side[id] = {
        progress: Number.isFinite(p) ? Math.max(0, Math.min(target, p)) : 0,
        done: e.done === true,
        cycleKey: typeof e.cycleKey === 'string' ? e.cycleKey : null,
      };
    }
  }
  next.daily = sanitizeCycle(raw.daily, 'daily', base.daily.key);
  next.weekly = sanitizeCycle(raw.weekly, 'weekly', base.weekly.key);
  const found = Array.isArray(raw.hiddenFound) ? raw.hiddenFound.filter((id) => typeof id === 'string' && HIDDEN_ID_SET.has(id)) : [];
  const done = Array.isArray(raw.hiddenDone) ? raw.hiddenDone.filter((id) => typeof id === 'string' && HIDDEN_ID_SET.has(id)) : [];
  next.hiddenFound = [...new Set([...found, ...done])];
  next.hiddenDone = [...new Set(done)];
  if (raw.hiddenProgress && typeof raw.hiddenProgress === 'object' && !Array.isArray(raw.hiddenProgress)) {
    for (const id of Object.keys(raw.hiddenProgress)) {
      if (!HIDDEN_ID_SET.has(id)) continue;
      const n = Number(raw.hiddenProgress[id]);
      if (Number.isFinite(n) && n > 0) next.hiddenProgress[id] = n;
    }
  }
  next.stats = sanitizeStats(raw.stats);
  if (Array.isArray(raw.claimedMilestones)) {
    next.claimedMilestones = [...new Set(raw.claimedMilestones.filter((id) => typeof id === 'string' && MILESTONE_ID_SET.has(id)))];
  }
  const xp = Number(raw.passXp);
  next.passXp = Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0;
  if (Array.isArray(raw.passClaimed)) {
    next.passClaimed = [...new Set(raw.passClaimed.map((t) => Number(t)).filter((t) => PASS_TIER_SET.has(t)))].sort((a, b) => a - b);
  }
  next.version = 1;
  // Legacy or pre-baseline cycles start counting from the current totals so
  // lifetime stats never auto-complete today's dailies/weeklies.
  for (const kind of ['daily', 'weekly']) {
    const cycle = next[kind];
    if (!cycle.baselined) {
      cycle.counts = numericBaselines(next.stats);
      cycle.seen = {};
      cycle.baselined = true;
      cycle.entries = cycle.entries.map((e) => ({ ...e, progress: 0, done: false }));
    }
  }
  return next;
}

/** Pure: rolls the daily/weekly entries when the date key changed. */
export function ensureCycles(state, date = new Date()) {
  const d = toDate(date);
  const next = sanitizeState(state, d);
  const dk = dateKey(d);
  const wk = weekKey(d);
  if (!next.daily || next.daily.key !== dk) next.daily = freshCycle('daily', dk, next.stats);
  if (!next.weekly || next.weekly.key !== wk) next.weekly = freshCycle('weekly', wk, next.stats);
  return next;
}

/** Next uncompleted story quest id in order, or null when all 36 are done. */
export function nextStoryQuestId(state) {
  const done = new Set(state.storyDone || []);
  for (const quest of STORY_QUESTS) {
    if (!done.has(quest.id)) return quest.id;
  }
  return null;
}

/** Pure: if no story quest is active, queue the next uncompleted one. */
export function activateStory(state) {
  const next = deepClone(state);
  if (next.storyActive != null) return next;
  next.storyActive = nextStoryQuestId(next);
  return next;
}

/** Pure: start tracking a side quest from a daily/weekly template. */
export function startSide(state, templateId, cycleKey = null) {
  const next = deepClone(state);
  const tpl = TEMPLATE_BY_ID[templateId];
  if (!tpl) return next;
  next.side[templateId] = {
    progress: goalProgress(next.stats, tpl.goal),
    done: false,
    cycleKey,
  };
  return next;
}

/** Pure: add Snow Pass XP. */
export function addPassXp(state, amount) {
  const next = deepClone(state);
  const n = Number(amount);
  if (Number.isFinite(n) && n > 0) next.passXp += n;
  return next;
}

/**
 * Pure: apply one gameplay event and resolve every completion it triggers.
 * Returns { state, completed, discovered }.
 *   completed: [{ scope: 'story'|'daily'|'weekly'|'side'|'hidden', id, rewards }]
 *   discovered: hidden quest ids found by this event.
 * Does NOT claim milestones or Snow Pass rewards, and does not add reward
 * euros/xp into state — the caller grants those from `completed` (feed XP
 * back with addPassXp).
 */
export function applyEvent(state, event) {
  const completed = [];
  const discovered = [];
  if (!event || typeof event.type !== 'string') {
    return { state: deepClone(state), completed, discovered };
  }
  if (!state || typeof state !== 'object') {
    return { state: deepClone(state), completed, discovered };
  }
  const next = sanitizeState(state);
  const stats = next.stats;

  // 1. Record the event into stats (and cycle-scoped seen maps).
  switch (event.type) {
    case 'note_found':
      stats.notesFound += 1;
      if (event.biome) {
        stats.biomes[event.biome] = 1;
        markCycleSeen(next, 'biomes', event.biome);
      }
      break;
    case 'odd_coin':
      stats.coinsFound += 1;
      if (event.biome) {
        stats.biomes[event.biome] = 1;
        markCycleSeen(next, 'biomes', event.biome);
      }
      break;
    case 'monument':
      if (event.ref) {
        if (!stats.monuments[event.ref]) {
          stats.monuments[event.ref] = 1;
          stats.monumentsSeen += 1;
        }
        markCycleSeen(next, 'monuments', event.ref);
      } else {
        stats.monumentsSeen += 1;
      }
      break;
    case 'npc':
      if (event.ref) {
        stats.npcs[event.ref] = 1;
        markCycleSeen(next, 'npcs', event.ref);
      }
      stats.npcsMet = Object.keys(stats.npcs).length;
      break;
    case 'biome':
      if (event.biome) {
        stats.biomes[event.biome] = 1;
        markCycleSeen(next, 'biomes', event.biome);
      }
      break;
    case 'quest_tag':
      if (event.tag) {
        stats.questTags[event.tag] = 1;
        markCycleSeen(next, 'questTags', event.tag);
      }
      break;
    case 'stat': {
      applyStatEvent(stats, event);
      if (typeof event.stat === 'string' && event.distinct != null && event.distinct !== '') {
        const mapKey = CYCLE_MAP_STATS.has(event.stat) ? event.stat : COMPANION_MAPS[event.stat];
        if (mapKey) markCycleSeen(next, mapKey, event.distinct);
      }
      break;
    }
    default:
      break;
  }

  // 2. Hidden discovery.
  if (DISCOVER_EVENTS.has(event.type)) {
    for (const hq of HIDDEN_QUESTS) {
      if (next.hiddenFound.includes(hq.id)) continue;
      if (hq.discover.on !== event.type) continue;
      if (hq.discover.match != null) {
        let key;
        if (event.type === 'monument' || event.type === 'npc') key = event.ref;
        else if (event.type === 'biome') key = event.biome;
        else key = event.id ?? event.biome;
        if (key !== hq.discover.match) continue;
      }
      next.hiddenFound.push(hq.id);
      next.hiddenProgress[hq.id] = goalProgress(stats, hq.goal);
      discovered.push(hq.id);
    }
  }

  // 3. Progress + completions. Loops because completing a quest bumps
  //    questsDone / hiddenQuestsDone, which can satisfy other goals.
  let guard = 0;
  let changed = true;
  while (changed && guard < 64) {
    changed = false;
    guard += 1;

    // Story (auto-activates the next uncompleted quest in the chain).
    if (!next.storyActive) {
      const id = nextStoryQuestId(next);
      if (id) {
        next.storyActive = id;
        changed = true;
      }
    }
    if (next.storyActive) {
      const quest = STORY_BY_ID[next.storyActive];
      if (quest && goalDone(stats, quest.goal)) {
        next.storyDone.push(quest.id);
        next.storyActive = null;
        stats.questsDone += 1;
        completed.push({ scope: 'story', id: quest.id, rewards: deepClone(quest.rewards) });
        next.storyActive = nextStoryQuestId(next);
        changed = true;
      }
    }

    // Daily / weekly template entries use per-cycle progress (since cycle start).
    const scopes = [
      ['daily', next.daily],
      ['weekly', next.weekly],
    ];
    for (const [scope, cycle] of scopes) {
      for (const entry of cycle.entries) {
        if (entry.done) continue;
        const tpl = TEMPLATE_BY_ID[entry.id];
        if (!tpl) continue;
        const p = cycleGoalProgress(stats, cycle, tpl.goal);
        if (p !== entry.progress) {
          entry.progress = p;
          changed = true;
        }
        if (p >= goalTarget(tpl.goal)) {
          entry.progress = goalTarget(tpl.goal);
          entry.done = true;
          stats.questsDone += 1;
          completed.push({ scope, id: entry.id, rewards: deepClone(tpl.rewards) });
          changed = true;
        }
      }
    }
    for (const [id, entry] of Object.entries(next.side)) {
      if (!entry || entry.done) continue;
      const tpl = TEMPLATE_BY_ID[id];
      if (!tpl) continue;
      const p = goalProgress(stats, tpl.goal);
      if (p !== entry.progress) {
        entry.progress = p;
        changed = true;
      }
      if (goalDone(stats, tpl.goal)) {
        entry.progress = goalTarget(tpl.goal);
        entry.done = true;
        stats.questsDone += 1;
        completed.push({ scope: 'side', id, rewards: deepClone(tpl.rewards) });
        changed = true;
      }
    }

    // Hidden quests that have been discovered but not finished.
    for (const id of next.hiddenFound) {
      if (next.hiddenDone.includes(id)) continue;
      const hq = HIDDEN_BY_ID[id];
      if (!hq) continue;
      const p = goalProgress(stats, hq.goal);
      if (next.hiddenProgress[id] !== p) {
        next.hiddenProgress[id] = p;
        changed = true;
      }
      if (goalDone(stats, hq.goal)) {
        next.hiddenProgress[id] = goalTarget(hq.goal);
        next.hiddenDone.push(id);
        stats.hiddenQuestsDone += 1;
        stats.questsDone += 1;
        completed.push({ scope: 'hidden', id, rewards: deepClone(hq.rewards) });
        changed = true;
      }
    }
  }

  return { state: next, completed, discovered };
}

/** Pure: claim every milestone whose stat target is met. Each claims once. */
export function claimMilestones(state) {
  const next = deepClone(state);
  const claimed = [];
  for (const m of MILESTONES) {
    if (next.claimedMilestones.includes(m.id)) continue;
    if (statNumber(next.stats, m.stat) >= m.target) {
      next.claimedMilestones.push(m.id);
      claimed.push({ id: m.id, reward: deepClone(m.reward) });
    }
  }
  return { state: next, claimed };
}

/** Highest Snow Pass tier reached for an xp total (0..80). */
export function passTierFor(xp) {
  const n = Number(xp);
  if (!Number.isFinite(n)) return 0;
  let tier = 0;
  for (const t of SNOW_PASS) {
    if (t.xp <= n) tier = t.tier;
    else break;
  }
  return tier;
}

/** Pure: claim every Snow Pass tier unlocked by passXp. Each claims once. */
export function claimPass(state) {
  const next = deepClone(state);
  const claimed = [];
  const xp = Number.isFinite(next.passXp) ? next.passXp : 0;
  for (const t of SNOW_PASS) {
    if (t.xp > xp) break;
    if (next.passClaimed.includes(t.tier)) continue;
    next.passClaimed.push(t.tier);
    claimed.push({ tier: t.tier, reward: deepClone(t.reward) });
  }
  return { state: next, claimed };
}

/** Number of story quests completed. */
export function storyProgress(state) {
  const done = new Set(state.storyDone || []);
  let count = 0;
  for (const id of STORY_ID_SET) if (done.has(id)) count += 1;
  return count;
}

/** Chapter 1 is always open; later chapters open when the previous is done. */
export function chapterUnlocked(state, chapterNumber) {
  if (chapterNumber <= 1) return true;
  const done = new Set(state.storyDone || []);
  for (const quest of STORY_QUESTS) {
    if (quest.chapter < chapterNumber && !done.has(quest.id)) return false;
  }
  return true;
}
