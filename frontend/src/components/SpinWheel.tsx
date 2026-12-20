import { useState } from 'react';
import { Gift } from 'lucide-react';
import { ErrorNote } from './Status';
import { beep } from '../services/sfx';

const PRIZES = [5, 10, 15, 20, 25, 10, 5, 15];
const COLORS = ['--color-brand', '--color-sun', '--color-accent', '--color-ok'];
const STEP = 360 / PRIZES.length;

/** A once-a-day wheel. The server picks the prize; the wheel just lands on it. */
export default function SpinWheel({ spun, onSpin, onWin }: { spun: boolean; onSpin: () => Promise<number>; onWin: (xp: number) => void }) {
  const [angle, setAngle] = useState(0);
  const [busy, setBusy] = useState(false);
  const [prize, setPrize] = useState<number>();
  const [error, setError] = useState('');

  async function spin() {
    setBusy(true); setError('');
    try {
      const xp = await onSpin();
      const seg = PRIZES.map((p, i) => (p === xp ? i : -1)).filter((i) => i >= 0);
      const target = seg[Math.floor(Math.random() * seg.length)] ?? 0;
      setAngle((a) => a + 360 * 6 + ((360 - (a % 360) - (target * STEP + STEP / 2)) % 360 + 360) % 360);
      beep('tick');
      setTimeout(() => { setPrize(xp); setBusy(false); beep('win'); onWin(xp); }, 4200);
    } catch (e: any) { setError(e.message); setBusy(false); }
  }

  const gradient = PRIZES.map((_, i) => `var(${COLORS[i % 4]}) ${i * STEP}deg ${(i + 1) * STEP}deg`).join(', ');
  return (
    <div className="card flex flex-col items-center gap-4 text-center">
      <h3 className="text-2xl font-bold">Daily spin</h3>
      <div className="relative h-64 w-64">
        <div className="absolute left-1/2 top-[-6px] z-10 h-0 w-0 -translate-x-1/2 border-x-[12px] border-t-[22px] border-x-transparent border-t-ink" />
        <div className="relative h-full w-full rounded-full border-8 border-surface shadow-xl ring-2 ring-ink/10" style={{ background: `conic-gradient(from 0deg, ${gradient})`, transform: `rotate(${angle}deg)`, transition: 'transform 4s cubic-bezier(.12,.7,.1,1)' }}>
          {PRIZES.map((p, i) => (
            <span key={i} className="absolute left-1/2 top-1/2 font-display text-lg font-bold text-white drop-shadow" style={{ transform: `translate(-50%, -50%) rotate(${i * STEP + STEP / 2}deg) translateY(-88px)` }}>{p}</span>
          ))}
        </div>
        <div className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-surface shadow-md"><Gift size={22} className="text-brand" /></div>
      </div>
      <ErrorNote text={error} />
      {prize !== undefined && <p className="anim-pop text-xl font-extrabold text-ok">You won {prize} XP! 🎉</p>}
      <button className="btn" disabled={spun || busy} onClick={spin}>{spun ? 'Come back tomorrow' : busy ? 'Spinning…' : 'Spin the wheel'}</button>
    </div>
  );
}
