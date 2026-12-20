import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Brain, CheckCircle2, Layers, Lightbulb, PenLine, Sparkles, TriangleAlert } from 'lucide-react';
import Confetti from '../components/Confetti';
import Flashcards from '../components/Flashcards';
import Mascot from '../components/Mascot';
import Mcq from '../components/Mcq';
import SpeakButton from '../components/Speak';
import { ErrorNote, Loading } from '../components/Status';
import { api, type Grade, type McqResult, type Started } from '../services/api';
import { beep } from '../services/sfx';

const STEPS = [{ label: 'Warm-up', icon: Brain }, { label: 'Learn', icon: BookOpen }, { label: 'Flashcards', icon: Layers }, { label: 'Quiz', icon: Sparkles }, { label: 'Write', icon: PenLine }];

export default function Session() {
  const { subjectId, topicId } = useParams() as { subjectId: string; topicId: string };
  const [s, setS] = useState<Started>();
  const [step, setStep] = useState(0);
  const [warm, setWarm] = useState('');
  const [picks, setPicks] = useState<Record<number, { choice: number; res: McqResult }>>({});
  const [answer, setAnswer] = useState('');
  const [grade, setGrade] = useState<Grade>();
  const [done, setDone] = useState<{ xp: number; correct: number; firstTime: boolean }>();
  const [burst, setBurst] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const once = useRef('');

  useEffect(() => {
    if (once.current === topicId) return; // React StrictMode would otherwise start two sessions
    once.current = topicId;
    api.start(subjectId, topicId).then(setS).catch((e) => setError(e.message));
  }, [subjectId, topicId]);

  if (!s) return <div className="space-y-4"><p className="text-center font-bold text-ink/60">Getting your lesson ready… the first time can take a few seconds.</p><Loading error={error} /></div>;
  const L = s.lesson;
  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(''); try { await fn(); } catch (e: any) { setError(e.message); } setBusy(false); };
  const answered = Object.keys(picks).length;
  const correct = Object.values(picks).filter((p) => p.res.correct).length;
  const go = (n: number) => { setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const pick = (q: number, choice: number) => run(async () => {
    const res = await api.checkMcq(s.sessionId, q, choice);
    setPicks((p) => ({ ...p, [q]: { choice, res } })); beep(res.correct ? 'ok' : 'bad');
  });
  const finish = () => run(async () => { const r = await api.complete(s.sessionId); setDone(r); setBurst(Date.now()); beep('win'); });

  const fullText = [L.overview, ...L.sections.map((x) => `${x.heading}. ${x.body}`), 'Key points.', ...L.keyPoints, `Example. ${L.example}`, `Analogy. ${L.analogy}`, `Summary. ${L.summary}`].join(' ');

  if (done) {
    return (
      <div className="mx-auto max-w-xl space-y-6 text-center">
        <Confetti burst={burst} />
        <div className="anim-pop flex justify-center"><Mascot mood="happy" size={96} say={done.firstTime ? 'Lesson complete! Nice work.' : 'Great review!'} /></div>
        <div className="card anim-up space-y-2">
          <p className="text-5xl font-extrabold text-brand">+{done.xp} XP</p>
          <p className="font-semibold text-ink/70">You got {done.correct} of 3 quiz questions right first try.</p>
          {done.firstTime && <p className="text-sm text-ink/55">Your first recall is scheduled for tomorrow.</p>}
        </div>
        <div className="flex flex-wrap justify-center gap-3"><Link to="/" className="btn">Back to today</Link><Link to="/recall" className="btn-soft">Try a 30-second blitz</Link><Link to="/arcade" className="btn-soft">Play in the Arcade</Link></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="anim-up">
        <Link to="/" className="mb-2 inline-flex items-center gap-1 text-sm font-bold text-brand"><ArrowLeft size={16} />Back</Link>
        <p className="text-sm font-extrabold uppercase tracking-wide text-ink/45">{s.module}</p>
        <h1 className="text-3xl font-bold sm:text-4xl">{s.title}</h1>
      </div>

      <nav aria-label="Lesson steps" className="flex gap-2 overflow-x-auto pb-1">
        {STEPS.map(({ label, icon: Icon }, i) => (
          <button key={label} onClick={() => go(i)} aria-current={i === step}
            className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold transition ${i === step ? 'bg-brand text-white shadow-md' : i < step ? 'bg-ok/15 text-ok' : 'bg-ink/5 text-ink/60 hover:bg-brand-soft'}`}>
            {i < step ? <CheckCircle2 size={16} /> : <Icon size={16} />}{label}
          </button>
        ))}
      </nav>

      {step === 0 && (
        <section className="card anim-up space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Brain className="text-brand" />Warm-up</h2>
          <p className="text-lg font-semibold">{L.recallPrompt}</p>
          <p className="text-sm text-ink/55">Jot down what you remember. It is only for you, and getting it wrong is part of learning.</p>
          <textarea className="field" rows={3} placeholder="Type what you remember…" aria-label="Warm-up notes" value={warm} onChange={(e) => setWarm(e.target.value)} />
        </section>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="card anim-up flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-lg text-lg">{L.overview}</p>
            <SpeakButton id="lesson" text={fullText} label="Listen to the whole lesson" />
          </div>
          {L.sections.map((x, i) => (
            <section key={x.heading} className="card anim-up" style={{ animationDelay: `${i * 0.06}s` }}>
              <div className="mb-2 flex items-start justify-between gap-3"><h2 className="text-xl font-bold"><span className="mr-2 text-brand">{i + 1}.</span>{x.heading}</h2><SpeakButton id={`sec-${i}`} text={`${x.heading}. ${x.body}`} compact /></div>
              <p className="leading-relaxed text-ink/85">{x.body}</p>
            </section>
          ))}
          <section className="card anim-up"><h2 className="mb-2 text-xl font-bold">Key points</h2><ul className="space-y-2">{L.keyPoints.map((k) => <li key={k} className="flex gap-2"><CheckCircle2 size={20} className="mt-0.5 shrink-0 text-ok" />{k}</li>)}</ul></section>
          <div className="grid gap-4 sm:grid-cols-2">
            <section className="card anim-up bg-brand-soft"><h2 className="mb-1 flex items-center gap-2 font-bold"><PenLine size={18} className="text-brand" />Worked example</h2><p>{L.example}</p></section>
            <section className="card anim-up bg-sun/15"><h2 className="mb-1 flex items-center gap-2 font-bold"><Lightbulb size={18} className="text-sun" />Think of it like this</h2><p>{L.analogy}</p></section>
          </div>
          {L.commonMistakes.length > 0 && <section className="card anim-up"><h2 className="mb-2 flex items-center gap-2 font-bold"><TriangleAlert size={18} className="text-bad" />Common mistakes</h2><ul className="list-disc space-y-1 pl-5">{L.commonMistakes.map((m) => <li key={m}>{m}</li>)}</ul></section>}
          {L.funFact && <section className="card anim-up border-accent/40"><p><span className="mr-2 text-xl">✨</span><strong>Fun fact: </strong>{L.funFact}</p></section>}
          <section className="card anim-up"><h2 className="mb-1 font-bold">In short</h2><p>{L.summary}</p></section>
        </div>
      )}

      {step === 2 && <section className="anim-up space-y-3"><h2 className="text-xl font-bold">Flashcards</h2><p className="text-ink/60">Flip each card, then mark whether you knew it.</p><Flashcards cards={L.flashcards} /></section>}

      {step === 3 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Quick quiz</h2><span className="chip">{answered}/3 answered{answered > 0 && ` · ${correct} right`}</span></div>
          {L.mcqs.map((m) => (
            <div key={m.q} className="card anim-up">
              <Mcq index={m.q} question={m.question} options={m.options} picked={picks[m.q]?.choice} reveal={picks[m.q]?.res} disabled={busy} onPick={(c) => pick(m.q, c)} />
            </div>
          ))}
        </section>
      )}

      {step === 4 && (
        <section className="card anim-up space-y-3">
          <h2 className="text-xl font-bold">Explain it in your own words</h2>
          <p className="text-lg font-semibold">{L.question}</p>
          <textarea className="field" rows={4} aria-label="Your answer" placeholder="Write 2 to 4 sentences…" value={answer} onChange={(e) => setAnswer(e.target.value)} />
          <button className="btn-soft" disabled={!answer.trim() || busy} onClick={() => run(async () => setGrade(await api.answer(subjectId, topicId, answer)))}>{busy ? 'Checking…' : 'Check my answer'}</button>
          {grade && <div className="anim-pop space-y-1 rounded-2xl bg-brand-soft p-4 text-sm"><p><strong className="text-lg">{grade.score}/100</strong> {grade.feedback}</p><p className="text-ink/65"><strong>Model answer:</strong> {grade.modelAnswer}</p></div>}
        </section>
      )}

      <ErrorNote text={error} />
      <div className="flex items-center justify-between gap-3">
        <button className="btn-soft" disabled={step === 0} onClick={() => go(step - 1)}><ArrowLeft size={18} />Back</button>
        {step < STEPS.length - 1
          ? <button className="btn" onClick={() => go(step + 1)}>Next<ArrowRight size={18} /></button>
          : <button className="btn !bg-ok" disabled={answered < 3 || busy} onClick={finish}>{answered < 3 ? 'Answer the 3 quiz questions to finish' : 'Finish lesson'}<CheckCircle2 size={18} /></button>}
      </div>
    </div>
  );
}
