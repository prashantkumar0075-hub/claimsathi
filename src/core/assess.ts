import { classify } from './classify';
import { inr, pct, sum } from './money';
import type { Category, ClaimCase, Classification, CutLine, Finding, Msg, Owner, Paise, Reason, RuleId, Strength } from './types';

/** What the insurer says it did, read from the remark. */
export function readReason(line: CutLine, category: Category): Reason {
  const r = line.remark.toLowerCase();
  if (line.cut === 0) return 'none';
  if (category === 'copay' || /co-?pay/.test(r)) return 'copay';
  if (/proportion|pro-?rata/.test(r)) return 'proportionate';
  if (/reasonable|customary|r\s*&\s*c/.test(r)) return 'customary';
  if (/room rent|room limit|eligib|restricted to rs|per day/.test(r) && (category === 'room' || category === 'icu')) return 'room_limit';
  if (/non-?\s?(payable|medical|admissible)|not payable|not admissible|not covered|consumable|irdai? list|annexure/.test(r)) return 'non_payable';
  return 'other';
}

/** The share of room-linked fees the insurer may hold back: 1 - eligible rent / actual rent. */
export function roomRatio(c: ClaimCase): number {
  const { roomLimit } = c.policy, { roomRate } = c.stay;
  if (!roomLimit || !roomRate || roomRate <= roomLimit) return 0;
  return 1 - roomLimit / roomRate;
}

export type Overrides = Record<string, Classification>;

export interface Assessment {
  findings: Finding[];
  totals: Record<Owner, Paise>;
  /** The insurer's part, split by how firm it is. */
  clear: Paise;
  prove: Paise;
  leftOut: { desc: string; amount: Paise }[];
}

const FIRM: Category[] = ['pharmacy', 'consumable', 'implant', 'diagnostics'];
const m = (k: string, v?: Record<string, string>): Msg => ({ k, v });

function assessLine(c: ClaimCase, line: CutLine, cl: Classification): Finding {
  const { cut, billed } = line;
  const reason = readReason(line, cl.category);
  const make = (owner: Partial<Record<Owner, Paise>>, strength: Strength, ruleId: RuleId, why: Msg, working: Msg): Finding => ({
    lineId: line.id, desc: line.desc, billed, cut, category: cl.category, reason, strength, ruleId, why, working,
    split: { insurer: owner.insurer ?? 0, hospital: owner.hospital ?? 0, you: owner.you ?? 0 },
  });
  const ratio = roomRatio(c);
  const none = m('w.zero', { cut: inr(cut) });

  if (reason === 'room_limit' && cl.category === 'room') {
    const { roomRate: rate, roomDays: days } = c.stay, limit = c.policy.roomLimit;
    if (limit === null) return make({ insurer: cut }, 'clear', 'cite-clause', m('why.noLimit'), none);
    if (rate && days && limit !== undefined) {
      const due = Math.max(0, rate - limit) * days;
      const fair = Math.min(cut, due), over = cut - fair;
      const working = m('w.room', { rate: inr(rate), limit: inr(limit), days: String(days), due: inr(due) });
      return over > 0
        ? make({ you: fair, insurer: over }, 'clear', 'room-limit', m('why.roomOver', { fair: inr(fair), over: inr(over) }), working)
        : make({ you: cut }, 'clear', 'room-limit', m('why.room'), working);
    }
    return make({ insurer: cut }, 'prove', 'cite-clause', m('why.roomUnknown'), m('w.roomUnknown'));
  }

  if (reason === 'proportionate') {
    if (cl.category === 'icu') return make({ insurer: cut }, 'clear', 'pd-icu', m('why.icu'), none);
    if (FIRM.includes(cl.category)) return make({ insurer: cut }, 'clear', 'pd-excluded', m(`why.pd.${cl.category}`), none);
    if (cl.category === 'associate' || cl.category === 'room') {
      if (c.stay.differentialBilling === 'no') return make({ insurer: cut }, 'clear', 'pd-flat', m('why.flat'), none);
      const due = Math.round(billed * ratio);
      const fair = Math.min(cut, due), over = cut - fair;
      const working = m('w.ratio', { billed: inr(billed), pct: pct(ratio * 100), due: inr(due) });
      if (over > 100) return make({ insurer: over, you: fair }, 'clear', 'pd-allowed', m('why.pdOver', { pct: pct(ratio * 100), over: inr(over) }), working);
      if (c.stay.differentialBilling === 'yes') return make({ you: cut }, 'clear', 'pd-allowed', m('why.pdFair'), working);
      return make({ insurer: cut }, 'prove', 'pd-prove', m('why.pdProve'), working);
    }
  }

  if (reason === 'copay' || cl.category === 'copay') return make({ you: cut }, 'clear', 'copay', m('why.copay'), m('w.copayPct', { pct: pct(c.policy.copayPct) }));

  if (cl.category === 'listed' && cl.list) {
    const { no, item, name } = cl.list;
    const where = m('w.list', { no, item: String(item), name });
    if (no === 'I') return c.policy.consumablesCover
      ? make({ insurer: cut }, 'clear', 'list-1-cover', m('why.cover'), where)
      : make({ you: cut }, 'clear', 'list-1', m('why.optional'), where);
    return make({ hospital: cut }, 'clear', ({ II: 'list-2', III: 'list-3', IV: 'list-4' } as const)[no], m(`why.list${no}`), where);
  }
  if (cl.category === 'comfort') return c.policy.consumablesCover
    ? make({ insurer: cut }, 'prove', 'list-1-cover', m('why.cover'), m('w.youSaid'))
    : make({ you: cut }, 'clear', 'list-1', m('why.comfort'), m('w.youSaid'));

  const bare = m('w.noClause', { cut: inr(cut), billed: inr(billed) });
  if (reason === 'customary') return make({ insurer: cut }, 'prove', 'cite-clause', m('why.customary'), bare);
  if (reason === 'non_payable') return make({ insurer: cut }, 'prove', 'cite-clause', m('why.notListed'), m('w.notListed'));
  return /clause|section|exclusion|sub-?limit|condition/i.test(line.remark)
    ? make({ you: cut }, 'prove', 'cite-clause', m('why.cited'), m('w.remark', { remark: line.remark }))
    : make({ insurer: cut }, 'prove', 'cite-clause', m('why.noClause'), bare);
}

