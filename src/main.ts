import '@fontsource-variable/baloo-2';
import './styles.css';
import './quiz.css';
import './winter.css';
import contentJson from './content.json';
import creditsJson from './credits.json';
import packs from './packs.json';
import { CONTACT_EMAIL, SITE_URL } from './config';
import { FAST, finalLine, LATE, RIGHT, STREAK, WRONG } from './lines';
import { openMrp } from './mrp';
import { buildGame, EXTRA_SECONDS, fiftyFifty, pointsFor, ROUNDS, swapQuestion, type Content, type History, type Question } from './quiz';
import { isMuted, sound, toggleMuted } from './sound';
import { read, write } from './store';

const content = contentJson as unknown as Content;
const app = document.querySelector<HTMLDivElement>('#app')!;
const live = document.querySelector<HTMLParagraphElement>('#live')!;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const LOGO = '<span class="logo"><span>Kitna?</span></span>';

// --- saved on this device --------------------------------------------------

function load<T>(key: string, fallback: T): T {
  try { return (JSON.parse(read(key) ?? 'null') as T) ?? fallback; } catch { return fallback; }
}
interface Entry { name: string; score: number; right: number; at: number; /** Questions in that game; 10 in older ones. */ of?: number }
const board = () => load<Entry[]>('kitna.board', []);
const history = () => load<History>('kitna.asked', {});

// --- one game --------------------------------------------------------------

let active = false;
let game: Question[] = [];
let gameNo = 0;
let round = 0;
let score = 0;
let streak = 0;
let bestStreak = 0;
let marks: boolean[] = [];
let picked = false;
let deadline = 0;
let allowed = 0;
type Life = 'fifty' | 'time' | 'swap';
let lives = new Set<Life>();
let ticking = 0;
let lastTick = 0;
let myEntry: Entry | null = null;

/** Never the same line twice running. */
const said = new Map<string[], string>();
function say(lines: string[]): string {
  const options = lines.filter((l) => l !== said.get(lines));
  const line = options[Math.floor(Math.random() * options.length)];
  said.set(lines, line);
  return line;
}

const preload = (q?: Question) => {
  if (!q) return;
  for (const src of [q.person?.img, q.logo?.img, ...q.options.map((o) => o.img)]) if (src) new Image().src = src;
};

function startGame(): void {
  const h = history();
  gameNo = Math.max(0, ...Object.values(h)) + 1;
  game = buildGame(content, h);
  round = score = streak = bestStreak = 0;
  marks = [];
  lives = new Set<Life>(['fifty', 'time', 'swap']);
  myEntry = null;
  preload(game[0]);
  preload(game[1]);
  showRound();
}

/** Remembered the moment it is shown, so quitting halfway still counts. */
function remember(q: Question): void {
  const h = history();
  h[q.key] = gameNo;
  q.subjects.forEach((s) => { h[`@${s}`] = gameNo; });
  write('kitna.asked', JSON.stringify(h));
}

// --- drawing ---------------------------------------------------------------

const soundButton = () => `<button class="sound" data-q="sound" aria-label="Sound" aria-pressed="${!isMuted()}">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${
    isMuted() ? 'M17 9l5 6m0-6l-5 6' : 'M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12'
  }" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;

function top(): string {
  const bars = Array.from({ length: ROUNDS }, (_, i) =>
    `<i class="${i < marks.length ? (marks[i] ? 'ok' : 'no') : i === round ? 'now' : ''}"></i>`).join('');
  return `<div class="q-top">
    <button class="quit" data-q="quit" aria-label="Quit game">✕</button>
    <b>Round ${round + 1}/${ROUNDS}</b>
    <span class="q-score" id="score">${score}</span>${soundButton()}
    <div class="bars" aria-hidden="true">${bars}</div></div>`;
}

function picture(q: Question): string {
  if (q.logo) {
    const l = q.logo;
    const tape = l.tape.map(([x, y, w, h, r = 0]) =>
      `<i class="tape" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;--r:${r}deg"></i>`).join('');
    return `<div class="q-logo ${l.dark ? 'dark' : ''}"><div class="wrap"><img src="${l.img}" alt="Logo with its name taped over">${tape}</div></div>`;
  }
  return `<div class="q-face ${q.kind}"><img src="${q.person!.img}" alt="${q.kind === 'who' ? 'Blurred photo getting clearer' : esc(q.person!.name)}"></div>`;
}

