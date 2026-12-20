import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverageOrder, priorityScore } from '../shared/priority';
import { topicsPerDay } from '../shared/scheduler';
import { firstReview, nextReview } from '../shared/recall';
import { applyActivity, emptyStats, liveStreak } from '../shared/rewards';
import { dedupe, parseJson, validateSyllabus } from '../shared/validate';
import { localDate } from '../shared/dates';
import { blocksToText, chunk } from '../functions/document-extraction/layout';

test('priority uses the weights and rescales without exam data', () => {
  assert.equal(priorityScore({ C: 1, B: 0, D: 0, E: 0, R: 0 }), 0.3);
  assert.equal(priorityScore({ C: 1, B: 1, D: 1, E: null, R: 1 }), 1);
});

test('every module is touched before any module gets a second topic; prerequisites come first', () => {
  const t = (title: string, module: string, priority: number, prerequisites: string[] = []) => ({ title, module, priority, prerequisites });
  const order = coverageOrder([t('a1', 'A', 0.9), t('a2', 'A', 0.8), t('b1', 'B', 0.2), t('c1', 'C', 0.5, ['c0']), t('c0', 'C', 0.1)]).map((x) => x.title);
  assert.deepEqual(order.slice(0, 3), ['a1', 'b1', 'c0']);
  assert.ok(order.indexOf('c0') < order.indexOf('c1'));
});

test('circular prerequisites still terminate', () => {
  const out = coverageOrder([{ title: 'x', module: 'A', priority: 1, prerequisites: ['y'] }, { title: 'y', module: 'A', priority: 0.5, prerequisites: ['x'] }]);
  assert.equal(out.length, 2);
});

test('daily load follows the exam date', () => {
  assert.equal(topicsPerDay(20, '2026-12-08'), 1);
  assert.equal(topicsPerDay(20, '2026-12-08', '2026-12-18'), 3);
  assert.equal(topicsPerDay(0, '2026-12-08', '2026-12-18'), 0);
});

test('recall falls on days 1, 3, 7 and 14, and resets on a poor answer', () => {
  let s = firstReview('2026-01-01');
  const dates = [s.nextReviewAt];
  for (let i = 0; i < 3; i++) { s = nextReview(s.reviewStage, 90, s.nextReviewAt); dates.push(s.nextReviewAt); }
  assert.deepEqual(dates, ['2026-01-02', '2026-01-04', '2026-01-08', '2026-01-15']);
  assert.equal(nextReview(s.reviewStage, 90, s.nextReviewAt).status, 'mastered');
  assert.equal(nextReview(3, 10, '2026-01-01').reviewStage, 0);
});

test('streaks grow daily, do not double count, and lapse', () => {
  let s = applyActivity(emptyStats(), '2026-01-01', 'session', 10);
  s = applyActivity(s, '2026-01-01', 'recall', 5);
  s = applyActivity(s, '2026-01-02', 'session', 10);
  assert.equal(s.currentStreak, 2);
  assert.equal(s.xp, 25);
  assert.equal(liveStreak(s, '2026-01-03'), 2);
  assert.equal(liveStreak(s, '2026-01-04'), 0);
});

test('model output is validated and deduplicated', () => {
  const raw = parseJson('```json\n{"modules":[{"module":"M","topics":[{"name":"CPU Scheduling","breadth":99},{"name":"cpu scheduling"},{"name":""}]}]}\n```');
  const topics = dedupe(validateSyllabus(raw, false));
  assert.equal(topics.length, 1);
  assert.equal(topics[0].features.B, 1);
  assert.throws(() => validateSyllabus({ modules: [] }, false));
});

test('dates respect the timezone', () => {
  assert.equal(localDate('Asia/Calcutta', new Date('2026-12-07T20:00:00Z')), '2026-12-08');
});

test('Textract blocks become text with headings, and long text is chunked', () => {
  const out = blocksToText([
    { BlockType: 'LAYOUT_TITLE', Relationships: [{ Type: 'CHILD', Ids: ['1'] }] },
    { BlockType: 'LINE', Id: '1', Page: 1, Text: 'Processes' },
    { BlockType: 'LINE', Id: '2', Page: 1, Text: 'A program in execution.' },
  ]);
  assert.match(out, /\[Page 1\]\n## Processes\nA program/);
  assert.equal(chunk('aaaa\nbbbb\ncccc', 6).length, 3);
});

import { checkMcq, publicMcq, quizScore, blitzXp } from '../shared/quiz';
import { lessonXp, addGameXp } from '../shared/rewards';
import { normName, shuffle, validateLessonContent, validateLessonQuiz } from '../shared/validate';

const rawQuiz = (n = 3) => ({
  mcqs: Array.from({ length: n }, (_, i) => ({ question: `Q${i}`, options: ['right', 'b', 'c', 'd'], answerIndex: 0, explanation: 'because' })),
  flashcards: [1, 2, 3, 4, 5].map((i) => ({ front: `term${i}`, back: `def${i}` })),
  question: 'Explain it', modelAnswer: 'It is so',
});

test('quiz validation needs exactly 3 good MCQs and keeps the right answer after shuffling', () => {
  const q = validateLessonQuiz(rawQuiz(), () => 0.3);
  assert.equal(q.mcqs.length, 3);
  for (const m of q.mcqs) assert.equal(m.options[m.answerIndex], 'right');
  assert.throws(() => validateLessonQuiz(rawQuiz(2)));
  const bad = rawQuiz(); bad.mcqs[0].options = ['a', 'a', 'c', 'd'];
  assert.throws(() => validateLessonQuiz(bad));
  const outOfRange = rawQuiz(); outOfRange.mcqs[1].answerIndex = 7;
  assert.throws(() => validateLessonQuiz(outOfRange));
});

test('lesson content needs an overview and at least two sections', () => {
  const ok = validateLessonContent({ overview: 'o', sections: [{ heading: 'h', body: 'b' }, { heading: 'h2', body: 'b2' }], keyPoints: ['k'] });
  assert.equal(ok.sections.length, 2);
  assert.throws(() => validateLessonContent({ overview: 'o', sections: [{ heading: 'h', body: 'b' }] }));
});

test('the browser never receives MCQ answers, and answers are checked on the server', () => {
  const m = { question: 'Q', options: ['x', 'y', 'z', 'w'], answerIndex: 2, explanation: 'e' };
  const pub = publicMcq(m, () => 0.5);
  assert.ok(!('answerIndex' in pub) && !JSON.stringify(pub).includes('"e"'));
  assert.deepEqual(pub.options.map((o) => o.id).sort(), [0, 1, 2, 3]);
  assert.equal(checkMcq(m, 2).correct, true);
  assert.equal(checkMcq(m, 1).correct, false);
  assert.throws(() => checkMcq(m, 9));
  assert.throws(() => checkMcq(undefined, 0));
});

test('scores, XP and shuffling', () => {
  assert.equal(quizScore(2, 3), 67);
  assert.equal(blitzXp(4), 8);
  assert.equal(blitzXp(50), 20);
  assert.equal(lessonXp(3, true), 19);
  assert.equal(lessonXp(3, false), 3);
  assert.deepEqual(shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
  const s = addGameXp(emptyStats(), 10);
  assert.equal(s.xp, 10);
  assert.equal(s.currentStreak, 0);
  assert.ok(s.badges.includes('gamer'));
});

test('subject names match ignoring case and extra spaces', () => {
  assert.equal(normName('  Operating   Systems '), normName('operating systems'));
  assert.notEqual(normName('Operating Systems'), normName('Operating Systems 2'));
});
