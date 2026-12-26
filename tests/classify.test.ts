import { describe, expect, test } from 'vitest';
import data from '../eval/lines.json';
import { classify, similar } from '../src/core/classify';
import { LIST_ITEMS } from '../src/core/lists';

const got = (d: string, np: boolean) => { const c = classify(d, np); return c.category === 'listed' ? c.list!.no : c.category; };

describe('the item lists', () => {
  test('hold the 146 items of Annexure I', () => {
    const n = (no: string) => LIST_ITEMS.filter((i) => i.no === no).length;
    expect([n('I'), n('II'), n('III'), n('IV')]).toEqual([68, 37, 23, 18]);
  });
  test('every official name finds itself', () => {
    const miss = LIST_ITEMS.filter((i) => { const c = classify(i.name, true); return !(c.list?.no === i.no && c.list.item === i.item); }).map((i) => `${i.no}:${i.item} ${i.name}`);
    expect(miss).toEqual([]);
  });
});

describe('labelled bill lines', () => {
  const rows = [...(data.nonPayable as [string, string][]).map((r) => [...r, true] as const), ...(data.paid as [string, string][]).map((r) => [...r, false] as const)];
  const wrong = rows.filter(([d, want, np]) => got(d, np) !== want).map(([d, want, np]) => `${d}: ${got(d, np)}, want ${want}`);
  test('at least 95 in 100 are right', () => {
    console.log(`lines ${rows.length - wrong.length}/${rows.length}`, wrong);
    expect(wrong.length / rows.length).toBeLessThanOrEqual(0.05);
  });
});

test('names it has never seen stay unknown', () => {
  for (const d of ['TR band', 'Endobag, 1 no', 'Zyphor unit', 'HS 14']) expect(classify(d, true).category).toBe('unknown');
});
test('similar forgives a typing error but not another word', () => {
  expect(similar('thermometer', 'thermometre')).toBeGreaterThan(0.72);
  expect(similar('gloves', 'gauze')).toBeLessThan(0.5);
});