function optionButton(q: Question, i: number, extra = ''): string {
  const o = q.options[i];
  return `<button class="opt ${extra}" data-pick="${i}">${
    o.img ? `<span class="pic ${o.photo ? 'photo' : 'mark'} ${o.dark ? 'dark' : ''}"><img src="${o.img}" alt=""></span>` : ''
  }<span class="name">${esc(o.label)}</span></button>`;
}

const LIFE: Record<Life, [string, string, string]> = {
  fifty: ['50-50', 'galat hatao', 'Lifeline 50-50: remove wrong options'],
  time: [`+${EXTRA_SECONDS} sec`, 'aur time', `Lifeline: ${EXTRA_SECONDS} more seconds`],
  swap: ['Badlo', 'naya sawal', 'Lifeline: change the question'],
};

function lifelines(q: Question): string {
  return `<div class="lives" role="group" aria-label="Lifelines">${(Object.keys(LIFE) as Life[]).map((k) => {
    const gone = !lives.has(k);
    // With two options, 50-50 would just be the answer.
    const off = gone || (k === 'fifty' && q.options.length < 3);
    return `<button class="life ${gone ? 'gone' : ''}" data-life="${k}" aria-label="${LIFE[k][2]}${gone ? ', used' : ''}" ${off ? 'disabled' : ''}><b>${LIFE[k][0]}</b><small>${
      gone ? 'use ho gaya' : off ? 'yahan nahi' : LIFE[k][1]}</small></button>`;
  }).join('')}</div>`;
}

function useLife(k: Life): void {
  if (picked || !lives.has(k)) return;
  const q = game[round];
  if (k === 'fifty' && q.options.length < 3) return;
  lives.delete(k);
  sound.tap();
  if (k === 'swap') {
    game[round] = swapQuestion(content, game, round, history());
    return showRound();
  }
  if (k === 'time') {
    deadline += EXTRA_SECONDS * 1000;
    allowed += EXTRA_SECONDS;
    lastTick = 4;
    app.classList.remove('hurry');
    app.style.setProperty('--secs', `${allowed}s`);
    live.textContent = `${EXTRA_SECONDS} more seconds`;
  } else {
    for (const i of fiftyFifty(q)) {
      const b = app.querySelector<HTMLButtonElement>(`[data-pick="${i}"]`)!;
      b.disabled = true;
      b.classList.add('removed');
    }
    live.textContent = 'Wrong options removed';
  }
  app.querySelector('.after')!.innerHTML = lifelines(q);
}

function showRound(): void {
  const q = game[round];
  picked = false;
  remember(q);
  const two = q.options.length === 2;
  const tiles = q.kind === 'desi';
  app.className = `quiz k-${q.kind}`;
  app.style.setProperty('--secs', `${q.seconds}s`);
  app.style.setProperty('--blur', `${q.seconds}s`);
  app.innerHTML = `${top()}
    <div class="timer" aria-hidden="true"><i></i></div>
    <div class="ask"><h2>${esc(q.prompt)}</h2>${q.hint ? `<p>${esc(q.hint)}</p>` : ''}</div>
    ${two
      ? `<main class="versus">${optionButton(q, 0)}<b class="vs" aria-hidden="true">VS</b>${optionButton(q, 1)}</main>`
      : `${tiles ? '' : picture(q)}<main class="${tiles ? 'tiles' : q.kind === 'count' ? 'choices three' : 'choices'}">${q.options.map((_, i) => optionButton(q, i)).join('')}</main>`}
    <div class="after">${lifelines(q)}</div>`;
  live.textContent = `Round ${round + 1}. ${q.prompt}`;
  scrollTo(0, 0);

  allowed = q.seconds;
  deadline = performance.now() + allowed * 1000;
  lastTick = 4;
  clearInterval(ticking);
  ticking = window.setInterval(() => {
    const left = (deadline - performance.now()) / 1000;
    if (left <= 0) return answer(-1);
    if (left <= 3 && Math.ceil(left) < lastTick) {
      lastTick = Math.ceil(left);
      app.classList.add('hurry');
      sound.tick();
    }
  }, 100);
}

