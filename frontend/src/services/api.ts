import { DEMO, token } from './auth';
import { demo } from './demo';

export interface Subject { subjectId: string; subjectName: string; examDate?: string }
export interface Topic { topicId: string; subjectId: string; module: string; title: string; importance: string; priority: number; status: string; nextReviewAt?: string }
export interface Plan { date: string; recallDue: number; plans: { subjectId: string; subjectName: string; topics: Topic[]; bonus: Topic | null }[] }

export interface McqOption { id: number; text: string }
export interface PublicMcq { question: string; options: McqOption[] }
export interface McqResult { correct: boolean; answerIndex: number; explanation: string }
export interface Lesson {
  recallPrompt: string; overview: string; sections: { heading: string; body: string }[]; keyPoints: string[];
  example: string; analogy: string; commonMistakes: string[]; funFact: string; summary: string;
  flashcards: { front: string; back: string }[]; mcqs: (PublicMcq & { q: number })[]; question: string;
}
export interface Started { sessionId: string; title: string; module: string; firstTime: boolean; lesson: Lesson }
export interface Grade { score: number; feedback: string; xp: number; modelAnswer: string }
export interface RecallLesson { subjectId: string; subjectName: string; topicId: string; title: string; module: string; status: string; nextReviewAt?: string; recallScore?: number; due: boolean }
export interface QuizResult { score: number; correct: number; total: number; results: McqResult[]; xp: number; nextReviewAt?: string; counted: boolean }
export interface BlitzQuestion extends PublicMcq { ref: string }
export interface BlitzResult { correct: number; total: number; xp: number; capped: boolean; results: (McqResult & { ref: string })[] }
export interface Progress { subjects: { subjectId: string; subjectName: string; total: number; covered: number; modules: { module: string; coverage: number }[]; upcoming: { title: string; date: string }[] }[] }
export interface Rewards { xp: number; currentStreak: number; longestStreak: number; activeToday: boolean; sessions: number; recalls: number; games: number; badges: { id: string; name: string; how: string; unlocked: boolean }[] }
export interface Usage { day: string; documents: { used: number; limit: number; left: number }; ai: { callsToday: number; inputTokensToday: number; outputTokensToday: number }; lessonsGenerated: number; topics: number }
export interface Pair { topic: string; term: string; def: string }

async function call<T>(method: 'GET' | 'POST', path: string, body?: object): Promise<T> {
  if (DEMO) return demo(method, path, body) as T;
  const tz = encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}?tz=${tz}`, {
    method,
    headers: { authorization: `Bearer ${await token()}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  subjects: () => call<{ subjects: Subject[] }>('GET', '/subjects'),
  createSubject: (subjectName: string, examDate: string) => call<Subject>('POST', '/subjects', { subjectName, examDate }),
  topics: (id: string) => call<{ topics: Topic[] }>('GET', `/subjects/${id}/topics`),
  dailyPlan: () => call<Plan>('GET', '/daily-plan'),

  start: (subjectId: string, topicId: string) => call<Started>('POST', '/sessions/start', { subjectId, topicId }),
  checkMcq: (sessionId: string, q: number, choice: number) => call<McqResult>('POST', '/sessions/mcq', { sessionId, q, choice }),
  complete: (sessionId: string) => call<{ xp: number; correct: number; firstTime: boolean }>('POST', '/sessions/complete', { sessionId }),
  answer: (subjectId: string, topicId: string, answer: string) => call<Grade>('POST', '/recall/submit', { subjectId, topicId, answer }),

  recallLessons: () => call<{ lessons: RecallLesson[] }>('GET', '/recall/lessons'),
  quizStart: (subjectId: string, topicId: string) => call<{ title: string; questions: (PublicMcq & { q: number })[] }>('POST', '/recall/quiz/start', { subjectId, topicId }),
  quizSubmit: (subjectId: string, topicId: string, answers: number[]) => call<QuizResult>('POST', '/recall/quiz/submit', { subjectId, topicId, answers }),
  blitzStart: () => call<{ seconds: number; questions: BlitzQuestion[] }>('POST', '/recall/blitz/start', {}),
  blitzSubmit: (answers: { ref: string; choice: number }[]) => call<BlitzResult>('POST', '/recall/blitz/submit', { answers }),

  progress: () => call<Progress>('GET', '/progress'),
  rewards: () => call<Rewards>('GET', '/rewards'),
  usage: () => call<Usage>('GET', '/usage'),
  gamesStatus: () => call<{ spunToday: boolean; matchRewarded: boolean }>('GET', '/games/status'),
  pairs: () => call<{ pairs: Pair[] }>('GET', '/games/pairs'),
  matchReward: (pairs: number, moves: number) => call<{ xp: number; already: boolean }>('POST', '/games/match/reward', { pairs, moves }),
  spin: () => call<{ xp: number }>('POST', '/games/spin', {}),

  /** Upload straight to S3, start processing, then poll until it finishes. */
  async processSyllabus(subjectId: string, file: File, examNotes: string, onStep: (s: string) => void): Promise<number> {
    if (DEMO) throw new Error('Uploading needs your AWS backend. This is demo mode.');
    onStep('Uploading…');
    const { uploadId, url } = await call<{ uploadId: string; url: string }>('POST', '/uploads', { subjectId, size: file.size });
    const put = await fetch(url, { method: 'PUT', headers: { 'content-type': 'application/pdf' }, body: file });
    if (!put.ok) throw new Error('Upload to S3 failed');
    await call('POST', '/syllabus/process', { uploadId, examNotes });
    onStep('Reading and analysing your syllabus. This can take a few minutes…');
    for (let i = 0; i < 240; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      const s = await call<{ status: string; error?: string; topicCount?: number }>('GET', `/syllabus/${uploadId}/status`);
      if (s.status === 'COMPLETE') return s.topicCount ?? 0;
      if (s.status === 'FAILED') throw new Error(s.error ?? 'Processing failed');
    }
    throw new Error('Still processing. Check the Step Functions console.');
  },
};
