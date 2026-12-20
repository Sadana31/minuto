import { askJson, type Usage } from './bedrock';
import { publicMcq } from './quiz';
import { LESSON_VERSION, type Lesson, type Topic } from './types';
import { validateLessonContent, validateLessonQuiz } from './validate';

const about = (t: Topic) => `<topic>${t.title}</topic>
<module>${t.module}</module>
<notes>${t.summary}</notes>
<prerequisites>${t.prerequisites.join(', ')}</prerequisites>`;

const CONTENT = (t: Topic) => `Write an in-depth, friendly study lesson for a student. Teach it properly: explain the ideas step by step in plain language, define key terms and use concrete examples.
${about(t)}
Return JSON:
{"recallPrompt":"a quick warm-up question about a prerequisite or an earlier idea",
"overview":"2-3 sentences on what this topic is and why it matters",
"sections":[{"heading":"short heading","body":"120-180 words"}],
"keyPoints":["5 to 7 short takeaways"],
"example":"a worked example, 100-150 words",
"analogy":"an everyday analogy, 2-3 sentences",
"commonMistakes":["3 common misunderstandings, one sentence each"],
"funFact":"one surprising true fact or a memory trick",
"summary":"3 sentences"}
Use 4 or 5 sections in a logical teaching order: what it is, how it works, the details, then trade-offs or variations.`;

const QUIZ = (t: Topic) => `Write practice questions for this topic.
${about(t)}
Return JSON:
{"mcqs":[{"question":"string","options":["four different options"],"answerIndex":0,"explanation":"1-2 sentences on why the answer is right"}],
"flashcards":[{"front":"a term or short question","back":"answer in under 40 words"}],
"question":"one open question that needs a written answer of 2-4 sentences",
"modelAnswer":"a concise correct answer"}
Exactly 3 mcqs. answerIndex is the 0-based position of the correct option, and the wrong options must be plausible. Write 8 flashcards.`;

/** Two smaller Bedrock calls run in parallel: faster and less likely to be cut off than one big one. */
export async function generateLesson(topic: Topic, onUsage?: (u: Usage) => void): Promise<Lesson> {
  const [content, quiz] = await Promise.all([
    askJson([{ text: CONTENT(topic) }], validateLessonContent, 3200, onUsage),
    askJson([{ text: QUIZ(topic) }], (raw) => validateLessonQuiz(raw), 2400, onUsage),
  ]);
  return { version: LESSON_VERSION, ...content, ...quiz };
}

/** The lesson as the browser sees it: no model answer, and no MCQ answers or explanations. */
export function publicLesson(l: Lesson) {
  const { mcqs, modelAnswer, ...rest } = l;
  return { ...rest, mcqs: mcqs.map((m, q) => ({ q, ...publicMcq(m) })) };
}
