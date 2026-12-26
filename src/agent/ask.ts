import { classifyLine, assess, roomRatio } from '../core/assess';
import { norm, similar } from '../core/classify';
import { inr, readAmount, sum } from '../core/money';
import { findOffice, OFFICES } from '../core/offices';
import { RULES, SOURCES, type Source } from '../core/rules';
import { showDate, addDays } from '../core/dates';
import { say, RULE_HI, type Lang } from '../core/text';
import type { ClaimCase, Paise, RuleId } from '../core/types';
import type { State } from './agent';
import type { Meaning } from './meaning';

export type Intent = 'explain' | 'totals' | 'whatif' | 'deadlines' | 'letter' | 'office' | 'rule';

export const EXAMPLES: Record<Intent, string[]> = {
  explain: ['Why was this amount deducted?', "Why didn't they pay for the stent?", 'Explain the cut on surgeon fees', 'Is this deduction right or wrong?', 'What is the room rent deduction?', 'ye paisa kyu kata', 'dawai ka paisa kyon kaata', 'is item ka paisa kyun nahi mila', 'Why was the nursing charge reduced?', 'Tell me about line 7'],
  totals: ['How much money will I get back?', 'What is the total I can recover?', 'How much is my own share?', 'kitna paisa wapas aayega', 'kul kitna milega', 'How much does the insurer owe me?', 'Add everything up for me', 'What is the final amount?', 'mujhe kitna dena padega', 'Summarise the result'],
  whatif: ['What if the room rent was lower?', 'What if I chose a general ward?', 'What changes if the hospital has one rate for all rooms?', 'Suppose the room limit was 10,000', 'If I had stayed in a cheaper room, how much would I save?', 'agar sasta room lete to', 'agar limit zyada hoti to kitna katta', 'Recalculate with a room of 4,000', 'What would happen without the room limit?', 'if there was no copay'],
  deadlines: ['How many days does the insurer have?', 'When will they answer?', 'What is the time limit for a complaint?', 'kab tak jawab aayega', 'kitne din lagenge', 'What happens after 14 days?', 'If they ignore my mail, what next?', 'last date kya hai', 'When should I escalate this?', 'How long do I have to go to the ombudsman?'],
  letter: ['Write the complaint letter', 'Draft an email to the insurance company', 'Give me the letter for the hospital', 'letter likh do', 'email bana do', 'Prepare a message to the grievance officer', 'shikayat patra likho', 'I want to send a complaint', 'Show me the mail to send', 'write to the billing department'],
  office: ['Which ombudsman do I go to?', "Give me the ombudsman's address", 'ombudsman phone number', 'ombudsman kahan hai', 'Ombudsman office for Lucknow', 'Where do I file in Mumbai?', 'contact details of the insurance ombudsman', 'mere sheher ka ombudsman office', 'email id of the Delhi ombudsman', 'nearest ombudsman office'],
  rule: ['Which rule applies here?', 'Show me the IRDAI rule', 'What is co-payment?', 'What does differential billing mean?', 'kaunsa niyam hai', 'Where is this written?', 'What is the law on this?', 'Meaning of non-payable items', 'What does sum insured mean?', 'Give me the circular number'],
};

