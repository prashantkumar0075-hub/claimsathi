import { assess, audit, classifyLine, readReason, type Assessment, type Check, type Overrides } from '../core/assess';
import { inr, sum } from '../core/money';
import { readCase, type Reading } from '../core/parse';
import { findOffice, type Office } from '../core/offices';
import { ladder, type Step } from '../core/dates';
import { traceAmounts, writeHospitalLetter, writeInsurerLetter, type Letter } from '../core/letters';
import type { ClaimCase, Classification, Msg, Paise, YesNo } from '../core/types';
import { closest, type Meaning } from './meaning';

export type ToolName =
  | 'read_papers' | 'sort_lines' | 'compare_meaning' | 'check_cuts' | 'weigh_questions' | 'ask_person'
  | 'check_sums' | 'find_office' | 'set_dates' | 'write_letters' | 'trace_amounts' | 'finish';

export interface Question {
  id: string;
  kind: 'differential' | 'line' | 'roomLimit';
  /** The cut line a question is about. */
  lineId?: string;
  item?: string;
  options: string[];
  /** How much money the answer can move between owners. */
  swing: Paise | null;
}

export interface LogEntry {
  n: number;
  tool: ToolName;
  why: Msg;
  saw: Msg[];
  status: 'running' | 'done' | 'waiting' | 'warn';
  question?: Question;
  ms?: number;
}

export interface Papers { id: string; bill: string; letter: string; policy: string }

export interface State {
  papers: Papers;
  today: string;
  claim: ClaimCase | null;
  reading: Reading | null;
  /** Set when a person has corrected the table, so the papers are not read over it. */
  sorted: Overrides | null;
  unknown: string[];
  triedMeaning: boolean;
  assessment: Assessment | null;
  weighed: boolean;
  queue: Question[];
  asked: string[];
  skipped: string[];
  checks: Check[] | null;
  office: { office: Office; place: string } | null;
  officeTried: boolean;
  dates: Step[] | null;
  letters: Letter[] | null;
  traced: { total: number; bad: string[] } | null;
  done: boolean;
}

export const start = (papers: Papers, today: string, claim: ClaimCase | null = null): State => ({
  papers, today, claim, reading: null, sorted: null, unknown: [], triedMeaning: false, assessment: null, weighed: false,
  queue: [], asked: [], skipped: [], checks: null, office: null, officeTried: false, dates: null, letters: null, traced: null, done: false,
});

const LINE_OPTIONS = ['supply', 'comfort', 'unsure'];
const lineAs = (answer: string): Classification | null =>
  answer === 'supply' ? { category: 'consumable', confidence: 1, via: 'you' }
    : answer === 'comfort' ? { category: 'comfort', confidence: 1, via: 'you' } : null;

const withBilling = (c: ClaimCase, v: YesNo): ClaimCase => ({ ...c, stay: { ...c.stay, differentialBilling: v } });

/** The spread of outcomes across the possible answers. Zero means the answer cannot matter. */
function spread(outcomes: Assessment[]): Paise {
  const by = (k: 'insurer' | 'you' | 'hospital') => outcomes.map((o) => o.totals[k]);
  return Math.max(...(['insurer', 'you', 'hospital'] as const).map((k) => Math.max(...by(k)) - Math.min(...by(k))));
}

/** Works out which missing facts can move money, by trying every answer before asking. */
export function weigh(s: State): { ask: Question[]; skip: Question[] } {
  const c = s.claim!, over = s.sorted ?? {}, ask: Question[] = [], skip: Question[] = [];
  const offer = (q: Question) => { if (!s.asked.includes(q.id)) (q.swing === 0 ? skip : ask).push(q); };
  const needsLimit = c.cuts.some((l) => ['room_limit', 'proportionate'].includes(readReason(l, over[l.id]?.category ?? 'unknown')) || /room rent restricted/i.test(l.remark));
  if (c.policy.roomLimit === undefined && needsLimit) offer({ id: 'roomLimit', kind: 'roomLimit', options: [], swing: null });
  if (c.stay.differentialBilling === 'unknown' && s.assessment!.findings.some((f) => f.ruleId === 'pd-prove'))
    offer({ id: 'differential', kind: 'differential', options: ['yes', 'no', 'unsure'], swing: spread([assess(withBilling(c, 'yes'), over), assess(withBilling(c, 'no'), over)]) });
  for (const id of s.unknown) {
    const l = c.cuts.find((x) => x.id === id)!;
    const swing = spread(['supply', 'comfort'].map((a) => assess(c, { ...over, [id]: lineAs(a)! })));
    offer({ id: `line:${id}`, kind: 'line', lineId: id, item: l.desc, options: LINE_OPTIONS, swing });
  }
  ask.sort((a, b) => (b.swing ?? Infinity) - (a.swing ?? Infinity));
  return { ask, skip };
}

export interface Move { tool: ToolName; why: Msg; question?: Question }

