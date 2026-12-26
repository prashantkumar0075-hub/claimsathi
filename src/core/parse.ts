import { readAmount } from './money';
import type { BillLine, ClaimCase, CutLine, Msg, Paise } from './types';

const AMT = String.raw`(?:(?:rs\.?|inr|₹)\s*)?\d[\d,]*(?:\.\d{1,2})?(?:\/-)?`;
/** A run of amount columns: numbers divided by pipes, tabs or two or more spaces. A lone dash stands for zero. */
const RUN = new RegExp(String.raw`(?:^|\s{2,}|\t|\|)\s*((?:${AMT}|-|nil)(?:\s*(?:\||\t|\s{2,})\s*(?:${AMT}|-|nil))*)(?=\s*(?:\||\t|\s{2,}|$))`, 'gi');
const SPLIT = /\s*(?:\||\t|\s{2,})\s*/;

const cell = (s: string): Paise | null => (/^(-|nil)$/i.test(s.trim()) ? 0 : readAmount(s));

interface Row { desc: string; nums: Paise[]; tail: string }

/** Splits a table line into its words, its amount columns and any remark after them. */
export function readRow(line: string): Row | null {
  const clean = line.replace(/\u00a0/g, ' ').replace(/^\s*\|/, '').replace(/\|\s*$/, '');
  let best: { start: number; end: number; nums: Paise[] } | null = null;
  for (const m of clean.matchAll(RUN)) {
    const nums = m[1].split(SPLIT).map(cell);
    if (nums.some((n) => n === null)) continue;
    const before = clean.slice(0, m.index).trim();
    if (!/[a-z]/i.test(before)) continue; // a serial number, not an amount
    if (!best || nums.length > best.nums.length) best = { start: m.index, end: m.index + m[0].length, nums: nums as Paise[] };
  }
  if (!best) return null;
  const desc = clean.slice(0, best.start).replace(/^\s*\d{1,3}[.)]?(\s+|\s*\|\s*)/, '').replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (!/[a-z]{2}/i.test(desc)) return null;
  return { desc, nums: best.nums, tail: clean.slice(best.end).replace(/^[\s|]+/, '').replace(/\s+/g, ' ').trim() };
}

const TOTAL = /^(grand |sub |net |gross )*(total|amount payable|amount paid|net payable|payable amount|settled amount|round(ed)? off|advance|balance)/i;

type Cols = { billed: number; cut: number; paid: number };

function headerCols(line: string): Cols | null {
  const at = (re: RegExp) => { const m = re.exec(line); return m ? m.index : -1; };
  const billed = at(/billed|claimed|bill amount|claim amount|charged/i);
  const cut = at(/deduct|disallow|not paid|not payable|cut\b/i);
  const paid = at(/\bpayable|approved|allowed|settled|admissible|\bpaid\b/i);
  if (cut < 0 || (billed < 0 && paid < 0)) return null;
  const order = ([['billed', billed], ['cut', cut], ['paid', paid]] as [keyof Cols, number][]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]);
  const cols: Cols = { billed: -1, cut: -1, paid: -1 };
  order.forEach(([k], i) => { cols[k] = i; });
  return cols;
}

export interface Reading { rows: CutLine[]; statedTotal: { billed: Paise; cut: Paise; paid: Paise } | null; problems: Msg[] }

