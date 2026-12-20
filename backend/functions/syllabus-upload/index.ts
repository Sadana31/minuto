import { randomUUID } from 'node:crypto';
import { PutObjectCommand, S3Client, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';
import { get, put, query, update } from '../../shared/db';
import { HttpError, id, router } from '../../shared/http';
import { text } from '../../shared/validate';

const s3 = new S3Client({ requestChecksumCalculation: 'WHEN_REQUIRED' });
const sfn = new SFNClient({});
const Bucket = process.env.BUCKET!;
const MAX_BYTES = 20 * 1024 * 1024;
const DAILY_LIMIT = Number(process.env.DAILY_UPLOAD_LIMIT ?? 5); // cost guard

export const handler = router({
  'POST /uploads': async ({ userId, body, today }) => {
    const subjectId = id(body.subjectId);
    const size = Number(body.size);
    if (!Number.isInteger(size) || size <= 0 || size > MAX_BYTES) throw new HttpError(400, 'Upload a PDF up to 20 MB');
    if (!(await get(userId, `SUBJECT#${subjectId}`))) throw new HttpError(404, 'Subject not found');
    const uploadId = randomUUID();
    const key = `uploads/${userId}/${uploadId}.pdf`;
    await put(userId, `UPLOAD#${uploadId}`, { uploadId, subjectId, key, status: 'AWAITING_UPLOAD', day: today });
    const url = await getSignedUrl(s3, new PutObjectCommand({ Bucket, Key: key, ContentType: 'application/pdf', ContentLength: size }), { expiresIn: 300 });
    return { uploadId, url };
  },

  'POST /syllabus/process': async ({ userId, body }) => {
    const uploadId = id(body.uploadId);
    const upload = await get<any>(userId, `UPLOAD#${uploadId}`);
    if (!upload) throw new HttpError(404, 'Upload not found');
    if (upload.status !== 'AWAITING_UPLOAD') throw new HttpError(409, 'This upload is already being processed');
    try { await s3.send(new HeadObjectCommand({ Bucket, Key: upload.key })); }
    catch { throw new HttpError(400, 'The file has not finished uploading'); }

    const day = new Date().toISOString().slice(0, 10);
    const used = (await query<any>(userId, 'UPLOAD#')).filter((u) => u.processedDay === day).length;
    if (used >= DAILY_LIMIT) throw new HttpError(429, `Limit of ${DAILY_LIMIT} documents a day reached`);

    await update(userId, `UPLOAD#${uploadId}`, { status: 'PROCESSING', processedDay: day }, { name: 'status', equals: 'AWAITING_UPLOAD' });
    await sfn.send(new StartExecutionCommand({
      stateMachineArn: process.env.STATE_MACHINE_ARN!,
      name: uploadId,
      input: JSON.stringify({ userId, uploadId, subjectId: upload.subjectId, key: upload.key, examNotes: text(body.examNotes, 8000) }),
    }));
    return { id: uploadId, status: 'PROCESSING' };
  },

  'GET /syllabus/{id}/status': async ({ userId, params }) => {
    const u = await get<any>(userId, `UPLOAD#${id(params.id)}`);
    if (!u) throw new HttpError(404, 'Upload not found');
    return { status: u.status, error: u.error, topicCount: u.topicCount };
  },
});
