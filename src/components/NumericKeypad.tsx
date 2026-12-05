import { Delete } from 'lucide-react';
import type { Currency } from '../types/savings';

interface NumericKeypadProps {
  value: string;
  currency: Currency;
  onChange: (next: string) => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export function NumericKeypad({ value, currency, onChange }: NumericKeypadProps) {
  const appendToken = (token: string) => {
    if (token === '.') {
      if (value.includes('.')) return;
      onChange(value === '' ? '0.' : `${value}.`);
      return;
    }

    const parts = value.split('.');
    if (parts.length === 2 && parts[1].length >= 2) {
      return;
    }

    if (value === '0') {
      if (token === '0' || token === '000') return;
      onChange(token);
      return;
    }

    if (value === '' && (token === '0' || token === '000')) {
      onChange('0');
      return;
    }

    const candidate = `${value}${token}`;
    if (candidate.replace('.', '').length > 10) return;
    onChange(candidate);
  };

  const handleBackspace = () => {
    if (!value) return;
    onChange(value.slice(0, -1));
  };

  return (
    <div className="grid grid-cols-3 gap-1.5 select-none" role="group" aria-label="Teclado numérico">
      {KEYS.map((digit) => (
        <button
          key={digit}
          type="button"
          onClick={() => appendToken(digit)}
          className="flex h-11 items-center justify-center rounded-xl bg-slate-100 text-base font-bold tabular-nums text-slate-900 transition active:scale-[0.96] active:bg-slate-200 dark:bg-slate-800/90 dark:text-white dark:active:bg-slate-700"
        >
          {digit}
        </button>
      ))}

      <button
        type="button"
        onClick={() => appendToken(currency === 'DOP' ? '000' : '.')}
        className="flex h-11 items-center justify-center rounded-xl bg-slate-100 text-sm font-bold tabular-nums text-emerald-600 transition active:scale-[0.96] active:bg-slate-200 dark:bg-slate-800/90 dark:text-emerald-400 dark:active:bg-slate-700"
      >
        {currency === 'DOP' ? '000' : '.'}
      </button>

      <button
        type="button"
        onClick={() => appendToken('0')}
        className="flex h-11 items-center justify-center rounded-xl bg-slate-100 text-base font-bold tabular-nums text-slate-900 transition active:scale-[0.96] active:bg-slate-200 dark:bg-slate-800/90 dark:text-white dark:active:bg-slate-700"
      >
        0
      </button>

      <button
        type="button"
        onClick={handleBackspace}
        onDoubleClick={() => onChange('')}
        title="Borrar dígito (doble toque para limpiar)"
        aria-label="Borrar dígito"
        className="flex h-11 items-center justify-center rounded-xl bg-slate-200/80 text-slate-700 transition active:scale-[0.96] active:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:active:bg-slate-700"
      >
        <Delete className="h-5 w-5" />
      </button>
    </div>
  );
}
