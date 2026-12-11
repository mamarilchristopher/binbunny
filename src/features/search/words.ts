import type { SearchQuery } from '@/features/photos/photos';

/**
 * Words to search, from the "words to search to clear out photo albums" list that went round
 * on Threads (docs/DECISIONS.md, 52). Each word searches what the phone's own scan saved:
 *
 * - `labels`: Apple's image classifier labels. Names come from the published list for the
 *   first classifier version; `getSupportedLabels()` shows the real list on each iOS version.
 * - `flags`: words found in recognised text (TextFlags in Search.swift), and flags read from
 *   other signals: barcode, price_list, amounts, receipt_totals, ticket_words, shopping_words.
 *
 * Labels and confidence live here, so tuning them needs no new build. A new text word needs
 * a new build, because the scan has to look for it.
 */
export type Word = {
  id: string;
  /** As people say it. */
  name: string;
  query: SearchQuery;
  /** Other things people type that mean this word. */
  alsoMatches: string[];
};

/** Search results leave out the last week, so a photo someone still needs is not suggested. */
export const SEARCH_MIN_AGE_DAYS = 7;

const DEFAULTS: SearchQuery = { minConfidence: 0.35, minAgeDays: SEARCH_MIN_AGE_DAYS };

function word(id: string, name: string, query: SearchQuery, alsoMatches: string[] = []): Word {
  return { id, name, query: { ...DEFAULTS, ...query }, alsoMatches };
}

