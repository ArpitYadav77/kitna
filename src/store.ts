// store.ts — today's attempt and the streak, in localStorage. No accounts.

export interface SavedRound {
  id: string;
  guess: number;
  /** Kept with the guess so a later MRP correction can't rewrite an old result. */
  mrp: number;
}
export type Games = Record<string, SavedRound[]>;

const memory = new Map<string, string>();

/** Private browsing can refuse storage; the game should still play. */
export function read(key: string): string | null {
  try { return localStorage.getItem(key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; }
}
export function write(key: string, value: string): void {
  memory.set(key, value);
  try { localStorage.setItem(key, value); } catch { /* memory copy stands in */ }
}

export function loadGames(key: string): Games {
  try {
    const g: unknown = JSON.parse(read(key) ?? '{}');
    return g && typeof g === 'object' && !Array.isArray(g) ? (g as Games) : {};
  } catch { return {}; }
}

export function saveRound(key: string, day: number, round: SavedRound): void {
  const games = loadGames(key);
  games[day] = [...(games[day] ?? []), round];
  write(key, JSON.stringify(games));
}

/**
 * Finished days in a row, ending today, or yesterday if today isn't played yet.
 * Counted from the record itself, so moving the clock about can't corrupt it.
 */
export function streakOn(games: Games, day: number, rounds: number): number {
  const done = (d: number) => (games[d]?.length ?? 0) >= rounds;
  let d = done(day) ? day : day - 1;
  let n = 0;
  while (done(d)) { n++; d--; }
  return n;
}
