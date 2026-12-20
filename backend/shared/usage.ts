import { increment } from './db';
import type { Usage } from './bedrock';

export const utcDay = () => new Date().toISOString().slice(0, 10);

/** Counts Bedrock calls and tokens per user per day so the app can show how much has been used. */
export function usageTracker(userId: string) {
  const total = { calls: 0, inputTokens: 0, outputTokens: 0 };
  return {
    add: (u: Usage) => { total.calls++; total.inputTokens += u.input; total.outputTokens += u.output; },
    async flush() {
      if (!total.calls) return;
      try { await increment(userId, `USAGE#${utcDay()}`, total); } catch (e) { console.warn('Could not record usage', e); }
    },
  };
}
