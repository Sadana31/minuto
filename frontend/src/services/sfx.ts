import { loadSettings } from './settings';

let ctx: AudioContext | undefined;
/** Tiny synthesized sounds (no audio files). Turn them off in Settings. */
export function beep(kind: 'ok' | 'bad' | 'win' | 'tick') {
  if (!loadSettings().sfx || typeof AudioContext === 'undefined') return;
  try {
    ctx ??= new AudioContext();
    const notes = { ok: [660, 880], bad: [220, 160], win: [523, 659, 784, 1047], tick: [900] }[kind];
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.1;
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.2);
    });
  } catch { /* audio is optional */ }
}
