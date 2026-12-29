// ---------------------------------------------------------------------------
// products.ts — the catalogue
//
// ####################################################################
// #  EVERY PRICE BELOW IS A PLACEHOLDER. NONE OF THEM ARE VERIFIED.  #
// #  DO NOT LAUNCH WITH `verified: false` ENTRIES.                   #
// ####################################################################
//
// The entire premise of this game is "the number on the pack is the truth".
// If your prices are wrong, the game is not a slightly flawed game — it is a
// broken one, and the first commenter who owns that product will say so in
// public. `productsForDay()` filters to verified entries only, so an
// unverified product can never reach a player. That is deliberate.
//
// To verify one: hold the actual product, read the MRP printed on the pack,
// type that number, set verified: true, and set verifiedOn to today.
//
// MRP is the right quantity to use — not the Amazon price, not what you paid.
// It is printed on the pack by law, it is the same across the country, and it
// is checkable by anyone holding the item. A market price would vary by shop,
// city and day, and every player who got a different number would be correct.
// ---------------------------------------------------------------------------

export type Category =
  | 'kirana' | 'snacks' | 'drinks' | 'personal-care' | 'household'
  | 'stationery' | 'electronics' | 'street-food' | 'medicine' | 'other';

export interface Product {
  id: string;
  /** Exactly as printed on the pack, size included. "Amul Butter 100g". */
  name: string;
  /** MRP in whole rupees, as printed. */
  mrp: number;
  category: Category;
  /** Path to YOUR OWN photograph. See the legal note in BUILD_SPEC.md. */
  image: string;
  /** Shown after the reveal. One line, funny or surprising. Optional. */
  note?: string;
  /** Gate for going live. Never set true without the pack in your hand. */
  verified: boolean;
  /** ISO date you read the price off the pack. */
  verifiedOn?: string;
  /** Rough difficulty, for balancing a day's three rounds. */
  difficulty: 1 | 2 | 3;
}

/**
 * Seed catalogue — names and plausible sizes to get you started. The numbers
 * are guesses and are marked as such. Replace each one as you photograph it.
 */
