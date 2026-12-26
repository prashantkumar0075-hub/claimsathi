import { LIST_ITEMS, type ListItem } from './lists';
import type { Category, Classification } from './types';

export const norm = (s: string): string =>
  s.toLowerCase().replace(/&/g, ' and ').replace(/x-ray/g, 'x ray').replace(/[^a-z0-9]+/g, ' ').trim();

/** Words that settle what kind of expense a line is, strongest first. */
const CATEGORY_WORDS: [Category, string[]][] = [
  ['copay', ['co pay', 'copay', 'co payment', 'copayment']],
  ['icu', ['icu', 'iccu', 'ccu', 'nicu', 'picu', 'hdu', 'intensive care', 'intensivist']],
  ['implant', ['stent', 'implant', 'mesh', 'prosthesis', 'pacemaker', 'iol', 'intraocular lens', 'bone cement', 'screw', 'plate and screws', 'ligation clip', 'ligation clips', 'titanium clip', 'k wire', 'dj stent', 'valve', 'graft', 'nail', 'balloon', 'catheter', 'guide wire', 'guidewire', 'sheath', 'stapler', 'medical device']],
  ['diagnostics', ['pathology', 'laboratory', 'lab', 'radiology', 'investigation', 'investigations', 'diagnostic', 'diagnostics', 'mri', 'mrcp', 'ct', 'cect', 'ct scan', 'usg', 'ultrasound', 'sonography', 'x ray', 'xray', 'echo', 'echocardiography', '2d echo', 'ecg', 'tmt', 'eeg', 'cbc', 'lft', 'kft', 'rft', 'platelet count', 'biopsy', 'histopathology', 'culture', 'blood test', 'blood tests', 'ns1', 'dengue serology', 'troponin', 'angiography', 'endoscopy', 'pet ct', 'doppler', 'serology', 'urine routine', 'thyroid profile', 'lipid profile']],
  ['pharmacy', ['pharmacy', 'medicine', 'medicines', 'drug', 'drugs', 'tab', 'tablet', 'cap', 'inj', 'injection', 'syrup', 'iv fluid', 'iv fluids', 'normal saline', 'ringer lactate', 'antibiotic', 'antibiotics', 'infusion', 'vial', 'ampoule']],
  ['consumable', ['consumable', 'consumables', 'disposable', 'disposables', 'suture', 'sutures', 'syringe', 'syringes', 'cannula', 'iv set', 'drip set', 'trocar', 'drain', 'foley', 'dressing', 'ryles tube', 'three way', 'manifold', 'pressure line', 'haemostat', 'hemostat', 'needle']],
  ['associate', ['surgeon', 'surgery charges', 'surgical fee', 'surgical charges', 'operation theatre', 'operation theater', 'ot charges', 'theatre charges', 'cath lab', 'anaesthetist', 'anesthetist', 'anaesthesia', 'anesthesia', 'anaesthesiologist', 'consultant', 'consultation', 'doctor visit', 'doctor visits', 'physician', 'cardiologist', 'specialist', 'nursing', 'rmo', 'dmo', 'professional fee', 'professional fees', 'professional charges', 'procedure charges', 'angioplasty', 'ptca', 'visit charges', 'visits', 'assistant surgeon', 'physiotherapy', 'dialysis', 'monitoring charges']],
  ['room', ['room', 'room rent', 'bed charges', 'ward charges', 'room charges', 'boarding', 'deluxe', 'suite', 'twin sharing', 'general ward']],
];

const wordsIn = (hay: string, needle: string): boolean => ` ${hay} `.includes(` ${needle} `);

function bigrams(s: string): Map<string, number> {
  const m = new Map<string, number>();
  const t = ` ${s} `;
  for (let i = 0; i < t.length - 1; i++) { const g = t.slice(i, i + 2); m.set(g, (m.get(g) ?? 0) + 1); }
  return m;
}
/** Dice similarity on letter pairs. Forgives scanning and typing errors. */
export function similar(a: string, b: string): number {
  const A = bigrams(a), B = bigrams(b);
  let hit = 0, na = 0, nb = 0;
  for (const v of A.values()) na += v;
  for (const [g, v] of B) { nb += v; hit += Math.min(v, A.get(g) ?? 0); }
  return (2 * hit) / (na + nb);
}

