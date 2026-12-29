// reveal.ts — the number rolling from the guess to the real MRP.

export const ROLL_MS = 1200;

/** What the counter shows at progress t (0 to 1). */
export function rollValue(guess: number, mrp: number, t: number): number {
  // Dead on: there is no distance to travel, so spin up from zero instead.
  const from = guess === mrp ? 0 : guess;
  const gap = Math.abs(mrp - from);
  // A long gap brakes to a stop. A short one holds its nerve, then flips late;
  // braking would show the answer in the first few frames.
  const eased = gap > 8 ? 1 - Math.pow(1 - t, 2.3) : Math.pow(t, 2.2);
  return Math.round(from + (mrp - from) * eased);
}

export function roll(guess: number, mrp: number, onStep: (value: number) => void): Promise<void> {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onStep(mrp);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const start = performance.now();
    let last = -1;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      onStep(mrp);
      resolve();
    };
    const frame = (now: number) => {
      if (finished) return;
      const t = Math.min(1, Math.max(0, (now - start) / ROLL_MS));
      if (t >= 1) return finish();
      const v = rollValue(guess, mrp, t);
      if (v !== last) onStep((last = v));
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    // Animation frames stop in a hidden tab; the round must still end.
    setTimeout(finish, ROLL_MS + 250);
  });
}

// --- sound: a tick per step and a thunk (or a chime) at the stop -----------

let ctx: AudioContext | undefined;

function beep(freq: number, ms: number, gain: number, type: OscillatorType, delay = 0): void {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    vol.gain.setValueAtTime(gain, at);
    vol.gain.exponentialRampToValueAtTime(0.0001, at + ms / 1000);
    osc.connect(vol).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + ms / 1000);
  } catch { /* no audio, no problem */ }
}

let lastTick = 0;
export function tick(): void {
  const now = performance.now();
  if (now - lastTick < 45) return;
  lastTick = now;
  beep(1150, 28, 0.05, 'square');
}

export function land(band: 'bullseye' | 'green' | 'yellow' | 'miss'): void {
  beep(120, 160, 0.35, 'triangle');
  const notes = { bullseye: [660, 880, 1320], green: [660, 880], yellow: [520], miss: [220, 175] }[band];
  notes.forEach((n, i) => beep(n, 220, 0.12, 'triangle', 0.06 + i * 0.09));
}
