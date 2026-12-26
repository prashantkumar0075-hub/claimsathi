import { LIST_ITEMS } from '../core/lists';
import { norm } from '../core/classify';
import type { Category, Classification } from '../core/types';

/** Turns text into vectors of meaning. The browser uses MiniLM; tests may use a stand-in. */
export interface Meaning { embed(texts: string[]): Promise<number[][]> }

const dot = (a: number[], b: number[]): number => a.reduce((s, x, i) => s + x * b[i], 0);

const KINDS: [Category, string[]][] = [
  ['diagnostics', ['blood test', 'medical scan', 'laboratory investigation', 'diagnostic imaging', 'biopsy report']],
  ['pharmacy', ['medicine tablets', 'antibiotic injection', 'intravenous drug', 'eye drops', 'inhaler medicine']],
  ['implant', ['implant fixed inside the body', 'orthopaedic plate and screws', 'heart valve', 'surgical mesh', 'joint prosthesis']],
  ['consumable', ['surgical suture', 'syringe and needle', 'intravenous cannula', 'wound dressing', 'surgical drain tube']],
  ['associate', ['surgeon professional fee', 'operation theatre charge', 'doctor visit fee', 'anaesthesia fee', 'physiotherapy session']],
  ['icu', ['intensive care unit charge']], ['room', ['hospital room rent']],
];

let anchors: { vec: number[]; cl: Omit<Classification, 'confidence' | 'via'>; name: string }[] | null = null;
let anchorsFor: Meaning | null = null;

async function loadAnchors(m: Meaning) {
  if (anchors && anchorsFor === m) return anchors;
  const names: string[] = [], cls: Omit<Classification, 'confidence' | 'via'>[] = [];
  for (const it of LIST_ITEMS) { names.push(norm(it.name)); cls.push({ category: 'listed', list: { no: it.no, item: it.item, name: it.name } }); }
  for (const [category, xs] of KINDS) for (const x of xs) { names.push(x); cls.push({ category }); }
  const vecs = await m.embed(names);
  anchors = vecs.map((vec, i) => ({ vec, cl: cls[i], name: names[i] }));
  anchorsFor = m;
  return anchors;
}

/** Below this the match is a guess, so the agent asks instead. Set on the labelled lines in eval/. */
export const TRUST = 0.55;
/** A second reading this close, with a different outcome, also makes the match a guess. */
export const MARGIN = 0.04;

const outcome = (c: { category: Category; list?: { no: string } }): string => (c.list ? c.list.no : c.category);

export async function closest(m: Meaning, desc: string): Promise<{ cl: Classification; near: string; score: number; sure: boolean }> {
  const all = await loadAnchors(m);
  const [v] = await m.embed([norm(desc)]);
  const ranked = all.map((a) => ({ a, s: dot(a.vec, v) })).sort((x, y) => y.s - x.s);
  const { a: best, s: score } = ranked[0];
  const rival = ranked.find((r) => outcome(r.a.cl) !== outcome(best.cl))?.s ?? 0;
  return { cl: { ...best.cl, confidence: score, via: 'model' }, near: best.cl.list?.name ?? best.name, score, sure: score >= TRUST && score - rival >= MARGIN };
}
