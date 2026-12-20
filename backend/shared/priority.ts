import type { Features, Topic } from './types';

/** Initial design weights, not empirically established values. */
export const WEIGHTS = { C: 0.3, B: 0.25, D: 0.2, E: 0.15, R: 0.1 };

/** All features are 0..1. Without past papers (E === null) the other weights are rescaled to sum to 1. */
export function priorityScore(f: Features): number {
  let sum = 0, total = 0;
  for (const k of Object.keys(WEIGHTS) as (keyof Features)[]) {
    const v = f[k];
    if (v === null) continue;
    sum += WEIGHTS[k] * v;
    total += WEIGHTS[k];
  }
  return Math.round((sum / total) * 1000) / 1000;
}

/**
 * Coverage-first ordering: each round takes the best available topic from every module
 * (strongest module first), so no module has to be finished before another is touched.
 * A topic waits until its prerequisites have been placed.
 */
export function coverageOrder<T extends Pick<Topic, 'title' | 'module' | 'priority' | 'prerequisites'>>(topics: T[]): T[] {
  const key = (s: string) => s.trim().toLowerCase();
  const known = new Set(topics.map((t) => key(t.title)));
  const placed = new Set<string>();
  const remaining = [...topics].sort((a, b) => b.priority - a.priority);
  const out: T[] = [];
  const ready = (t: T) => t.prerequisites.every((p) => !known.has(key(p)) || placed.has(key(p)) || key(p) === key(t.title));
  const take = (t: T) => { out.push(t); placed.add(key(t.title)); remaining.splice(remaining.indexOf(t), 1); };

  while (remaining.length) {
    const served = new Set<string>();
    let progressed = false;
    for (;;) {
      const next = remaining.find((t) => !served.has(t.module) && ready(t));
      if (!next) break;
      served.add(next.module);
      take(next);
      progressed = true;
    }
    if (!progressed) take(remaining[0]); // circular prerequisites: break the cycle
  }
  return out;
}
