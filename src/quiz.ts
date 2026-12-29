// ---------------------------------------------------------------------------
// quiz.ts — builds a 15-round game. No screens in here.
//
// A question is never asked twice on a device while an unasked one exists.
// Each has a stable key; asked keys are remembered. When one format runs dry,
// another format takes its slot instead of repeating.
// ---------------------------------------------------------------------------

export interface Person {
  id: string; name: string; img: string;
  /** Who they get mixed up with: wrong options come from the same group. */
  group: string;
  /** Main-channel YouTube subscribers in millions, and when that was true. */
  subs?: number; subsOn?: string;
  /** English Wikipedia page views over `viewsPeriod`. */
  views?: number;
}
export interface Logo {
  id: string; name: string; img: string;
  kind: 'brand' | 'franchise';
  /** Tape over the name: [left, top, width, height, tilt], sizes in % of the logo. */
  tape: number[][];
  level: 1 | 2 | 3;
  group: string;
  views?: number;
  founded?: number;
  india?: boolean;
  dark?: boolean;
}
export interface Content { people: Person[]; logos: Logo[]; viewsPeriod: string; logoPeriod: string }

export type Kind = 'brand' | 'franchise' | 'subs' | 'popular' | 'who' | 'count' | 'older' | 'desi';
export interface Option { label: string; img?: string; dark?: boolean; photo?: boolean; value?: number }
export interface Question {
  key: string; kind: Kind; prompt: string; hint?: string;
  /** The one picture being asked about, when there is one. */
  person?: Person; logo?: Logo;
  options: Option[]; answer: number; seconds: number;
  /** Everything shown, so one game doesn't show a face or logo twice. */
  subjects: string[];
  unit?: 'subs' | 'views' | 'year';
  fact?: string;
}

/** Question key or subject id -> number of the game it was last shown in. */
export type History = Record<string, number>;
type Rand = () => number;

export const ROUNDS = 15;
export const MAX_SPEED_BONUS = 50;
export const STREAK_BONUS = 25;

export function pointsFor(correct: boolean, timeLeft: number, streak: number): number {
  if (!correct) return 0;
  return 100 + Math.round(MAX_SPEED_BONUS * Math.min(1, Math.max(0, timeLeft))) + (streak >= 3 ? STREAK_BONUS : 0);
}

export function shuffle<T>(items: readonly T[], rand: Rand): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 1 = a huge gap, 3 = close. Null = too close to be a fair question. */
export function gapLevel(a: number, b: number): 1 | 2 | 3 | null {
  const ratio = Math.max(a, b) / Math.min(a, b);
  if (ratio < 1.2) return null;
  return ratio >= 4 ? 1 : ratio >= 1.9 ? 2 : 3;
}

interface Candidate { key: string; level: number; subjects: string[]; make: (rand: Rand, used: Set<string>) => Question }

const pairs = <T,>(a: T[]): [T, T][] => a.flatMap((x, i) => a.slice(i + 1).map((y): [T, T] => [x, y]));

function duel(
  kind: Kind, a: Person | Logo, b: Person | Logo, value: (x: Person | Logo) => number, level: number,
  text: Pick<Question, 'prompt' | 'hint' | 'unit' | 'fact'>, lower = false,
): Candidate {
  const [x, y] = [a, b].sort((p, q) => (p.id < q.id ? -1 : 1));
  const subjects = [x.id, y.id];
  return {
    key: `${kind}:${x.id}|${y.id}`, level, subjects,
    make: (rand) => {
      const two = shuffle([x, y], rand);
      const first = value(two[0]) > value(two[1]);
      return {
        ...text, kind, key: `${kind}:${x.id}|${y.id}`, subjects, seconds: 10,
        options: two.map((o) => ({ label: o.name, img: o.img, dark: 'dark' in o && o.dark, photo: !('tape' in o), value: value(o) })),
        answer: first !== lower ? 0 : 1,
      };
    },
  };
}

/** Never offered against each other: picking the parent would be half right. */
const FAMILIES = [
  ['dc-comics', 'superman', 'batman'],
  ['marvel-studios', 'avengers-endgame', 'x-men'],
  ['tata-group', 'tata-motors'],
];
const related = (a: string, b: string) => FAMILIES.some((f) => f.includes(a) && f.includes(b));