/** Reads the deduction table of a settlement letter. */
export function readSettlement(text: string): Reading {
  const problems: Msg[] = [];
  let cols: Cols | null = null;
  const raw: Row[] = [];
  let total: Row | null = null;
  for (const line of text.split(/\r?\n/)) {
    const h = headerCols(line);
    if (h && !readRow(line)) { cols = h; continue; }
    const row = readRow(line);
    if (!row || row.nums.length < 2) continue;
    if (TOTAL.test(row.desc)) { total ??= row; continue; }
    raw.push(row);
  }
  if (!cols) {
    // No header: with billed first, the cut column is the one that is zero where there is no remark.
    const three = raw.filter((r) => r.nums.length >= 3);
    const zeroAt = (i: number) => three.filter((r) => r.nums[i] === 0).length;
    cols = three.length && zeroAt(2) > zeroAt(1) ? { billed: 0, paid: 1, cut: 2 } : { billed: 0, cut: 1, paid: 2 };
    if (raw.length) problems.push({ k: 'odd.noHead' });
  }
  const pick = (r: Row): { billed: Paise; cut: Paise; paid: Paise } | null => {
    const g = (i: number) => (i >= 0 && i < r.nums.length ? r.nums[i] : null);
    const billed = g(cols!.billed), cut = g(cols!.cut), paid = g(cols!.paid);
    if (billed !== null && cut !== null) return { billed, cut, paid: paid ?? billed - cut };
    if (billed !== null && paid !== null) return { billed, cut: billed - paid, paid };
    if (cut !== null && paid !== null) return { billed: cut + paid, cut, paid };
    return null;
  };
  const rows: CutLine[] = [];
  raw.forEach((r) => {
    const v = pick(r);
    if (!v) return;
    if (v.billed - v.cut !== v.paid && !/co-?\s?pay/i.test(r.desc)) problems.push({ k: 'odd.row', v: { item: r.desc } });
    rows.push({ id: `c${rows.length + 1}`, desc: r.desc, billed: v.billed, cut: v.cut, remark: r.tail });
  });
  return { rows, statedTotal: total ? pick(total) : null, problems };
}

/** Reads the item table of a hospital bill. The last amount on each line is its total. */
export function readBill(text: string): BillLine[] {
  const out: BillLine[] = [];
  for (const line of text.split(/\r?\n/)) {
    const row = readRow(line);
    if (!row || TOTAL.test(row.desc)) continue;
    if (/:\s*$/.test(row.desc)) continue;
    out.push({ id: `b${out.length + 1}`, desc: row.desc, amount: row.nums[row.nums.length - 1] });
  }
  return out;
}

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
/** Any of 18 Nov 2026, 18-11-2026 or 2026-11-18, as an ISO date. */
export function readDate(s: string): string | null {
  let m = /(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return m[0];
  const iso = (y: number, mo: number, d: number) => {
    const t = new Date(Date.UTC(y, mo - 1, d));
    return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
  };
  m = /(\d{1,2})[ -]([a-z]{3})[a-z]*[ ,-]+(\d{4})/i.exec(s);
  if (m) { const mo = MONTHS.indexOf(m[2].toLowerCase()) + 1; return mo ? iso(+m[3], mo, +m[1]) : null; }
  m = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s);
  return m ? iso(+m[3], +m[2], +m[1]) : null;
}

const field = (text: string, ...names: string[]): string | null => {
  for (const n of names) {
    const m = new RegExp(String.raw`(?:^|\n|\s{2,}|\|)\s*${n}\s*[:\-]\s*([^\n|]+?)(?=\s{3,}|\n|\||$)`, 'i').exec(text);
    if (m) return m[1].trim();
  }
  return null;
};

const amountIn = (s: string | null): Paise | null => {
  const m = s && /(?:rs\.?|₹|inr)\s*([\d,]+(?:\.\d{1,2})?)/i.exec(s);
  return m ? readAmount(m[1]) : null;
};

