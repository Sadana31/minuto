import { useEffect, useMemo, useState, type CSSProperties } from 'react';

/** Change `burst` (any non-zero number) to fire a shower of confetti. */
export default function Confetti({ burst }: { burst: number }) {
  const [live, setLive] = useState(false);
  const pieces = useMemo(() => Array.from({ length: 56 }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 0.5, dur: 1.8 + Math.random() * 1.6, w: 6 + Math.random() * 7, h: 8 + Math.random() * 10,
    rot: 360 + Math.random() * 720, dx: (Math.random() - 0.5) * 220, color: ['--color-brand', '--color-sun', '--color-accent', '--color-ok'][i % 4],
  })), [burst]);
  useEffect(() => {
    if (!burst) return;
    setLive(true);
    const id = setTimeout(() => setLive(false), 4200);
    return () => clearTimeout(id);
  }, [burst]);
  if (!live) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {pieces.map((p, i) => (
        <span key={i} className="confetti" style={{ left: `${p.left}%`, width: p.w, height: p.h, background: `var(${p.color})`, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, '--dx': `${p.dx}px`, '--rot': `${p.rot}deg` } as CSSProperties} />
      ))}
    </div>
  );
}
