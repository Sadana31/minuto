import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Upload } from 'lucide-react';
import CoverageRadar from '../components/CoverageRadar';
import { ErrorNote, Loading } from '../components/Status';
import { useLoad } from '../hooks/useLoad';
import { api } from '../services/api';

export default function Subject() {
  const id = useParams().id!;
  const { data, error, reload } = useLoad(async () => {
    const [{ topics }, progress, { subjects }] = await Promise.all([api.topics(id), api.progress(), api.subjects()]);
    return { topics, subject: progress.subjects.find((s) => s.subjectId === id), name: subjects.find((s) => s.subjectId === id)?.subjectName };
  }, [id]);
  const [file, setFile] = useState<File>();
  const [notes, setNotes] = useState('');
  const [step, setStep] = useState('');
  const [failed, setFailed] = useState('');
  const [busy, setBusy] = useState(false);

  async function upload(e: FormEvent) {
    e.preventDefault(); if (!file) return;
    setBusy(true); setFailed('');
    try { const n = await api.processSyllabus(id, file, notes, setStep); setStep(`Done: ${n} topics added.`); reload(); }
    catch (err: any) { setStep(''); setFailed(err.message); }
    setBusy(false);
  }

  if (!data) return <Loading error={error} />;
  const { topics, subject, name } = data;
  return (
    <div className="space-y-6">
      <div className="anim-up"><Link to="/subjects" className="mb-2 inline-flex items-center gap-1 text-sm font-bold text-brand"><ArrowLeft size={16} />All subjects</Link><h1 className="text-3xl font-bold sm:text-4xl">{name ?? subject?.subjectName}</h1></div>
      <div className="grid gap-6 lg:grid-cols-2">
        {topics.length > 0 && subject && (
          <section className="card anim-up">
            <h2 className="font-bold">Coverage radar</h2>
            <p className="text-sm text-ink/55">{subject.covered} of {subject.total} topics covered</p>
            <CoverageRadar modules={subject.modules} />
          </section>
        )}
        <form onSubmit={upload} className="card anim-up h-fit space-y-3">
          <h2 className="flex items-center gap-2 font-bold"><Upload size={18} />{topics.length ? 'Replace the syllabus' : 'Upload your syllabus'}</h2>
          <input type="file" accept="application/pdf" aria-label="Syllabus PDF" className="field" onChange={(e) => setFile(e.target.files?.[0])} />
          <textarea className="field" rows={3} placeholder="Optional: paste past exam questions" aria-label="Past exam questions" value={notes} onChange={(e) => setNotes(e.target.value)} />
          {step && <p className="text-sm font-semibold">{step}</p>}
          <ErrorNote text={failed} />
          <button className="btn" disabled={!file || busy}>{busy ? 'Working…' : 'Analyse'}</button>
        </form>
      </div>
      {topics.length > 0 && (
        <section className="card anim-up">
          <h2 className="mb-2 font-bold">Study order</h2>
          <ol className="divide-y divide-ink/10">
            {topics.map((t, i) => (
              <li key={t.topicId}>
                <Link to={`/session/${t.subjectId}/${t.topicId}`} className="flex items-center justify-between gap-3 rounded-xl py-3 transition hover:bg-brand-soft sm:px-2">
                  <span className="font-semibold">{i + 1}. {t.title}<span className="block text-sm font-normal text-ink/55">{t.module} · {t.importance} importance</span></span>
                  <span className="flex items-center gap-3"><span className="text-right text-sm font-bold text-brand">{Math.round(t.priority * 100)}<span className="block text-xs font-semibold text-ink/40">{t.status}</span></span><Play size={16} className="text-brand" /></span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
      {subject && subject.upcoming.length > 0 && (
        <section className="card anim-up">
          <h2 className="mb-2 font-bold">Recall schedule</h2>
          {[...subject.upcoming].sort((a, b) => a.date.localeCompare(b.date)).map((u) => (
            <p key={u.title} className="flex justify-between py-1 text-sm"><span>{u.title}</span><span className="text-ink/55">{u.date}</span></p>
          ))}
        </section>
      )}
    </div>
  );
}