function named(kind: Kind, right: Person | Logo, all: (Person | Logo)[], level: number, prompt: string, rand: Rand): Question {
  const others = all.filter((o) => o.id !== right.id && !related(o.id, right.id));
  const near = shuffle(others.filter((o) => o.group === right.group), rand);
  const far = shuffle(others.filter((o) => o.group !== right.group), rand);
  const opts = shuffle([right, ...[...near, ...far].slice(0, 3)], rand);
  return {
    kind, key: `${kind}:${right.id}`, prompt, seconds: level === 3 ? 10 : 12, subjects: [right.id],
    ...('tape' in right ? { logo: right } : { person: right }),
    options: opts.map((o) => ({ label: o.name })),
    answer: opts.indexOf(right),
  };
}

const listed = new WeakMap<Content, Record<Kind, Candidate[]>>();

export function candidates(c: Content): Record<Kind, Candidate[]> {
  if (!listed.has(c)) listed.set(c, listAll(c));
  return listed.get(c)!;
}

function listAll(c: Content): Record<Kind, Candidate[]> {
  const brands = c.logos.filter((l) => l.kind === 'brand');
  const franchises = c.logos.filter((l) => l.kind === 'franchise');
  const tubers = c.people.filter((p) => p.subs);
  const taped = (list: Logo[], kind: Kind, prompt: string) =>
    list.filter((l) => l.tape.length).map((l): Candidate => ({
      key: `${kind}:${l.id}`, level: l.level, subjects: [l.id],
      make: (rand) => named(kind, l, list, l.level, prompt, rand),
    }));
  const views = (x: Person | Logo) => x.views!;

  const popular = [
    ...pairs(c.people.filter((p) => p.views)).filter(([a, b]) => a.group === b.group),
    ...pairs(brands.filter((l) => l.views)).filter(([a, b]) => a.group === b.group),
    ...pairs(franchises.filter((l) => l.views)),
  ];

  return {
    brand: taped(brands, 'brand', 'Tape ke peeche kaunsa brand?'),
    franchise: taped(franchises, 'franchise', 'Kaunsi franchise hai ye?'),
    who: c.people.map((p) => ({
      key: `who:${p.id}`, level: 2, subjects: [p.id],
      make: (rand) => named('who', p, c.people, 2, 'Pehchaan kaun?', rand),
    })),
    subs: pairs(tubers).flatMap(([a, b]) => {
      const level = gapLevel(a.subs!, b.subs!);
      return level ? [duel('subs', a, b, (x) => (x as Person).subs!, level, {
        prompt: 'Kiske subscribers zyada?', hint: 'YouTube, main channel', unit: 'subs',
      })] : [];
    }),
    popular: popular.flatMap(([a, b]) => {
      const level = gapLevel(a.views!, b.views!);
      return level ? [duel('popular', a, b, views, level, {
        prompt: 'Zyada popular kaun?', hint: `Wikipedia views, ${'tape' in a ? c.logoPeriod : c.viewsPeriod}`, unit: 'views',
      })] : [];
    }),
    older: pairs(brands.filter((l) => l.founded)).flatMap(([a, b]) => {
      const gap = Math.abs(a.founded! - b.founded!);
      return gap >= 6 ? [duel('older', a, b, (x) => (x as Logo).founded!, gap > 45 ? 1 : gap > 18 ? 2 : 3, {
        prompt: 'Zyada purana kaun?', hint: 'Kaunsa brand pehle shuru hua', unit: 'year',
      }, true)] : [];
    }),
    count: tubers.map((p) => ({
      key: `count:${p.id}`, level: 3, subjects: [p.id],
      make: (rand) => {
        const steps = shuffle([[0.3, 0.55, 1], [0.5, 1, 1.9], [1, 1.8, 3.2]], rand)[0];
        const tidy = (n: number) => (n >= 100 ? Math.round(n / 5) * 5 : n >= 10 ? Math.round(n) : Math.round(n * 2) / 2);
        return {
          kind: 'count', key: `count:${p.id}`, person: p, subjects: [p.id], seconds: 10,
          prompt: `${p.name} ke kitne subscribers?`, hint: 'YouTube, main channel, lagbhag',
          options: steps.map((s) => ({ label: `${s === 1 ? tidy(p.subs!) : tidy(p.subs! * s)}M` })),
          answer: steps.indexOf(1), fact: `${p.subs}M, ${p.subsOn}`,
        };
      },
    })),
    desi: brands.filter((l) => l.india === true).map((l) => ({
      key: `desi:${l.id}`, level: 2, subjects: [l.id],
      make: (rand, used) => {
        const others = shuffle(brands.filter((b) => b.india === false && !used.has(b.id)), rand).slice(0, 3);
        const opts = shuffle([l, ...others], rand);
        return {
          kind: 'desi', key: `desi:${l.id}`, subjects: opts.map((o) => o.id), seconds: 10,
          prompt: 'Asli desi brand kaunsa?', hint: 'Jo India mein shuru hua',
          options: opts.map((o) => ({ label: o.name, img: o.img, dark: o.dark })),
          answer: opts.indexOf(l),
        };
      },
    })),
  };
}

