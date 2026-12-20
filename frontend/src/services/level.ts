const TITLES = ['Sleepy Seedling', 'Curious Sprout', 'Quick Learner', 'Brainiac', 'Scholar', 'Sage', 'Grandmaster', 'Living Legend'];

/** Level n starts at 40 * (n - 1)^2 XP, so early levels come fast and later ones take longer. */
export function levelInfo(xp: number) {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 40)) + 1;
  const base = 40 * (level - 1) ** 2, next = 40 * level ** 2;
  return { level, title: TITLES[Math.min(level - 1, TITLES.length - 1)], progress: (xp - base) / (next - base), toNext: next - xp };
}
export const normName = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
