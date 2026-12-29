// hints.ts — what the MRP game's lifelines say. Worked out from the product
// itself, so everyone gets the same hint and a refresh can't fetch a new one.

import type { Product } from './products';

/** A steady number from 0 to 1 for a product. */
function pin(id: string, salt: string): number {
  let h = 2166136261;
  for (const c of salt + id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** 50-50: the MRP and one wrong figure that looks just as printed. */
export function twoPrices(p: Pick<Product, 'id' | 'mrp'>): [number, number] {
  const up = pin(p.id, 'side') < 0.5;
  const aim = p.mrp * (up ? 1.5 : 0.65);
  // ₹101 against ₹150 would give itself away, so keep the same kind of ending.
  let other = p.mrp % 5 ? Math.floor(aim / 10) * 10 + (p.mrp % 10) : Math.round(aim / 5) * 5;
  if (other < 1 || other === p.mrp) other = p.mrp * 2;
  return p.mrp < other ? [p.mrp, other] : [other, p.mrp];
}

/** Range: always holds the MRP, which sits anywhere inside it. */
export function priceRange(p: Pick<Product, 'id' | 'mrp'>): [number, number] {
  const step = p.mrp < 50 ? 5 : p.mrp < 200 ? 10 : 50;
  const width = Math.max(step * 2, p.mrp * 0.5);
  const low = Math.max(0, Math.floor((p.mrp - width * pin(p.id, 'range')) / step) * step);
  const high = Math.ceil(Math.max(low + width, p.mrp) / step) * step;
  return [Math.max(1, low), high];
}
