import { SOURCES } from './rules';
import type { Assessment, Check } from './assess';
import { inr, readAmount, sum } from './money';
import { showDate, daysBetween } from './dates';
import type { ClaimCase, Finding, Paise } from './types';
import { say } from './text';
import type { Office } from './offices';

export interface Letter { to: 'insurer' | 'hospital'; subject: string; body: string }

export const lateDays = (c: ClaimCase): number =>
  c.submittedOn && c.letterOn ? Math.max(0, daysBetween(c.submittedOn, c.letterOn) - 15) : 0;

const line = (f: Finding, i: number): string => {
  const amt = f.split.insurer;
  return `${i + 1}. ${f.desc}: ${inr(amt)}. ${say({ ...f.why, k: `L.${f.why.k}` }, 'en')}`;
};

export function writeInsurerLetter(c: ClaimCase, a: Assessment, checks: Check[], office: Office | null, today: string): Letter | null {
  if (a.totals.insurer <= 0) return null;
  const owed = a.findings.filter((f) => f.split.insurer > 0);
  const clear = owed.filter((f) => f.strength === 'clear'), prove = owed.filter((f) => f.strength === 'prove');
  const minus = a.findings.filter((f) => f.split.insurer < 0);
  const used = new Set(owed.map((f) => f.ruleId));
  const p: string[] = [
    `Date: ${showDate(today)}`,
    `To: The Grievance Redressal Officer\n${c.insurer || 'The insurer'}`,
    `Claim no: ${c.claimNo || 'not stated'}\nPolicy no: ${c.policyNo || 'not stated'}\nPatient: ${c.patient || c.policyholder || 'not stated'}\nHospital: ${c.stay.hospital || 'not stated'}`,
    'Dear Sir or Madam,',
    `I am writing about your settlement${c.letterOn ? ` of ${showDate(c.letterOn)}` : ''}. I ask you to review deductions of ${inr(a.totals.insurer)}. I do not dispute the other ${inr(a.totals.you + a.totals.hospital)} with you.`,
  ];
  if (clear.length) p.push(`Deductions that the rules do not allow, ${inr(sum(clear.map((f) => f.split.insurer)))} in all. Please pay these.\n${clear.map(line).join('\n')}`);
  if (prove.length) p.push(`Deductions with no basis shown, ${inr(sum(prove.map((f) => f.split.insurer)))} in all. Please pay these, or send me the policy clause and the hospital tariff that support each one.\n${prove.map(line).join('\n')}`);
  if (minus.length) p.push(minus.map((f) => `Less: ${inr(-f.split.insurer)}. ${say({ ...f.why, k: `L.${f.why.k}` }, 'en')}`).join('\n'));
  const basis: string[] = [];
  if (['pd-excluded', 'pd-icu', 'pd-flat', 'pd-prove', 'pd-allowed'].some((r) => used.has(r as never)))
    basis.push(`Proportionate deductions: the definition of associated medical expenses in the policy wording, as required by IRDAI circular ${SOURCES.proportionate.ref} of ${SOURCES.proportionate.date}. It leaves out pharmacy and consumables, implants and medical devices, and diagnostics. It does not allow the deduction on ICU charges, or where the hospital does not follow differential billing.`);
  if (used.has('list-1-cover')) basis.push('Consumables: the consumables cover in my policy schedule.');
  if (used.has('cite-clause') || used.has('left-out') || used.has('pd-prove')) basis.push(`Reasons: para 17 of the IRDAI Master Circular on Health Insurance Business of ${SOURCES.health2024.date}. A partial disallowance must refer to the specific terms and conditions of the policy.`);
  const late = lateDays(c);
  if (late > 0) basis.push(`Delay: I submitted the claim on ${showDate(c.submittedOn!)} and you settled it on ${showDate(c.letterOn!)}, ${late} days after the 15 days allowed by the IRDAI Master Circular on Protection of Policyholders' Interests of ${SOURCES.ppi2024.date}. Please add the interest due, at the bank rate plus 2 percent.`);
  p.push(`Basis\n${basis.map((b) => `- ${b}`).join('\n')}`);
  const sums = checks.find((k) => k.id === 'letter' && !k.ok);
  if (sums) p.push(`Your statement also does not add up. ${say(sums.detail, 'en')}. Please send a corrected statement.`);
  p.push(`Please resolve this within two weeks and send me a revised settlement statement. If it is not resolved, I will register it on Bima Bharosa and then approach the Insurance Ombudsman${office ? `, ${office.city} office` : ''}.`);
  p.push(`Yours faithfully,\n${c.policyholder || c.patient}`);
  return { to: 'insurer', subject: `Claim ${c.claimNo || ''}: please correct deductions of ${inr(a.totals.insurer)}`.replace('Claim :', 'Claim:'), body: p.join('\n\n') };
}

