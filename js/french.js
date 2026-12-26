// Snow Shovel — built-in French words. One unit is one house on the Learn road.
// Word row: [French, English, gender (m, f or ''), picture]. A picture is a sprite
// id, '#hex' for a colour swatch, or '=text' for a numeral or emoji.
const U = (id, title, en, house, rows) => ({ id, title, en, house, words: rows.map(([fr, e, g, img, o]) => ({ key: id + ':' + fr, fr, en: e, g: g || '', img: img || null, alt: (o && o.alt) || [] })) });

export const UNITS = [
  U('fruits', 'Les fruits', 'Fruit and veg', 'marche', [['pomme', 'apple', 'f', 'pomme'], ['poire', 'pear', 'f', 'poire'], ['citron', 'lemon', 'm', 'citron'], ['orange', 'orange', 'f', 'orange'], ['fraise', 'strawberry', 'f', 'fraise'], ['carotte', 'carrot', 'f', 'carotte']]),
  U('table', 'À table', 'Food and drink', 'boulangerie', [['pain', 'bread', 'm', 'pain'], ['croissant', 'croissant', 'm', 'croissant'], ['fromage', 'cheese', 'm', 'fromage'], ['œuf', 'egg', 'm', 'oeuf'], ['lait', 'milk', 'm', 'lait'], ['gâteau', 'cake', 'm', 'gateau'], ['café', 'coffee', 'm', 'cafe'], ['glace', 'ice cream', 'f', 'glace']]),
  U('animaux', 'Les animaux', 'Animals', 'auberge', [['chat', 'cat', 'm', 'chat'], ['chien', 'dog', 'm', 'chien'], ['lapin', 'rabbit', 'm', 'lapin'], ['poisson', 'fish', 'm', 'poisson'], ['oiseau', 'bird', 'm', 'oiseau'], ['cochon', 'pig', 'm', 'cochon'], ['vache', 'cow', 'f', 'vache'], ['canard', 'duck', 'm', 'canard']]),
  U('foret', 'La forêt', 'The forest', 'cabane', [['ours', 'bear', 'm', 'ours'], ['renard', 'fox', 'm', 'renard'], ['hibou', 'owl', 'm', 'hibou'], ['arbre', 'tree', 'm', 'arbre'], ['fleur', 'flower', 'f', 'fleur'], ['feuille', 'leaf', 'f', 'feuille'], ['champignon', 'mushroom', 'm', 'champignon'], ['feu', 'fire', 'm', 'feu']]),
  U('maison', 'La maison', 'At home', 'cafe', [['maison', 'house', 'f', 'maison', { alt: ['home'] }], ['porte', 'door', 'f', 'porte'], ['fenêtre', 'window', 'f', 'fenetre'], ['chaise', 'chair', 'f', 'chaise'], ['table', 'table', 'f', 'table'], ['lit', 'bed', 'm', 'lit'], ['lampe', 'lamp', 'f', 'lampe'], ['horloge', 'clock', 'f', 'horloge']]),
  U('hiver', "L'hiver", 'Winter', 'rink', [['flocon', 'snowflake', 'm', 'flocon'], ['luge', 'sled', 'f', 'luge'], ['tuque', 'winter hat', 'f', 'tuque', { alt: ['hat'] }], ['botte', 'boot', 'f', 'botte'], ['écharpe', 'scarf', 'f', 'echarpe'], ['gant', 'glove', 'm', 'gant'], ['chaussette', 'sock', 'f', 'chaussette'], ['manteau', 'coat', 'm', 'manteau']]),
  U('ecole', "L'école", 'School', 'ecole', [['livre', 'book', 'm', 'livre'], ['crayon', 'pencil', 'm', 'crayon'], ['sac', 'bag', 'm', 'sac'], ['ciseaux', 'scissors', 'mp', 'ciseaux'], ['ballon', 'ball', 'm', 'ballon'], ['drapeau', 'flag', 'm', 'drapeau'], ['tambour', 'drum', 'm', 'tambour'], ['guitare', 'guitar', 'f', 'guitare']]),
  U('route', 'En route', 'On the move', 'caserne', [['voiture', 'car', 'f', 'voiture'], ['train', 'train', 'm', 'train'], ['bateau', 'boat', 'm', 'bateau'], ['avion', 'plane', 'm', 'avion', { alt: ['airplane'] }], ['vélo', 'bike', 'm', 'velo', { alt: ['bicycle'] }], ['clé', 'key', 'f', 'cle'], ['parapluie', 'umbrella', 'm', 'parapluie']]),
  U('ciel', 'Le ciel', 'Sky and weather', 'cinema', [['soleil', 'sun', 'm', 'soleil'], ['lune', 'moon', 'f', 'lune'], ['étoile', 'star', 'f', 'etoile'], ['nuage', 'cloud', 'm', 'nuage'], ['montagne', 'mountain', 'f', 'montagne']]),
  U('fete', 'La fête', 'Celebrations', 'chapelle', [['cadeau', 'gift', 'm', 'cadeau', { alt: ['present'] }], ['bougie', 'candle', 'f', 'bougie'], ['cloche', 'bell', 'f', 'cloche'], ['couronne', 'crown', 'f', 'couronne'], ['cœur', 'heart', 'm', 'coeur'], ['pelle', 'shovel', 'f', 'pelle']]),
  U('couleurs', 'Les couleurs', 'Colours', 'forge', [['rouge', 'red', '', '#d8353f'], ['bleu', 'blue', '', '#2f6fd6'], ['vert', 'green', '', '#2e9e5b'], ['jaune', 'yellow', '', '#ffd02e'], ['noir', 'black', '', '#1b1d28'], ['blanc', 'white', '', '#ffffff'], ['rose', 'pink', '', '#ff8fb5'], ['gris', 'grey', '', '#8f96a5', { alt: ['gray'] }]]),
  U('nombres', 'Les nombres', 'Numbers', 'clocktower', [['un', 'one', '', '=1'], ['deux', 'two', '', '=2'], ['trois', 'three', '', '=3'], ['quatre', 'four', '', '=4'], ['cinq', 'five', '', '=5'], ['six', 'six', '', '=6'], ['sept', 'seven', '', '=7'], ['huit', 'eight', '', '=8'], ['neuf', 'nine', '', '=9'], ['dix', 'ten', '', '=10']]),
  U('mots', 'Petits mots', 'Everyday words', 'poissonnerie', [['oui', 'yes', '', '=👍'], ['non', 'no', '', '=👎'], ['bonjour', 'hello', '', '=👋'], ['merci', 'thank you', '', '=🙏', { alt: ['thanks'] }], ['ami', 'friend', 'm', '=🧑‍🤝‍🧑'], ['eau', 'water', 'f', '=💧'], ['jour', 'day', 'm', '=🌅'], ['nuit', 'night', 'f', '=🌃']]),
];
export const ALL_WORDS = UNITS.flatMap((u) => u.words);

/** Le, la, l' or les for a word; '' when it takes no article. */
export function article(w) {
  if (!w || !w.g) return ''; if (w.g.endsWith('p')) return 'les'; if (w.g === 'l') return "l'";
  const first = w.fr.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()[0];
  // « le hibou » keeps its article: the h is aspirated
  if ('aeiouyœ'.includes(first) || (first === 'h' && !['hibou', 'haricot', 'héros', 'hockey', 'homard', 'hamster'].includes(w.fr))) return "l'";
  return w.g[0] === 'f' ? 'la' : 'le';
}
export function withArticle(w) { const a = article(w); return a ? (a === "l'" ? a + w.fr : a + ' ' + w.fr) : w.fr; }