const PLAN: Kind[] = [
  'brand', 'brand', 'franchise', 'franchise', 'subs', 'subs', 'subs', 'popular', 'popular', 'popular',
  'who', 'who', 'older', 'desi', 'count',
];

/** Fifteen kinds in an order that never puts the same kind back to back. */
export function orderKinds(rand: Rand): Kind[] {
  for (;;) {
    const o = shuffle(PLAN, rand);
    if (o.every((k, i) => k !== o[i - 1]) && !['count', 'older'].includes(o[0])) return o;
  }
}

/** The best unasked question for round i that shows nothing already in this game. */
function choose(
  all: Record<Kind, Candidate[]>, kinds: Kind[], i: number, game: Question[], history: History, rand: Rand,
): Question {
  const used = new Set(game.flatMap((q) => q.subjects));
  const usedKeys = new Set(game.map((q) => q.key));
  const now = Math.max(0, ...Object.values(history)) + 1;
  const recency = (s: string) => Math.max(-8, (history[`@${s}`] ?? -99) - now);
  const want = i < 5 ? 1 : i < 10 ? 2 : 3;
  const everyKind = Object.keys(all) as Kind[];
  const open = (k: Kind) => all[k].filter((q) => !usedKeys.has(q.key) && q.subjects.every((s) => !used.has(s)));
  const fresh = (k: Kind) => open(k).filter((q) => !(q.key in history));

  let from = kinds.flatMap(fresh);
  if (!from.length) {
    // This format is used up. Hand the slot to whichever has the most left.
    from = everyKind.map(fresh).reduce((a, b) => (b.length > a.length ? b : a));
  }
  if (!from.length) {
    // Truly everything has been asked: take the one asked longest ago.
    let rest = kinds.flatMap(open);
    if (!rest.length) rest = everyKind.flatMap(open);
    if (!rest.length) rest = everyKind.flatMap((k) => all[k]).filter((q) => !usedKeys.has(q.key));
    const asked = (q: Candidate) => history[q.key] ?? 0;
    const oldest = Math.min(...rest.map(asked));
    from = rest.filter((q) => asked(q) === oldest);
  }

  // Prefer the right difficulty, then faces and logos not seen for longest.
  const cost = (q: Candidate) =>
    Math.abs(q.level - want) * 4 + Math.max(...q.subjects.map(recency)) + rand() * 3;
  const { q } = from.map((c) => ({ q: c, cost: cost(c) })).reduce((a, b) => (b.cost < a.cost ? b : a));
  const question = q.make(rand, used);
  if (i >= 11) question.seconds = Math.min(question.seconds, 8);
  return question;
}

export function buildGame(c: Content, history: History, rand: Rand = Math.random): Question[] {
  const game: Question[] = [];
  orderKinds(rand).forEach((kind, i) => game.push(choose(candidates(c), [kind], i, game, history, rand)));
  return game;
}

// --- lifelines -------------------------------------------------------------

export const EXTRA_SECONDS = 10;

/** 50-50: the wrong options to take away. Two always stay, so it can't help a two-way question. */
export function fiftyFifty(q: Question, rand: Rand = Math.random): number[] {
  const wrong = q.options.map((_, i) => i).filter((i) => i !== q.answer);
  return shuffle(wrong, rand).slice(0, q.options.length - 2);
}

/** Badlo: a new question for this round, of a kind that isn't next door. */
export function swapQuestion(c: Content, game: Question[], round: number, history: History, rand: Rand = Math.random): Question {
  const near = [game[round - 1]?.kind, game[round].kind, game[round + 1]?.kind];
  const kinds = [...new Set(PLAN)].filter((k) => !near.includes(k));
  return choose(candidates(c), kinds, round, game, history, rand);
}