/** Best fuzzy match of `phrase` against any run of words in `text` of about the same length. */
function windowed(text: string, phrase: string): number {
  const t = text.split(' '), k = phrase.split(' ').length;
  let best = 0;
  for (let n = Math.max(1, k - 1); n <= k + 1; n++)
    for (let i = 0; i + n <= t.length; i++) best = Math.max(best, similar(t.slice(i, i + n).join(' '), phrase));
  return best;
}

const strip = (s: string): string =>
  norm(s.replace(/\([^)]*\)/g, ' ')).replace(/\b(\d+|nos?|qty|pcs?|days?|x|rs|per day|charges?|cost|of|for|the)\b/g, ' ').replace(/\s+/g, ' ').trim();

interface Hit { item: ListItem; score: number; len: number }

function bestListItem(desc: string): Hit | null {
  const full = norm(desc), core = strip(desc);
  let best: Hit | null = null;
  const offer = (item: ListItem, score: number, len: number) => {
    if (!best || score > best.score || (score === best.score && len > best.len)) best = { item, score, len };
  };
  for (const item of LIST_ITEMS) for (const name of item.names) {
    const n = norm(name), nc = strip(name) || n;
    if (n === full || nc === core) offer(item, 1, n.length);
    else if (n.length > 2 && wordsIn(full, n)) offer(item, 0.95, n.length);
    else if (nc.length > 4) { const s = windowed(core || full, nc); if (s >= (nc.length < 8 ? 0.8 : 0.72)) offer(item, s * 0.9, n.length); }
  }
  return best;
}

function categoryOf(desc: string): { category: Category; exact: boolean } | null {
  const t = norm(desc);
  // The longest phrase wins, so "cath lab" beats "lab" and "echo" does not beat "echocardiography".
  let hit: { category: Category; len: number } | null = null;
  for (const [category, words] of CATEGORY_WORDS)
    for (const w of words) if (w.length > (hit?.len ?? 0) && wordsIn(t, w)) hit = { category, len: w.length };
  if (hit && CATEGORY_WORDS[1][1].some((w) => wordsIn(t, w))) return { category: 'icu', exact: true }; // an ICU bed is ICU, not room
  if (hit) return { category: hit.category, exact: true };
  let best: { category: Category; s: number } | null = null;
  for (const [category, words] of CATEGORY_WORDS)
    for (const w of words) if (w.length > 5) { const s = windowed(t, w); if (s >= 0.78 && (!best || s > best.s)) best = { category, s }; }
  return best ? { category: best.category, exact: false } : null;
}

/** Lines that contain a listed word but are a real head of expense. */
const HEADS = /\b(pharmacy|medicines?|pathology|radiology|laboratory|investigations?|room rent|nursing charges|surgeon|anaesthetist|anesthetist|consultant|theatre charges|ot charges|stent|icu)\b/;

/**
 * What is this line? `asNonPayable` is true when the insurer called the line non-payable,
 * which makes a listed item the likelier reading.
 */
const memo = new Map<string, Classification>();
export function classify(desc: string, asNonPayable: boolean): Classification {
  const key = `${asNonPayable ? 1 : 0}${desc}`;
  let c = memo.get(key);
  if (!c) { c = work(desc, asNonPayable); if (memo.size > 5000) memo.clear(); memo.set(key, c); }
  return { ...c };
}

function work(desc: string, asNonPayable: boolean): Classification {
  const list = bestListItem(desc);
  const cat = categoryOf(desc);
  const t = norm(desc);
  const listed = (h: Hit): Classification => ({
    category: 'listed', list: { no: h.item.no, item: h.item.item, name: h.item.name },
    confidence: h.score, via: h.score >= 0.95 ? 'dictionary' : 'spelling',
  });
  if (cat?.category === 'copay') return { category: 'copay', confidence: 1, via: 'dictionary' };
  if (HEADS.test(t) && cat && !(asNonPayable && list && list.score === 1)) return { category: cat.category, confidence: 1, via: 'dictionary' };
  if (list && list.score >= 0.95 && (asNonPayable || !cat?.exact)) return listed(list);
  if (list && asNonPayable && !cat?.exact) return listed(list);
  if (cat) return { category: cat.category, confidence: cat.exact ? 0.95 : 0.75, via: cat.exact ? 'dictionary' : 'spelling' };
  if (list) return listed(list);
  return { category: 'unknown', confidence: 0, via: 'none' };
}
