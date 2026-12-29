import { describe, expect, it } from 'vitest';
import contentJson from '../src/content.json';
import { buildGame, candidates, fiftyFifty, orderKinds, pointsFor, ROUNDS, swapQuestion, type Content, type History } from '../src/quiz';

const content = contentJson as unknown as Content;
const seeded = (a: number) => () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Plays n games on one device, remembering questions as main.ts does. */
function play(n: number, rand: () => number) {
  const h: History = {};
  return Array.from({ length: n }, (_, g) => {
    const game = buildGame(content, h, rand);
    game.forEach((q) => { h[q.key] = g + 1; q.subjects.forEach((s) => { h[`@${s}`] = g + 1; }); });
    return game;
  });
}

describe('quiz', () => {
  it('100 games in a row never repeat a question', () => {
    const keys = play(100, seeded(7)).flat().map((q) => q.key);
    expect(keys).toHaveLength(100 * ROUNDS);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('one game never shows the same subject twice, and every question is well formed', () => {
    for (const game of play(40, seeded(3))) {
      const subjects = game.flatMap((q) => q.subjects);
      expect(new Set(subjects).size).toBe(subjects.length);
      for (const q of game) {
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(new Set(q.options.map((o) => o.label)).size).toBe(q.options.length);
      }
    }
  });
  it("never offers a logo's parent brand as a wrong answer", () => {
    for (const q of play(40, seeded(9)).flat()) {
      if (q.kind === 'franchise' && ['superman', 'batman'].includes(q.logo!.id)) expect(q.options.map((o) => o.label)).not.toContain('DC');
    }
  });
  it('comparisons mark the right side', () => {
    for (const q of play(40, seeded(5)).flat()) {
      if (!q.unit) continue;
      const v = q.options.map((o) => o.value!);
      expect(v[q.answer]).toBe(q.unit === 'year' ? Math.min(...v) : Math.max(...v));
    }
  });
  it('mixes at least five formats, never the same twice in a row', () => {
    const r = seeded(1);
    for (let i = 0; i < 200; i++) {
      const o = orderKinds(r);
      expect(new Set(o).size).toBeGreaterThanOrEqual(5);
      expect(o.some((k, n) => k === o[n - 1])).toBe(false);
    }
  });
  it('still deals a full game after every question has been asked', () => {
    const h: History = {};
    Object.values(candidates(content)).flat().forEach((c, i) => { h[c.key] = i; });
    expect(buildGame(content, h, seeded(2))).toHaveLength(ROUNDS);
  });
  it('includes the match-ups that were asked for', () => {
    const keys = new Set(candidates(content).subs.map((c) => c.key));
    for (const k of ['subs:carryminati|mrbeast', 'subs:ksi|logan-paul', 'subs:mrbeast|pewdiepie']) expect(keys.has(k)).toBe(true);
  });
  it('scores speed and streaks', () => {
    expect(pointsFor(false, 1, 0)).toBe(0);
    expect(pointsFor(true, 1, 1)).toBe(150);
    expect(pointsFor(true, 0, 3)).toBe(125);
  });
  it('50-50 leaves the right answer and one other, and does nothing to a two-way question', () => {
    const r = seeded(4);
    for (const q of play(20, r).flat()) {
      const gone = fiftyFifty(q, r);
      expect(gone).not.toContain(q.answer);
      expect(q.options.length - new Set(gone).size).toBe(2);
    }
  });
  it('Badlo gives a new question that fits the rest of the game', () => {
    const r = seeded(6);
    const h: History = {};
    for (let g = 1; g <= 60; g++) {
      const game = buildGame(content, h, r);
      const round = g % ROUNDS;
      h[game[round].key] = g;
      const q = swapQuestion(content, game, round, h, r);
      expect(q.key in h).toBe(false);
      expect(game.map((x) => x.key)).not.toContain(q.key);
      expect(q.subjects.some((s) => game.flatMap((x) => x.subjects).includes(s))).toBe(false);
      game[round] = q;
      game.forEach((x) => { h[x.key] = g; x.subjects.forEach((s) => { h[`@${s}`] = g; }); });
    }
  });
});
