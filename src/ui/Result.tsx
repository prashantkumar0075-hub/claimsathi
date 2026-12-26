import { forwardRef } from 'preact/compat';
import { useState } from 'preact/hooks';
import type { Assessment } from '../core/assess';
import { calendarFile, showDate, type Step } from '../core/dates';
import type { Letter } from '../core/letters';
import { inr } from '../core/money';
import type { Office } from '../core/offices';
import { RULES, SOURCES } from '../core/rules';
import { RULE_HI, say, type Lang } from '../core/text';
import type { Owner } from '../core/types';
import { word, type Word } from './words';

export const Slips = forwardRef<HTMLElement, { lang: Lang; a: Assessment }>(({ lang, a }, ref) => {
  const t = (k: Word, v?: Record<string, string>) => word(k, lang, v);
  return (
    <section class="slips" ref={ref} aria-label={t('result')}>
      <h2>{t('result')}</h2>
      <div class="pad">
        {(['insurer', 'hospital', 'you'] as Owner[]).map((o) => {
          const fs = a.findings.filter((f) => f.split[o] !== 0);
          return (
            <article key={o} class={`slip s-${o}`}>
              <h3>{t(`slip.${o}` as Word)}</h3>
              <p class="big">{inr(a.totals[o])}</p>
              {o === 'insurer' && a.totals.insurer > 0 && <p class="note">{t('clearPart', { x: inr(a.clear) })} {a.prove > 0 && t('provePart', { x: inr(a.prove) })}</p>}
              {o === 'insurer' && a.totals.insurer <= 0 && <p class="note">{t('nothingInsurer')}</p>}
              {o === 'hospital' && <p class="note">{fs.length ? t('hospitalNote') : t('nothing')}</p>}
              {o === 'you' && <p class="note">{fs.length ? t('yoursNote') : t('nothing')}</p>}
              {fs.map((f) => (
                <details key={f.lineId}>
                  <summary><span>{f.desc}{o === 'insurer' && f.strength === 'prove' && <i>{t('prove')}</i>}</span><b>{inr(f.split[o])}</b></summary>
                  <p>{say(f.why, lang)}</p>
                  <p class="calc">{say(f.working, lang)}</p>
                  <p class="rule">{lang === 'hi' ? RULE_HI[f.ruleId] : RULES[f.ruleId].text}{' '}
                    {RULES[f.ruleId].source.url ? <a href={RULES[f.ruleId].source.url!} target="_blank" rel="noreferrer">{t('source')}</a> : null}</p>
                </details>
              ))}
            </article>
          );
        })}
      </div>
    </section>
  );
});

export function Letters({ lang, letters }: { lang: Lang; letters: Letter[] }) {
  const t = (k: Word) => word(k, lang);
  const [on, setOn] = useState(0);
  const [text, setText] = useState(letters.map((l) => l.body));
  const [copied, setCopied] = useState(false);
  const l = letters[on];
  const copy = async () => {
    const all = `Subject: ${l.subject}\n\n${text[on]}`;
    try { await navigator.clipboard.writeText(all); } catch { const a = document.createElement('textarea'); a.value = all; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };
  return (
    <section class="letters" id="letters">
      <h2>{t('letters')}</h2>
      <p class="sub">{t('lettersNote')}</p>
      {letters.length > 1 && <div class="tabs" role="tablist">{letters.map((x, i) => <button key={x.to} role="tab" aria-selected={i === on} onClick={() => setOn(i)}>{t(x.to === 'insurer' ? 'toInsurer' : 'toHospital')}</button>)}</div>}
      <div class={`paper p-${l.to}`}>
        <p class="subject">{l.subject}</p>
        <textarea aria-label={t(l.to === 'insurer' ? 'toInsurer' : 'toHospital')} value={text[on]} spellcheck={false} onInput={(e) => setText(text.map((x, i) => (i === on ? e.currentTarget.value : x)))} />
        <pre class="printed">{`${l.subject}\n\n${text[on]}`}</pre>
      </div>
      <div class="go">
        <button class="main" onClick={copy}>{copied ? t('copied') : t('copy')}</button>
        <a class="line" href={`mailto:?subject=${encodeURIComponent(l.subject)}&body=${encodeURIComponent(text[on].replace(/\n/g, '\r\n'))}`}>{t('email')}</a>
        <button class="line" onClick={() => print()}>{t('print')}</button>
      </div>
    </section>
  );
}

export function Dates({ lang, steps, claimNo, office }: { lang: Lang; steps: Step[]; claimNo: string; office: { office: Office; place: string } | null }) {
  const t = (k: Word) => word(k, lang);
  const save = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(claimNo, steps)], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = 'claim-dates.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  return (
    <section class="dates" id="dates">
      <h2>{t('dates')}</h2>
      <ol>{steps.map((s) => (
        <li key={s.id}><time dateTime={s.date}>{showDate(s.date, lang)}</time><h3>{t(`d.${s.id}` as Word)}</h3><p>{t(`d.${s.id}.t` as Word)}</p>
          {s.id === 'portal' && <a href="https://bimabharosa.irdai.gov.in/" target="_blank" rel="noreferrer">bimabharosa.irdai.gov.in</a>}
          {s.id === 'ombudsman' && office && <p class="office"><b>{office.office.city}</b><br />{office.office.phone}<br /><a href={`mailto:${office.office.email}`}>{office.office.email}</a></p>}
        </li>))}
      </ol>
      <button class="line" onClick={save}>{t('calendar')}</button>
    </section>
  );
}

export function Sources({ lang }: { lang: Lang }) {
  return (
    <details class="sources"><summary>{word('sources', lang)}</summary>
      <ul>{Object.values(SOURCES).filter((s) => s.url).map((s) => <li key={s.url}><a href={s.url!} target="_blank" rel="noreferrer">{s.title}</a>, {s.ref}, {s.date}</li>)}</ul>
    </details>
  );
}
