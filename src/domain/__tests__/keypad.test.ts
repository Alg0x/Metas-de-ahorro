import { describe, expect, it } from 'vitest';
import { appendKeypadToken } from '../keypad';
import { MAX_AMOUNT, validateAmountInput } from '../calculations';

describe('keypad reducer', () => {
  it('allows decimals in any currency and caps them at 2 digits', () => {
    let v = '';
    for (const t of ['1', '2', '4', '5', '.', '5', '0', '9']) v = appendKeypadToken(v, t);
    expect(v).toBe('1245.50');
  });

  it('never corrupts scale when "000" is pressed after decimals (12.5 + 000 -> 12.50)', () => {
    expect(appendKeypadToken('12.5', '000')).toBe('12.50');
    expect(appendKeypadToken('12.50', '000')).toBe('12.50');
  });

  it('avoids leading zeros and handles a lone dot', () => {
    expect(appendKeypadToken('', '000')).toBe('0');
    expect(appendKeypadToken('0', '5')).toBe('5');
    expect(appendKeypadToken('', '.')).toBe('0.');
    expect(appendKeypadToken('0.', '5')).toBe('0.5');
    expect(appendKeypadToken('5', '000')).toBe('5000');
  });
});

describe('validateAmountInput (formats and limits)', () => {
  it('reads Spanish and English number formats correctly', () => {
    expect(validateAmountInput('1.500,50')).toEqual({ ok: true, value: 1500.5 });
    expect(validateAmountInput('1,500.50')).toEqual({ ok: true, value: 1500.5 });
    expect(validateAmountInput('15.000')).toEqual({ ok: true, value: 15000 });
    expect(validateAmountInput('1.500.000')).toEqual({ ok: true, value: 1500000 });
    expect(validateAmountInput('12.5')).toEqual({ ok: true, value: 12.5 });
    expect(validateAmountInput('0.5')).toEqual({ ok: true, value: 0.5 });
    expect(validateAmountInput('12.')).toEqual({ ok: true, value: 12 });
  });

  it('rejects absurdly large amounts', () => {
    const res = validateAmountInput(String(MAX_AMOUNT * 10));
    expect(res.ok).toBe(false);
  });
});
