import { Delete } from 'lucide-react';
import { appendKeypadToken } from '../domain/keypad';

interface NumericKeypadProps {
  value: string;
  onChange: (next: string) => void;
}

const KEY_BASE =
  'flex h-11 items-center justify-center rounded-xl text-base font-bold tabular-nums transition active:scale-[0.96]';
const KEY_DIGIT = `${KEY_BASE} bg-slate-100 text-slate-900 active:bg-slate-200 dark:bg-slate-800/90 dark:text-white dark:active:bg-slate-700`;
const KEY_ACCENT = `${KEY_BASE} bg-slate-200/80 text-emerald-700 active:bg-slate-300 dark:bg-slate-800 dark:text-emerald-400 dark:active:bg-slate-700`;

export function NumericKeypad({ value, onChange }: NumericKeypadProps) {
  const press = (token: string) => onChange(appendKeypadToken(value, token));
  const backspace = () => onChange(value.slice(0, -1));

  return (
    <div className="grid select-none grid-cols-4 gap-1.5" role="group" aria-label="Teclado numérico">
      {['1', '2', '3'].map((d) => (
        <button key={d} type="button" onClick={() => press(d)} className={KEY_DIGIT}>
          {d}
        </button>
      ))}
      <button
        type="button"
        onClick={backspace}
        aria-label="Borrar dígito"
        className={`${KEY_BASE} bg-slate-200/80 text-slate-700 active:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:active:bg-slate-700`}
      >
        <Delete className="h-5 w-5" />
      </button>

      {['4', '5', '6'].map((d) => (
        <button key={d} type="button" onClick={() => press(d)} className={KEY_DIGIT}>
          {d}
        </button>
      ))}
      <button type="button" onClick={() => press('000')} className={KEY_ACCENT}>
        000
      </button>

      {['7', '8', '9'].map((d) => (
        <button key={d} type="button" onClick={() => press(d)} className={KEY_DIGIT}>
          {d}
        </button>
      ))}
      <button type="button" onClick={() => press('.')} aria-label="Punto decimal" className={KEY_ACCENT}>
        .
      </button>

      <button type="button" onClick={() => press('0')} className={`${KEY_DIGIT} col-span-2`}>
        0
      </button>
      <button
        type="button"
        onClick={() => onChange('')}
        className={`${KEY_BASE} col-span-2 bg-slate-200/80 text-xs text-slate-600 active:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:active:bg-slate-700`}
      >
        Limpiar
      </button>
    </div>
  );
}
