export interface Settings {
  theme: string; accent: string | null; motion: 'full' | 'reduced'; font: 'sm' | 'md' | 'lg';
  rate: number; voice: string; sfx: boolean;
}

export const THEMES = [
  { id: 'minuto', name: 'Minuto', colors: ['#5b4be1', '#ffb547', '#faf8f4'] },
  { id: 'ocean', name: 'Ocean', colors: ['#0e86c8', '#ffc857', '#eff8fb'] },
  { id: 'forest', name: 'Forest', colors: ['#2f8f4e', '#f2b84b', '#f2f7ef'] },
  { id: 'sunset', name: 'Sunset', colors: ['#e8562a', '#ffb100', '#fff5ee'] },
  { id: 'bubblegum', name: 'Bubblegum', colors: ['#d6409f', '#ffc23d', '#fff0f7'] },
  { id: 'midnight', name: 'Midnight', colors: ['#8b7bff', '#ffc15a', '#12111c'] },
  { id: 'matrix', name: 'Matrix', colors: ['#3ddc84', '#ffd45a', '#08110b'] },
];

const KEY = 'minuto.settings';
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const defaults = (): Settings => ({ theme: 'minuto', accent: null, motion: reduced() ? 'reduced' : 'full', font: 'md', rate: 1, voice: '', sfx: true });

export function loadSettings(): Settings {
  try { return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return defaults(); }
}
export function saveSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: the settings just will not persist */ }
}

/** Writes the settings onto <html>, where the CSS picks them up. */
export function applySettings(s: Settings) {
  const root = document.documentElement;
  root.dataset.theme = s.theme; root.dataset.font = s.font; root.dataset.motion = s.motion;
  if (s.accent) root.style.setProperty('--color-brand', s.accent); else root.style.removeProperty('--color-brand');
}
