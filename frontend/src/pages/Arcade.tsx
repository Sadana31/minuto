import { useState } from 'react';
import { Gift, Layers3, Zap } from 'lucide-react';
import Blitz from '../components/Blitz';
import MemoryMatch from '../components/MemoryMatch';
import SpinWheel from '../components/SpinWheel';
import { Loading, PageTitle } from '../components/Status';
import { useLoad } from '../hooks/useLoad';
import { api } from '../services/api';

const GAMES = [
  { id: 'spin', title: 'Daily spin', sub: 'Free XP once a day', icon: Gift, tone: 'bg-accent' },
  { id: 'match', title: 'Memory Match', sub: 'Pair terms with meanings', icon: Layers3, tone: 'bg-brand' },
  { id: 'blitz', title: '30-second blitz', sub: 'Beat the clock', icon: Zap, tone: 'bg-sun' },
] as const;

export default function Arcade() {
  const { data, error, reload } = useLoad(api.gamesStatus);
  const [game, setGame] = useState<(typeof GAMES)[number]['id']>('spin');
  if (!data) return <Loading error={error} />;
  return (
    <div>
      <PageTitle title="Arcade" sub="Games built from your own lessons. Winning earns XP and counts towards the Player One badge." />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {GAMES.map(({ id, title, sub, icon: Icon, tone }, i) => (
          <button key={id} onClick={() => setGame(id)} aria-pressed={game === id} style={{ animationDelay: `${i * 0.05}s` }}
            className={`card lift anim-up flex cursor-pointer items-center gap-3 text-left ${game === id ? 'ring-4 ring-brand/30' : ''}`}>
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white ${tone}`}><Icon size={24} /></span>
            <span><span className="block font-bold">{title}</span><span className="text-sm text-ink/55">{sub}</span></span>
          </button>
        ))}
      </div>
      <div className="mx-auto max-w-3xl">
        {game === 'spin' && <SpinWheel spun={data.spunToday} onSpin={async () => (await api.spin()).xp} onWin={reload} />}
        {game === 'match' && <MemoryMatch onReward={reload} />}
        {game === 'blitz' && <Blitz />}
      </div>
    </div>
  );
}
