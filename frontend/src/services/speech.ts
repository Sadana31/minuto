// Text to speech uses the browser's built-in voices: free, no AWS service, works offline.
import { useSyncExternalStore } from 'react';
import { loadSettings } from './settings';

export const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
let active: string | null = null;
let run = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const useSpeaking = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => active);

export function stop() {
  if (!speechSupported) return;
  run++; active = null; speechSynthesis.cancel(); emit();
}

/** Long text is read in sentence-sized pieces: some browsers cut off a single long utterance. */
function pieces(text: string): string[] {
  const out: string[] = [];
  for (const s of text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) ?? [text]) {
    const last = out.length - 1;
    if (last >= 0 && out[last].length + s.length < 220) out[last] += s; else out.push(s);
  }
  return out.map((p) => p.trim()).filter(Boolean);
}

export function speak(text: string, id: string) {
  if (!speechSupported || !text.trim()) return;
  stop();
  const mine = ++run;
  const settings = loadSettings();
  const voice = speechSynthesis.getVoices().find((v) => v.name === settings.voice);
  const parts = pieces(text);
  active = id; emit();
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p);
    u.rate = settings.rate;
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    const finish = () => { if (run === mine) { active = null; emit(); } };
    if (i === parts.length - 1) u.onend = finish;
    u.onerror = finish;
    speechSynthesis.speak(u);
  });
}

export const toggleSpeak = (text: string, id: string) => (active === id ? stop() : speak(text, id));
