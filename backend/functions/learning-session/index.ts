import { randomUUID } from 'node:crypto';
import { get, put, saveStats, topicSk, update } from '../../shared/db';
import { HttpError, id, router } from '../../shared/http';
import { generateLesson, publicLesson } from '../../shared/lesson';
import { checkMcq } from '../../shared/quiz';
import { firstReview } from '../../shared/recall';
import { applyActivity, lessonXp } from '../../shared/rewards';
import { usageTracker } from '../../shared/usage';
import { hasCurrentLesson, type Topic } from '../../shared/types';

export const handler = router({
  'POST /sessions/start': async ({ userId, body }) => {
    const SK = topicSk(id(body.subjectId), id(body.topicId));
    const topic = await get<Topic>(userId, SK);
    if (!topic) throw new HttpError(404, 'Topic not found');

    let lesson = hasCurrentLesson(topic) ? topic.lesson : undefined; // generated once, then reused
    if (!lesson) {
      const usage = usageTracker(userId);
      try { lesson = await generateLesson(topic, usage.add); } finally { await usage.flush(); }
      await update(userId, SK, { lesson });
    }
    const sessionId = randomUUID();
    await put(userId, `SESSION#${sessionId}`, { sessionId, subjectId: topic.subjectId, topicId: topic.topicId, startedAt: Date.now(), state: 'open' });
    return { sessionId, title: topic.title, module: topic.module, firstTime: topic.status === 'new', lesson: publicLesson(lesson) };
  },

  /** Checks one lesson question. Only the first answer to each question counts towards XP. */
  'POST /sessions/mcq': async ({ userId, body }) => {
    const session = await get<any>(userId, `SESSION#${id(body.sessionId)}`);
    if (!session) throw new HttpError(404, 'Session not found');
    if (session.state !== 'open') throw new HttpError(409, 'This session is already finished');
    const topic = await get<Topic>(userId, topicSk(session.subjectId, session.topicId));
    const q = Number(body.q);
    const result = checkMcq(topic?.lesson?.mcqs[q], body.choice);
    const field = `mcq${q}`;
    if (session[field] === undefined) await update(userId, `SESSION#${session.sessionId}`, { [field]: result.correct ? 1 : 0 });
    return result;
  },

  'POST /sessions/complete': async ({ userId, body, today }) => {
    const sessionId = id(body.sessionId);
    const session = await get<any>(userId, `SESSION#${sessionId}`);
    if (!session) throw new HttpError(404, 'Session not found');
    if (session.state !== 'open') throw new HttpError(409, 'Session already completed');
    const answered = [0, 1, 2].map((q) => session[`mcq${q}`]);
    if (answered.some((a) => a === undefined)) throw new HttpError(400, 'Answer the 3 quiz questions first');

    await update(userId, `SESSION#${sessionId}`, { state: 'done', completedAt: new Date().toISOString() }, { name: 'state', equals: 'open' });
    const SK = topicSk(session.subjectId, session.topicId);
    const topic = await get<Topic>(userId, SK);
    const firstTime = topic?.status === 'new';
    if (firstTime) await update(userId, SK, { ...firstReview(today), learnedOn: today });
    const correct = answered.reduce((n: number, a: number) => n + a, 0);
    const xp = lessonXp(correct, firstTime);
    const stats = await saveStats(userId, (s) => applyActivity(s, today, 'session', xp));
    return { xp, correct, firstTime, stats };
  },
});
