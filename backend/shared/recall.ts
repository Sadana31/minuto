import { addDays } from './dates';

/** Reviews fall on days 1, 3, 7 and 14 after learning, so these are the gaps between them. */
export const GAPS = [1, 2, 4, 7];
export const MASTERED_GAP = 30;

export interface ReviewState { reviewStage: number; nextReviewAt: string; status: 'learned' | 'mastered' }

export const firstReview = (today: string): ReviewState => ({ reviewStage: 0, nextReviewAt: addDays(today, GAPS[0]), status: 'learned' });

/** score >= 70 advances, 40-69 repeats the same gap, below 40 starts the ladder again. */
export function nextReview(stage: number, score: number, today: string): ReviewState {
  const next = score >= 70 ? stage + 1 : score >= 40 ? stage : 0;
  if (next >= GAPS.length) return { reviewStage: GAPS.length, nextReviewAt: addDays(today, MASTERED_GAP), status: 'mastered' };
  return { reviewStage: next, nextReviewAt: addDays(today, GAPS[next]), status: 'learned' };
}
