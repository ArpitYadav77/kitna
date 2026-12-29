// ---------------------------------------------------------------------------
// schedule.ts — which fifteen products appear on which day.
//
// productsForDay() in daily.ts derives its shuffle from the catalogue's size,
// so verifying one more product reorders every day, including today's. Here the
// picks are written down in schedule.json instead: entry 0 is day 1. Topping up
// never touches a day up to tomorrow; later days are dealt again so that new
// products show up at once.
//
// Run `npm run schedule` after verifying products.
// ---------------------------------------------------------------------------

import type { Product } from './products';

export type DaySet = string[];
export const PER_DAY = 15;

/** The day's products, or null if the live game can't run that day. */
export function setForDay(schedule: DaySet[], catalogue: Product[], day: number): Product[] | null {
  const live = catalogue.filter((p) => p.verified);
  if (day < 1 || schedule.length === 0 || live.length < PER_DAY) return null;

  const ids = schedule[(day - 1) % schedule.length];
  const picks = ids.map((id) => live.find((p) => p.id === id));

  // A product pulled after it was scheduled gets a stand-in, the same one for
  // every player.
  const used = new Set(ids);
  let cursor = (day * 7) % live.length;
  return picks.map((p) => {
    if (p) return p;
    while (used.has(live[cursor].id)) cursor = (cursor + 1) % live.length;
    used.add(live[cursor].id);
    return live[cursor];
  });
}

/**
 * Writes the schedule up to `ahead` days from today. Each day takes the products
 * unseen for longest, new ones first, five of each difficulty, easy to hard.
 */
export function extendSchedule(
  existing: DaySet[],
  catalogue: Product[],
  today: number,
  rand: () => number = Math.random,
  ahead = 90,
): DaySet[] {
  const live = catalogue.filter((p) => p.verified);
  if (live.length < PER_DAY) return existing;

  // Past days, today and tomorrow stay as they are. If the content already ran
  // out the game has been looping, so those repeats are written down.
  const fixed = today < 1 || !existing.length ? 0 : today + 1;
  const out = Array.from({ length: fixed }, (_, i) => [...existing[i % existing.length]]);

  const last = new Map<string, number>();
  out.forEach((set, day) => set.forEach((id) => last.set(id, day)));

  while (out.length < Math.max(0, today) + ahead) {
    const queue = live
      .map((p) => ({ p, seen: last.get(p.id) ?? -1, r: rand() }))
      .sort((a, b) => a.seen - b.seen || a.r - b.r)
      .map((x) => x.p);
    const set = [1, 2, 3].flatMap((d) => queue.filter((p) => p.difficulty === d).slice(0, PER_DAY / 3));
    set.push(...queue.filter((p) => !set.includes(p)).slice(0, PER_DAY - set.length));
    set.sort((a, b) => a.difficulty - b.difficulty);
    set.forEach((p) => last.set(p.id, out.length));
    out.push(set.map((p) => p.id));
  }
  return out;
}
