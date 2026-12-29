// sound.ts — every quiz sound, made on the spot. No audio files.
import { read, write } from './store';

let ctx: AudioContext | undefined;
export const isMuted = () => read('kitna.muted') === '1';
export const toggleMuted = () => write('kitna.muted', isMuted() ? '0' : '1');

function note(from: number, to: number, at: number, len: number, gain: number, type: OscillatorType): void {
  if (isMuted()) return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + len);
    vol.gain.setValueAtTime(gain, t);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(vol).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + len);
  } catch { /* the game works silently too */ }
}

export const sound = {
  tap: () => note(420, 300, 0, 0.05, 0.1, 'triangle'),
  tick: () => note(1000, 900, 0, 0.05, 0.09, 'square'),
  /** Climbs a step for each answer in the streak. */
  right: (streak: number) => {
    const base = 523 * Math.pow(2, Math.min(streak - 1, 7) / 12);
    [1, 1.26, 1.5, 2].forEach((m, i) => note(base * m, base * m, i * 0.075, 0.24, 0.13, 'triangle'));
  },
  /** The sad trombone. */
  wrong: () => [[311, 300], [293, 283], [277, 268], [262, 180]].forEach(([a, b], i) =>
    note(a, b, i * 0.17, i === 3 ? 0.55 : 0.16, 0.09, 'sawtooth')),
  finale: () => [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) =>
    note(f, f, [0, 0.12, 0.24, 0.36, 0.54, 0.72, 0.84, 1][i], i === 7 ? 0.8 : 0.18, 0.13, 'triangle')),
};
