// ---------------------------------------------------------------------------
// daily.ts — everyone in the world gets the same three products each day.
//
// No backend. The whole catalogue ships in the client and the day's picks are
// derived from the date, so two players on opposite sides of the country see
// the same game with no server involved. That is what makes this free to run
// and impossible to break under load.
//
// Yes, a determined player can read the answers out of the bundle. That is
// fine. This is a game people play to post a grid, not a competitive ladder —
// and anyone who cheats is cheating at a thing with no prize.
// ---------------------------------------------------------------------------

import type { Product } from './products';

/** Day 1 of the game. Everything is numbered from here. */
export const EPOCH = new Date('2027-01-15T00:00:00+05:30');

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * India-wide reset at midnight IST, not the player's local midnight.
 *
 * Both sides are shifted into IST before the day boundary is taken, so a
 * player in London and a player in Patiala roll over to the new puzzle at the
 * same instant. Using the device's local midnight would let anyone get
 * tomorrow's puzzle early by changing their clock, and would split the
 * audience across two different puzzles at any given moment — which breaks
 * the one thing a daily game needs, that everyone is playing the same one.
 */
export function dayNumber(now: Date = new Date()): number {
  const istNow = Math.floor((now.getTime() + IST_OFFSET_MS) / 86_400_000);
  const istEpoch = Math.floor((EPOCH.getTime() + IST_OFFSET_MS) / 86_400_000);
  return istNow - istEpoch + 1;
}

/** Deterministic PRNG so the same seed always gives the same order. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], seed: number): T[] {
  const rand = mulberry32(seed);
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const ROUNDS_PER_DAY = 3;

/**
 * Walks a fixed shuffled permutation of the catalogue, three a day. Every
 * product is used once before any repeats, which a naive "pick 3 at random
 * from the date seed" would not guarantee — that approach repeats products
 * within the first fortnight and players notice immediately.
 */
export function productsForDay(
  catalogue: Product[],
  day: number,
  seed = 20270115,
): Product[] {
  const live = catalogue.filter((p) => p.verified);
  if (live.length < ROUNDS_PER_DAY) return live;

  const cycle = Math.floor(((day - 1) * ROUNDS_PER_DAY) / live.length);
  const order = shuffled(live, seed + cycle);
  const start = ((day - 1) * ROUNDS_PER_DAY) % live.length;

  const picks: Product[] = [];
  for (let i = 0; i < ROUNDS_PER_DAY; i++) {
    picks.push(order[(start + i) % live.length]);
  }
  return picks;
}

/** Days of content left before the catalogue starts repeating. */
export function runwayDays(catalogue: Product[]): number {
  return Math.floor(catalogue.filter((p) => p.verified).length / ROUNDS_PER_DAY);
}
