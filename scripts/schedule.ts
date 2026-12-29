// Checks every verified product, then writes schedule.json, leaving days up to tomorrow alone.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOGUE } from '../src/catalogue';
import { dayNumber } from '../src/daily';
import { extendSchedule, PER_DAY, type DaySet } from '../src/schedule';

const at = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const problems: string[] = [];
const seen = new Set<string>();

for (const p of CATALOGUE) {
  if (seen.has(p.id)) problems.push(`${p.id}: id is used twice`);
  seen.add(p.id);
  if (!p.verified) continue;
  if (!Number.isInteger(p.mrp) || p.mrp < 1 || p.mrp > 99999) problems.push(`${p.id}: mrp must be whole rupees, 1 to 99999`);
  if (!p.verifiedOn || Number.isNaN(Date.parse(p.verifiedOn))) problems.push(`${p.id}: set verifiedOn, e.g. '2027-01-10'`);
  if (!existsSync(at(`public${p.image}`))) problems.push(`${p.id}: no photo at public${p.image}`);
}

if (problems.length) {
  console.error('Fix these first. Nothing was changed.\n  ' + problems.join('\n  '));
  process.exit(1);
}

const file = at('src/schedule.json');
const before = JSON.parse(readFileSync(file, 'utf8')) as DaySet[];
const after = extendSchedule(before, CATALOGUE, dayNumber());
writeFileSync(file, '[\n' + after.map((s) => '  ' + JSON.stringify(s)).join(',\n') + (after.length ? '\n' : '') + ']\n');

const verified = CATALOGUE.filter((p) => p.verified).length;
console.log(`${verified} verified products, ${after.length} days written. Each product comes back about every ${(verified / PER_DAY).toFixed(1)} days.`);