/**
 * Decides the next step from what is known now. Nothing is scripted by claim: a claim with no doubt
 * asks nothing, a fair settlement ends without a complaint, and any new fact sends the agent back to check again.
 */
export function plan(s: State, hasMeaning: boolean): Move {
  const c = s.claim;
  if (!c) return { tool: 'read_papers', why: { k: 'do.read' } };
  if (!s.sorted) return { tool: 'sort_lines', why: { k: 'do.sort' } };
  if (s.unknown.length && !s.triedMeaning && hasMeaning)
    return { tool: 'compare_meaning', why: { k: 'do.model', v: { items: s.unknown.map((id) => `"${c.cuts.find((l) => l.id === id)!.desc}"`).join(', ') } } };
  if (!s.assessment) return { tool: 'check_cuts', why: { k: s.asked.length ? 'do.recheck' : 'do.check' } };
  if (!s.weighed) { const w = weigh(s); if (w.ask.length || w.skip.some((q) => !s.skipped.includes(q.id))) return { tool: 'weigh_questions', why: { k: 'do.weigh' } }; }
  if (s.queue.length) {
    const q = s.queue[0];
    return { tool: 'ask_person', question: q, why: q.kind === 'roomLimit' ? { k: 'do.askLimit' } : { k: 'do.ask', v: { swing: inr(q.swing ?? 0) } } };
  }
  if (!s.checks) return { tool: 'check_sums', why: { k: 'do.audit' } };
  const { insurer, hospital } = s.assessment.totals;
  if (insurer > 0 && !s.officeTried) return { tool: 'find_office', why: { k: 'do.office', v: { city: c.stay.city || c.stay.hospital || '?' } } };
  if (insurer > 0 && !s.dates) return { tool: 'set_dates', why: { k: 'do.dates' } };
  if ((insurer > 0 || hospital > 0) && !s.letters) {
    const v = insurer > 0 && hospital > 0 ? { who: 'both' } : insurer > 0 ? { who: 'insurer' } : { who: 'hospital' };
    return { tool: 'write_letters', why: { k: `do.write.${v.who}` } };
  }
  if (s.letters?.length && !s.traced) return { tool: 'trace_amounts', why: { k: 'do.proof' } };
  return { tool: 'finish', why: { k: insurer > 0 ? 'do.end' : 'do.stop' } };
}

type Seen = { saw: Msg[]; warn?: boolean };

const TOOLS: Record<Exclude<ToolName, 'ask_person'>, (s: State, m: Meaning | null) => Promise<Seen> | Seen> = {
  read_papers(s) {
    const { claim, reading } = readCase(s.papers.id, s.papers.bill, s.papers.letter, s.papers.policy);
    if (!claim.cuts.length) throw new Error('NO_TABLE');
    s.claim = claim; s.reading = reading;
    return { saw: [{ k: 'saw.read', v: { cuts: String(claim.cuts.length), bill: String(claim.bill.length), cut: inr(sum(claim.cuts.map((l) => l.cut))) } }] };
  },
  sort_lines(s) {
    const c = s.claim!; s.sorted = {}; s.unknown = [];
    const cut = c.cuts.filter((l) => l.cut > 0);
    for (const l of cut) {
      const cl = classifyLine(c, l);
      s.sorted[l.id] = cl;
      if (cl.category === 'unknown' || (cl.via === 'spelling' && cl.confidence < 0.7)) s.unknown.push(l.id);
    }
    return { saw: [{ k: 'saw.sort', v: { n: String(cut.length), known: String(cut.length - s.unknown.length) } }] };
  },
  async compare_meaning(s, m) {
    s.triedMeaning = true;
    if (!m) return { saw: [{ k: 'saw.modelOff' }] };
    const saw: Msg[] = [], left: string[] = [];
    for (const id of s.unknown) {
      const l = s.claim!.cuts.find((x) => x.id === id)!;
      let hit: Awaited<ReturnType<typeof closest>>;
      try { hit = await closest(m, l.desc); } catch (e) { console.warn('The language model could not be used', e); return { saw: [{ k: 'saw.modelOff' }] }; }
      if (hit.sure) { s.sorted![id] = hit.cl; saw.push({ k: 'saw.modelYes', v: { items: l.desc, near: hit.near } }); }
      else { left.push(id); saw.push({ k: 'saw.modelNo', v: { near: hit.near } }); }
    }
    s.unknown = left;
    return { saw };
  },
  check_cuts(s) {
    s.assessment = assess(s.claim!, s.sorted!);
    const t = s.assessment.totals;
    return { saw: [{ k: 'saw.check', v: { insurer: inr(t.insurer), hospital: inr(t.hospital), you: inr(t.you) } }] };
  },
  weigh_questions(s) {
    const { ask, skip } = weigh(s);
    const fresh = skip.filter((q) => !s.skipped.includes(q.id));
    s.queue = ask; s.weighed = true; s.skipped.push(...fresh.map((q) => q.id));
    return { saw: [{ k: 'saw.weigh', v: { ask: String(ask.length), skip: String(fresh.length) } }, ...fresh.filter((q) => q.item).map((q) => ({ k: 'saw.weighSkip', v: { item: q.item! } }))] };
  },
  check_sums(s) {
    s.checks = audit(s.claim!, s.assessment!);
    const bad = s.checks.filter((k) => !k.ok);
    if (bad.some((b) => b.id !== 'letter')) throw new Error('AUDIT');
    return bad.length ? { saw: [{ k: 'saw.auditBad' }, bad[0].detail], warn: true } : { saw: [{ k: 'saw.auditOk', v: { n: String(s.checks.length) } }] };
  },
  find_office(s) {
    s.officeTried = true;
    s.office = findOffice(`${s.claim!.stay.city} ${s.claim!.stay.hospital}`);
    return s.office ? { saw: [{ k: 'saw.office', v: { office: s.office.office.city, place: s.office.place } }] } : { saw: [{ k: 'saw.officeNo' }], warn: true };
  },
  set_dates(s) {
    s.dates = ladder(s.today);
    const d = (id: Step['id']) => s.dates!.find((x) => x.id === id)!.date;
    return { saw: [{ k: 'saw.dates', v: { portal: d('portal'), omb: d('ombudsman') } }] };
  },
  write_letters(s) {
    s.letters = [writeInsurerLetter(s.claim!, s.assessment!, s.checks!, s.office?.office ?? null, s.today), writeHospitalLetter(s.claim!, s.assessment!, s.today)].filter((l): l is Letter => l !== null);
    return { saw: [{ k: s.letters.length === 1 ? 'saw.write1' : 'saw.write2' }] };
  },
  trace_amounts(s) {
    s.traced = traceAmounts(s.letters!, s.claim!, s.assessment!);
    return s.traced.bad.length ? { saw: [{ k: 'saw.proofBad', v: { bad: s.traced.bad.join(', ') } }], warn: true } : { saw: [{ k: 'saw.proofOk', v: { n: String(s.traced.total) } }] };
  },
  finish(s) {
    s.done = true;
    return { saw: [{ k: s.assessment!.totals.insurer > 0 ? 'saw.end' : 'saw.stop' }] };
  },
};