const UNIT = {
  subs: (n: number) => `${n >= 100 ? Math.round(n) : n.toFixed(1)}M`,
  views: (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1000)}K`),
  year: (n: number) => String(Math.round(n)),
};

function countUp(el: HTMLElement, to: number, show: (n: number) => string, from = 0): void {
  if (calm()) { el.textContent = show(to); return; }
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / 800));
    el.textContent = show(from + (to - from) * (1 - Math.pow(1 - t, 3)));
    if (t < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  setTimeout(() => { el.textContent = show(to); }, 900);
}

function answer(i: number): void {
  if (picked || app.querySelector(`[data-pick="${i}"].removed`)) return;
  picked = true;
  clearInterval(ticking);
  const q = game[round];
  const left = Math.max(0, deadline - performance.now()) / (allowed * 1000);
  const right = i === q.answer;
  streak = right ? streak + 1 : 0;
  bestStreak = Math.max(bestStreak, streak);
  const won = pointsFor(right, left, streak);
  const before = score;
  score += won;
  marks.push(right);

  app.classList.remove('hurry');
  app.classList.add('done', right ? 'won' : 'lost');
  app.style.setProperty('--left', String(left));
  app.querySelectorAll<HTMLButtonElement>('.opt').forEach((b, n) => {
    b.disabled = true;
    b.classList.add(n === q.answer ? 'right' : n === i ? 'wrong' : 'other');
    const value = q.options[n].value;
    if (q.unit && value !== undefined) {
      const v = document.createElement('span');
      v.className = 'value';
      b.append(v);
      countUp(v, value, UNIT[q.unit], q.unit === 'year' ? 2026 : 0);
    }
  });
  app.querySelector('.bars')!.children[round].className = right ? 'ok' : 'no';

  const line = i === -1 ? say(LATE) : !right ? say(WRONG) : streak >= 3 ? say(STREAK) : left > 0.75 ? say(FAST) : say(RIGHT);
  const detail = right
    ? `+${won}${streak >= 3 ? ` · ${streak} in a row` : ''}`
    : `Sahi jawab: ${q.options[q.answer].label}`;
  const after = app.querySelector<HTMLElement>('.after')!;
  after.innerHTML = `<div class="say"><b>${esc(line)}</b><span>${esc(detail)}${q.fact ? ` · ${esc(q.fact)}` : ''}</span></div>
    <button class="go" data-q="next">${round + 1 < ROUNDS ? 'Agla' : 'Result dekho'}</button>`;
  live.textContent = `${line} ${detail}`;
  if (won) countUp(app.querySelector<HTMLElement>('#score')!, score, (n) => String(Math.round(n)), before);

  if (right) { sound.right(streak); confetti(streak >= 3 ? 60 : 30); } else sound.wrong();
  try { navigator.vibrate?.(right ? 40 : [60, 50, 60]); } catch { /* not supported */ }
  preload(game[round + 2]);
  after.querySelector<HTMLButtonElement>('.go')!.focus({ preventScroll: true });
}

function confetti(n: number): void {
  if (calm()) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.innerHTML = Array.from({ length: n }, (_, i) => {
    const r = (a: number, b: number) => (a + Math.random() * (b - a)).toFixed(0);
    return `<i style="left:${r(0, 100)}%;--c:var(--c${i % 5});--dx:${r(-90, 90)}px;--spin:${r(300, 1100)}deg;animation-delay:${r(0, 250)}ms;animation-duration:${r(1100, 2000)}ms"></i>`;
  }).join('');
  app.append(box);
  setTimeout(() => box.remove(), 2400);
}

function next(): void {
  if (!picked) return;
  round++;
  if (round < ROUNDS) return showRound();
  showResult(true);
}

// --- result and leaderboard ------------------------------------------------

function shareText(): string {
  const site = SITE_URL || location.host + location.pathname.replace(/\/$/, '');
  const row = marks.map((m) => (m ? '🟩' : '🟥')).join('');
  return `Kitna? Pop Quiz\n${row.replace(/(?:🟩|🟥){5}(?!$)/gu, '$&\n')}\n${score} points, ${marks.filter(Boolean).length}/${ROUNDS}\nMujhe hara ke dikhao!\n${site}`;
}

function boardRows(): string {
  const all = board();
  if (!all.length) return '<p class="empty">Abhi koi nahi. Pehla naam tumhara ho sakta hai.</p>';
  return `<ol class="board">${all.map((e, i) => `<li class="${myEntry && e.at === myEntry.at ? 'me' : ''}"><i>${
    ['🥇', '🥈', '🥉'][i] ?? i + 1}</i><b>${esc(e.name)}</b><span>${e.right}/${e.of ?? 10}</span><strong>${e.score}</strong></li>`).join('')}</ol>`;
}

function showResult(fresh = false): void {
  const right = marks.filter(Boolean).length;
  const [head, sub] = finalLine(right, ROUNDS);
  const all = board();
  const makesIt = !myEntry && score > 0 && (all.length < 10 || score > all[all.length - 1].score);
  app.className = 'quiz end';
  app.innerHTML = `
    <div class="end-top"><p class="big" id="total">${score}</p><h2>${esc(head)}</h2><p>${esc(sub)}</p>
      <div class="bars" role="img" aria-label="${right} of ${ROUNDS} correct">${marks.map((m) => `<i class="${m ? 'ok' : 'no'}"></i>`).join('')}</div>
      <p class="stats"><b>${right}/${ROUNDS}</b> sahi <b>${bestStreak}</b> best streak</p></div>
    <main class="sheet">
      ${makesIt ? `<form id="join"><label for="who">Leaderboard mein naam daalo</label><div>
        <input id="who" maxlength="14" autocomplete="off" value="${esc(read('kitna.name') ?? '')}" placeholder="Tumhara naam" required><button class="go">Save</button></div></form>` : ''}
      <h3>Is phone ke champions</h3>${boardRows()}
    </main>
    <div class="actions"><button class="go" data-q="play">Phir se khelo</button>
      <button class="plain" data-q="share">Share karo</button><button class="plain" data-q="home">Home</button></div>
    <p id="said" role="status"></p>`;
  scrollTo(0, 0);
  if (fresh) {
    countUp(app.querySelector<HTMLElement>('#total')!, score, (n) => String(Math.round(n)));
    sound.finale();
    if (right >= ROUNDS * 0.6) { confetti(90); setTimeout(() => app.classList.contains('end') && confetti(70), 700); }
  }
}

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = app.querySelector<HTMLInputElement>('#who')!.value.trim().slice(0, 14);
  if (!name || myEntry) return;
  write('kitna.name', name);
  myEntry = { name, score, right: marks.filter(Boolean).length, at: Date.now(), of: ROUNDS };
  write('kitna.board', JSON.stringify([...board(), myEntry].sort((a, b) => b.score - a.score || a.at - b.at).slice(0, 10)));
  showResult();
  app.querySelector('.me')?.scrollIntoView({ block: 'center' });
});

async function share(): Promise<void> {
  const text = shareText();
  if ('share' in navigator && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {
    // The clipboard API needs https; this covers testing over Wi-Fi.
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(box);
    box.select();
    ok = document.execCommand('copy');
    box.remove();
  }
  app.querySelector('#said')!.textContent = ok ? 'Copied. Paste it in WhatsApp.' : 'Could not copy. Take a screenshot instead.';
}

// --- home and credits ------------------------------------------------------

/** Turn and drop of each card in a row; left, top, width % and depth when spread out on desktop. */
const SPREAD = [
  [-7, 8, 1, 7, 34, -10], [5, 0, 35, -2, 33, 10], [-3, 5, 30, 33, 38, 70], [7, 1, 66, 3, 32, 0], [-5, 9, 62, 47, 33, 40],
];

function showHome(): void {
  active = true;
  clearInterval(ticking);
  const best = board()[0];
  const faces = [...content.people].sort(() => Math.random() - 0.5).slice(0, 5);
  app.className = 'home-screen';
  app.innerHTML = `
    <main class="hero"><p class="edition"><span>NEW YEAR EDITION</span><b>2027</b></p>
      <h1>${LOGO}<span class="sr">Kitna? Pop culture quiz</span></h1>
      <div class="crowd" aria-hidden="true"><div class="deck3d">${faces.map((p, i) => {
        const [r, y, l, t, w, z] = SPREAD[i];
        return `<img src="${p.img}" alt="" width="480" height="600" style="--i:${i};--r:${r}deg;--y:${y}px;--l:${l}%;--t:${t}%;--w:${w};--z:${z}">`;
      }).join('')}</div></div>
      <div class="words"><p class="lead">Internet pe rehte ho?<br>Prove karo.</p>
      <p>${ROUNDS} sawal, 3 lifeline. YouTubers, stars, brands.</p>
      ${best ? `<p class="top-score">🏆 ${esc(best.name)} <b>${best.score}</b></p>` : ''}</div>
    <div class="actions"><button class="go" data-q="play">Khelo</button>
      <button class="plain" data-q="mrp">Daily MRP game</button>
      <button class="plain" data-q="credits">Photo credits</button></div></main>
    <footer>Fan-made quiz. Not affiliated with any person or brand shown.${
      CONTACT_EMAIL ? ` <a href="mailto:${esc(CONTACT_EMAIL)}">${esc(CONTACT_EMAIL)}</a>` : ''}</footer>`;
}

function showCredits(): void {
  const rows = (creditsJson as { name: string; by: string; licence: string; licenceUrl?: string; page: string }[])
    .map((c) => `<li><b>${esc(c.name)}</b> ${esc(c.by)}. <a href="${esc(c.page)}" target="_blank" rel="noopener">Original</a>, ${
      c.licenceUrl ? `<a href="${esc(c.licenceUrl)}" target="_blank" rel="noopener">${esc(c.licence)}</a>` : esc(c.licence)}</li>`).join('');
  const packRows = packs.map((p) => `<li><b>${esc(p.name)}</b> <a href="${esc(p.photo)}" target="_blank" rel="noopener">Photo</a>, <a href="${esc(p.proof)}" target="_blank" rel="noopener">MRP proof</a></li>`).join('');
  app.className = 'credits';
  app.innerHTML = `<button class="go" data-q="home">Wapas</button><h2>Photo credits</h2>
    <p>All images are from Wikimedia Commons, resized and cropped. Logos belong to their owners and are shown only to identify them. Subscriber counts and page views come from English Wikipedia.</p><ul>${rows}</ul>
    <h2>Daily MRP packs</h2><p>Pack photos by Open Food Facts, Open Beauty Facts and Open Products Facts contributors, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>, resized, with printed prices taped over. MRPs from <a href="https://prices.openfoodfacts.org" target="_blank" rel="noopener">Open Prices</a>, <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL</a>.</p><ul>${packRows}</ul>`;
  scrollTo(0, 0);
}

// --- input -----------------------------------------------------------------

const actions: Record<string, () => void> = {
  play: () => { sound.tap(); startGame(); },
  next,
  quit: showHome,
  home: showHome,
  credits: showCredits,
  share: () => void share(),
  mrp: () => { active = false; openMrp(showHome); },
  sound: () => { toggleMuted(); app.querySelector('.sound')!.outerHTML = soundButton(); },
};

app.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!b || !active) return;
  if (b.dataset.pick) answer(Number(b.dataset.pick));
  else if (b.dataset.life) useLife(b.dataset.life as Life);
  else if (b.dataset.q) actions[b.dataset.q]();
});
document.addEventListener('keydown', (e) => {
  if (!active || picked || e.repeat || !app.classList.contains('quiz') || app.classList.contains('end')) return;
  const n = Number(e.key) - 1;
  if (n >= 0 && n < game[round].options.length) answer(n);
});

showHome();

// The page works without the scene, so it loads after the first screen is up.
void import('./winter').then((w) => w.startWinter());
