import { useEffect } from 'react';
import { Check, X } from 'lucide-react';
import type { McqOption } from '../services/api';

interface Props {
  index?: number; question: string; options: McqOption[]; picked?: number;
  reveal?: { answerIndex: number; explanation: string }; onPick: (id: number) => void; disabled?: boolean;
}

/** One multiple-choice question. Press 1-4 on the keyboard to answer. */
export default function Mcq({ index, question, options, picked, reveal, onPick, disabled }: Props) {
  const locked = disabled || picked !== undefined;
  useEffect(() => {
    if (locked) return;
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const o = options[Number(e.key) - 1]; if (o) onPick(o.id);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [locked, options, onPick]);

  return (
    <div className="space-y-3">
      <p className="text-lg font-bold">{index !== undefined && <span className="mr-2 text-brand">{index + 1}.</span>}{question}</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {options.map((o, i) => {
          const isAnswer = reveal && o.id === reveal.answerIndex, isWrong = reveal && picked === o.id && !isAnswer;
          const tone = isAnswer ? 'border-ok bg-ok/10' : isWrong ? 'anim-shake border-bad bg-bad/10' : picked === o.id ? 'border-brand bg-brand-soft' : 'border-ink/10 bg-surface hover:border-brand/50 hover:bg-brand-soft';
          return (
            <button key={o.id} type="button" disabled={locked} onClick={() => onPick(o.id)} aria-label={`Option ${i + 1}: ${o.text}`}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 text-left font-semibold transition active:scale-[0.98] disabled:cursor-default ${tone} ${locked && !isAnswer && !isWrong && reveal ? 'opacity-60' : ''}`}>
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-extrabold ${isAnswer ? 'bg-ok text-white' : isWrong ? 'bg-bad text-white' : 'bg-ink/10'}`}>
                {isAnswer ? <Check size={16} /> : isWrong ? <X size={16} /> : 'ABCD'[i]}
              </span>
              <span>{o.text}</span>
            </button>
          );
        })}
      </div>
      {reveal && (
        <p className={`anim-up rounded-2xl p-3 text-sm ${picked === reveal.answerIndex ? 'bg-ok/10' : 'bg-bad/10'}`}>
          <strong>{picked === reveal.answerIndex ? 'Correct! ' : 'Not quite. '}</strong>{reveal.explanation}
        </p>
      )}
    </div>
  );
}
