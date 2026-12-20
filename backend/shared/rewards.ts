import { daysBetween } from './dates';
import type { Stats } from './types';

export const emptyStats = (): Stats => ({ xp: 0, currentStreak: 0, longestStreak: 0, sessions: 0, recalls: 0, games: 0, badges: [], version: 0 });

export const BADGES: { id: string; name: string; how: string; earned: (s: Stats) => boolean }[] = [
  { id: 'first-minuto', name: 'First Minuto', how: 'Finish one session', earned: (s) => s.sessions >= 1 },
  { id: 'streak-3', name: 'Warming Up', how: '3-day streak', earned: (s) => s.longestStreak >= 3 },
  { id: 'streak-7', name: 'Full Week', how: '7-day streak', earned: (s) => s.longestStreak >= 7 },
  { id: 'recall-10', name: 'Sharp Memory', how: '10 recall reviews', earned: (s) => s.recalls >= 10 },
  { id: 'gamer', name: 'Player One', how: 'Win a game in the Arcade', earned: (s) => (s.games ?? 0) >= 1 },
  { id: 'xp-500', name: 'Deep Learner', how: 'Earn 500 XP', earned: (s) => s.xp >= 500 },
];

/** A streak lapses if neither today nor yesterday had activity. */
export function liveStreak(s: Stats, today: string): number {
  return s.lastActiveDate && daysBetween(s.lastActiveDate, today) <= 1 ? s.currentStreak : 0;
}

export function applyActivity(s: Stats, today: string, kind: 'session' | 'recall', xp: number): Stats {
  const gap = s.lastActiveDate ? daysBetween(s.lastActiveDate, today) : Infinity;
  // gap <= 0 covers a second activity today, and a timezone change that moves "today" backwards.
  const currentStreak = gap <= 0 ? s.currentStreak : gap === 1 ? s.currentStreak + 1 : 1;
  const next: Stats = {
    ...s,
    xp: s.xp + xp,
    currentStreak,
    longestStreak: Math.max(s.longestStreak, currentStreak),
    lastActiveDate: gap < 0 ? s.lastActiveDate : today,
    sessions: s.sessions + (kind === 'session' ? 1 : 0),
    recalls: s.recalls + (kind === 'recall' ? 1 : 0),
    version: s.version + 1,
  };
  next.badges = BADGES.filter((b) => b.earned(next)).map((b) => b.id);
  return next;
}

/** XP from a game: adds XP and counts the game, but does not touch the streak. */
export function addGameXp(s: Stats, xp: number): Stats {
  const next: Stats = { ...s, xp: s.xp + xp, games: (s.games ?? 0) + 1, version: s.version + 1 };
  next.badges = BADGES.filter((b) => b.earned(next)).map((b) => b.id);
  return next;
}

/** First time through a lesson: 10 XP plus 3 per quiz question right first try. Studying it again is worth 3. */
export const lessonXp = (correct: number, firstTime: boolean) => (firstTime ? 10 + 3 * Math.max(0, Math.min(3, correct)) : 3);
export const recallXp = (score: number) => 5 + Math.round(score / 20);
