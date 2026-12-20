import { daysBetween } from './dates';
import type { Topic } from './types';

/**
 * New topics per day. The last days before the exam are kept free for revision.
 * Without an exam date (or once it has passed) it is one topic a day.
 */
export function topicsPerDay(remaining: number, today: string, examDate?: string): number {
  if (!remaining) return 0;
  if (!examDate) return 1;
  const days = daysBetween(today, examDate);
  if (days <= 0) return 1;
  const buffer = Math.min(3, Math.floor(days / 5));
  return Math.max(1, Math.ceil(remaining / (days - buffer)));
}

export function pickNewTopics(topics: Topic[], today: string, examDate?: string): Topic[] {
  const fresh = topics.filter((t) => t.status === 'new').sort((a, b) => a.order - b.order);
  return fresh.slice(0, topicsPerDay(fresh.length, today, examDate));
}
