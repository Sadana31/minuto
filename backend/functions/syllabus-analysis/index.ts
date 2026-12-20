import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { askJson } from '../../shared/bedrock';
import { dedupe, validateSyllabus, type DraftTopic } from '../../shared/validate';
import { chunk } from '../document-extraction/layout';

const s3 = new S3Client({});
const Bucket = process.env.BUCKET!;
const MAX_PDF_BYTES = 4.5 * 1024 * 1024; // Bedrock Converse document limit
const MAX_CHUNKS = 6; // cost guard

const instructions = (examNotes: string) => `Analyse this course material and list its study topics.
Merge repeated or overlapping topics, and combine small ones that fit in one short learning session.
At most 40 topics. Rate each from 1 to 5.
Return JSON:
{"modules":[{"module":"string","topics":[{"name":"string","summary":"2-3 sentences with the key facts from the material",
"importance":"high|medium|low","conceptual_importance":1,"breadth":1,"dependency":1,"relatedness":1,"exam_relevance":1,
"prerequisites":["names of other topics in this list"]}]}]}
${examNotes ? `Base exam_relevance on these past exam questions:\n<past_questions>\n${examNotes}\n</past_questions>` : 'No past papers were given.'}`;

export async function handler(input: any) {
  const check = (raw: unknown) => validateSyllabus(raw, !!input.examNotes);
  const read = async (Key: string) => (await s3.send(new GetObjectCommand({ Bucket, Key }))).Body!;
  let topics: DraftTopic[] = [];

  if (input.source === 'pdf') {
    const bytes = await (await read(input.key)).transformToByteArray();
    if (bytes.length > MAX_PDF_BYTES) throw new Error('Without Textract the PDF must be under 4.5 MB. Split or compress it.');
    topics = await askJson([
      { document: { format: 'pdf', name: 'syllabus', source: { bytes } } },
      { text: instructions(input.examNotes) },
    ], check, 9000);
  } else {
    const full = await (await read(input.textKey)).transformToString();
    if (!full.trim()) throw new Error('No readable text was found in this PDF');
    const parts = chunk(full);
    if (parts.length > MAX_CHUNKS) throw new Error('This document is too long. Upload one subject or unit at a time.');
    for (const part of parts) {
      topics.push(...await askJson([{ text: `<material>\n${part}\n</material>\n\n${instructions(input.examNotes)}` }], check, 9000));
    }
  }

  const topicsKey = `analysis/${input.userId}/${input.uploadId}.json`;
  await s3.send(new PutObjectCommand({ Bucket, Key: topicsKey, Body: JSON.stringify(dedupe(topics)), ContentType: 'application/json' }));
  return { userId: input.userId, uploadId: input.uploadId, subjectId: input.subjectId, topicsKey };
}
