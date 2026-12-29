// ---------------------------------------------------------------------------
// scoring.ts — how close counts, and what the shareable grid looks like.
//
// Scoring is on RELATIVE error, never absolute. Being ₹10 off on a ₹20 packet
// of biscuits is a terrible guess; being ₹10 off on a ₹2,000 pair of shoes is
// an excellent one. Absolute-error scoring would make cheap products
// unplayable and expensive ones trivial.
// ---------------------------------------------------------------------------

/** Within this relative error, we call it a bullseye and award full marks. */
export const BULLSEYE = 0.02;

/**
 * Minimum absolute tolerance, in rupees.
 *
 * Pure relative scoring is brutally unfair on cheap items: guessing ₹6 for a
 * ₹5 packet of Parle-G is a 20% error and scores a 'yellow', even though the
 * player was one rupee away and nobody could reasonably do better. Anything
 * within a rupee is a bullseye regardless of percentage.
 */
export const ABSOLUTE_BULLSEYE = 1;

/** Likewise, within this many rupees always counts as green. */
export const ABSOLUTE_GREEN = 3;

/** Band edges for the emoji grid, as relative error. */
export const GREEN_BAND = 0.10;
export const YELLOW_BAND = 0.25;

export type Band = 'bullseye' | 'green' | 'yellow' | 'miss';

export interface RoundResult {
  guess: number;
  actual: number;
  relativeError: number;
  score: number;        // 0-100
  band: Band;
  direction: 'over' | 'under' | 'exact';
}

export function relativeError(guess: number, actual: number): number {
  if (actual <= 0) return 1;
  return Math.abs(guess - actual) / actual;
}

export function bandFor(e: number, absDiff = Infinity): Band {
  if (e <= BULLSEYE || absDiff <= ABSOLUTE_BULLSEYE) return 'bullseye';
  if (e <= GREEN_BAND || absDiff <= ABSOLUTE_GREEN) return 'green';
  if (e <= YELLOW_BAND) return 'yellow';
  return 'miss';
}

/**
 * 100 at a perfect guess, decaying with the cube of (1 - error).
 *
 * The cube is deliberate. A linear curve made a 40%-off guess feel almost as
 * good as a 10%-off guess, which killed the tension — players stopped caring
 * about precision. The cube keeps the top of the range meaningful: 10% off
 * still scores a respectable 73, but 40% off drops to 22.
 */
export function scoreRound(guess: number, actual: number): RoundResult {
  const safeGuess = Math.max(0, Math.min(guess, actual * 100));
  const e = relativeError(safeGuess, actual);
  const absDiff = Math.abs(safeGuess - actual);
  const band = bandFor(e, absDiff);
  const score = band === 'bullseye'
    ? 100
    : Math.max(
        band === 'green' ? 70 : 0,
        Math.round(100 * Math.pow(1 - Math.min(e, 1), 3)),
      );
  return {
    guess: safeGuess,
    actual,
    relativeError: e,
    score,
    band,
    direction: safeGuess === actual ? 'exact' : safeGuess > actual ? 'over' : 'under',
  };
}

const EMOJI: Record<Band, string> = {
  bullseye: '🎯',
  green: '🟩',
  yellow: '🟨',
  miss: '⬜',
};

/**
 * The share card. This is the growth engine, not a feature — it is what gets
 * posted to a story without the player having to write anything.
 *
 * Deliberately contains NO prices and NO product names. If the grid leaked
 * the answers, nobody could play after seeing a friend's post, and the one
 * thing a daily game cannot survive is being spoilable.
 */
export function shareGrid(
  dayNumber: number,
  rounds: RoundResult[],
  totalScore: number,
  streak: number,
): string {
  const grid = rounds.map((r) => EMOJI[r.band]).join('');
  const streakLine = streak > 1 ? `\n🔥 ${streak} din` : '';
  return `Kitna? #${dayNumber}\n${grid}  ${totalScore}/300${streakLine}\nkitna.game`;
}

export interface GameResult {
  rounds: RoundResult[];
  total: number;
  best: Band;
}

export function scoreGame(
  guesses: number[],
  actuals: number[],
): GameResult {
  const rounds = guesses.map((g, i) => scoreRound(g, actuals[i]));
  return {
    rounds,
    total: rounds.reduce((s, r) => s + r.score, 0),
    best: rounds.reduce<Band>(
      (b, r) => (['bullseye', 'green', 'yellow', 'miss'].indexOf(r.band) <
                 ['bullseye', 'green', 'yellow', 'miss'].indexOf(b) ? r.band : b),
      'miss',
    ),
  };
}

// --- hot/cold feedback shown immediately after each guess -----------------

export function feedbackLine(r: RoundResult): string {
  if (r.band === 'bullseye') return 'EKDUM SAHI!';
  const pct = Math.round(r.relativeError * 100);
  const dir = r.direction === 'over' ? 'zyada' : 'kam';
  if (r.band === 'green') return `Bahut close! ${pct}% ${dir}`;
  if (r.band === 'yellow') return `Thoda door. ${pct}% ${dir}`;
  return `Arre! ${pct}% ${dir}`;
}
