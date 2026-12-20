import { get, put, query, allTopics } from '../../shared/db';
import { router } from '../../shared/http';
import { pickNewTopics } from '../../shared/scheduler';
import { hasCurrentLesson, type Topic } from '../../shared/types';

const card = ({ lesson, features, ...t }: Topic) => t;

/** Today's plan is chosen once and stored, so it stays the same all day. No Bedrock call here. */
export const handler = router({
  'GET /daily-plan': async ({ userId, today }) => {
    const [subjects, topics] = await Promise.all([query<any>(userId, 'SUBJECT#'), allTopics(userId)]);
    const plans = [];
    for (const s of subjects) {
      const mine = topics.filter((t) => t.subjectId === s.subjectId);
      if (!mine.length) continue;
      const SK = `PLAN#${today}#${s.subjectId}`;
      let ids = (await get<{ topicIds: string[] }>(userId, SK))?.topicIds;
      // Re-plan if the syllabus was replaced after today's plan was made.
      if (!ids || !ids.some((i) => mine.some((t) => t.topicId === i))) {
        ids = pickNewTopics(mine, today, s.examDate).map((t) => t.topicId);
        if (ids.length) await put(userId, SK, { date: today, subjectId: s.subjectId, topicIds: ids });
      }
      const planned = ids.flatMap((i) => mine.filter((t) => t.topicId === i));
      const next = mine.filter((t) => t.status === 'new' && !ids!.includes(t.topicId)).sort((a, b) => a.order - b.order)[0];
      plans.push({
        subjectId: s.subjectId, subjectName: s.subjectName, examDate: s.examDate,
        topics: planned.map(card), bonus: next ? card(next) : null,
      });
    }
    // Only lessons that have the new MCQ quiz can be recalled, so only those are counted as due.
    const due = topics.filter((t) => t.nextReviewAt && t.nextReviewAt <= today && hasCurrentLesson(t)).length;
    return { date: today, plans, recallDue: due };
  },
});
