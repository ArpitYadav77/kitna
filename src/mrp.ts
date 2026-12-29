// mrp.ts — the daily game: fifteen products, three lifelines, guess the MRP.

import { CONTACT_EMAIL, SITE_URL } from './config';
import { CATALOGUE, type Pack } from './catalogue';
import { dayNumber } from './daily';
import { dots } from './dots';
import { contentHealthCheck, type Product } from './products';
import { priceRange, twoPrices } from './hints';
import { land, roll, tick } from './reveal';
import { PER_DAY, setForDay, type DaySet } from './schedule';
import scheduleJson from './schedule.json';
import { feedbackLine, scoreGame, scoreRound, shareGrid } from './scoring';
import { loadGames, read, saveRound, streakOn, write } from './store';

const app = document.querySelector<HTMLDivElement>('#app')!;
const live = document.querySelector<HTMLParagraphElement>('#live')!;
const ROUNDS = PER_DAY;
const FULL = ROUNDS * 100;
let active = false;
let leave = () => {};
const MAX_DIGITS = 5;

// --- which puzzle ----------------------------------------------------------

interface Puzzle { day: number; products: Product[]; preview: boolean; key: string }

/** In `npm run dev` only, ?day=12 opens day 12. */
function today(): number {
  const forced = import.meta.env.DEV ? new URLSearchParams(location.search).get('day') : null;
  return forced ? Number(forced) : dayNumber();
}

const schedule = scheduleJson as DaySet[];

/** The set for a day, going round again if the schedule has run out. */
function setFor(day: number): Product[] {
  const n = schedule.length;
  return setForDay(schedule, CATALOGUE, ((((day - 1) % n) + n) % n) + 1)!;
}

function currentPuzzle(): Puzzle {
  const day = today();
  if (day >= 1) return { day, products: setFor(day), preview: false, key: 'kitna.games' };
  // Before day 1: the same real packs, playable any time, kept apart from real results.
  const at = day + Number(read('kitna.preview.skip') ?? 0);
  return { day: at, products: setFor(at), preview: true, key: 'kitna.preview.games15' };
}

let puzzle = currentPuzzle();
let screen: 'start' | 'guess' | 'reveal' | 'result' = 'start';
let entry = '';

const saved = () => loadGames(puzzle.key)[puzzle.day] ?? [];
const streak = () => streakOn(loadGames(puzzle.key), puzzle.day, ROUNDS);

// --- lifelines -------------------------------------------------------------

type Life = 'fifty' | 'range' | 'compare';
/** The round each was used in, and for compare the guess that was checked. */
interface Used { fifty?: number; range?: number; compare?: [number, number] }
const LIFE: Record<Life, [string, string]> = {
  fifty: ['50-50', 'do mein se ek'],
  range: ['Range', 'kitne ke beech'],
  compare: ['Kam/zyada?', 'guess check karo'],
};

function allUsed(): Record<string, Used> {
  try { return (JSON.parse(read(`${puzzle.key}.lives`) ?? '{}') as Record<string, Used>) ?? {}; } catch { return {}; }
}
const used = (): Used => allUsed()[puzzle.day] ?? {};

/** Everything the lifelines have said about the product on screen. */
function hints(): string[] {
  const i = saved().length;
  const p = puzzle.products[i];
  const u = used();
  const out: string[] = [];
  if (u.fifty === i) out.push(twoPrices(p).map(rupees).join(' ya '));
  if (u.range === i) out.push(priceRange(p).map(rupees).join(' se ') + ' ke beech');
  if (u.compare?.[0] === i) {
    const g = u.compare[1];
    out.push(g === p.mrp ? `${rupees(g)} ekdum sahi hai` : `${rupees(g)} se ${p.mrp > g ? 'zyada' : 'kam'}`);
  }
  return out;
}

function lifelines(): string {
  const u = used();
  const said = hints();
  return `<div class="lives" role="group" aria-label="Lifelines">${(Object.keys(LIFE) as Life[]).map((k) => {
    const gone = u[k] !== undefined;
    return `<button class="life ${gone ? 'gone' : ''}" data-life="${k}" ${gone || (k === 'compare' && !entry) ? 'disabled' : ''}><b>${LIFE[k][0]}</b><small>${
      gone ? 'use ho gaya' : LIFE[k][1]}</small></button>`;
  }).join('')}</div>${said.length ? `<p class="hint">${said.join(' · ')}</p>` : ''}`;
}