/** The Threads list, in its own order. */
export const WORDS: Word[] = [
  word('signs', 'Signs', { labels: ['sign', 'street_sign'] }, ['sign', 'signage', 'street sign', 'poster']),
  word(
    'cars',
    'Cars',
    { labels: ['car', 'automobile', 'sportscar', 'vehicle', 'police_car', 'license_plate'] },
    ['car', 'auto', 'vehicle', 'truck'],
  ),
  word('shipping', 'Shipping', { labels: ['cardboard_box'], flags: ['shipping'] }, ['tracking', 'parcel', 'package', 'shipped']),
  word('comments', 'Comments', { flags: ['comments'] }, ['comment', 'reply', 'replies']),
  word('cart', 'Cart', { labels: ['shopping_cart', 'cart'], flags: ['cart'] }, ['basket', 'checkout', 'add to cart']),
  word('check', 'Check', { labels: ['checkbook'], flags: ['check'] }, ['cheque', 'checklist', 'check in']),
  word(
    'printed_information',
    'Printed information',
    { labels: ['document', 'printed_page'] },
    ['document', 'documents', 'paper', 'printout', 'form', 'print'],
  ),
  word(
    'event_venue',
    'Event venue',
    { labels: ['concert', 'stadium', 'arena', 'theater', 'auditorium', 'conference', 'carnival'] },
    ['event', 'venue', 'concert', 'stadium', 'theater', 'theatre', 'conference', 'show'],
  ),
  word(
    'shopping',
    'Shopping',
    { labels: ['shopping_cart', 'storefront', 'interior_shop'], flags: ['shopping', 'shopping_words'] },
    ['shop', 'order', 'orders', 'buy'],
  ),
  word('label', 'Label', { flags: ['label'] }, ['labels', 'ingredients', 'nutrition']),
  word('pool', 'Pool', { labels: ['pool', 'swimming'] }, ['swimming', 'swim', 'swimming pool']),
  word('eats', 'Eats', { labels: ['food'], flags: ['eats'] }, ['food', 'meal', 'food delivery', 'takeout', 'uber eats', 'grabfood', 'foodpanda', 'doordash']),
  word(
    'tableware',
    'Tableware',
    { labels: ['tableware', 'utensil', 'fork', 'spoon', 'bowl', 'cup', 'mug', 'plate', 'drinking_glass', 'housewares'] },
    ['dishes', 'plates', 'cups', 'utensils', 'cutlery'],
  ),
  word('calendar', 'Calendar', { labels: ['calendar'], flags: ['calendar'] }, ['schedule', 'agenda']),
  word('tiktok', 'Tiktok', { flags: ['tiktok'] }, ['tik tok']),
  word('promo', 'Promo', { flags: ['promo'] }, ['sale', 'voucher', 'coupon', 'discount', 'deal', 'deals']),
  word(
    'music',
    'Music',
    { labels: ['music', 'musical_instrument', 'speakers_music', 'headphones', 'microphone'], flags: ['music'] },
    ['song', 'songs', 'playlist', 'spotify', 'band'],
  ),
  word(
    'drink',
    'Drink',
    {
      labels: [
        'drink', 'cocktail', 'coffee', 'juice', 'soda', 'beer', 'wine', 'red_wine', 'white_wine',
        'sparkling_wine', 'tea_drink', 'wine_bottle',
      ],
    },
    ['drinks', 'coffee', 'beer', 'wine', 'cocktail', 'juice', 'milk tea'],
  ),
  word('price', 'Price', { flags: ['price', 'price_list'] }, ['prices', 'price tag', 'cost']),
  word('size', 'Size', { flags: ['size'] }, ['sizes', 'size chart', 'size guide']),
  word('business', 'Business', { flags: ['business'] }, ['business card', 'company']),
  word(
    'pet',
    'Pet',
    { labels: ['dog', 'cat', 'adult_cat', 'kitten', 'animal', 'bird', 'rabbit', 'fish', 'goldfish'] },
    ['pets', 'dog', 'dogs', 'cat', 'cats', 'puppy', 'kitten', 'animal'],
  ),
  word('town', 'Town', { labels: ['cityscape', 'street', 'building', 'storefront', 'road'] }, ['city', 'street', 'building', 'buildings']),
  word('tickets', 'Tickets', { labels: ['ticket'], flags: ['tickets', 'ticket_words'] }, ['ticket', 'boarding pass', 'pass']),
  word('books', 'Books', { labels: ['book', 'bookshelf', 'magazine', 'newspaper'], flags: ['books'] }, ['book', 'magazine']),
  word('store', 'Store', { labels: ['storefront', 'interior_shop'], flags: ['store'] }, ['shop', 'storefront', 'stores']),
  word('menu', 'Menu', { flags: ['menu', 'price_list'] }, ['menus']),
  word('invoice', 'Invoice', { flags: ['invoice'] }, ['invoices', 'bill', 'bills', 'statement']),
  word('receipt', 'Receipt', { labels: ['receipt'], flags: ['receipt', 'receipt_totals'] }, ['receipts']),
  word(
    'confectionary',
    'Confectionary',
    {
      labels: [
        'candy', 'candy_other', 'candy_cane', 'chocolate', 'dessert', 'frozen_dessert', 'cake', 'cake_regular',
        'birthday_cake', 'cupcake', 'cookie', 'donut', 'pastry', 'ice_cream', 'baked_goods', 'cheesecake',
      ],
    },
    ['confectionery', 'candy', 'cake', 'dessert', 'desserts', 'sweets', 'chocolate', 'donut', 'donuts'],
  ),
  word('game', 'Game', { labels: ['games', 'board_game', 'videogame', 'gamepad', 'play_card'], flags: ['game'] }, ['games', 'gaming']),
  word('specific', 'Specific', { flags: ['specific'] }),
  word('tarmac', 'Tarmac', { labels: ['airport', 'airplane'] }, ['airport', 'plane', 'airplane', 'flight', 'runway']),
  word('plate', 'Plate', { labels: ['plate', 'license_plate'] }, ['plates', 'license plate', 'plate number']),
  word('reference', 'Reference', { flags: ['reference'] }, ['ref', 'reference number', 'ref no']),
  word('code', 'Code', { flags: ['code', 'barcode'] }, ['codes', 'qr', 'qr code', 'barcode', 'otp']),
  word('delivery', 'Delivery', { labels: ['cardboard_box'], flags: ['delivery'] }, ['deliveries', 'rider', 'courier']),
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** "Today's date minus the year", from the same list: photos taken on this day in earlier years. */
export function onThisDayWord(now = new Date()): Word {
  return {
    id: 'on_this_day',
    name: `${MONTHS[now.getMonth()]} ${now.getDate()}`,
    query: { onThisDay: true, minAgeDays: 0 },
    alsoMatches: ['on this day', 'today', 'this day', 'date', MONTHS[now.getMonth()].toLowerCase()],
  };
}

/** Every suggested word: today's date first, then the list. */
export function allWords(now = new Date()): Word[] {
  return [onThisDayWord(now), ...WORDS];
}

/** "street_sign" reads as "Street sign". */
export function labelName(label: string): string {
  const spaced = label.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** A search for one classifier label that someone typed. */
export function labelWord(label: string): Word {
  return { id: `label:${label}`, name: labelName(label), query: { ...DEFAULTS, labels: [label] }, alsoMatches: [] };
}

/** The word behind an id from a route, or null when it is unknown. */
export function wordById(id: string, now = new Date()): Word | null {
  if (id.startsWith('label:')) {
    // label:<one label>, or label:<label,label,…>|<the word as typed>
    const [list, typedName] = id.slice('label:'.length).split('|');
    const labels = list.split(',').filter(Boolean);
    if (labels.length === 1 && !typedName) return labelWord(labels[0]);
    return { id, name: typedName || labels.map(labelName).join(', '), query: { ...DEFAULTS, labels }, alsoMatches: [] };
  }
  return allWords(now).find((candidate) => candidate.id === id) ?? null;
}

function normalise(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

const IRREGULAR: Record<string, string> = {
  children: 'child', people: 'person', men: 'man', women: 'woman', mice: 'mouse', geese: 'goose',
  teeth: 'tooth', feet: 'foot', leaves: 'leaf', knives: 'knife', wolves: 'wolf', shelves: 'shelf',
};

/** The typed word and its likely singular forms: birds → bird, beaches → beach, puppies → puppy. */
export function singulars(word: string): string[] {
  const forms = [word];
  if (IRREGULAR[word]) forms.push(IRREGULAR[word]);
  if (word.endsWith('ies') && word.length > 4) forms.push(`${word.slice(0, -3)}y`);
  if (word.endsWith('es') && word.length > 3) forms.push(word.slice(0, -2));
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 2) forms.push(word.slice(0, -1));
  return forms;
}

/**
 * Everyday words that the classifier names another way. Only names this phone's label list has
 * are used, so a name iOS doesn't know is simply left out.
 */
const CLOSE_WORDS: Record<string, string[]> = {
  ocean: ['ocean', 'sea', 'beach', 'shore', 'waterways'],
  sea: ['sea', 'ocean', 'beach', 'shore', 'waterways'],
  shore: ['shore', 'beach', 'sea', 'ocean'],
  coast: ['shore', 'beach', 'sea', 'ocean'],
  kid: ['child', 'baby'],
  child: ['child', 'baby'],
  puppy: ['dog', 'puppy'],
  kitty: ['cat', 'kitten', 'adult_cat'],
  cat: ['cat', 'kitten', 'adult_cat'],
  sunset: ['sunset_sunrise'],
  sunrise: ['sunset_sunrise'],
  mountain: ['mountain', 'hill'],
  hill: ['hill', 'mountain'],
  tree: ['tree', 'forest'],
  forest: ['forest', 'tree'],
  party: ['party', 'celebration', 'birthday_cake', 'balloon'],
  birthday: ['birthday_cake', 'party', 'balloon', 'celebration'],
  wedding: ['wedding', 'wedding_dress', 'bride'],
  bike: ['bicycle', 'motorcycle'],
  phone: ['cellphone', 'phone', 'smartphone'],
  laptop: ['laptop', 'computer', 'screen'],
  screen: ['screen', 'monitor', 'computer'],
};

/** How many classifier names to suggest while someone types. */
const LABEL_SUGGESTIONS = 6;

/** A search for what someone typed, across the classifier labels that fit it. */
function typedWord(typed: string, labels: string[]): Word {
  const name = typed.charAt(0).toUpperCase() + typed.slice(1);
  return { id: `label:${labels.join(',')}|${name}`, name, query: { ...DEFAULTS, labels }, alsoMatches: [] };
}

/**
 * What a typed search finds, all on the phone:
 * 1. words from the list whose name or other meanings start with it;
 * 2. the typed word as classifier labels, with plurals and close words (beaches → beach,
 *    ocean → sea, beach), when this phone's label list has them;
 * 3. other classifier names that start with it, as suggestions while typing (bir → bird).
 */
export function matchWords(text: string, supportedLabels: ReadonlySet<string>, now = new Date()): Word[] {
  const typed = normalise(text);
  if (!typed) return [];
  const results: Word[] = [];
  for (const candidate of allWords(now)) {
    const names = [candidate.name.toLowerCase(), ...candidate.alsoMatches];
    if (names.some((name) => name.startsWith(typed) || (typed.length >= 4 && typed.startsWith(name)))) {
      results.push(candidate);
    }
  }
  const covered = new Set(results.flatMap((candidate) => candidate.query.labels ?? []));

  const asLabel = typed.replace(/ /g, '_');
  const forms = singulars(asLabel);
  const wanted = [...forms, ...forms.flatMap((form) => CLOSE_WORDS[form] ?? [])];
  const labels = [...new Set(wanted)].filter((label) => supportedLabels.has(label) && !covered.has(label));
  if (labels.length > 0) {
    results.push(labels.length === 1 && labels[0] === forms.find((form) => supportedLabels.has(form))
      ? labelWord(labels[0])
      : typedWord(typed, labels));
    labels.forEach((label) => covered.add(label));
  }

  if (asLabel.length >= 3) {
    const startsWith = (label: string) => label.startsWith(asLabel) || label.split('_').some((part) => part.startsWith(asLabel));
    const suggestions = [...supportedLabels]
      .filter((label) => !covered.has(label) && startsWith(label))
      .sort((a, b) => a.length - b.length || a.localeCompare(b))
      .slice(0, LABEL_SUGGESTIONS);
    suggestions.forEach((label) => results.push(labelWord(label)));
  }
  return results;
}
