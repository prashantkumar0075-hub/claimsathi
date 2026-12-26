import { describe, expect, test } from 'vitest';
import heldout from '../eval/questions-heldout.json';
import seen from '../eval/router-cases.json';
import cands from '../eval/candidates.json';
import { classify } from '../src/core/classify';
import lines from '../eval/unknown-lines.json';
import { route } from '../src/agent/ask';
import { closest, type Meaning } from '../src/agent/meaning';

/** Runs in CI with the real MiniLM weights: MODEL=1 npm test */
describe.runIf(process.env.MODEL === '1')('with the real model', () => {
  let m: Meaning;
  test('loads', async () => {
    const { pipeline } = await import('@huggingface/transformers');
    const f = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8' });
    m = { embed: async (t) => (await f(t, { pooling: 'mean', normalize: true })).tolist() as number[][] };
  }, 120_000);
  test('routes questions', async () => {
    for (const [name, set] of [['seen', seen], ['held-out', heldout]] as const) {
      const wrong: string[] = [];
      for (const [q, want] of set as [string, string][]) { const r = await route(q, m); if (r.intent !== want) wrong.push(`${q}: ${r.intent}, want ${want}`); }
      console.log(`${name} model+cues ${set.length - wrong.length}/${set.length}`, wrong);
      expect(wrong.length / set.length).toBeLessThanOrEqual(0.25);
    }
  }, 60_000);
  test('places unknown lines, and never trusts a brand name', async () => {
    let placed = 0, false_ = 0;
    for (const [d, want] of lines.rows as [string, string | null][]) {
      const h = await closest(m, d); const got = h.cl.category === 'listed' ? h.cl.list!.no : h.cl.category;
      const trusted = h.sure;
      console.log(`${h.score.toFixed(2)} ${trusted ? 'use' : 'ask'} ${d} -> ${got} (${h.near}), want ${want}`);
      if (trusted && got === want) placed++; if (trusted && got !== want) false_++;
    }
    for (const d of cands as string[]) { const h = await closest(m, d); console.log('CAND', h.score.toFixed(2), h.sure ? 'use' : 'ask', d, '->', h.near, '| dictionary:', classify(d, true).via); }
    console.log(`placed ${placed}, wrongly trusted ${false_}`);
    expect(false_).toBeLessThanOrEqual(1);
  }, 60_000);
});
