import { askJson } from '../../shared/bedrock';
import { allTopics, get, put, query, saveStats, topicSk, update } from '../../shared/db';
import { HttpError, id, router } from '../../shared/http';
import { BLITZ_DAILY_XP_CAP, BLITZ_QUESTIONS, BLITZ_SECONDS, blitzXp, checkMcq, publicMcq, quizScore } from '../../shared/quiz';
import { nextReview } from '../../shared/recall';
import { addGameXp, applyActivity, recallXp } from '../../shared/rewards';
import { usageTracker } from '../../shared/usage';
import { shuffle, text, validateGrade } from '../../shared/validate';
import { hasCurrentLesson, type Topic } from '../../shared/types';

/** Only a due review moves the schedule or earns XP; anything else is free practice. */
async function recordReview(userId: string, topic: Topic, score: number, today: string) {
  const due = !!topic.nextReviewAt && topic.nextReviewAt <= today;
  if (!due) return { xp: 0, nextReviewAt: topic.nextReviewAt, counted: false };
  const next = nextReview(topic.reviewStage ?? 0, score, today);
  await update(userId, topicSk(topic.subjectId, topic.topicId), { ...next, recallScore: score }, { name: 'nextReviewAt', equals: topic.nextReviewAt });
  const xp = recallXp(score);
  await saveStats(userId, (s) => applyActivity(s, today, 'recall', xp));
  return { xp, nextReviewAt: next.nextReviewAt, counted: true };
}

const studied = (topics: Topic[]) => topics.filter((t) => t.status !== 'new' && hasCurrentLesson(t));

async function loadTopic(userId: string, body: any): Promise<Topic & { lesson: NonNullable<Topic['lesson']> }> {
  const topic = await get<Topic>(userId, topicSk(id(body.subjectId), id(body.topicId)));
  if (!topic || !hasCurrentLesson(topic)) throw new HttpError(404, 'Study this topic first');
  return topic as any;
}

export const handler = router({
  /** Every completed lesson, with whether it is due for review. */
  'GET /recall/lessons': async ({ userId, today }) => {
    const [subjects, topics] = await Promise.all([query<any>(userId, 'SUBJECT#'), allTopics(userId)]);
    const names = new Map(subjects.map((s) => [s.subjectId, s.subjectName]));
    const lessons = studied(topics).map((t) => ({
      subjectId: t.subjectId, subjectName: names.get(t.subjectId) ?? '', topicId: t.topicId, title: t.title, module: t.module,
      status: t.status, nextReviewAt: t.nextReviewAt, recallScore: t.recallScore, due: !!t.nextReviewAt && t.nextReviewAt <= today,
    })).sort((a, b) => Number(b.due) - Number(a.due) || (a.nextReviewAt ?? '').localeCompare(b.nextReviewAt ?? ''));
    return { lessons };
  },

  'POST /recall/quiz/start': async ({ userId, body }) => {
    const topic = await loadTopic(userId, body);
    return { title: topic.title, questions: topic.lesson.mcqs.map((m, q) => ({ q, ...publicMcq(m) })) };
  },

  /** Grades a whole MCQ quiz for one lesson. No AI call, so it costs nothing. */
  'POST /recall/quiz/submit': async ({ userId, body, today }) => {
    const topic = await loadTopic(userId, body);
    const mcqs = topic.lesson.mcqs;
    if (!Array.isArray(body.answers) || body.answers.length !== mcqs.length) throw new HttpError(400, 'Answer every question');
    const results = mcqs.map((m, q) => checkMcq(m, body.answers[q]));
    const correct = results.filter((r) => r.correct).length;
    const score = quizScore(correct, mcqs.length);
    return { score, correct, total: mcqs.length, results, ...(await recordReview(userId, topic, score, today)) };
  },

  /** The lesson's written question, graded by the model. */
  'POST /recall/submit': async ({ userId, body, today }) => {
    const answer = text(body.answer, 2000);
    if (!answer) throw new HttpError(400, 'Write an answer first');
    const topic = await loadTopic(userId, body);
    const usage = usageTracker(userId);
    let grade;
    try {
      grade = await askJson([{ text: `Grade the student's recall answer fairly. Judge meaning, not wording.
<question>${topic.lesson.question}</question>
<model_answer>${topic.lesson.modelAnswer}</model_answer>
<student_answer>${answer}</student_answer>
Return JSON: {"score":0-100,"feedback":"two sentences: what was right and what was missing"}` }], validateGrade, 400, usage.add);
    } finally { await usage.flush(); }
    // Written answers are practice: they never move the review schedule, which the MCQ quiz does.
    return { ...grade, xp: 0, modelAnswer: topic.lesson.modelAnswer };
  },

  /** 30-second blitz: up to 10 random questions from lessons already studied. */
  'POST /recall/blitz/start': async ({ userId }) => {
    const pool = studied(await allTopics(userId)).flatMap((t) => t.lesson!.mcqs.map((m, q) => ({ ref: `${t.subjectId}:${t.topicId}:${q}`, ...publicMcq(m) })));
    return { seconds: BLITZ_SECONDS, questions: shuffle(pool).slice(0, BLITZ_QUESTIONS) };
  },

  'POST /recall/blitz/submit': async ({ userId, body, today }) => {
    const answers = Array.isArray(body.answers) ? body.answers.slice(0, BLITZ_QUESTIONS) : [];
    const cache = new Map<string, Topic | undefined>();
    const results = [];
    for (const a of answers) {
      const [subjectId, topicId, q] = String(a?.ref ?? '').split(':');
      const SK = topicSk(id(subjectId), id(topicId));
      if (!cache.has(SK)) cache.set(SK, await get<Topic>(userId, SK));
      results.push({ ref: a.ref, ...checkMcq(cache.get(SK)?.lesson?.mcqs[Number(q)], a.choice) });
    }
    const correct = results.filter((r) => r.correct).length;
    const day = `BLITZ#${today}`;
    const earnedToday = (await get<{ xp: number }>(userId, day))?.xp ?? 0;
    const xp = Math.max(0, Math.min(blitzXp(correct), BLITZ_DAILY_XP_CAP - earnedToday));
    if (xp > 0) {
      await put(userId, day, { xp: earnedToday + xp });
      await saveStats(userId, (s) => addGameXp(s, xp));
    }
    return { correct, total: results.length, xp, capped: xp < blitzXp(correct), results };
  },
});
