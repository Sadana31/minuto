import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, RotateCcw, Shuffle, X } from 'lucide-react';
import SpeakButton from './Speak';
import { beep } from '../services/sfx';

type Card = { front: string; back: string };
const mix = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

/** Tap or press Space to flip. Mark each card "Got it" or "Again"; the missed ones can be replayed. */
export default function Flashcards({ cards }: { cards: Card[] }) {
  const [deck, setDeck] = useState(cards);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [missed, setMissed] = useState<Card[]>([]);

  const go = useCallback((n: number) => { setFlipped(false); setI(Math.max(0, Math.min(deck.length, n))); }, [deck.length]);
  const mark = (ok: boolean) => {
    const c = deck[i]; beep(ok ? 'ok' : 'tick');
    if (ok) setKnown((k) => new Set(k).add(c.front)); else setMissed((m) => (m.includes(c) ? m : [...m, c]));
    go(i + 1);
  };
  const restart = (d: Card[]) => { setDeck(d); setI(0); setFlipped(false); setKnown(new Set()); setMissed([]); };

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (['TEXTAREA', 'INPUT'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); }
      if (e.key === 'ArrowRight') go(i + 1);
      if (e.key === 'ArrowLeft') go(i - 1);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [i, go]);

  if (i >= deck.length) {
    return (
      <div className="card anim-pop space-y-4 text-center">
        <p className="text-4xl">🎉</p>
        <h3 className="text-2xl font-bold">You knew {known.size} of {deck.length}</h3>
        <div className="flex flex-wrap justify-center gap-2">
          {missed.length > 0 && <button className="btn" onClick={() => restart(mix(missed))}><RotateCcw size={16} />Replay {missed.length} missed</button>}
          <button className="btn-soft" onClick={() => restart(mix(cards))}><Shuffle size={16} />Shuffle all</button>
        </div>
      </div>
    );
  }
  const c = deck[i];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-sm font-bold text-ink/60">
        <span>Card {i + 1} / {deck.length}</span>
        <div className="h-2 flex-1 rounded-full bg-ink/10"><div className="h-2 rounded-full bg-brand transition-all" style={{ width: `${(100 * i) / deck.length}%` }} /></div>
        <button className="btn-soft !px-2.5 !py-1" onClick={() => restart(mix(cards))} aria-label="Shuffle"><Shuffle size={15} /></button>
      </div>
      <div className="flip h-64 cursor-pointer select-none sm:h-72" onClick={() => setFlipped((f) => !f)} role="button" tabIndex={0} aria-label="Flip card">
        <div className={`flip-inner ${flipped ? 'is-flipped' : ''}`}>
          <div className="flip-face grid place-items-center rounded-3xl bg-gradient-to-br from-brand to-accent p-6 text-center text-white shadow-lg">
            <div><p className="mb-2 text-xs font-bold uppercase tracking-widest opacity-70">Term</p><p className="font-display text-2xl font-bold sm:text-3xl">{c.front}</p><p className="mt-4 text-xs opacity-70">tap to flip</p></div>
          </div>
          <div className="flip-face flip-back grid place-items-center rounded-3xl border-2 border-brand bg-surface p-6 text-center shadow-lg">
            <div><p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand">Answer</p><p className="text-lg font-semibold sm:text-xl">{c.back}</p></div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button className="btn-soft !px-3" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous"><ArrowLeft size={18} /></button>
          <button className="btn-soft !px-3" onClick={() => go(i + 1)} aria-label="Skip"><ArrowRight size={18} /></button>
          <SpeakButton id={`card-${i}`} text={flipped ? c.back : c.front} compact />
        </div>
        <div className="flex gap-2">
          <button className="btn-soft !text-bad" onClick={() => mark(false)}><X size={18} />Again</button>
          <button className="btn !bg-ok" onClick={() => mark(true)}><Check size={18} />Got it</button>
        </div>
      </div>
    </div>
  );
}
