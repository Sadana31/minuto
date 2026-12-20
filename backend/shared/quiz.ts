import { HttpError } from './http';
import { shuffle } from './validate';
import type { Mcq } from './types';

export interface PublicMcq { question: string; options: { id: number; text: string }[] }

/** What the browser may see: shuffled options with ids, but never the answer. */
export const publicMcq = (m: Mcq, rng: () => number = Math.random): PublicMcq => ({
  question: m.question,
  options: shuffle(m.options.map((text, id) => ({ id, text })), rng),
});

export function checkMcq(m: Mcq | undefined, choice: unknown) {
  if (!m) throw new HttpError(404, 'Question not found');
  const c = Number(choice);
  if (!Number.isInteger(c) || c < 0 || c >= m.options.length) throw new HttpError(400, 'Pick one of the options');
  return { correct: c === m.answerIndex, answerIndex: m.answerIndex, explanation: m.explanation };
}

export const quizScore = (correct: number, total: number) => (total ? Math.round((100 * correct) / total) : 0);

export const BLITZ_SECONDS = 30;
export const BLITZ_QUESTIONS = 10;
export const BLITZ_DAILY_XP_CAP = 30;
export const blitzXp = (correct: number) => Math.min(20, correct * 2);