export function writeHospitalLetter(c: ClaimCase, a: Assessment, today: string): Letter | null {
  const items = a.findings.filter((f) => f.split.hospital > 0);
  if (!items.length) return null;
  const body = [
    `Date: ${showDate(today)}`,
    `To: The Billing Manager\n${c.stay.hospital || 'The hospital'}`,
    `Patient: ${c.patient || c.policyholder || 'not stated'}${c.stay.admitted && c.stay.discharged ? `\nStay: ${showDate(c.stay.admitted)} to ${showDate(c.stay.discharged)}` : ''}`,
    'Dear Sir or Madam,',
    `My final bill lists these items as separate charges, ${inr(a.totals.hospital)} in all:`,
    items.map((f, i) => `${i + 1}. ${f.desc}: ${inr(f.split.hospital)}. ${say(f.working, 'en')}`).join('\n'),
    `IRDAI circular ${SOURCES.lists.ref} of ${SOURCES.lists.date} treats List II items as part of the room charge, List III as part of the procedure charge and List IV as part of the cost of treatment. It says that hospitals are not to bill them to the policyholder.`,
    'Please reverse these charges, refund what I have paid for them and send me a corrected bill. If you believe a charge is right, please tell me in writing why.',
    `Yours faithfully,\n${c.policyholder || c.patient}`,
  ].join('\n\n');
  return { to: 'hospital', subject: `Refund of ${inr(a.totals.hospital)} billed separately, ${c.patient || c.policyholder}`, body };
}

/** Every rupee amount a letter may contain. Anything else is an error. */
export function traceAmounts(letters: Letter[], c: ClaimCase, a: Assessment): { total: number; bad: string[] } {
  const known = new Set<Paise>();
  const add = (...xs: (Paise | null | undefined)[]) => xs.forEach((x) => { if (typeof x === 'number') known.add(Math.abs(x)); });
  for (const x of c.cuts) add(x.billed, x.cut);
  for (const f of a.findings) {
    add(f.billed, f.cut, f.split.insurer, f.split.hospital, f.split.you);
    for (const v of Object.values({ ...f.why.v, ...f.working.v })) if (v.startsWith('₹')) add(readAmount(v));
  }
  add(a.totals.insurer, a.totals.hospital, a.totals.you, a.totals.you + a.totals.hospital, c.statedPaid);
  const billed = sum(c.cuts.map((x) => x.billed)), cut = sum(c.cuts.map((x) => x.cut));
  add(billed, cut, billed - cut);
  for (const s of ['clear', 'prove'] as const) add(sum(a.findings.filter((f) => f.strength === s && f.split.insurer > 0).map((f) => f.split.insurer)));
  let total = 0; const bad: string[] = [];
  for (const l of letters) for (const m of `${l.subject}\n${l.body}`.matchAll(/₹[\d,]+(?:\.\d{1,2})?/g)) {
    total++;
    const v = readAmount(m[0].replace(/,$/, ''));
    if (v === null || !known.has(v)) bad.push(m[0]);
  }
  return { total, bad };
}
