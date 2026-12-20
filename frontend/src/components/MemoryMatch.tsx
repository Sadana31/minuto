import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import Confetti from './Confetti';
import { ErrorNote, Loading } from './Status';
import { api, type Pair } from '../services/api';
import { beep } from '../services/sfx';

interface Tile { key: string; pair: number; kind: 'term' | 'def'; text: string }
const mix = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

/** Match each term to its definition, using your own flashcards. Fewer moves means more XP (once a day). */
export default function MemoryMatch({ onReward }: { onReward: () => void }) {
  const [tiles, setTiles] = useState<Tile[]>();
  const [pairs, setPairs] = useState(0);
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [burst, setBurst] = useState(0);
  const lock = useRef(false);

  async function deal() {
    setTiles(undefined); setOpen([]); setDone(new Set()); setMoves(0); setMsg(''); setError(''); lock.current = false;
    try {
      const { pairs: p } = await api.pairs();
      const list: Pair[] = p;
      setPairs(list.length);
      setTiles(mix(list.flatMap((x, i): Tile[] => [{ key: `t${i}`, pair: i, kind: 'term', text: x.term }, { key: `d${i}`, pair: i, kind: 'def', text: x.def }])));
    } catch (e: any) { setError(e.message); }
  }
  useEffect(() => { deal(); }, []);

  useEffect(() => {
    if (!pairs || done.size !== pairs) return;
    setBurst(Date.now()); beep('win');
    api.matchReward(pairs, moves).then((r) => { setMsg(r.already ? 'Nice! Today\'s Memory Match XP is already claimed, so this one is just for fun.' : `+${r.xp} XP!`); onReward(); }).catch((e) => setError(e.message));
  }, [done, pairs, moves]); // eslint-disable-line react-hooks/exhaustive-deps

  function flip(i: number) {
    if (lock.current || open.includes(i) || done.has(tiles![i].pair) || open.length > 1) return;
    const next = [...open, i]; setOpen(next);
    if (next.length < 2) return;
    setMoves((m) => m + 1);
    const [a, b] = next.map((k) => tiles![k]);
    if (a.pair === b.pair) { beep('ok'); setDone((d) => new Set(d).add(a.pair)); setOpen([]); }
    else { lock.current = true; beep('bad'); setTimeout(() => { setOpen([]); lock.current = false; }, 1000); }
  }

  if (error) return <ErrorNote text={error} />;
  if (!tiles) return <Loading error="" />;
  if (pairs < 3) return <div className="card text-center"><p className="text-3xl">🃏</p><p className="font-bold">Memory Match is built from your lessons.</p><p className="text-ink/60">Finish a lesson first so there are flashcards to play with.</p></div>;
  return (
    <div className="space-y-4">
      <Confetti burst={burst} />
      <div className="flex items-center justify-between">
        <p className="font-bold text-ink/70">Moves: {moves} · Matched: {done.size}/{pairs}</p>
        <button className="btn-soft !px-3 !py-1.5" onClick={deal}><RotateCcw size={15} />New game</button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {tiles.map((t, i) => {
          const up = open.includes(i) || done.has(t.pair);
          return (
            <div key={t.key} className="flip h-32 sm:h-36" onClick={() => flip(i)} role="button" tabIndex={0} aria-label={up ? t.text : 'Hidden card'} onKeyDown={(e) => e.key === 'Enter' && flip(i)}>
              <div className={`flip-inner ${up ? 'is-flipped' : ''}`}>
                <div className="flip-face grid cursor-pointer place-items-center rounded-2xl bg-gradient-to-br from-brand to-accent text-4xl text-white shadow-md transition hover:brightness-110">?</div>
                <div className={`flip-face flip-back grid place-items-center overflow-hidden rounded-2xl border-2 p-2 text-center text-xs font-bold leading-snug sm:text-sm ${done.has(t.pair) ? 'border-ok bg-ok/10' : t.kind === 'term' ? 'border-brand bg-brand-soft' : 'border-sun bg-sun/15'}`} title={t.text}>
                  <span className="line-clamp-5">{t.text}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {msg && <p className="anim-pop text-center text-xl font-extrabold text-ok">{msg}</p>}
    </div>
  );
}