function useLife(k: Life): void {
  if (screen !== 'guess' || used()[k] !== undefined || (k === 'compare' && !entry)) return;
  const i = saved().length;
  // Another tab may have moved on; the hint belongs to the product on screen.
  if (app.querySelector<HTMLImageElement>('.product')?.alt !== puzzle.products[i]?.name) return resume();
  const mine: Used = { ...used(), [k]: k === 'compare' ? [i, Number(entry)] : i };
  write(`${puzzle.key}.lives`, JSON.stringify({ ...allUsed(), [puzzle.day]: mine }));
  if (!muted()) tick();
  $('.helps').innerHTML = lifelines();
  live.textContent = hints().join('. ');
}

// --- small helpers ---------------------------------------------------------

const $ = <T extends Element = HTMLElement>(sel: string) => app.querySelector<T>(sel)!;
const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');
const muted = () => read('kitna.muted') === '1';

const LOGO = `<span class="logo"><span>Kitna?</span></span>`;
const photo = (p: Product, cls: string) => `<img class="${cls}" src="${esc(p.image)}" alt="${esc(p.name)}" draggable="false">`;

function header(): string {
  const done = saved();
  const pips = puzzle.products
    .map((_, i) => {
      const r = done[i];
      const now = screen === 'guess' && i === done.length;
      return `<i class="pip ${r ? scoreRound(r.guess, r.mrp).band : now ? 'now' : ''}"></i>`;
    })
    .join('');
  return `<header><button class="home" data-do="home" aria-label="Home">${LOGO}</button><div class="pips" role="img" aria-label="${done.length} of ${ROUNDS} done">${pips}</div>
    <b class="count">${Math.min(done.length + (screen === 'reveal' ? 0 : 1), ROUNDS)}/${ROUNDS}</b>
    <button class="sound" data-do="sound" aria-label="Sound" aria-pressed="${!muted()}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${
        muted() ? 'M17 9l5 6m0-6l-5 6' : 'M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12'
      }" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
    </button></header>`;
}

const previewTag = () =>
  puzzle.preview ? `<p class="demo">Preview: daily game starts 15 January</p>` : '';

// --- screens ---------------------------------------------------------------

function render(): void {
  app.className = screen;
  if (screen === 'start') renderStart();
  else if (screen === 'result') renderResult();
  else renderGuess();
}

function renderStart(): void {
  const n = streak();
  const begun = saved().length > 0;
  app.innerHTML = `
    ${previewTag()}
    <main class="intro">
      <h1>${LOGO}<span class="sr">Kitna? Guess the MRP</span></h1>
      <div class="shelf" aria-hidden="true">${puzzle.products.slice(0, 3).map((p) => `<img src="${esc(p.image)}" alt="">`).join('')}</div>
      <p class="lead">Guess the MRP printed on the pack.</p>
      <p>${ROUNDS} products, 3 lifeline, ek hi attempt.<br>Poore India ke liye same set.</p>
      ${n > 0 ? `<p class="streak">🔥 ${n} din ka streak</p>` : ''}
    </main>
    <button class="go" data-do="start">${begun ? 'Continue karo' : 'Shuru karo'}</button>
    <button class="back" data-do="home">Wapas</button>`;
}

