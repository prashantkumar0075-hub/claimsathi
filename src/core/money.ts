import type { Paise } from './types';

export const rupees = (r: number): Paise => Math.round(r * 100);

/** ₹1,96,010 or ₹1,012.50, with Indian digit grouping. */
export function inr(p: Paise): string {
  const neg = p < 0;
  const abs = Math.abs(Math.round(p));
  const whole = Math.floor(abs / 100);
  const paise = abs % 100;
  const s = whole.toLocaleString('en-IN');
  return `${neg ? '-' : ''}₹${s}${paise ? '.' + String(paise).padStart(2, '0') : ''}`;
}

/** Reads "1,96,010.00", "Rs 5,000/-" or "₹ 850". */
export function readAmount(s: string): Paise | null {
  const m = s.replace(/[₹,\s]|rs\.?|inr|\/-/gi, '');
  if (!/^\d+(\.\d{1,2})?$/.test(m)) return null;
  return rupees(parseFloat(m));
}

export const sum = (xs: Paise[]): Paise => xs.reduce((a, b) => a + b, 0);
export const pct = (x: number): string => `${Number(x.toFixed(2))}%`;
