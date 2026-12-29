import { describe, expect, it } from 'vitest';
import type { Product } from '../src/products';
import packs from '../src/packs.json';
import { CATALOGUE } from '../src/catalogue';
import schedule from '../src/schedule.json';
import { priceRange, twoPrices } from '../src/hints';
import { extendSchedule, PER_DAY, setForDay } from '../src/schedule';
import { streakOn, type Games } from '../src/store';
import { dayNumber } from '../src/daily';
import { rollValue } from '../src/reveal';

const make = (n: number, from = 0): Product[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `p${from + i}`, name: `P${from + i}`, mrp: 10 + i, category: 'other', image: '',
    verified: true, difficulty: ((i % 3) + 1) as 1 | 2 | 3,
  }));

describe('schedule', () => {
  it('uses all 90 once in 6 days, five of each difficulty', () => {
    const cat = make(90);
    const s = extendSchedule([], cat, -16);
    expect(s).toHaveLength(90);
    expect(new Set(s.slice(0, 6).flat()).size).toBe(90);
    for (const d of [1, 40, 90]) expect(setForDay(s, cat, d)!.map((p) => p.difficulty)).toEqual([1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3]);
  });
  it('a top-up leaves days up to tomorrow alone, then brings in the new products', () => {
    const cat = make(45);
    const s = extendSchedule([], cat, 1);
    const more = [...cat, ...make(15, 45)];
    const t = extendSchedule(s, more, 12);
    expect(t.slice(0, 13)).toEqual(s.slice(0, 13));
    expect(new Set(t[13])).toEqual(new Set(more.slice(45).map((p) => p.id)));
  });
  it("a top-up after content ran out keeps today's repeat", () => {
    const cat = make(45);
    const s = extendSchedule([], cat, 0, Math.random, 3);
    expect(setForDay(extendSchedule(s, cat, 8), cat, 8)).toEqual(setForDay(s, cat, 8));
  });
  it('never serves an unverified product, and swaps in a stand-in', () => {
    const cat = make(45);
    const s = extendSchedule([], cat, 1);
    const pulled = cat.map((p) => (p.id === s[0][1] ? { ...p, verified: false } : p));
    const day = setForDay(s, pulled, 1)!;
    expect(day.every((p) => p.verified)).toBe(true);
    expect(new Set(day.map((p) => p.id)).size).toBe(PER_DAY);
  });
  it('has no live puzzle before launch or without products', () => {
    const cat = make(45);
    expect(setForDay(extendSchedule([], cat, -3), cat, 0)).toBeNull();
    expect(setForDay([], cat, 1)).toBeNull();
  });
  it('uneven difficulties still give fifteen distinct products', () => {
    const cat = make(30).map((p) => ({ ...p, difficulty: 2 as const }));
    for (const set of extendSchedule([], cat, 1)) expect(new Set(set).size).toBe(PER_DAY);
  });
});

it('every scheduled day has fifteen real packs with proof, none seen in the week before', () => {
  expect(schedule.length).toBeGreaterThanOrEqual(90);
  schedule.forEach((set, i) => {
    expect(new Set(set).size).toBe(PER_DAY);
    expect(setForDay(schedule, CATALOGUE, i + 1)!.map((p) => p.id)).toEqual(set);
    const week = schedule.slice(Math.max(0, i - 7), i).flat();
    expect(set.filter((id) => week.includes(id))).toEqual([]);
  });
  for (const p of packs) {
    expect(p.proof).toMatch(/^https:/);
    // MRPs from before the 22 September 2025 GST cut are out of date.
    expect(p.verifiedOn > '2025-09-22').toBe(true);
  }
});

it('lifeline hints are always true and never give the MRP away', () => {
  const all = [...packs, ...Array.from({ length: 2000 }, (_, i) => ({ id: `x${i}`, mrp: i + 1 }))];
  let first = 0;
  for (const p of all) {
    const two = twoPrices(p);
    expect(two).toContain(p.mrp);
    expect(two[0]).toBeGreaterThanOrEqual(1);
    expect(two[0]).toBeLessThan(two[1]);
    if (two[0] === p.mrp) first++;
    const [low, high] = priceRange(p);
    expect(low).toBeLessThanOrEqual(p.mrp);
    expect(high).toBeGreaterThanOrEqual(p.mrp);
    expect(high - low).toBeGreaterThanOrEqual(4);
  }
  expect(first / all.length).toBeGreaterThan(0.4);
  expect(first / all.length).toBeLessThan(0.6);
});

describe('streak', () => {
  const r = { id: 'x', guess: 1, mrp: 1 };
  const full = Array.from({ length: PER_DAY }, () => r);
  it('counts back from today or yesterday', () => {
    const g: Games = { 3: full, 4: full, 5: full };
    expect(streakOn(g, 5, PER_DAY)).toBe(3);
    expect(streakOn(g, 6, PER_DAY)).toBe(3);
    expect(streakOn(g, 7, PER_DAY)).toBe(0);
  });
  it('ignores unfinished and future days', () => {
    expect(streakOn({ 4: full, 5: [r] }, 5, PER_DAY)).toBe(1);
    expect(streakOn({ 5: full, 6: full }, 5, PER_DAY)).toBe(1);
  });
});

it('day rolls over at midnight IST', () => {
  expect(dayNumber(new Date('2027-01-14T18:29:59Z'))).toBe(0);
  expect(dayNumber(new Date('2027-01-14T18:30:00Z'))).toBe(1);
});

it('the reveal starts at the guess and stops on the MRP', () => {
  for (const [g, m] of [[5, 6], [900, 20], [20, 900]]) {
    expect(rollValue(g, m, 0)).toBe(g);
    expect(rollValue(g, m, 1)).toBe(m);
  }
  expect(rollValue(45, 45, 1)).toBe(45);
});
