import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Brain, CalendarClock, Check, Play, Zap } from 'lucide-react';
import Blitz from '../components/Blitz';
import Confetti from '../components/Confetti';
import Mascot from '../components/Mascot';
import Mcq from '../components/Mcq';
import { ErrorNote, Loading, PageTitle } from '../components/Status';
import { useLoad } from '../hooks/useLoad';
import { api, type PublicMcq, type QuizResult, type RecallLesson } from '../services/api';
import { beep } from '../services/sfx';

type Q = PublicMcq & { q: number };

/** MCQ recall for one finished lesson. Answers are graded together at the end, on the server. */
function LessonQuiz({ lesson, onClose }: { lesson: RecallLesson; onClose: () => void }) {
  const [qs, setQs] = useState<Q[]>();
  const [i, setI] = useState(0);
  const [choices, setChoices] = useState<number[]>([]);
  const [result, setResult] = useState<QuizResult>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    api.quizStart(lesson.subjectId, lesson.topicId).then((r) => setQs(r.questions)).catch((e) => setError(e.message));
  }, [lesson.subjectId, lesson.topicId]);
  async function submit(all: number[]) {
    setBusy(true); setError('');
    try {
      const r = await api.quizSubmit(lesson.subjectId, lesson.topicId, all); setResult(r);
      if (r.score >= 70) { setBurst(Date.now()); beep('win'); } else beep('bad');
    } catch (e: any) { setError(e.message); }
    setBusy(false);
  }
  const pick = (id: number) => {
    const all = [...choices]; all[i] = id; setChoices(all); beep('tick');
    if (i + 1 < qs!.length) setI(i + 1); else submit(all);
  };

  if (!qs) return <div className="space-y-3"><ErrorNote text={error} />{!error && <Loading error="" />}<button className="btn-soft" onClick={onClose}>Back</button></div>;
  if (result) {
    return (
      <div className="space-y-4">
        <Confetti burst={burst} />
        <div className="card anim-pop space-y-2 text-center">
          <p className="text-5xl font-extrabold text-brand">{result.correct}<span className="text-ink/30">/{result.total}</span></p>
          <p className="font-bold">{result.score >= 70 ? 'Strong recall! 💪' : result.score >= 40 ? 'Getting there. Review it again soon.' : 'Tough one. A lesson refresher will help.'}</p>
          <p className="text-sm text-ink/60">
            {result.counted ? `+${result.xp} XP. Next review: ${result.nextReviewAt}.` : `Practice round: no XP, and your schedule stays as it was (next review ${result.nextReviewAt}).`}
          </p>
          <button className="btn mx-auto" onClick={onClose}>Back to recall</button>
        </div>
        {qs.map((q, k) => (
          <div key={q.q} className="card"><Mcq index={k} question={q.question} options={q.options} picked={choices[k]} reveal={result.results[k]} onPick={() => {}} disabled /></div>
        ))}
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <button className="btn-soft !p-2" onClick={onClose} aria-label="Leave quiz"><ArrowLeft size={18} /></button>
        <div className="flex-1"><p className="font-bold">{lesson.title}</p><div className="mt-1 h-2 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(100 * i) / qs.length}%` }} /></div></div>
        <span className="chip">{i + 1}/{qs.length}</span>
      </div>
      <div className="card anim-up" key={i}><Mcq index={i} question={qs[i].question} options={qs[i].options} onPick={pick} disabled={busy} /></div>
      <ErrorNote text={error} />
      {busy && <p className="text-center font-bold text-ink/60">Checking…</p>}
    </div>
  );
}

export default function Recall() {
  const { data, error, reload } = useLoad(api.recallLessons);
  const [mode, setMode] = useState<{ kind: 'list' } | { kind: 'blitz' } | { kind: 'quiz'; lesson: RecallLesson }>({ kind: 'list' });
  const [onlyDue, setOnlyDue] = useState(false);
  const back = () => { setMode({ kind: 'list' }); reload(); };

  if (mode.kind === 'blitz') return <div className="mx-auto max-w-3xl space-y-4"><button className="btn-soft" onClick={back}><ArrowLeft size={16} />Back to recall</button><Blitz /></div>;
  if (mode.kind === 'quiz') return <LessonQuiz lesson={mode.lesson} onClose={back} />;
  if (!data) return <Loading error={error} />;

  const lessons = data.lessons, due = lessons.filter((l) => l.due);
  const shown = onlyDue ? due : lessons;
  const bySubject = shown.reduce<Record<string, RecallLesson[]>>((m, l) => ((m[l.subjectName || 'Subject'] ??= []).push(l), m), {});
  return (
    <div>
      <PageTitle title="Recall" sub="Quick multiple-choice quizzes on lessons you have finished. Remembering is what makes it stick." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card anim-up"><Brain className="text-brand" /><p className="mt-1 text-3xl font-extrabold">{due.length}</p><p className="text-sm text-ink/55">due for review</p></div>
        <div className="card anim-up" style={{ animationDelay: '.05s' }}><Check className="text-ok" /><p className="mt-1 text-3xl font-extrabold">{lessons.length}</p><p className="text-sm text-ink/55">completed lessons</p></div>
        <button className="card lift anim-up flex cursor-pointer flex-col items-start bg-gradient-to-br from-sun/30 to-accent/20 text-left" style={{ animationDelay: '.1s' }} onClick={() => setMode({ kind: 'blitz' })}>
          <Zap className="text-sun" /><p className="mt-1 text-xl font-extrabold">Recall for 30 seconds</p><p className="text-sm text-ink/60">Quick-fire questions from everything you have learned</p>
        </button>
      </div>

      {lessons.length === 0
        ? <Mascot mood="sleepy" say="Nothing to recall yet. Finish a lesson first and it will show up here." />
        : (
          <div className="space-y-6">
            <div className="flex gap-2">
              <button className={onlyDue ? 'btn-soft' : 'btn'} onClick={() => setOnlyDue(false)}>All lessons</button>
              <button className={onlyDue ? 'btn' : 'btn-soft'} onClick={() => setOnlyDue(true)}>Due now ({due.length})</button>
            </div>
            {shown.length === 0 && <Mascot mood="happy" say="Nothing due. Your memory is up to date!" />}
            {Object.entries(bySubject).map(([subject, items]) => (
              <section key={subject} className="space-y-3">
                <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink/45">{subject}</h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {items.map((l) => (
                    <div key={l.topicId} className={`card lift flex items-center justify-between gap-3 ${l.due ? 'border-brand/50 ring-2 ring-brand/20' : ''}`}>
                      <div className="min-w-0">
                        <p className="truncate font-bold">{l.title}</p>
                        <p className="flex flex-wrap items-center gap-2 text-sm text-ink/55"><span>{l.module}</span>
                          {l.due ? <span className="chip anim-ring">due now</span> : <span className="flex items-center gap-1"><CalendarClock size={13} />{l.nextReviewAt}</span>}
                          {l.status === 'mastered' && <span className="chip !bg-ok/15 !text-ok">mastered</span>}
                          {l.recallScore !== undefined && <span>last {l.recallScore}%</span>}</p>
                      </div>
                      <button className={l.due ? 'btn' : 'btn-soft'} onClick={() => setMode({ kind: 'quiz', lesson: l })}><Play size={16} />Recall<ArrowRight size={14} /></button>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
    </div>
  );
}
