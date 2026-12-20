import { randomUUID } from 'node:crypto';
import { get, put, query } from '../../shared/db';
import { HttpError, id, router } from '../../shared/http';
import { normName, text } from '../../shared/validate';
import type { Topic } from '../../shared/types';

export const handler = router({
  'POST /subjects': async ({ userId, body }) => {
    const subjectName = text(body.subjectName, 120);
    if (!subjectName) throw new HttpError(400, 'Subject name is required');
    const examDate = /^\d{4}-\d{2}-\d{2}$/.test(body.examDate ?? '') ? body.examDate : undefined;

    // No duplicates: compare names ignoring case and extra spaces.
    const key = normName(subjectName);
    const existing = await query<{ subjectName: string }>(userId, 'SUBJECT#');
    const same = existing.find((s) => normName(s.subjectName) === key);
    if (same) throw new HttpError(409, `You already have a subject called "${same.subjectName}"`);
    const subject = { subjectId: randomUUID(), subjectName, examDate, createdAt: new Date().toISOString() };
    try { await put(userId, `NAMELOCK#${key}`, { subjectId: subject.subjectId }, true); } // stops two simultaneous requests creating the same name
    catch (e: any) { if (e.name === 'ConditionalCheckFailedException') throw new HttpError(409, `You already have a subject called "${subjectName}"`); throw e; }
    await put(userId, `SUBJECT#${subject.subjectId}`, subject);
    return subject;
  },
  'GET /subjects': async ({ userId }) => ({ subjects: await query(userId, 'SUBJECT#') }),
  'GET /subjects/{id}/topics': async ({ userId, params }) => {
    const subjectId = id(params.id);
    if (!(await get(userId, `SUBJECT#${subjectId}`))) throw new HttpError(404, 'Subject not found');
    const topics = await query<Topic>(userId, `TOPIC#${subjectId}#`);
    return { topics: topics.sort((a, b) => a.order - b.order).map(({ lesson, ...t }) => t) };
  },
});