function renderGuess(): void {
  const p = puzzle.products[saved().length];
  entry = '';
  app.innerHTML = `
    ${previewTag()}${header()}
    <main class="stage">${photo(p, 'product')}<h2>${esc(p.name)}</h2></main>
    <section class="label"><div class="cap"><span id="cap">Your guess</span><small>incl. of all taxes</small></div>
      <div id="num" role="img"></div></section>
    <section class="helps">${lifelines()}</section>
    <section class="deck">
      <div class="keys">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-key="${n}">${n}</button>`).join('')}
        <button data-key="back" aria-label="Delete last digit">⌫</button>
        <button data-key="0">0</button>
        <button class="lock" data-do="submit" disabled>Lock karo</button>
      </div>
    </section>`;
  showNumber(null);
}

function showNumber(n: number | null): void {
  const el = $('#num');
  el.innerHTML = dots('₹' + (n === null ? '__' : n));
  el.setAttribute('aria-label', n === null ? 'No guess yet' : rupees(n));
}

function press(key: string): void {
  if (screen !== 'guess') return;
  if (key === 'back') entry = entry.slice(0, -1);
  else if (entry.length < MAX_DIGITS && !(entry === '' && key === '0')) entry += key;
  showNumber(entry ? Number(entry) : null);
  $<HTMLButtonElement>('.lock').disabled = !entry;
  const check = $<HTMLButtonElement>('[data-life=compare]');
  check.disabled = !entry || check.classList.contains('gone');
}

async function submit(): Promise<void> {
  if (screen !== 'guess' || !entry) return;
  const index = puzzle.products.findIndex((p) => app.querySelector<HTMLImageElement>('.product')?.alt === p.name);
  // Another tab may have played this round already. The first guess stands.
  if (saved().length !== index) return resume();

  const p = puzzle.products[index];
  const guess = Number(entry);
  const r = scoreRound(guess, p.mrp);
  // Saved before the reveal, so refreshing can't buy a second try.
  saveRound(puzzle.key, puzzle.day, { id: p.id, guess, mrp: p.mrp });
  screen = 'reveal';
  app.className = 'reveal rolling';

  $('.helps').remove();
  const deck = $('.deck');
  deck.innerHTML = `<div class="verdict"><p class="yours">You said ${rupees(guess)}</p></div>`;
  $('#cap').textContent = 'MRP';

  await roll(guess, p.mrp, (v) => {
    showNumber(v);
    if (!muted()) tick();
  });

  app.className = `reveal landed ${r.band}`;
  if (!muted()) land(r.band);
  navigator.vibrate?.(r.band === 'bullseye' ? [30, 40, 30, 40, 80] : 35);
  $(`.pip:nth-child(${index + 1})`).className = `pip ${r.band}`;
  deck.innerHTML = `
    <div class="verdict">
      <p class="line">${esc(feedbackLine(r))}</p>
      <p class="points">+${r.score}</p>
      <p class="yours">You said ${rupees(guess)}</p>
      ${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}
      <button class="next" data-do="next">${index + 1 < ROUNDS ? 'Agla' : 'Result dekho'}</button>
    </div>`;
  if (r.band === 'bullseye') burst();
  live.textContent = `MRP ${rupees(p.mrp)}. ${feedbackLine(r)}. ${r.score} points.`;
  $<HTMLButtonElement>('.next').focus({ preventScroll: true });
}

function burst(): void {
  const box = document.createElement('div');
  box.className = 'burst';
  box.innerHTML = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const d = 110 + (i % 4) * 34;
    return `<i style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d)}px"></i>`;
  }).join('');
  $('.label').append(box);
  setTimeout(() => box.remove(), 900);
}

function verdict(total: number): string {
  if (total === FULL) return 'Dukaan khol lo. Seriously.';
  if (total >= FULL * 0.8) return 'Asli kirana expert!';
  if (total >= FULL * 0.57) return 'Sahi pakde hain.';
  if (total >= FULL * 0.3) return 'Thoda bazaar jaaya karo.';
  return 'Ghar ka saaman kaun laata hai?';
}

function result() {
  const rounds = saved();
  return { rounds, game: scoreGame(rounds.map((r) => r.guess), rounds.map((r) => r.mrp)) };
}

function shareText(): string {
  const { game } = result();
  const text = shareGrid(puzzle.day, game.rounds, game.total, streak());
  // shareGrid() ends with a fixed address; send friends to the real one.
  const lines = text.split('\n').slice(0, -1);
  // It also assumes three rounds: fix the maximum, and break the row into fives.
  lines[1] = lines[1].replace('/300', `/${FULL}`).replace(/(?:\p{Extended_Pictographic}){5}/gu, '$&\n').replace(/\n\s+/g, '\n');
  if (puzzle.preview) lines[0] = 'Kitna? MRP';
  return [...lines, SITE_URL || location.host + location.pathname.replace(/\/$/, '')].join('\n');
}

function renderResult(): void {
  const { rounds, game } = result();
  const n = streak();
  const month = (iso?: string, from = 'pack') =>
    iso ? ` <small>on ${from}, ${new Date(iso).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</small>` : '';
  const rows = rounds
    .map((r, i) => {
      const p = [...puzzle.products, ...CATALOGUE].find((x) => x.id === r.id);
      const s = game.rounds[i];
      return `<li class="${s.band}">${p ? photo(p, 'thumb') : '<span class="thumb"></span>'}
        <div><b>${esc(p?.name ?? 'Product')}</b><span>MRP ${rupees(r.mrp)}${month(p?.verifiedOn, (p as Pack | undefined)?.from)}</span><span>You said ${rupees(r.guess)}</span></div>
        <strong>${s.score}</strong></li>`;
    })
    .join('');
  const canShare = 'share' in navigator && matchMedia('(pointer: coarse)').matches;
  app.innerHTML = `
    ${previewTag()}${header()}
    <main class="final">
      <div class="total" role="img" aria-label="${game.total} out of ${FULL}">${dots(String(game.total))}<span>/${FULL}</span></div>
      <h2>${verdict(game.total)}</h2>
      <ul>${rows}</ul>
      <div class="facts"><p><b>${n > 0 ? '🔥 ' : ''}${n} din</b>streak</p><p><b id="clock"></b>${puzzle.preview ? 'to the next day' : 'agle set tak'}</p></div>
    </main>
    <div class="actions">
      <button class="go" data-do="share">${canShare ? 'Share karo' : 'Copy your grid'}</button>
      ${canShare ? '<button class="plain" data-do="copy">Copy</button>' : ''}
      ${puzzle.preview ? '<button class="plain wide" data-do="again">Agla set khelo</button>' : ''}
    </div>
    <p id="said" role="status"></p>
    <footer>MRP from a real pack or bill in the month shown. Newer packs can differ. Not affiliated with any brand.${
      CONTACT_EMAIL ? ` <a href="mailto:${esc(CONTACT_EMAIL)}">${esc(CONTACT_EMAIL)}</a>` : ''
    }</footer>`;
  updateClock();
}

