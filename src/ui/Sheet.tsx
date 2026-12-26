import type { Assessment } from '../core/assess';
import { inr, sum } from '../core/money';
import type { ClaimCase, Finding, Owner } from '../core/types';
import { showDate } from '../core/dates';
import type { Lang } from '../core/text';
import { word } from './words';

export const ownerOf = (f: Finding): Owner | 'split' => {
  const on = (['insurer', 'hospital', 'you'] as Owner[]).filter((o) => f.split[o] > 0);
  return on.length > 1 ? 'split' : on[0] ?? 'you';
};

/** The insurer's own statement. Each deducted line takes the colour of whoever should bear it. */
export function Sheet({ lang, claim: c, assessment: a, sample }: { lang: Lang; claim: ClaimCase; assessment: Assessment | null; sample: boolean }) {
  const t = (k: Parameters<typeof word>[0]) => word(k, lang);
  const by = new Map(a?.findings.map((f) => [f.lineId, f]));
  const left = a?.findings.filter((f) => f.ruleId === 'left-out') ?? [];
  let n = 0;
  return (
    <article class="sheet" aria-label={t('sheet')}>
      <header>
        <h2>{c.insurer || t('sheet')}</h2>
        <p>{t('sheet')}</p>
        <dl>
          {([['f.name', c.policyholder], ['f.claimNo', c.claimNo], ['f.hospital', [c.stay.hospital, c.stay.city].filter(Boolean).join(', ')]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{v}</dd></div>)}
          {c.letterOn && <div><dt>{lang === 'hi' ? 'तारीख़' : 'Date'}</dt><dd>{showDate(c.letterOn, lang)}</dd></div>}
        </dl>
      </header>
      <table>
        <thead><tr><th scope="col">{t('particulars')}</th><th scope="col" class="num">{t('billed')}</th><th scope="col" class="num">{t('cut')}</th><th scope="col" class="who">{t('bears')}</th></tr></thead>
        <tbody>
          {c.cuts.map((l) => {
            const f = by.get(l.id), o = f && ownerOf(f);
            return (
              <tr key={l.id} class={`${l.cut ? 'cutrow' : ''} ${o ? `o-${o}` : ''} ${f?.strength === 'prove' && o === 'insurer' ? 'maybe' : ''}`} style={o ? { '--i': n++ } : undefined}>
                <th scope="row">{l.desc}{l.remark && <small>{l.remark}</small>}</th>
                <td class="num">{l.billed ? inr(l.billed) : ''}</td>
                <td class="num cut">{l.cut ? inr(l.cut) : ''}</td>
                <td class="who">{o ? <span>{t(f!.strength === 'prove' && o === 'insurer' ? 'mustProve' : o)}</span> : l.cut ? '' : a ? <em>{t('paid')}</em> : ''}</td>
              </tr>
            );
          })}
          {left.map((f) => (
            <tr key={f.lineId} class="cutrow o-insurer maybe added" style={{ '--i': n++ }}>
              <th scope="row">{f.desc}<small>{t('leftOut')}</small></th><td class="num">{inr(f.billed)}</td><td class="num cut">{inr(f.cut)}</td><td class="who"><span>{t('mustProve')}</span></td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">{t('total')}</th><td class="num">{inr(sum(c.cuts.map((l) => l.billed)))}</td><td class="num cut">{inr(sum(c.cuts.map((l) => l.cut)))}</td><td class="who" /></tr></tfoot>
      </table>
      {sample && <p class="invented">{t('sample')}</p>}
    </article>
  );
}
