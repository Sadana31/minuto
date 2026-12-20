export interface Features { C: number; B: number; D: number; E: number | null; R: number }

export interface Topic {
  topicId: string; subjectId: string; module: string; title: string; summary: string;
  importance: 'high' | 'medium' | 'low'; prerequisites: string[]; features: Features;
  priority: number; order: number; status: 'new' | 'learned' | 'mastered';
  learnedOn?: string; reviewStage?: number; nextReviewAt?: string; recallScore?: number;
  lesson?: Lesson;
}

export const LESSON_VERSION = 2;

export interface Mcq { question: string; options: string[]; answerIndex: number; explanation: string }
export interface Flashcard { front: string; back: string }
export interface LessonContent {
  recallPrompt: string; overview: string; sections: { heading: string; body: string }[];
  keyPoints: string[]; example: string; analogy: string; commonMistakes: string[]; funFact: string; summary: string;
}
export interface LessonQuiz { mcqs: Mcq[]; flashcards: Flashcard[]; question: string; modelAnswer: string }
/** version lets older cached lessons (before MCQs and flashcards) be regenerated. */
export type Lesson = LessonContent & LessonQuiz & { version: number };

export interface Stats {
  xp: number; currentStreak: number; longestStreak: number; lastActiveDate?: string;
  sessions: number; recalls: number; games?: number; badges: string[]; version: number;
}

export const hasCurrentLesson = (t: Topic): t is Topic & { lesson: Lesson } => t.lesson?.version === LESSON_VERSION;