// --- sharing ---------------------------------------------------------------

async function copy(): Promise<void> {
  const text = shareText();
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    // The clipboard API needs https; this covers testing over Wi-Fi.
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(box);
    box.select();
    ok = document.execCommand('copy');
    box.remove();
  }
  $('#said').textContent = ok ? 'Copied. Paste it in WhatsApp.' : 'Could not copy. Take a screenshot instead.';
}

async function share(): Promise<void> {
  if (!('share' in navigator) || !matchMedia('(pointer: coarse)').matches) return copy();
  try {
    await navigator.share({ text: shareText() });
  } catch (e) {
    if ((e as Error).name !== 'AbortError') await copy();
  }
}

// --- the day turning over --------------------------------------------------

function updateClock(): void {
  const el = app.querySelector('#clock');
  if (!el) return;
  const DAY = 86_400_000;
  const left = Math.floor((DAY - ((Date.now() + 5.5 * 3_600_000) % DAY)) / 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  el.textContent = `${two(Math.floor(left / 3600))}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}`;
}

function resume(): void {
  screen = saved().length >= ROUNDS ? 'result' : 'start';
  render();
}

function checkDay(): void {
  updateClock();
  if (!active) return;
  // A game in progress at midnight is allowed to finish.
  if (screen !== 'start' && screen !== 'result') return;
  const now = currentPuzzle();
  if (now.day === puzzle.day && now.preview === puzzle.preview) return;
  puzzle = now;
  resume();
}
setInterval(checkDay, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDay(); });

// --- input -----------------------------------------------------------------

const actions: Record<string, () => void> = {
  home: () => {
    if (screen === 'reveal' && app.classList.contains('rolling')) return;
    active = false;
    leave();
  },
  start: () => {
    checkDay();
    if (saved().length >= ROUNDS) return resume();
    screen = 'guess';
    render();
  },
  submit: () => void submit(),
  next: () => {
    screen = saved().length >= ROUNDS ? 'result' : 'guess';
    render();
    scrollTo(0, 0);
  },
  share: () => void share(),
  copy: () => void copy(),
  again: () => {
    write('kitna.preview.skip', String(Number(read('kitna.preview.skip') ?? 0) + 1));
    puzzle = currentPuzzle();
    screen = 'guess';
    render();
  },
  sound: () => {
    write('kitna.muted', muted() ? '0' : '1');
    $('.sound').outerHTML = new DOMParser().parseFromString(header(), 'text/html').querySelector('.sound')!.outerHTML;
  },
};

app.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!b || !active) return;
  if (b.dataset.key) press(b.dataset.key);
  else if (b.dataset.life) useLife(b.dataset.life as Life);
  else if (b.dataset.do) actions[b.dataset.do]();
});
// Tapping a key shouldn't take focus, or Enter would press that key again.
app.addEventListener('pointerdown', (e) => {
  if ((e.target as Element).closest('.keys')) e.preventDefault();
});
app.addEventListener('mousedown', (e) => {
  if ((e.target as Element).closest('.keys')) e.preventDefault();
});
document.addEventListener('keydown', (e) => {
  if (!active || screen !== 'guess' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[0-9]$/.test(e.key)) press(e.key);
  else if (e.key === 'Backspace') press('back');
  else if (e.key === 'Enter' && !(e.target as Element).closest('button')) {
    e.preventDefault();
    void submit();
  }
});

if (import.meta.env.DEV) console.info(contentHealthCheck(CATALOGUE));
// Fetch every photo up front so later rounds don't pop in.
export function openMrp(onLeave: () => void): void {
  leave = onLeave;
  active = true;
  puzzle = currentPuzzle();
  puzzle.products.forEach((p) => { new Image().src = p.image; });
  resume();
}