/** Turns the three papers into one case. Anything not found stays null, so the agent can ask. */
export function readCase(id: string, bill: string, letter: string, policy: string): { claim: ClaimCase; reading: Reading } {
  const all = `${letter}\n${policy}\n${bill}`;
  const reading = readSettlement(letter);
  const sumInsured = amountIn(field(all, 'sum insured'));
  const roomText = field(policy, 'room rent limit', 'room limit', 'room eligibility', 'room rent') ?? field(letter, 'room rent limit', 'eligible room rent');
  let roomLimit: Paise | null | undefined;
  if (roomText) {
    const p = /(\d+(?:\.\d+)?)\s*%/.exec(roomText);
    if (amountIn(roomText) !== null) roomLimit = amountIn(roomText);
    else if (p && sumInsured) roomLimit = Math.round((sumInsured * parseFloat(p[1])) / 100);
    else if (/no (sub-?)?limit|no cap|any room|at actuals/i.test(roomText)) roomLimit = null;
  }
  const billLines = readBill(bill);
  const room = [...reading.rows, ...billLines].map((r) => r.desc).map((d) => /(\d+)\s*(?:days?|nights?)\s*(?:@|x|at)\s*(?:rs\.?|₹)?\s*([\d,]+)/i.exec(d) && d).find((d) => d && /room|ward|bed|sharing|deluxe|suite/i.test(d) && !/icu|iccu|ccu|nursing/i.test(d));
  const rm = room ? /(\d+)\s*(?:days?|nights?)\s*(?:@|x|at)\s*(?:rs\.?|₹)?\s*([\d,]+)/i.exec(room) : null;
  const co = field(policy, 'co-?pay(?:ment)?') ?? '';
  const cover = field(policy, 'consumables cover', 'non-payable items cover', 'claim shield') ?? '';
  const claim: ClaimCase = {
    id,
    patient: field(all, 'patient name', 'patient', 'name of patient') ?? '',
    policyholder: field(all, 'policyholder', 'insured name', 'proposer') ?? field(all, 'patient name', 'patient') ?? '',
    insurer: field(all, 'insurer', 'insurance company') ?? '',
    policyNo: field(all, 'policy no\\.?', 'policy number') ?? '',
    claimNo: field(all, 'claim no\\.?', 'claim number', 'claim reference') ?? '',
    treatment: field(all, 'treatment', 'procedure', 'diagnosis') ?? '',
    submittedOn: readDate(field(all, 'documents received', 'claim submitted', 'submitted on', 'date of submission') ?? ''),
    letterOn: readDate(field(letter, 'date', 'settlement date', 'letter date') ?? ''),
    policy: {
      sumInsured, roomLimit,
      copayPct: parseFloat(/(\d+(?:\.\d+)?)\s*%/.exec(co)?.[1] ?? '0'),
      consumablesCover: /^(yes|included|opted|covered)/i.test(cover.trim()),
    },
    stay: {
      hospital: field(all, 'hospital', 'name of hospital') ?? '',
      city: field(all, 'city', 'hospital city') ?? '',
      admitted: readDate(field(all, 'admitted', 'date of admission', 'admission date', 'doa') ?? ''),
      discharged: readDate(field(all, 'discharged', 'date of discharge', 'discharge date', 'dod') ?? ''),
      roomRate: rm ? readAmount(rm[2]) : null,
      roomDays: rm ? +rm[1] : null,
      differentialBilling: 'unknown',
    },
    bill: billLines,
    cuts: reading.rows,
    statedPaid: reading.statedTotal?.paid ?? null,
  };
  // Without a policy, the insurer's own remarks may still name the limit and the co-payment. The person confirms both.
  if (claim.policy.roomLimit === undefined) {
    const said = reading.rows.map((r) => /room.*?(?:restricted|limited|capped|eligible).*?(?:rs\.?|₹)\s*([\d,]+)/i.exec(`${r.desc} ${r.remark}`)?.[1]).find(Boolean);
    if (said) claim.policy.roomLimit = readAmount(said) ?? undefined;
  }
  if (!claim.policy.copayPct) {
    const said = reading.rows.map((r) => /co-?\s?pay\w*\D{0,12}(\d+(?:\.\d+)?)\s*%/i.exec(`${r.desc} ${r.remark}`)?.[1]).find(Boolean);
    if (said) claim.policy.copayPct = parseFloat(said);
  }
  return { claim, reading };
}
