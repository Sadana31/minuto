import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, Timer, X, Zap } from 'lucide-react';
import Confetti from './Confetti';
import Mcq from './Mcq';
import { ErrorNote } from './Status';
import { api, type BlitzQuestion, type BlitzResult } from '../services/api';
import { beep } from '../services/sfx';

/** 30-second blitz: answer as many questions from your studied lessons as you can. Graded on the server at the end. */
export default function Blitz() {
  const [phase, setPhase] = useState<'idle' | 'loading' | 'ready' | 'play' | 'grading' | 'done'>('idle');
  const [qs, setQs] = useState<BlitzQuestion[]>([]);
  const [seconds, setSeconds] = useState(30);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(30);
  const [result, setResult] = useState<BlitzResult>();
  const [error, setError] = useState('');
  const [burst, setBurst] = useState(0);
  const answers = useRef<{ ref: string; choice: number }[]>([]);
  const finished = useRef(false);

  async function load() {
    setPhase('loading'); setError(''); setResult(undefined);
    try { const r = await api.blitzStart(); setQs(r.questions); setSeconds(r.seconds); setPhase('ready'); }
    catch (e: any) { setError(e.message); setPhase('idle'); }
  }

  const finish = useCallback(async () => {
    if (finished.current) return;
    finished.current = true; setPhase('grading');
    try {
      const r = await api.blitzSubmit(answers.current); setResult(r); setPhase('done');
      if (r.total && r.correct / r.total >= 0.6) { setBurst(Date.now()); beep('win'); }
    } catch (e: any) { setError(e.message); setPhase('idle'); }
  }, []);

  function begin() { answers.current = []; finished.current = false; setI(0); setLeft(seconds); setPhase('play'); }

  useEffect(() => {
    if (phase !== 'play') return;
    const end = Date.now() + seconds * 1000;
    const id = setInterval(() => { const l = Math.max(0, (end - Date.now()) / 1000); setLeft(l); if (l <= 0) { clearInterval(id); finish(); } }, 100);
    return () => clearInterval(id);
  }, [phase, seconds, finish]);

  const pick = useCallback((choice: number) => {
    answers.current.push({ ref: qs[i].ref, choice }); beep('tick');
    if (i + 1 >= qs.length) finish(); else setI(i + 1);
  }, [qs, i, finish]);

  const pct = (100 * left) / seconds;
  if (phase === 'idle' || phase === 'loading') {
    return (
      <div className="card space-y-3 text-center">
        <Zap className="mx-auto text-sun" size={40} /><h3 className="text-2xl font-bold">30-second blitz</h3>
        <p className="text-ink/60">Race the clock with questions from lessons you have finished. No peeking, you see the answers at the end.</p>
        <ErrorNote text={error} />
        <button className="btn" disabled={phase === 'loading'} onClick={load}>{phase === 'loading' ? 'Shuffling questions…' : 'Get ready'}</button>
      </div>
    );
  }
  if (phase === 'ready') {
    return qs.length === 0
      ? <div className="card text-center"><p className="text-3xl">📚</p><p className="font-bold">Finish a lesson first, then come back to blitz it.</p></div>
      : <div className="card anim-pop space-y-3 text-center"><Timer className="mx-auto text-brand" size={40} /><h3 className="text-2xl font-bold">{qs.length} questions · {seconds} seconds</h3><p className="text-ink/60">Tip: press 1 to 4 on your keyboard to answer faster.</p><button className="btn anim-ring" onClick={begin}>Start!</button></div>;
  }
  if (phase === 'play') {
    return (
      <div className="card space-y-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-lg font-bold text-brand">{Math.ceil(left)}s</span>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-ink/10"><div className={`h-3 rounded-full transition-[width] duration-100 ${left < 8 ? 'bg-bad' : 'bg-brand'}`} style={{ width: `${pct}%` }} /></div>
          <span className="chip">{i + 1}/{qs.length}</span>
        </div>
        <Mcq key={qs[i].ref} question={qs[i].question} options={qs[i].options} onPick={pick} />
      </div>
    );
  }
  if (phase === 'grading') return <div className="card text-center font-bold">Checking your answers…</div>;
  return (
    <div className="space-y-4">
      <Confetti burst={burst} />
      <div className="card anim-pop space-y-2 text-center">
        <p className="text-5xl font-extrabold text-brand">{result!.correct}<span className="text-ink/30">/{result!.total}</span></p>
        <p className="font-bold">{result!.xp > 0 ? `+${result!.xp} XP` : result!.capped ? 'Daily blitz XP limit reached. Still great practice!' : 'No XP this time. Try again!'}</p>
        <button className="btn mx-auto" onClick={load}><RotateCcw size={16} />Go again</button>
      </div>
      <div className="card space-y-2">
        <h3 className="font-bold">Review</h3>
        {result!.results.map((r, k) => {
          const q = qs[k];
          return (
            <details key={r.ref} className="rounded-2xl bg-ink/5 p-3">
              <summary className="flex cursor-pointer items-center gap-2 font-semibold">{r.correct ? <Check size={18} className="text-ok" /> : <X size={18} className="text-bad" />}{q.question}</summary>
              <p className="mt-2 text-sm"><strong>Answer:</strong> {q.options.find((o) => o.id === r.answerIndex)?.text}. {r.explanation}</p>
            </details>
          );
        })}
      </div>
    </div>
  );
}
