import { Link } from 'react-router-dom';
import { Brain, Flame, Gamepad2, Play, Sparkles, Zap } from 'lucide-react';
import Mascot from '../components/Mascot';
import { Loading } from '../components/Status';
import { useAuth } from '../context/Auth';
import { useLoad } from '../hooks/useLoad';
import { api, type Topic } from '../services/api';
import { levelInfo } from '../services/level';

const TIPS = ['Teaching it back is the fastest way to learn it.', 'Sleep is when memories lock in. Review, then rest!', 'Small and often beats long and rare.', 'Mistakes in practice are free. Mistakes in the exam are not.', 'Say the answer out loud before you check it.'];

const Row = ({ topic, label }: { topic: Topic; label: string }) => (
  <Link to={`/session/${topic.subjectId}/${topic.topicId}`} className="lift flex items-center justify-between gap-3 rounded-2xl p-3 hover:bg-brand-soft">
    <span><span className="font-bold">{topic.title}</span><span className="block text-sm text-ink/55">{topic.module} · {label}</span></span>
    <span className={topic.status === 'new' ? 'btn' : 'btn-soft'}><Play size={16} />{topic.status === 'new' ? 'Start' : 'Review'}</span>
  </Link>
);

const Tile = ({ to, icon: Icon, title, sub, tone }: { to: string; icon: typeof Brain; title: string; sub: string; tone: string }) => (
  <Link to={to} className="card lift flex items-center gap-4"><span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white ${tone}`}><Icon size={24} /></span><span><span className="block font-bold">{title}</span><span className="text-sm text-ink/55">{sub}</span></span></Link>
);

export default function Today() {
  const { name } = useAuth();
  const { data, error } = useLoad(async () => {
    const [plan, rewards] = await Promise.all([api.dailyPlan(), api.rewards()]);
    return { plan, rewards };
  });
  if (!data) return <Loading error={error} />;
  const { plan, rewards } = data;
  const lv = levelInfo(rewards.xp);
  const tip = TIPS[new Date().getDate() % TIPS.length];
  return (
    <div className="space-y-6">
      <div className="anim-up flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl font-bold sm:text-4xl">Hi {name || 'there'} 👋</h1><p className="mt-1 text-ink/60">{tip}</p></div>
        <Mascot mood={rewards.activeToday ? 'happy' : rewards.currentStreak ? 'idle' : 'sleepy'}
          say={rewards.activeToday ? 'Today is done. Keep going if you like!' : rewards.currentStreak ? 'A lesson keeps your streak alive.' : 'Wake me up with a quick lesson.'} />
      </div>

      <div className="anim-up grid gap-4 sm:grid-cols-3" style={{ animationDelay: '.05s' }}>
        <div className="card sm:col-span-2">
          <div className="flex items-center justify-between"><p className="font-display text-xl font-bold">Level {lv.level} · {lv.title}</p><span className="font-extrabold text-brand">{rewards.xp} XP</span></div>
          <div className="mt-3 h-4 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all duration-1000" style={{ width: `${Math.round(lv.progress * 100)}%` }} /></div>
          <p className="mt-2 text-sm text-ink/55">{lv.toNext} XP to the next level</p>
        </div>
        <div className="card flex items-center gap-3"><Flame size={40} className="anim-flame text-sun" /><div><p className="text-3xl font-extrabold">{rewards.currentStreak}</p><p className="text-sm text-ink/55">day streak</p></div></div>
      </div>

      <div className="anim-up grid gap-4 sm:grid-cols-3" style={{ animationDelay: '.1s' }}>
        <Tile to="/recall" icon={Brain} title={plan.recallDue > 0 ? `${plan.recallDue} due for recall` : 'Recall'} sub={plan.recallDue > 0 ? 'Quick MCQ quizzes' : 'Revisit what you learned'} tone="bg-brand" />
        <Tile to="/recall" icon={Zap} title="30-second blitz" sub="Beat the clock" tone="bg-sun" />
        <Tile to="/arcade" icon={Gamepad2} title="Arcade" sub="Games and a daily spin" tone="bg-accent" />
      </div>

      {plan.plans.length === 0 && <div className="card anim-up">No plan yet. <Link to="/subjects" className="font-bold text-brand underline">Add a subject and upload its syllabus.</Link></div>}
      <div className="grid gap-4 lg:grid-cols-2">
        {plan.plans.map((p, i) => (
          <section key={p.subjectId} className="card anim-up" style={{ animationDelay: `${0.15 + i * 0.05}s` }}>
            <h2 className="mb-1 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-ink/45"><Sparkles size={14} />{p.subjectName} · today</h2>
            {p.topics.map((t) => <Row key={t.topicId} topic={t} label="today's lesson" />)}
            {p.topics.length === 0 && <p className="py-2">Every topic is covered. Recall keeps it fresh.</p>}
            {p.bonus && p.topics.every((t) => t.status !== 'new') && <Row topic={p.bonus} label="bonus lesson" />}
          </section>
        ))}
      </div>
    </div>
  );
}
