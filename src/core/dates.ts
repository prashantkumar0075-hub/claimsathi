const DAY = 86_400_000;
const at = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);
export const addDays = (iso: string, n: number): string => new Date(at(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string): number => Math.round((at(b) - at(a)) / DAY);

/** One year later. 29 February falls back to the 28th. */
export function addYear(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y + 1, m - 1, d));
  return t.getUTCMonth() === m - 1 ? t.toISOString().slice(0, 10) : `${y + 1}-02-28`;
}
export const showDate = (iso: string, lang: 'en' | 'hi' = 'en'): string =>
  new Date(at(iso)).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/** Today in India, whatever the clock of the device says about zones. */
export const todayIST = (now = new Date()): string => new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);

export interface Step { id: 'write' | 'reply' | 'portal' | 'ombudsman' | 'last'; date: string; title: string; text: string }

export function ladder(sentOn: string): Step[] {
  return [
    { id: 'write', date: sentOn, title: 'Send the letters', text: "One to the insurer's Grievance Redressal Officer, one to the hospital's billing desk. Keep proof of sending." },
    { id: 'portal', date: addDays(sentOn, 15), title: 'No answer, or a poor one? Go to IRDAI', text: 'The insurer has two weeks to resolve a complaint. After that, register it on Bima Bharosa or call 155255.' },
    { id: 'ombudsman', date: addDays(sentOn, 31), title: 'Take it to the Insurance Ombudsman', text: 'You can go once the insurer refuses, or has not answered for a month. It is free and you can file online.' },
    { id: 'last', date: addYear(addDays(sentOn, 31)), title: 'Last day for the Ombudsman', text: 'If the insurer never answers, the one-year limit ends here. If it refuses, count one year from that reply.' },
  ];
}

const esc = (s: string): string => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** Calendar lines may hold 75 bytes. Longer ones are folded. */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = '', cur = '';
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out ? 74 : 75)) { out += (out ? '\r\n ' : '') + cur; cur = ch; } else cur += ch;
  }
  return out ? `${out}\r\n ${cur}` : cur;
}
export function calendarFile(claimNo: string, steps: Step[], stamp = new Date()): string {
  const d = (iso: string) => iso.replace(/-/g, '');
  const now = stamp.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const ev = steps.filter((s) => s.id !== 'write').flatMap((s) => [
    'BEGIN:VEVENT', `UID:${s.id}-${d(s.date)}-${esc(claimNo || 'claim')}@claimsathi`, `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${d(s.date)}`, `DTEND;VALUE=DATE:${d(addDays(s.date, 1))}`,
    `SUMMARY:${esc(`${s.title}${claimNo ? ` (claim ${claimNo})` : ''}`)}`, `DESCRIPTION:${esc(s.text)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT9H', `DESCRIPTION:${esc(s.title)}`, 'END:VALARM', 'END:VEVENT',
  ]);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ClaimSathi//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