/** Plain cues, strongest first. They carry questions when the model is not loaded, and break its near ties. */
const CUES: [Intent, RegExp, number][] = [
  ['whatif', /\b(what if|if i had|if my|if the|suppose|agar|recalculate|had (taken|stayed|chosen)|without the)\b|अगर/i, 3],
  ['office', /\b(ombudsman|lokpal)\b.*\b(office|address|phone|number|email|kahan|where|contact|covers?|for|in|ka|which)\b|\b(which|where|address|phone|number|email|contact)\b.*\b(ombudsman|lokpal)\b|लोकपाल/i, 2.6],
  ['deadlines', /\b(when|by when|how long|how many days|deadline|last date|time limit|kab|kitne din|weeks?|days?|escalate|don'?t (answer|reply)|ignore|next step)\b|कब|कितने दिन|तारीख/i, 2.4],
  ['letter', /\b(letter|e-?mail|draft|write|chitthi|chithi|patra|likh|send|mail)\b|चिट्ठी|लिख/i, 2.2],
  ['rule', /\b(rule|rules|circular|law|niyam|meaning|what does .* mean|define|definition|written)\b|^\s*what (is|are) (an? )?(proportionate|associated?|differential|co-?pay|non-?payable|consumables?|sum insured|tpa|room rent limit|reasonable)|नियम|मतलब/i, 2.8],
  ['totals', /\b(total|how much|kitna|kitne paise|kul|summary|summarise|summarize|get back|owe|overall|share)\b|कितना|कुल/i, 2],
  ['explain', /\b(why|explain|reason|kyu|kyun|kyon|kyo|correct|right|wrong|deduct\w*|cut|kata|kaata)\b|क्यों|काटा/i, 2.1],
];

const cueScores = (q: string): Partial<Record<Intent, number>> => {
  const out: Partial<Record<Intent, number>> = {};
  for (const [i, re, w] of CUES) if (re.test(q)) out[i] = w;
  return out;
};

let bank: { intent: Intent; vec: number[] }[] | null = null, bankFor: Meaning | null = null;

export async function route(q: string, m: Meaning | null): Promise<{ intent: Intent; by: 'model' | 'cues' }> {
  const cues = cueScores(q);
  const top = (o: Partial<Record<Intent, number>>) => (Object.entries(o) as [Intent, number][]).sort((a, b) => b[1] - a[1])[0];
  if (!m) return { intent: top(cues)?.[0] ?? 'explain', by: 'cues' };
  if (!bank || bankFor !== m) {
    const flat = (Object.entries(EXAMPLES) as [Intent, string[]][]).flatMap(([intent, xs]) => xs.map((x) => ({ intent, x })));
    const vecs = await m.embed(flat.map((f) => f.x));
    bank = flat.map((f, i) => ({ intent: f.intent, vec: vecs[i] })); bankFor = m;
  }
  const [v] = await m.embed([q]);
  const near = bank.map((b) => ({ intent: b.intent, s: b.vec.reduce((a, x, i) => a + x * v[i], 0) })).sort((a, b) => b.s - a.s).slice(0, 5);
  const votes: Partial<Record<Intent, number>> = {};
  const norma = sum(near.map((n) => Math.exp(n.s * 12)));
  for (const n of near) votes[n.intent] = (votes[n.intent] ?? 0) + Math.exp(n.s * 12) / norma;
  for (const [i, w] of Object.entries(cues) as [Intent, number][]) votes[i] = (votes[i] ?? 0) + w * 0.22;
  return { intent: top(votes)[0], by: 'model' };
}

export interface Answer { intent: Intent; text: string; source?: Source; lineId?: string; go?: 'letters' | 'dates'; choices?: string[] }

const GLOSSARY: { words: string[]; rule?: RuleId; en: string; hi: string }[] = [
  { words: ['proportionate', 'pro rata', 'anupat'], rule: 'pd-excluded', en: 'A proportionate deduction cuts room-linked fees by the same percentage as your extra room rent. It may not touch medicines, implants, tests or ICU charges.', hi: 'प्रोपोर्शनेट डिडक्शन में कमरे से जुड़ी फ़ीस उसी प्रतिशत से घटती है जितना कमरा महँगा था। दवाइयों, इम्प्लांट, जाँच और ICU पर यह नहीं लग सकता।' },
  { words: ['associate', 'associated medical'], rule: 'pd-allowed', en: 'Associated medical expenses are the fees that change with your room, such as surgeon, theatre and visit fees. Your policy wording defines them. Medicines, implants and tests may not be included.', hi: 'एसोसिएटेड मेडिकल एक्सपेंसेज़ यानी वे फ़ीस जो कमरे के हिसाब से बदलती हैं, जैसे सर्जन, थिएटर और विज़िट। दवाइयाँ, इम्प्लांट और जाँचें इसमें नहीं आतीं।' },
  { words: ['differential', 'same rate', 'one rate'], rule: 'pd-flat', en: 'Differential billing means the hospital charges more for the same service in a higher room. Without it, no percentage cut is allowed.', hi: 'डिफ़रेंशियल बिलिंग यानी महँगे कमरे में उसी सेवा की ज़्यादा फ़ीस। ऐसा न हो तो प्रतिशत कटौती नहीं लगती।' },
  { words: ['co pay', 'copay', 'co payment', 'copayment'], rule: 'copay', en: 'A co-payment is the percentage of the payable claim that you pay yourself. Your policy schedule states it.', hi: 'को-पेमेंट देय रकम का वह प्रतिशत है जो आप ख़ुद देते हैं। यह पॉलिसी में लिखा होता है।' },
  { words: ['non payable', 'nonpayable', 'consumable', 'optional', 'list i', 'list 1'], rule: 'list-1', en: "Non-payable items are the 68 things on IRDAI's List I, such as gloves and masks. A policy pays for them only if it covers consumables.", hi: 'नॉन-पेएबल यानी IRDAI की सूची I की 68 चीज़ें, जैसे दस्ताने और मास्क। कंज़्यूमेबल कवर हो तभी पॉलिसी इनका पैसा देती है।' },
  { words: ['icu', 'iccu'], rule: 'pd-icu', en: 'ICU charges may not be cut in proportion to your room rent.', hi: 'ICU के खर्च में कमरे के अनुपात से कटौती नहीं हो सकती।' },
  { words: ['reasonable', 'customary'], rule: 'cite-clause', en: '"Reasonable and customary" means the usual price for the same treatment in your area. The insurer has to show the clause and the comparison it used.', hi: '"रीज़नेबल ऐंड कस्टमरी" यानी इलाक़े में उसी इलाज का आम दाम। कंपनी को शर्त और तुलना दिखानी होगी।' },
  { words: ['sum insured'], en: 'The sum insured is the most your policy pays in one policy year. A room limit given in percent is worked out from it.', hi: 'सम इंश्योर्ड वह सबसे बड़ी रकम है जो पॉलिसी एक साल में देती है। प्रतिशत वाली कमरे की सीमा इसी से निकलती है।' },
  { words: ['tpa'], en: 'A TPA is the company that processes claims for your insurer. The insurer stays responsible for the decision.', hi: 'TPA वह कंपनी है जो बीमा कंपनी के लिए क्लेम देखती है। फ़ैसले की ज़िम्मेदारी बीमा कंपनी की ही रहती है।' },
  { words: ['interest', 'delay', 'late', 'byaj'], rule: 'late', en: 'A claim is to be settled within 15 days of submission. After that the insurer owes interest at the bank rate plus 2 percent.', hi: 'क्लेम 15 दिन में निपटना चाहिए। उसके बाद बैंक दर से 2 प्रतिशत ज़्यादा ब्याज बनता है।' },
  { words: ['clause', 'reason in writing'], rule: 'cite-clause', en: 'When an insurer refuses part of a claim, it must point to the exact policy term.', hi: 'क्लेम का हिस्सा रोकने पर कंपनी को पॉलिसी की सही शर्त बतानी होती है।' },
];

const NAMES_HI: [RegExp, string][] = [[/dawai|dawa|दवा/i, 'pharmacy medicines'], [/kamra|कमरा|कमरे/i, 'room rent'], [/janch|जाँच|जांच/i, 'pathology laboratory tests'], [/dastane|दस्ताने/i, 'gloves'], [/khana|खाना/i, 'attendant meals'], [/\btests?\b|diagnostics?/i, 'pathology laboratory angiography'], [/\bsurgeon|operation|surgery/i, 'surgeon fee operation theatre'], [/\bdoctor/i, 'consultant visits cardiologist']];

function findLine(q: string, s: State): string | null {
  const fs = s.assessment!.findings;
  for (const m of q.matchAll(/[\d][\d,]*(?:\.\d{1,2})?/g)) {
    const v = readAmount(m[0].replace(/,$/, ''));
    const f = v !== null && fs.find((x) => x.cut === v || Math.round(x.cut / 100) * 100 === v || x.billed === v);
    if (f) return f.lineId;
  }
  let text = norm(q);
  for (const [re, en] of NAMES_HI) if (re.test(q)) text += ` ${en}`;
  const words = text.split(' ').filter((w) => w.length > 2 && !/^(why|the|was|were|did|cut|for|charge|charges|this|that|explain|money|paisa|and|not|correct|right|wrong|deduction|deducted|amount|item|they|pay|paid|my|bill|insurer)$/.test(w));
  let best: { id: string; s: number } | null = null;
  const all = [...fs.map((f) => ({ id: f.lineId, desc: `${f.desc} ${f.category === 'listed' ? '' : f.category}` })), ...s.claim!.cuts.filter((c) => c.cut === 0).map((c) => ({ id: c.id, desc: c.desc }))];
  for (const f of all) {
    const dw = norm(f.desc).split(' ').filter((w) => w.length > 2);
    let score = 0;
    for (const w of words) score += Math.max(0, ...dw.map((d) => { const k = d === w ? 1 : similar(d, w); return k >= 0.72 ? k : 0; }));
    if (score > (best?.s ?? 0.7)) best = { id: f.id, s: score };
  }
  return best?.id ?? null;
}

/** What a room at this rate leaves with the patient: the excess rent and, at most, the percentage on room-linked fees. */
export function roomShare(c: ClaimCase, rate: Paise, limit: Paise | null): { excess: Paise; fees: Paise } {
  if (limit === null || rate <= limit) return { excess: 0, fees: 0 };
  const linked = sum(c.cuts.filter((l) => classifyLine(c, l).category === 'associate').map((l) => l.billed));
  const ratio = roomRatio({ ...c, policy: { ...c.policy, roomLimit: limit }, stay: { ...c.stay, roomRate: rate } });
  return { excess: (rate - limit) * (c.stay.roomDays ?? 0), fees: Math.round(linked * ratio) };
}

export async function answer(q: string, s: State, m: Meaning | null, lang: Lang): Promise<Answer> {
  const { intent } = await route(q, m);
  const L = (en: string, hi: string): string => (lang === 'hi' ? hi : en);
  const c = s.claim!, a = s.assessment!, t = a.totals;

  if (intent === 'explain') {
    const id = findLine(q, s);
    if (!id) return { intent, text: L('Which line do you mean?', 'कौन सी पंक्ति?'), choices: a.findings.slice(0, 6).map((f) => f.desc) };
    const f = a.findings.find((x) => x.lineId === id);
    if (!f) { const l = c.cuts.find((x) => x.id === id)!; return { intent, lineId: id, text: L(`${l.desc} was paid in full, ${inr(l.billed)}. Nothing was cut.`, `${l.desc} का पूरा ${inr(l.billed)} मिला। कुछ नहीं कटा।`) }; }
    const who = f.split.insurer > 0 && f.split.you > 0 ? L(`The insurer should pay ${inr(f.split.insurer)} of it.`, `इसमें से ${inr(f.split.insurer)} कंपनी को देना चाहिए।`)
      : f.split.insurer > 0 ? (f.strength === 'clear' ? L('The insurer should pay it back.', 'कंपनी को यह लौटाना चाहिए।') : L('The insurer should pay it or prove it.', 'कंपनी इसे दे या साबित करे।'))
        : f.split.hospital > 0 ? L('Ask the hospital to take it back.', 'अस्पताल से हटाने को कहिए।') : L('This one is yours to pay.', 'यह आपको ही देना है।');
    return { intent, lineId: id, text: `${f.desc}, ${inr(f.cut)}. ${say(f.why, lang)} ${who}`, source: RULES[f.ruleId].source };
  }
  if (intent === 'totals') return { intent, text: t.insurer > 0
    ? L(`The insurer should pay ${inr(t.insurer)}: ${inr(a.clear)} is clear and ${inr(a.prove)} it must pay or prove. The hospital should take back ${inr(t.hospital)}. Your own share is ${inr(t.you)}.`, `बीमा कंपनी को ${inr(t.insurer)} देना चाहिए: ${inr(a.clear)} साफ़ है और ${inr(a.prove)} उसे देना या साबित करना है। अस्पताल को ${inr(t.hospital)} हटाना चाहिए। आपका हिस्सा ${inr(t.you)} है।`)
    : L(`The insurer owes you nothing. The hospital should take back ${inr(t.hospital)}. Your own share is ${inr(t.you)}.`, `कंपनी पर कुछ बाक़ी नहीं। अस्पताल को ${inr(t.hospital)} हटाना चाहिए। आपका हिस्सा ${inr(t.you)} है।`) };
  if (intent === 'letter') return s.letters?.length
    ? { intent, go: 'letters', text: L(s.letters.length > 1 ? 'Both letters are ready below. You can edit them before you send them.' : 'The letter is ready below. You can edit it before you send it.', 'चिट्ठी नीचे तैयार है। भेजने से पहले बदल सकते हैं।') }
    : { intent, text: L('This claim needs no letter.', 'इस क्लेम में चिट्ठी की ज़रूरत नहीं।') };
  if (intent === 'office') {
    const hit = findOffice(q) ?? (s.office ? { office: s.office.office, place: s.office.place } : findOffice(`${c.stay.city} ${c.stay.hospital}`));
    const src = SOURCES.ombudsman;
    if (!hit) return { intent, source: src, text: L(`Tell me your city. There are ${OFFICES.length} offices.`, `अपना शहर बताइए। कुल ${OFFICES.length} कार्यालय हैं।`) };
    return { intent, source: src, text: L(`For ${hit.place} it is the ${hit.office.city} office: ${hit.office.phone}, ${hit.office.email}.`, `${hit.place} के लिए ${hit.office.city} कार्यालय है: ${hit.office.phone}, ${hit.office.email}`) };
  }
  if (intent === 'deadlines') {
    const by = addDays(s.today, 14), omb = addDays(s.today, 31);
    return { intent, go: s.dates ? 'dates' : undefined, source: SOURCES.grievance, text: L(`If you write today, the insurer has until ${showDate(by)}. After that go to Bima Bharosa or call 155255. The ombudsman opens to you when it refuses, or from ${showDate(omb)} if it stays silent.`, `आज लिखें तो कंपनी के पास ${showDate(by, 'hi')} तक का समय है। उसके बाद बीमा भरोसा पर जाइए या 155255 पर फ़ोन कीजिए। कंपनी मना करे तो तुरंत, चुप रहे तो ${showDate(omb, 'hi')} से लोकपाल के पास जा सकते हैं।`) };
  }
  if (intent === 'whatif') {
    const n = norm(q);
    const over = s.sorted ?? undefined;
    if (/same (rate|fee|price)|one rate|every(one| room)|all rooms|flat/.test(n)) {
      const b = assess({ ...c, stay: { ...c.stay, differentialBilling: 'no' } }, over);
      return { intent, source: SOURCES.proportionate, text: L(`Then every percentage cut falls away. The clear part of your claim goes from ${inr(a.clear)} to ${inr(b.clear)}.`, `तब हर प्रतिशत कटौती ग़लत हो जाती है। क्लेम का साफ़ हिस्सा ${inr(a.clear)} से ${inr(b.clear)} हो जाता है।`) };
    }
    const money = [...q.matchAll(/\d[\d,]*/g)].map((x) => readAmount(x[0].replace(/,$/, ''))).find((v): v is number => v !== null && v >= 50_000);
    const { roomLimit: limit } = c.policy, { roomRate: rate } = c.stay;
    if (/co ?pay/.test(n)) { const cp = a.findings.find((f) => f.category === 'copay'); return { intent, source: SOURCES.policy, text: cp ? L(`Without the co-payment you would keep ${inr(cp.split.you)}.`, `को-पेमेंट न होता तो ${inr(cp.split.you)} आपके पास रहते।`) : L('Your policy has no co-payment, so nothing changes.', 'आपकी पॉलिसी में को-पेमेंट नहीं है, इसलिए कुछ नहीं बदलता।') }; }
    if (limit === undefined || !rate) return { intent, text: L('I need your room limit and daily room rate for that.', 'इसके लिए कमरे की सीमा और रोज़ का किराया चाहिए।') };
    const now = roomShare(c, rate, limit);
    if (/limit|cap|seema/.test(n)) {
      const nl = /no |without|bina/.test(n) && money === undefined ? null : money ?? null;
      const b = roomShare(c, rate, nl);
      return { intent, source: SOURCES.policy, text: L(`With ${nl === null ? 'no room limit' : `a limit of ${inr(nl)} a day`}, your room would cost you ${inr(b.excess + b.fees)} at most. With your limit of ${limit === null ? 'none' : inr(limit)} it is up to ${inr(now.excess + now.fees)}.`, `${nl === null ? 'कमरे की सीमा न हो' : `सीमा ${inr(nl)} रोज़ हो`} तो कमरे की वजह से आपका ज़्यादा से ज़्यादा ${inr(b.excess + b.fees)} लगता। अभी यह ${inr(now.excess + now.fees)} तक है।`) };
    }
    const r2 = money ?? limit ?? rate, b = roomShare(c, r2, limit);
    return { intent, source: SOURCES.policy, text: L(`In a room at ${inr(r2)} a day, the room would cost you ${inr(b.excess + b.fees)} at most: ${inr(b.excess)} rent above the limit and up to ${inr(b.fees)} on fees. Your ${inr(rate)} room makes that ${inr(now.excess + now.fees)}.`, `${inr(r2)} रोज़ के कमरे में आपका ज़्यादा से ज़्यादा ${inr(b.excess + b.fees)} लगता: ${inr(b.excess)} किराया और ${inr(b.fees)} तक फ़ीस पर। ${inr(rate)} वाले कमरे में यह ${inr(now.excess + now.fees)} है।`) };
  }
  // rule
  const n = ` ${norm(q)} `;
  const g = GLOSSARY.find((x) => x.words.some((w) => n.includes(` ${w}`)));
  if (g) return { intent, text: lang === 'hi' ? g.hi : g.en, source: g.rule ? RULES[g.rule].source : SOURCES.policy };
  const id = findLine(q, s);
  const main = a.findings.find((f) => f.lineId === id) ?? [...a.findings].sort((x, y) => y.split.insurer - x.split.insurer || y.cut - x.cut)[0];
  if (!main) return { intent, text: L('Nothing was cut, so no rule is in question.', 'कुछ नहीं कटा, इसलिए कोई नियम लागू नहीं।') };
  const r = RULES[main.ruleId];
  return { intent, lineId: main.lineId, source: r.source, text: `${L(`For ${main.desc}: `, `${main.desc} के लिए: `)}${lang === 'hi' ? RULE_HI[main.ruleId] : r.text}` };
}
