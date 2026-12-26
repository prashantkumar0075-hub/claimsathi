import { describe, expect, test } from 'vitest';
import cases from '../eval/router-cases.json';
import { run, start, type LogEntry, type Question } from '../src/agent/agent';
import { answer, route } from '../src/agent/ask';
import type { Meaning } from '../src/agent/meaning';
import { say } from '../src/core/text';
import { inr } from '../src/core/money';
import { SAMPLES } from '../src/samples/cases';

const go = async (id: string, reply: (q: Question) => string, meaning: Meaning | null = null) => {
  const asked: Question[] = [];
  const s = SAMPLES.find((x) => x.id === id)!;
  const { state, log } = await run(start(s, '2026-12-26'), { meaning, onLog: () => {}, ask: async (q) => { asked.push(q); return reply(q); } });
  return { state, log, asked, tools: log.map((e: LogEntry) => e.tool) };
};

/** Stands in for the model: the gel pack points the same way as the cold pack. */
const cold: Meaning = { embed: async (xs) => xs.map((x) => (/gel pack|cold pack/.test(x) ? [0, 1] : [1, 0])) };

describe('the agent', () => {
  test('asks the question worth the most money first', async () => {
    const { asked } = await go('sunita', () => 'unsure');
    expect(asked.map((q) => [q.kind, q.swing])).toEqual([['differential', 3390000], ['line', 230000]]);
  });
  test('does not ask when no answer can move money', async () => {
    const { asked, log } = await go('thomas', () => 'unsure');
    expect(asked.map((q) => q.kind)).toEqual(['differential']);
    expect(log.flatMap((e) => e.saw).some((m) => m.k === 'saw.weighSkip' && m.v!.item === 'TR band')).toBe(true);
  });
  test('ends a fair settlement without a complaint to the insurer', async () => {
    const { state, asked } = await go('meenakshi', () => { throw new Error('should not ask'); }, cold);
    expect(asked).toEqual([]); expect(state.letters!.map((l) => l.to)).toEqual(['hospital']); expect(state.dates).toBeNull();
  });
  test('works everything out again after an answer', async () => {
    const yes = await go('sunita', (q) => (q.kind === 'differential' ? 'yes' : 'comfort'));
    expect(yes.state.assessment!.totals).toEqual({ insurer: 2838375, hospital: 309000, you: 4803000 });
    expect(yes.tools.filter((t) => t === 'check_cuts')).toHaveLength(3);
    const no = await go('sunita', (q) => (q.kind === 'differential' ? 'no' : 'supply'));
    expect(inr(no.state.assessment!.clear)).toBe('₹62,283.75');
  });
  test('asks for the room limit when the policy does not give it', async () => {
    const s = SAMPLES[0]; const asked: string[] = [];
    const { state } = await run(start({ ...s, letter: s.letter.replace('Room rent restricted to Rs 5,000 per day', 'Room rent restricted'), policy: s.policy.replace(/Room rent limit.*\n/, '') }, '2026-12-26'), { meaning: null, onLog: () => {}, ask: async (q) => { asked.push(q.kind); return q.kind === 'roomLimit' ? '500000' : 'unsure'; } });
    expect(asked[0]).toBe('roomLimit'); expect(state.assessment!.totals.insurer).toBe(6458375);
  });
  test('uses meaning only for lines the dictionary does not know', async () => {
    let calls = 0;
    const fake: Meaning = { embed: async (xs) => { calls++; return xs.map((x) => (/endobag/.test(x) ? [0, 1] : x === 'surgical drain tube' ? [0, 1] : [1, 0])); } };
    const { state, asked } = await go('sunita', () => 'unsure', fake);
    expect(calls).toBeGreaterThan(0); expect(asked.map((q) => q.kind)).toEqual(['differential']);
    expect(Object.values(state.sorted!).filter((c) => c.via === 'model')).toHaveLength(1);
  });
  test('refuses papers with no table', async () => { await expect(run(start({ id: 'x', bill: '', letter: 'Dear customer, thank you.', policy: '' }, '2026-12-26'), { meaning: null, onLog: () => {}, ask: async () => '' })).rejects.toThrow('NO_TABLE'); });
  test('every step can be said in both languages', async () => { for (const s of SAMPLES) { const { log } = await go(s.id, () => 'unsure'); for (const e of log) for (const m of [e.why, ...e.saw]) for (const l of ['en', 'hi'] as const) expect(say(m, l)).not.toMatch(/[{}]|undefined/); } });
});

describe('the question box', () => {
  test('cues alone route most questions', async () => {
    const wrong: string[] = [];
    for (const [q, want] of cases as [string, string][]) { const r = await route(q, null); if (r.intent !== want) wrong.push(`${q}: ${r.intent}, want ${want}`); }
    console.log(`cues ${cases.length - wrong.length}/${cases.length}`, wrong); expect(wrong.length).toBeLessThanOrEqual(3);
  });
  test('answers come from the claim', async () => {
    const { state: s } = await go('sunita', () => 'unsure'); const ask = async (q: string) => (await answer(q, s, null, 'en')).text;
    expect(await ask('Why did they cut money on the medicines?')).toContain('₹11,805');
    expect(await ask('What was the 11,805 deduction for?')).toContain('Pharmacy');
    expect(await ask('How much can I get back in total?')).toContain('₹64,583.75');
    expect(await ask('What if I had taken a room of 5,000?')).toContain('₹0 at most');
    expect(await ask('What if the hospital charges everyone the same rate?')).toContain('₹62,283.75');
    expect(await ask('Suppose my policy had no room limit')).toContain('no room limit');
    expect(await ask('Which ombudsman office covers Pune?')).toContain('Pune office');
    expect(await ask('By when should the insurer reply?')).toContain('9 January 2027');
    expect(await ask('what is proportionate deduction')).toContain('same percentage');
    expect(await ask('mera implant ka paisa kyu kata')).toContain('Titanium');
    for (const l of ['en', 'hi'] as const) for (const [q] of cases as [string, string][]) expect((await answer(q, s, null, l)).text).toBeTruthy();
  });
});
