import { Award, BookCheck, Brain, Flame, Gamepad2, Lock, Trophy } from 'lucide-react';
import { Loading, PageTitle } from '../components/Status';
import { useLoad } from '../hooks/useLoad';
import { api } from '../services/api';
import { levelInfo } from '../services/level';

export default function Rewards() {
  const { data, error } = useLoad(api.rewards);
  if (!data) return <Loading error={error} />;
  const lv = levelInfo(data.xp);
  const stat = (icon: typeof Flame, n: number, label: string, tone: string, i: number) => {
    const Icon = icon;
    return <div key={label} className="card anim-up text-center" style={{ animationDelay: `${i * 0.04}s` }}><Icon className={`mx-auto ${tone}`} /><div className="mt-1 text-3xl font-extrabold">{n}</div><div className="text-sm text-ink/55">{label}</div></div>;
  };
  const unlocked = data.badges.filter((b) => b.unlocked).length;
  return (
    <div className="space-y-6">
      <PageTitle title="Rewards" sub={`${unlocked} of ${data.badges.length} badges unlocked`} />
      <section className="card anim-up flex flex-wrap items-center gap-5 bg-gradient-to-br from-brand to-accent !border-0 text-white">
        <div className="grid h-24 w-24 place-items-center rounded-full bg-white/20 font-display text-4xl font-bold backdrop-blur">{lv.level}</div>
        <div className="min-w-[14rem] flex-1">
          <p className="font-display text-2xl font-bold">{lv.title}</p>
          <div className="my-2 h-4 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white transition-all duration-1000" style={{ width: `${Math.round(lv.progress * 100)}%` }} /></div>
          <p className="text-sm text-white/85">{data.xp} XP · {lv.toNext} XP to level {lv.level + 1}</p>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[stat(Flame, data.currentStreak, 'day streak', 'text-sun', 0), stat(Trophy, data.longestStreak, 'best streak', 'text-accent', 1), stat(BookCheck, data.sessions, 'lessons', 'text-brand', 2), stat(Brain, data.recalls, 'recalls', 'text-ok', 3), stat(Gamepad2, data.games, 'games', 'text-brand', 4)]}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.badges.map((b, i) => (
          <div key={b.id} className={`card anim-up flex items-center gap-4 ${b.unlocked ? 'border-sun/60' : 'opacity-55'}`} style={{ animationDelay: `${i * 0.05}s` }}>
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${b.unlocked ? 'anim-pop bg-sun/25 text-sun' : 'bg-ink/10'}`}>{b.unlocked ? <Award size={30} /> : <Lock size={24} />}</span>
            <div><div className="font-bold">{b.name}</div><div className="text-sm text-ink/55">{b.how}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}
