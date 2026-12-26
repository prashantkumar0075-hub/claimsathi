import { describe, expect, test } from 'vitest';
import { assess, audit, roomRatio } from '../src/core/assess';
import { addYear, calendarFile, ladder, todayIST } from '../src/core/dates';
import { traceAmounts, writeInsurerLetter } from '../src/core/letters';
import { inr, readAmount, rupees, sum } from '../src/core/money';
import { findOffice, OFFICES } from '../src/core/offices';
import { readCase, readDate, readRow, readSettlement } from '../src/core/parse';
import { RULES } from '../src/core/rules';
import { RULE_HI, say, TEXT_KEYS, textPair } from '../src/core/text';
import type { ClaimCase } from '../src/core/types';
import { SAMPLES } from '../src/samples/cases';

const open = (id: string) => { const s = SAMPLES.find((x) => x.id === id)!; return readCase(s.id, s.bill, s.letter, s.policy); };
const base = (over: Partial<ClaimCase> = {}): ClaimCase => ({ ...open('sunita').claim, ...over });
const one = (desc: string, billed: number, cut: number, remark: string, c: ClaimCase = base()) =>
  assess({ ...c, bill: [], cuts: [{ id: 'x', desc, billed: rupees(billed), cut: rupees(cut), remark }] }).findings[0];

describe('money', () => {
  test('Indian grouping and paise', () => { expect(inr(19601000)).toBe('₹1,96,010'); expect(inr(101250)).toBe('₹1,012.50'); expect(inr(-5)).toBe('-₹0.05'); });
  test('reads what hospitals print', () => { expect(readAmount('Rs. 5,000/-')).toBe(500000); expect(readAmount('₹ 850')).toBe(85000); expect(readAmount('1,96,010.00')).toBe(19601000); expect(readAmount('3 days')).toBeNull(); });
});

describe('reading papers', () => {
  test('dates in three styles, and none that do not exist', () => { expect(readDate('18 November 2026')).toBe('2026-11-18'); expect(readDate('18/11/2026')).toBe('2026-11-18'); expect(readDate('2026-11-18')).toBe('2026-11-18'); expect(readDate('31/02/2026')).toBeNull(); });
  test('numbers inside the words are not amounts', () => { const r = readRow(' 1  Room rent, 3 days @ 8,000   24,000.00  9,000.00  15,000.00  Restricted to Rs 5,000 per day')!; expect(r.nums).toEqual([2400000, 900000, 1500000]); expect(r.tail).toBe('Restricted to Rs 5,000 per day'); });
  test('pipes, tabs and Rs signs', () => { expect(readRow('| 4 | Gloves | Rs 480 | Rs 480 | 0 | Not payable |')!.nums).toEqual([48000, 48000, 0]); expect(readRow('Gloves\t480\t480\t0\tNot payable')!.nums).toEqual([48000, 48000, 0]); });
  test('finds the columns from the headings, in any order', () => {
    const t = 'Particulars   Claimed Amount   Approved   Deducted   Reason\nGloves   480.00   0.00   480.00   Not payable\nPharmacy   1,000.00   900.00   100.00   Proportionate';
    expect(readSettlement(t).rows.map((r) => r.cut)).toEqual([48000, 10000]);
  });
  test('without headings it uses the lines that have no remark', () => {
    const t = 'Pharmacy   1,000.00   1,000.00   0.00\nGloves   480.00   0.00   480.00   Not payable\nTests   700.00   700.00   0.00';
    const r = readSettlement(t); expect(r.rows.map((x) => x.cut)).toEqual([0, 48000, 0]); expect(r.problems.length).toBe(1);
  });
  test('says so when a line does not add up', () => { expect(readSettlement('Particulars  Billed  Deducted  Payable\nGloves   480.00   400.00   0.00').problems).toEqual([{ k: 'odd.row', v: { item: 'Gloves' } }]); });
  test('takes the limit and the co-payment from the remarks when there is no policy', () => { const s = SAMPLES[1]; const { claim } = readCase('x', '', s.letter, ''); expect(claim.policy.roomLimit).toBe(600000); expect(claim.policy.copayPct).toBe(10); });
  test('reads every fact in the samples', () => {
    for (const s of SAMPLES) { const { claim: c, reading } = open(s.id); expect(reading.problems).toEqual([]); for (const v of [c.patient, c.insurer, c.policyNo, c.claimNo, c.treatment, c.submittedOn, c.letterOn, c.stay.city, c.stay.admitted, c.stay.discharged, c.stay.roomRate, c.stay.roomDays, c.policy.roomLimit]) expect(v, s.id).toBeTruthy(); }
  });
});

