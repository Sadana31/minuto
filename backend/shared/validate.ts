import type { LessonContent, LessonQuiz, Mcq, Topic } from './types';

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Pulls the JSON object out of a model reply that may be wrapped in prose or code fences. */
export function parseJson(reply: string): unknown {
  const start = reply.indexOf('{'), end = reply.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('Model reply contained no JSON object');
  return JSON.parse(reply.slice(start, end + 1));
}

const rating = (v: unknown) => (Math.min(5, Math.max(1, Number(v) || 3)) - 1) / 4;

export type DraftTopic = Pick<Topic, 'module' | 'title' | 'summary' | 'importance' | 'prerequisites' | 'features'>;

export function validateSyllabus(raw: unknown, hasExamNotes: boolean): DraftTopic[] {
  const out: DraftTopic[] = [];
  for (const m of list(obj(raw).modules).map(obj)) {
    const module = text(m.module, 120) || 'General';
    for (const t of list(m.topics).map(obj)) {
      const title = text(t.name, 160);
      if (!title) continue;
      const importance = t.importance === 'high' || t.importance === 'low' ? t.importance : 'medium';
      out.push({
        module, title, importance,
        summary: text(t.summary, 900),
        prerequisites: list(t.prerequisites).map((p) => text(p, 160)).filter(Boolean).slice(0, 8),
        features: {
          C: rating(t.conceptual_importance), B: rating(t.breadth), D: rating(t.dependency),
          E: hasExamNotes ? rating(t.exam_relevance) : null, R: rating(t.relatedness),
        },
      });
    }
  }
  if (!out.length) throw new Error('No topics found in the model reply');
  return out;
}

/** Removes repeated topics (the same title from two chunks or modules). */
export function dedupe(topics: DraftTopic[], max = 80): DraftTopic[] {
  const seen = new Map<string, DraftTopic>();
  for (const t of topics) {
    const k = t.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    if (!seen.has(k)) seen.set(k, t);
  }
  return [...seen.values()].slice(0, max);
}

/** Lower-cases and collapses spaces, so "Operating  Systems" and "operating systems" count as the same name. */
export const normName = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();

export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function validateLessonContent(raw: unknown): LessonContent {
  const r = obj(raw);
  const sections = list(r.sections).map(obj)
    .map((s) => ({ heading: text(s.heading, 120), body: text(s.body, 1600) }))
    .filter((s) => s.heading && s.body).slice(0, 6);
  const content: LessonContent = {
    recallPrompt: text(r.recallPrompt, 300),
    overview: text(r.overview, 700),
    sections,
    keyPoints: list(r.keyPoints).map((p) => text(p, 220)).filter(Boolean).slice(0, 8),
    example: text(r.example, 1000),
    analogy: text(r.analogy, 600),
    commonMistakes: list(r.commonMistakes).map((p) => text(p, 260)).filter(Boolean).slice(0, 5),
    funFact: text(r.funFact, 300),
    summary: text(r.summary, 600),
  };
  if (!content.overview || sections.length < 2) throw new Error('Lesson reply is incomplete');
  return content;
}

/** Exactly 3 multiple-choice questions (answers shuffled so the right one is not always first), flashcards and one written question. */
export function validateLessonQuiz(raw: unknown, rng: () => number = Math.random): LessonQuiz {
  const r = obj(raw);
  const mcqs: Mcq[] = [];
  for (const m of list(r.mcqs).map(obj)) {
    const question = text(m.question, 400);
    const opts = list(m.options).map((o) => text(o, 200));
    const answer = Number(m.answerIndex);
    const distinct = new Set(opts.map((o) => o.toLowerCase())).size === 4;
    if (!question || opts.length !== 4 || opts.some((o) => !o) || !distinct || !Number.isInteger(answer) || answer < 0 || answer > 3) continue;
    const order = shuffle([0, 1, 2, 3], rng);
    mcqs.push({ question, options: order.map((i) => opts[i]), answerIndex: order.indexOf(answer), explanation: text(m.explanation, 400) });
  }
  const flashcards = list(r.flashcards).map(obj)
    .map((f) => ({ front: text(f.front, 140), back: text(f.back, 320) }))
    .filter((f) => f.front && f.back).slice(0, 10);
  const quiz = { mcqs: mcqs.slice(0, 3), flashcards, question: text(r.question, 400), modelAnswer: text(r.modelAnswer, 800) };
  if (quiz.mcqs.length < 3 || flashcards.length < 4 || !quiz.question || !quiz.modelAnswer) throw new Error('Quiz reply is incomplete');
  return quiz;
}

export function validateGrade(raw: unknown): { score: number; feedback: string } {
  const r = obj(raw);
  const score = Number(r.score);
  if (!Number.isFinite(score)) throw new Error('Grade reply has no score');
  return { score: Math.round(Math.min(100, Math.max(0, score))), feedback: text(r.feedback, 800) };
}
