import { allTopics, get, getStats, put, query, saveStats } from '../../shared/db';
import { HttpError, router } from '../../shared/http';
import { addGameXp, BADGES, liveStreak } from '../../shared/rewards';
import { hasCurrentLesson } from '../../shared/types';
import { shuffle } from '../../shared/validate';
import { utcDay } from '../../shared/usage';

const DAILY_UPLOAD_LIMIT = Number(process.env.DAILY_UPLOAD_LIMIT ?? 5);
const SPIN_PRIZES = [5, 10, 15, 20, 25];

/** Gives XP once per day per game: the first put wins, later ones are refused. */
async function oncePerDay(userId: string, SK: string): Promise<boolean> {
  try { await put(userId, SK, { at: Date.now() }, true); return true; }
  catch (e: any) { if (e.name === 'ConditionalCheckFailedException') return false; throw e; }
}

export const handler = router({
  'GET /progress': async ({ userId }) => {
    const [subjects, topics] = await Promise.all([query<any>(userId, 'SUBJECT#'), allTopics(userId)]);
    return {
      subjects: subjects.map((s) => {
        const mine = topics.filter((t) => t.subjectId === s.subjectId);
        const names = [...new Set(mine.map((t) => t.module))];
        return {
          subjectId: s.subjectId, subjectName: s.subjectName,
          total: mine.length, covered: mine.filter((t) => t.status !== 'new').length,
          modules: names.map((module) => {
            const m = mine.filter((t) => t.module === module);
            return { module, coverage: Math.round((100 * m.filter((t) => t.status !== 'new').length) / m.length) };
          }),
          upcoming: mine.filter((t) => t.nextReviewAt).map((t) => ({ title: t.title, date: t.nextReviewAt })),
        };
      }),
    };
  },

  'GET /rewards': async ({ userId, today }) => {
    const s = await getStats(userId);
    return {
      xp: s.xp, currentStreak: liveStreak(s, today), longestStreak: s.longestStreak,
      activeToday: s.lastActiveDate === today, sessions: s.sessions, recalls: s.recalls, games: s.games ?? 0,
      badges: BADGES.map(({ id, name, how }) => ({ id, name, how, unlocked: s.badges.includes(id) })),
    };
  },

  /** How much of the app's own limits is left today. AWS account limits are in the AWS console (see README). */
  'GET /usage': async ({ userId }) => {
    const day = utcDay();
    const [uploads, usage, topics] = await Promise.all([query<any>(userId, 'UPLOAD#'), get<any>(userId, `USAGE#${day}`), allTopics(userId)]);
    const used = uploads.filter((u) => u.processedDay === day).length;
    return {
      day,
      documents: { used, limit: DAILY_UPLOAD_LIMIT, left: Math.max(0, DAILY_UPLOAD_LIMIT - used) },
      ai: { callsToday: usage?.calls ?? 0, inputTokensToday: usage?.inputTokens ?? 0, outputTokensToday: usage?.outputTokens ?? 0 },
      lessonsGenerated: topics.filter(hasCurrentLesson).length, topics: topics.length,
    };
  },

  'GET /games/status': async ({ userId, today }) => {
    const [spin, match] = await Promise.all([get(userId, `SPIN#${today}`), get(userId, `GAME#${today}#match`)]);
    return { spunToday: !!spin, matchRewarded: !!match };
  },

  /** Flashcard term/definition pairs from lessons already studied, for Memory Match. */
  'GET /games/pairs': async ({ userId }) => {
    const topics = (await allTopics(userId)).filter((t) => t.status !== 'new' && hasCurrentLesson(t));
    const pairs = topics.flatMap((t) => t.lesson!.flashcards.map((f) => ({ topic: t.title, term: f.front, def: f.back })));
    return { pairs: shuffle(pairs).slice(0, 6) };
  },

  'POST /games/match/reward': async ({ userId, body, today }) => {
    const pairs = Number(body.pairs), moves = Number(body.moves);
    if (!Number.isInteger(pairs) || pairs < 3 || pairs > 8 || !Number.isInteger(moves) || moves < pairs || moves > 200) throw new HttpError(400, 'Invalid game result');
    if (!(await oncePerDay(userId, `GAME#${today}#match`))) return { xp: 0, already: true };
    const xp = Math.round(Math.max(3, Math.min(15, pairs * 2 - Math.max(0, moves - pairs * 2) / 2)));
    await saveStats(userId, (s) => addGameXp(s, xp));
    return { xp, already: false };
  },

  'POST /games/spin': async ({ userId, today }) => {
    if (!(await oncePerDay(userId, `SPIN#${today}`))) throw new HttpError(409, 'You already spun today. Come back tomorrow!');
    const xp = SPIN_PRIZES[Math.floor(Math.random() * SPIN_PRIZES.length)];
    await saveStats(userId, (s) => addGameXp(s, xp));
    return { xp };
  },
});
