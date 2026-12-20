import { TextractClient, StartDocumentAnalysisCommand, GetDocumentAnalysisCommand } from '@aws-sdk/client-textract';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { blocksToText } from './layout';

const textract = new TextractClient({});
const s3 = new S3Client({});
const Bucket = process.env.BUCKET!;
// Textract is not available on every account (see README), so "auto" falls back to Bedrock reading the PDF.
const MODE = process.env.EXTRACTION_MODE ?? 'auto';
const UNAVAILABLE = ['SubscriptionRequiredException', 'AccessDeniedException', 'OptInRequired', 'UnrecognizedClientException'];

/** Step Functions task. Called with action "start", then "check" until done. */
export async function handler(input: any) {
  if (input.action === 'start') {
    if (MODE === 'bedrock') return { ...input, done: true, source: 'pdf' };
    try {
      const r = await textract.send(new StartDocumentAnalysisCommand({
        DocumentLocation: { S3Object: { Bucket, Name: input.key } },
        FeatureTypes: ['LAYOUT'],
      }));
      return { ...input, action: 'check', jobId: r.JobId, done: false, attempts: 0 };
    } catch (e: any) {
      if (MODE === 'auto' && UNAVAILABLE.includes(e.name)) {
        console.warn(`Textract unavailable (${e.name}); Bedrock will read the PDF directly`);
        return { ...input, done: true, source: 'pdf' };
      }
      throw e;
    }
  }

  const blocks: any[] = [];
  let NextToken: string | undefined;
  do {
    const r: any = await textract.send(new GetDocumentAnalysisCommand({ JobId: input.jobId, NextToken }));
    if (r.JobStatus === 'IN_PROGRESS') {
      if (input.attempts >= 90) throw new Error('Textract took too long');
      return { ...input, done: false, attempts: input.attempts + 1 };
    }
    if (r.JobStatus === 'FAILED') throw new Error(`Textract failed: ${r.StatusMessage ?? 'unknown reason'}`);
    blocks.push(...(r.Blocks ?? []));
    NextToken = r.NextToken;
  } while (NextToken);

  const textKey = `extracted/${input.userId}/${input.uploadId}.txt`;
  await s3.send(new PutObjectCommand({ Bucket, Key: textKey, Body: blocksToText(blocks), ContentType: 'text/plain; charset=utf-8' }));
  return { ...input, done: true, source: 'text', textKey };
}