describe('the rules', () => {
  test('room ratio', () => { expect(roomRatio(base())).toBe(0.375); });
  test.each([['Pharmacy', 'pd-excluded'], ['Surgical consumables', 'pd-excluded'], ['Knee implant', 'pd-excluded'], ['MRI scan', 'pd-excluded'], ['ICU charges', 'pd-icu']])('%s is never cut in proportion', (d, rule) => {
    const f = one(d, 1000, 375, 'Proportionate deduction 37.5%'); expect(f.ruleId).toBe(rule); expect(f.split.insurer).toBe(37500); expect(f.strength).toBe('clear');
  });
  test('a fee cut depends on how the hospital bills', () => {
    const c = base(), at = (v: 'yes' | 'no' | 'unknown') => one('Surgeon fee', 1000, 375, 'Proportionate deduction', { ...c, stay: { ...c.stay, differentialBilling: v } });
    expect(at('yes').split.you).toBe(37500); expect(at('no').split.insurer).toBe(37500); expect(at('no').strength).toBe('clear'); expect(at('unknown').strength).toBe('prove');
  });
  test('too high a percentage gives back only the extra', () => { const c = base(); const f = one('Surgeon fee', 1000, 500, 'Proportionate deduction', { ...c, stay: { ...c.stay, differentialBilling: 'yes' } }); expect(f.split).toEqual({ insurer: 12500, hospital: 0, you: 37500 }); });
  test('room rent cut beyond the limit', () => { expect(one('Room rent', 24000, 12000, 'Room rent restricted').split).toEqual({ insurer: 300000, hospital: 0, you: 900000 }); });
  test('no room limit, no room cut', () => { const c = base(); expect(one('Room rent', 24000, 9000, 'Room rent restricted', { ...c, policy: { ...c.policy, roomLimit: null } }).split.insurer).toBe(900000); });
  test('the four lists have three owners', () => {
    const own = (d: string, c?: ClaimCase) => { const s = one(d, 100, 100, 'Non-payable item', c).split; return s.insurer ? 'insurer' : s.hospital ? 'hospital' : 'you'; };
    expect([own('Gloves'), own('Admission kit'), own('Gauze'), own('Registration charges')]).toEqual(['you', 'hospital', 'hospital', 'hospital']);
    const c = base(); expect(own('Gloves', { ...c, policy: { ...c.policy, consumablesCover: true } })).toBe('insurer');
  });
  test('a cited clause is not called wrong', () => { const f = one('Physiotherapy', 1000, 1000, 'Exclusion 4.2 of the policy'); expect(f.split.you).toBe(100000); expect(f.strength).toBe('prove'); });
  test('co-payment is worked out on the payable claim', () => {
    const a = assess(open('thomas').claim); const f = a.findings.find((x) => x.ruleId === 'copay')!;
    expect(f.split.you).toBe(Math.round((31345000 - 520000) * 0.1)); expect(f.split.insurer + f.split.you).toBe(f.cut);
  });
  test('an item missing from the settlement is found', () => { expect(assess(open('thomas').claim).leftOut).toEqual([{ desc: 'Repeat echocardiography', amount: 320000 }]); });
  test('papers that are only grouped differently raise nothing', () => { const c = open('sunita').claim; expect(assess({ ...c, bill: [{ id: 'b', desc: 'Everything', amount: rupees(250000) }] }).leftOut).toEqual([]); });
});

