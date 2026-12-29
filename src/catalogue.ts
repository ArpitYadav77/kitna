// catalogue.ts — everything the daily MRP game can show.
//
// packs.json: real packs photographed by shoppers in India. "verified" there means
// the MRP was read off a photo of the pack, or the MRP column of a shop's bill
// ("from": "bill"). The photo is linked as `proof`.
// products.ts: packs you check yourself, in hand.

import packs from './packs.json';
import { PRODUCTS, type Product } from './products';

export type Pack = Product & { from?: 'bill'; proof: string };

export const CATALOGUE: Product[] = [...PRODUCTS, ...(packs as Product[])];