export const PRODUCTS: Product[] = [
  // --- easy: everyone has handled these -----------------------------------
  { id: 'amul-butter-100', name: 'Amul Butter 100g', mrp: 62, category: 'kirana', image: '/img/amul-butter-100.jpg', verified: false, difficulty: 1 },
  { id: 'parle-g-small', name: 'Parle-G 55g', mrp: 5, category: 'snacks', image: '/img/parle-g-55.jpg', verified: false, difficulty: 1, note: 'The price almost nobody gets wrong, and almost nobody gets exactly right.' },
  { id: 'maggi-70', name: 'Maggi Masala 70g', mrp: 14, category: 'kirana', image: '/img/maggi-70.jpg', verified: false, difficulty: 1 },
  { id: 'thums-up-750', name: 'Thums Up 750ml', mrp: 45, category: 'drinks', image: '/img/thums-up-750.jpg', verified: false, difficulty: 1 },
  { id: 'colgate-100', name: 'Colgate Strong Teeth 100g', mrp: 55, category: 'personal-care', image: '/img/colgate-100.jpg', verified: false, difficulty: 1 },
  { id: 'lays-magic-masala', name: "Lay's India's Magic Masala 52g", mrp: 20, category: 'snacks', image: '/img/lays-52.jpg', verified: false, difficulty: 1 },
  { id: 'dairy-milk-50', name: 'Cadbury Dairy Milk 50g', mrp: 45, category: 'snacks', image: '/img/dairy-milk-50.jpg', verified: false, difficulty: 1 },
  { id: 'bisleri-1l', name: 'Bisleri 1L', mrp: 20, category: 'drinks', image: '/img/bisleri-1l.jpg', verified: false, difficulty: 1 },

  // --- medium: you know the ballpark, not the number ----------------------
  { id: 'surf-excel-1kg', name: 'Surf Excel Easy Wash 1kg', mrp: 125, category: 'household', image: '/img/surf-excel-1kg.jpg', verified: false, difficulty: 2 },
  { id: 'tata-salt-1kg', name: 'Tata Salt 1kg', mrp: 28, category: 'kirana', image: '/img/tata-salt-1kg.jpg', verified: false, difficulty: 2 },
  { id: 'fortune-oil-1l', name: 'Fortune Sunflower Oil 1L', mrp: 155, category: 'kirana', image: '/img/fortune-1l.jpg', verified: false, difficulty: 2 },
  { id: 'dettol-liquid-550', name: 'Dettol Antiseptic Liquid 550ml', mrp: 230, category: 'personal-care', image: '/img/dettol-550.jpg', verified: false, difficulty: 2 },
  { id: 'nescafe-50', name: 'Nescafe Classic 50g', mrp: 320, category: 'drinks', image: '/img/nescafe-50.jpg', verified: false, difficulty: 2 },
  { id: 'harpic-1l', name: 'Harpic Power Plus 1L', mrp: 196, category: 'household', image: '/img/harpic-1l.jpg', verified: false, difficulty: 2 },
  { id: 'classmate-notebook', name: 'Classmate Notebook 172 pages', mrp: 70, category: 'stationery', image: '/img/classmate-172.jpg', verified: false, difficulty: 2 },
  { id: 'good-day-cashew', name: 'Britannia Good Day Cashew 200g', mrp: 50, category: 'snacks', image: '/img/good-day-200.jpg', verified: false, difficulty: 2 },
  { id: 'horlicks-500', name: 'Horlicks Classic Malt 500g', mrp: 275, category: 'drinks', image: '/img/horlicks-500.jpg', verified: false, difficulty: 2 },
  { id: 'vim-bar-200', name: 'Vim Dishwash Bar 200g', mrp: 20, category: 'household', image: '/img/vim-200.jpg', verified: false, difficulty: 2 },

  // --- hard: the ones that start arguments in the comments ----------------
  { id: 'nandini-ghee-1l', name: 'Pure Cow Ghee 1L', mrp: 740, category: 'kirana', image: '/img/ghee-1l.jpg', verified: false, difficulty: 3 },
  { id: 'saffron-1g', name: 'Kesar / Saffron 1g', mrp: 450, category: 'kirana', image: '/img/kesar-1g.jpg', verified: false, difficulty: 3, note: 'Per gram, this is one of the most expensive things in an Indian kitchen.' },
  { id: 'apsara-pencil-10', name: 'Apsara Platinum Pencils, pack of 10', mrp: 50, category: 'stationery', image: '/img/apsara-10.jpg', verified: false, difficulty: 3 },
  { id: 'usb-cable-1m', name: 'USB-C Cable 1m, generic brand', mrp: 299, category: 'electronics', image: '/img/usbc-1m.jpg', verified: false, difficulty: 3 },
  { id: 'chyawanprash-1kg', name: 'Chyawanprash 1kg', mrp: 480, category: 'medicine', image: '/img/chyawanprash-1kg.jpg', verified: false, difficulty: 3 },
  { id: 'camlin-geometry', name: 'Camlin Geometry Box', mrp: 195, category: 'stationery', image: '/img/camlin-box.jpg', verified: false, difficulty: 3 },
];

export function verifiedCount(list: Product[] = PRODUCTS): number {
  return list.filter((p) => p.verified).length;
}

/** Call this at startup in dev. It will shout at you until you do the work. */
export function contentHealthCheck(list: Product[] = PRODUCTS): string {
  const ok = verifiedCount(list);
  const days = Math.floor(ok / 3);
  if (ok === 0) {
    return 'NO VERIFIED PRODUCTS. The game cannot run. Go photograph and verify.';
  }
  if (days < 14) {
    return `Only ${ok} verified products = ${days} days of content. Get to 90 before launch.`;
  }
  return `${ok} verified products = ${days} days of content.`;
}
