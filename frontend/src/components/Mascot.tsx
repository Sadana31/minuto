export type Mood = 'idle' | 'happy' | 'sleepy';

/** Tick, Minuto's mascot: a small sprout-topped blob whose face reacts to progress. */
export function Tick({ mood, size = 64 }: { mood: Mood; size?: number }) {
  const ink = { fill: 'var(--color-ink)' }, line = { stroke: 'var(--color-ink)' };
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className={`shrink-0 ${mood === 'happy' ? 'animate-bounce' : ''}`} role="img" aria-label={`Mascot looking ${mood}`}>
      <path d="M40 16 q-2 -10 10 -12 q1 10 -10 12" style={{ fill: 'var(--color-ok)' }} />
      <ellipse cx="40" cy="47" rx="31" ry="29" style={{ fill: 'var(--color-sun)' }} />
      <ellipse cx="22" cy="53" rx="5" ry="3" style={{ fill: 'var(--color-accent)', opacity: 0.45 }} /><ellipse cx="58" cy="53" rx="5" ry="3" style={{ fill: 'var(--color-accent)', opacity: 0.45 }} />
      {mood === 'sleepy'
        ? <path d="M24 43 h10 M46 43 h10" strokeWidth="3" strokeLinecap="round" style={line} />
        : <><circle className="blink" cx="29" cy="42" r="4" style={ink} /><circle className="blink" cx="51" cy="42" r="4" style={ink} /></>}
      <path d={mood === 'happy' ? 'M30 54 q10 14 20 0 z' : mood === 'sleepy' ? 'M36 58 h8' : 'M32 55 q8 7 16 0'} strokeWidth="3" strokeLinecap="round" style={{ ...line, fill: mood === 'happy' ? 'var(--color-ink)' : 'none' }} />
    </svg>
  );
}

export default function Mascot({ mood, say, size }: { mood: Mood; say: string; size?: number }) {
  return (
    <div className="flex items-center gap-3">
      <Tick mood={mood} size={size} />
      <p className="anim-pop relative rounded-2xl rounded-bl-sm bg-surface px-4 py-2.5 text-sm font-semibold shadow-sm ring-1 ring-ink/5">{say}</p>
    </div>
  );
}
