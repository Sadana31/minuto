import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Plus } from 'lucide-react';
import { ErrorNote, Loading, PageTitle } from '../components/Status';
import { useLoad } from '../hooks/useLoad';
import { api } from '../services/api';
import { normName } from '../services/level';

export default function Subjects() {
  const { data, error, reload } = useLoad(async () => {
    const [{ subjects }, progress] = await Promise.all([api.subjects(), api.progress()]);
    return { subjects, progress: progress.subjects };
  });
  const [name, setName] = useState('');
  const [exam, setExam] = useState('');
  const [failed, setFailed] = useState('');
  const [busy, setBusy] = useState(false);

  const duplicate = useMemo(() => data?.subjects.find((s) => normName(s.subjectName) === normName(name)), [data, name]);

  async function add(e: FormEvent) {
    e.preventDefault(); if (duplicate) return;
    setFailed(''); setBusy(true);
    try { await api.createSubject(name, exam); setName(''); setExam(''); reload(); }
    catch (err: any) { setFailed(err.message); }
    setBusy(false);
  }
  return (
    <div>
      <PageTitle title="Subjects" sub="One subject per course. Upload its syllabus and Minuto builds the plan." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {!data ? <Loading error={error} /> : data.subjects.length === 0
            ? <div className="card text-center"><p className="text-4xl">📘</p><p className="font-bold">No subjects yet. Add your first one!</p></div>
            : <div className="grid gap-4 sm:grid-cols-2">{data.subjects.map((s, i) => {
              const p = data.progress.find((x) => x.subjectId === s.subjectId);
              const pct = p && p.total ? Math.round((100 * p.covered) / p.total) : 0;
              return (
                <Link key={s.subjectId} to={`/subjects/${s.subjectId}`} className="card lift anim-up block" style={{ animationDelay: `${i * 0.05}s` }}>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft text-brand"><GraduationCap size={24} /></span>
                  <p className="mt-3 text-lg font-bold">{s.subjectName}</p>
                  <p className="text-sm text-ink/55">{s.examDate ? `Exam ${s.examDate}` : 'No exam date'}</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} /></div>
                  <p className="mt-1 text-xs font-bold text-ink/50">{p?.total ? `${p.covered} of ${p.total} topics learned` : 'Syllabus not uploaded yet'}</p>
                </Link>
              );
            })}</div>}
        </div>
        <form onSubmit={add} className="card h-fit space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Plus size={20} />New subject</h2>
          <input className="field" required placeholder="e.g. Operating Systems" aria-label="Subject name" value={name} onChange={(e) => setName(e.target.value)} />
          {duplicate && <p role="alert" className="text-sm font-semibold text-bad">You already have "{duplicate.subjectName}". Open it from the list instead.</p>}
          <label className="block text-sm font-semibold text-ink/60">Exam date (optional)<input className="field mt-1" type="date" value={exam} onChange={(e) => setExam(e.target.value)} /></label>
          <ErrorNote text={failed} />
          <button className="btn w-full" disabled={!!duplicate || busy || !name.trim()}>Add subject</button>
        </form>
      </div>
    </div>
  );
}