test('1,000 random claims: every cut is shared out in full and nothing is claimed twice', () => {
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = <T,>(xs: T[]): T => xs[Math.floor(rnd() * xs.length)];
  const names = ['Room rent', 'ICU charges', 'Surgeon fee', 'Pharmacy', 'Stent', 'CT scan', 'Gloves', 'Gown', 'Gauze', 'Urine bag', 'Unheard of thing', 'Nursing charges'];
  const why = ['Proportionate deduction', 'Room rent restricted to limit', 'Non-payable item', 'Reasonable and customary', '', 'Exclusion 4.1'];
  for (let i = 0; i < 1000; i++) {
    const c = base();
    const cuts = Array.from({ length: 1 + Math.floor(rnd() * 9) }, (_, k) => { const billed = Math.floor(rnd() * 5_000_000); return { id: `c${k}`, desc: pick(names), billed, cut: Math.floor(rnd() * (billed + 1)), remark: pick(why) }; });
    const pctCo = pick([0, 0, 10, 20]);
    if (pctCo) cuts.push({ id: 'co', desc: 'Co-payment', billed: 0, cut: Math.floor((sum(cuts.map((x) => x.billed)) * pctCo) / 100), remark: 'Co-payment' });
    const cl: ClaimCase = { ...c, cuts, bill: [], statedPaid: null, policy: { ...c.policy, copayPct: pctCo, consumablesCover: rnd() < 0.5, roomLimit: pick([null, undefined, 300000, 900000]) }, stay: { ...c.stay, differentialBilling: pick(['yes', 'no', 'unknown'] as const) } };
    const a = assess(cl);
    expect(audit(cl, a).filter((k) => !k.ok)).toEqual([]);
    for (const f of a.findings) if (f.ruleId !== 'copay') expect(Math.min(f.split.insurer, f.split.hospital, f.split.you)).toBeGreaterThanOrEqual(0);
    if (a.totals.insurer > 0) { const l = writeInsurerLetter(cl, a, audit(cl, a), null, '2026-12-26')!; expect(traceAmounts([l], cl, a).bad).toEqual([]); }
  }
}, 30_000);

test('the letter check catches an invented amount', () => {
  const c = open('sunita').claim, a = assess(c), l = writeInsurerLetter(c, a, audit(c, a), null, '2026-12-26')!;
  expect(traceAmounts([{ ...l, body: l.body + ' ₹99,999' }], c, a).bad).toEqual(['₹99,999']);
});

describe('dates', () => {
  test('the ladder', () => { expect(ladder('2026-12-27').map((s) => s.date)).toEqual(['2026-12-27', '2027-01-11', '2027-01-27', '2028-01-27']); });
  test('leap day', () => { expect(addYear('2028-02-29')).toBe('2029-02-28'); });
  test('late evening UTC is the next day in India', () => { expect(todayIST(new Date('2026-12-26T19:00:00Z'))).toBe('2026-12-27'); });
  test('the calendar file is well formed', () => {
    const f = calendarFile('A;1', ladder('2026-12-27'), new Date('2026-12-27T00:00:00Z')); const enc = new TextEncoder();
    expect(f.match(/BEGIN:VEVENT/g)).toHaveLength(3); for (const l of f.split('\r\n')) expect(enc.encode(l).length).toBeLessThanOrEqual(75); expect(f).toContain('DTSTART;VALUE=DATE:20270111');
  });
});

describe('ombudsman offices', () => {
  test.each([['Ghaziabad', 'Noida'], ['Vaishali, Ghaziabad', 'Noida'], ['Gurugram', 'Delhi'], ['gurgaon', 'Delhi'], ['Navi Mumbai', 'Thane'], ['Mumbai', 'Mumbai'], ['Ambala, Haryana', 'Chandigarh'], ['Lucknow', 'Lucknow'], ['Banglore', 'Bengaluru'], ['Nagpur', 'Pune']])('%s goes to %s', (p, city) => { expect(findOffice(p)?.office.city).toBe(city); });
  test('an unknown place gives none', () => { expect(findOffice('Springfield')).toBeNull(); expect(OFFICES).toHaveLength(18); });
});

describe('words', () => {
  test('each sentence has Hindi, except those only used in letters', () => { for (const k of TEXT_KEYS) { const [en, hi] = textPair(k); expect(en, k).toBeTruthy(); if (!k.startsWith('L.')) { expect(hi, k).toBeTruthy(); const v = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort(); expect([...new Set(v(hi))], k).toEqual([...new Set(v(en))]); } } });
  test('each rule has a source and Hindi', () => { for (const [id, r] of Object.entries(RULES)) { expect(r.source.title).toBeTruthy(); expect(RULE_HI[id as keyof typeof RULE_HI], id).toBeTruthy(); } });
  test('each reason a letter can use has letter wording', () => { for (const s of SAMPLES) { const c = open(s.id).claim; for (const f of assess(c).findings) if (f.split.insurer !== 0) expect(() => say({ ...f.why, k: `L.${f.why.k}` }, 'en')).not.toThrow(); } });
});
