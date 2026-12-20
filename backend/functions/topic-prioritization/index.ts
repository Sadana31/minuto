import { randomUUID } from 'node:crypto';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { putAll, query, removeAll, topicSk, update } from '../../shared/db';
import { coverageOrder, priorityScore } from '../../shared/priority';
import type { DraftTopic } from '../../shared/validate';

const s3 = new S3Client({});

/** Last Step Functions task: score, order and save. Also records failures. */
export async function handler(input: any) {
  const { userId, uploadId, subjectId } = input;
  if (input.error) {
    let message = 'Processing failed';
    try { message = JSON.parse(input.error.Cause).errorMessage ?? message; } catch { /* keep default */ }
    await update(userId, `UPLOAD#${uploadId}`, { status: 'FAILED', error: message.slice(0, 300) });
    return;
  }
  const body = await (await s3.send(new GetObjectCommand({ Bucket: process.env.BUCKET!, Key: input.topicsKey }))).Body!.transformToString();
  const drafts = JSON.parse(body) as DraftTopic[];
  const ordered = coverageOrder(drafts.map((t) => ({ ...t, priority: priorityScore(t.features) })));

  // A new document replaces topics not yet studied. Studied topics and their recall history are kept.
  const existing = await query<{ SK: string; title: string; status: string }>(userId, `TOPIC#${subjectId}#`);
  const studied = new Set(existing.filter((t) => t.status !== 'new').map((t) => t.title.toLowerCase()));
  const rows = ordered.filter((t) => !studied.has(t.title.toLowerCase())).map((t, order) => {
    const topicId = randomUUID();
    return { ...t, SK: topicSk(subjectId, topicId), topicId, subjectId, order, status: 'new' as const };
  });
  await putAll(userId, rows);
  await removeAll(userId, existing.filter((t) => t.status === 'new').map((t) => t.SK));
  await update(userId, `UPLOAD#${uploadId}`, { status: 'COMPLETE', topicCount: rows.length });
}