export const classifyLine = (_c: ClaimCase, line: CutLine): Classification => {
  const first = classify(line.desc, false);
  const reason = readReason(line, first.category);
  return reason === 'non_payable' ? classify(line.desc, true) : first;
};

/** Bill items the settlement never mentions. Lines are matched by words and amount. */
export function findLeftOut(c: ClaimCase): { desc: string; amount: Paise }[] {
  if (!c.bill.length || !c.cuts.length) return [];
  if (sum(c.bill.map((b) => b.amount)) <= sum(c.cuts.map((x) => x.billed))) return [];
  const free = c.cuts.map((x) => x.billed);
  const out: { desc: string; amount: Paise }[] = [];
  for (const b of c.bill) {
    const i = free.indexOf(b.amount);
    if (i >= 0) free[i] = -1;
    else out.push({ desc: b.desc, amount: b.amount });
  }
  // The gap has to equal the items named, or the two papers are simply grouped differently.
  const gap = sum(c.bill.map((b) => b.amount)) - sum(c.cuts.map((x) => x.billed));
  return sum(out.map((o) => o.amount)) === gap ? out : [];
}

export function assess(c: ClaimCase, overrides: Overrides = {}): Assessment {
  const findings: Finding[] = [];
  for (const line of c.cuts) {
    if (line.cut <= 0) continue;
    findings.push(assessLine(c, line, overrides[line.id] ?? classifyLine(c, line)));
  }
  const leftOut = findLeftOut(c);
  leftOut.forEach((l, i) => findings.push({
    lineId: `m${i + 1}`, desc: l.desc, billed: l.amount, cut: l.amount, category: classify(l.desc, false).category, reason: 'none',
    split: { insurer: l.amount, hospital: 0, you: 0 }, strength: 'prove', ruleId: 'left-out',
    why: m('why.leftOut'), working: m('w.leftOut', { amount: inr(l.amount) }),
  }));

  // A co-payment is a share of what is payable. Work it out again on the corrected claim.
  const copay = findings.find((f) => f.ruleId === 'copay');
  if (copay && c.policy.copayPct > 0) {
    const billed = sum(c.cuts.map((x) => x.billed)) + sum(leftOut.map((l) => l.amount));
    const rightly = sum(findings.filter((f) => f !== copay).map((f) => f.split.you + f.split.hospital));
    const fair = Math.round(((billed - rightly) * c.policy.copayPct) / 100);
    if (fair < copay.cut) {
      copay.split = { you: fair, hospital: 0, insurer: copay.cut - fair };
      copay.why = m('why.copayOver', { pct: pct(c.policy.copayPct), over: inr(copay.cut - fair) });
    } else if (fair > copay.cut) {
      // Money won back carries the same share, so the claim is not overstated.
      const extra = fair - copay.cut;
      copay.split = { you: fair, hospital: 0, insurer: -extra };
      copay.why = m('why.copayMore', { pct: pct(c.policy.copayPct), extra: inr(extra) });
    }
    copay.working = m('w.copay', { base: inr(billed - rightly), pct: pct(c.policy.copayPct), due: inr(fair) });
  }

  const totals = { insurer: 0, hospital: 0, you: 0 } as Record<Owner, Paise>;
  for (const f of findings) for (const o of ['insurer', 'hospital', 'you'] as Owner[]) totals[o] += f.split[o];
  const clear = sum(findings.filter((f) => f.strength === 'clear').map((f) => f.split.insurer));
  return { findings, totals, clear, prove: totals.insurer - clear, leftOut };
}

export interface Check { id: 'split' | 'cap' | 'letter'; ok: boolean; detail: Msg }

/** Independent checks on the arithmetic, run before anything is written to anyone. */
export function audit(c: ClaimCase, a: Assessment): Check[] {
  const billed = sum(c.cuts.map((x) => x.billed)), cut = sum(c.cuts.map((x) => x.cut));
  const split = a.totals.insurer + a.totals.hospital + a.totals.you, left = sum(a.leftOut.map((l) => l.amount));
  const bad = a.findings.filter((f) => f.split.insurer + f.split.hospital + f.split.you !== f.cut);
  const checks: Check[] = [
    { id: 'split', ok: bad.length === 0 && split === cut + left, detail: m('chk.split', { split: inr(split), cut: inr(cut + left) }) },
    { id: 'cap', ok: a.findings.every((f) => f.split.insurer <= f.cut), detail: m('chk.cap', { n: String(a.findings.length) }) },
  ];
  if (c.statedPaid !== null) checks.push({ id: 'letter', ok: billed - cut === c.statedPaid, detail: m('chk.letter', { billed: inr(billed), cut: inr(cut), net: inr(billed - cut), stated: inr(c.statedPaid) }) });
  return checks;
}