/** Puts an answer into the facts. Everything worked out from the old facts is dropped. */
export function learn(s: State, q: Question, answer: string): void {
  s.asked.push(q.id);
  s.queue = [];
  const c = s.claim!;
  let changed = false;
  if (q.kind === 'differential' && answer !== 'unsure') { s.claim = withBilling(c, answer as YesNo); changed = true; }
  if (q.kind === 'line') {
    const cl = lineAs(answer);
    s.unknown = s.unknown.filter((id) => id !== q.lineId);
    if (cl) { s.sorted = { ...s.sorted, [q.lineId!]: cl }; changed = true; }
  }
  if (q.kind === 'roomLimit' && answer !== 'unsure') {
    s.claim = { ...c, policy: { ...c.policy, roomLimit: answer === 'none' ? null : Number(answer) } };
    changed = true;
  }
  if (changed) s.assessment = null;
  s.weighed = false;
  s.checks = null; s.letters = null; s.traced = null; s.done = false;
}

export interface Hooks {
  meaning: Meaning | null;
  /** Resolves with the option picked, or with paise as text for the room limit. */
  ask: (q: Question) => Promise<string>;
  /** Called whenever the log changes. */
  onLog: (log: LogEntry[], s: State) => void;
  /** Time a step stays on screen before the next one, in milliseconds. */
  pace?: number;
  signal?: AbortSignal;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function run(s: State, h: Hooks): Promise<{ state: State; log: LogEntry[] }> {
  const log: LogEntry[] = [];
  for (let n = 1; !s.done; n++) {
    if (h.signal?.aborted) break;
    if (n > 60) throw new Error('The agent did not settle');
    const move = plan(s, h.meaning !== null);
    const e: LogEntry = { n, tool: move.tool, why: move.why, saw: [], status: move.tool === 'ask_person' ? 'waiting' : 'running', question: move.question };
    log.push(e); h.onLog([...log], s);
    const t0 = performance.now();
    if (move.tool === 'ask_person') {
      const answer = await h.ask(move.question!);
      if (h.signal?.aborted) break;
      learn(s, move.question!, answer);
      e.saw = [{ k: 'saw.ask', v: { answer: `${move.question!.kind}:${answer}` } }];
    } else {
      const seen = await TOOLS[move.tool](s, h.meaning);
      e.saw = seen.saw;
      e.ms = performance.now() - t0;
      if (h.pace) await wait(h.pace);
      e.status = seen.warn ? 'warn' : 'done';
    }
    if (e.status !== 'warn') e.status = 'done';
    h.onLog([...log], s);
  }
  return { state: s, log };
}
