import { expect, test } from 'vitest';
import cases from '../eval/questions-heldout.json';
import { route } from '../src/agent/ask';
/** These questions were written once, after the cues, and the cues were not changed to fit them. */
test('held-out questions, cues only', async () => {
  const wrong: string[] = [];
  for (const [q, want] of cases as [string, string][]) { const r = await route(q, null); if (r.intent !== want) wrong.push(`${q}: ${r.intent}, want ${want}`); }
  console.log(`held-out cues ${cases.length - wrong.length}/${cases.length}`, wrong);
  expect(cases.length - wrong.length).toBeGreaterThanOrEqual(15);
});
