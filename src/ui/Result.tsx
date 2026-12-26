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
      <h2>{lang === 'hi' ? 'उदाहरण के हिसाब — समीक्षा ज़रूरी' : 'Illustrative deduction review'}</h2>
      <p class="sub"><strong>{lang === 'hi' ? 'केवल प्रशिक्षण का अनुमान; भुगतान की गारंटी नहीं। पुरानी शर्तों और वास्तविक पॉलिसी की जाँच ज़रूरी है।' : 'Training estimate only — not a determination of liability or refund. Historical assumptions and the current policy must be independently reviewed.'}</strong></p>
      <div class="pad">
        {(['insurer', 'hospital', 'you'] as Owner[]).map((o) => {
          const fs = a.findings.filter((f) => f.split[o] !== 0);
          return (
            <article key={o} class={`slip s-${o}`}>
              <h3>{lang === 'hi' ? ({insurer: 'बीमा कंपनी से समीक्षा', hospital: 'अस्पताल से समीक्षा', you: 'अनुमानित निजी हिस्सा'}[o]) : ({insurer: 'Insurer review candidate', hospital: 'Hospital review candidate', you: 'Estimated patient share'}[o])}</h3>
              <p class="big">{inr(a.totals[o])}</p>
              {o === 'insurer' && a.totals.insurer > 0 && <p class="note">{lang === 'hi' ? `${inr(a.clear)} उदाहरण की मान्यताओं पर; ${inr(a.prove)} अधिक प्रमाण के लिए।` : `${inr(a.clear)} under sample assumptions; ${inr(a.prove)} needs further evidence.`}</p>}
              {o === 'insurer' && a.totals.insurer <= 0 && <p class="note">{t('nothingInsurer')}</p>}
              {o === 'hospital' && <p class="note">{fs.length ? (lang === 'hi' ? 'अलग बिल की जाँच करें; वापसी तय नहीं है।' : 'Review separately billed charges; no refund is determined.') : t('nothing')}</p>}
              {o === 'you' && <p class="note">{fs.length ? (lang === 'hi' ? 'वास्तविक पॉलिसी से मिलाएँ।' : 'Compare this estimate with the actual policy.') : t('nothing')}</p>}
              {fs.map((f) => (
                <details key={f.lineId}>
                  <summary><span>{f.desc}{o === 'insurer' && f.strength === 'prove' && <i>{t('prove')}</i>}</span><b>{inr(f.split[o])}</b></summary>
                  <p><strong>{lang === 'hi' ? 'उदाहरण की मान्यता: ' : 'Sample assumption: '}</strong>{say(f.why, lang)}</p>
                  <p class="calc">{say(f.working, lang)}</p>
                  <p class="rule">{/^(pd-|list-)/.test(f.ruleId) ? <><strong>{lang === 'hi' ? 'ऐतिहासिक नियम — वर्तमान पॉलिसी व नियमों की पुष्टि ज़रूरी। ' : 'Historical benchmark — confirm the current policy and rules; review required. '}</strong><a href="https://actuariesindia.org/sites/default/files/inline-files/6.%20Annexure%20to%20Master%20Circular%20on%20Health%20Insurance%20Business%2029052024.pdf#page=44" target="_blank" rel="noreferrer">2024 Annexure 6</a>{' '}</> : (lang === 'hi' ? RULE_HI[f.ruleId] : RULES[f.ruleId].text)}{' '}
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
  const notice = 'TRAINING ONLY — REVIEW DRAFT, NOT FOR SENDING. The amounts and historical policy assumptions below are illustrative, not a legal entitlement. Verify the applicable policy, regulatory guidance and facts with an appropriate professional before taking any action.';
  const [text, setText] = useState(letters.map((l) => `${notice}\n\n${l.body}`));
  const [copied, setCopied] = useState(false);
  const l = letters[on];
  const subject = `[TRAINING / REVIEW ONLY] ${l.subject}`;
  const copy = async () => {
    const all = `Subject: ${subject}\n\n${text[on]}`;
    try { await navigator.clipboard.writeText(all); } catch { const a = document.createElement('textarea'); a.value = all; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };
  return (
    <section class="letters" id="letters">
      <h2>{t('letters')}</h2>
      <p class="sub"><strong>{lang === 'hi' ? 'प्रशिक्षण मसौदे — भेजने के लिए नहीं।' : 'Illustrative review drafts — not for sending.'}</strong></p>
      {letters.length > 1 && <div class="tabs" role="tablist">{letters.map((x, i) => <button key={x.to} role="tab" aria-selected={i === on} onClick={() => setOn(i)}>{t(x.to === 'insurer' ? 'toInsurer' : 'toHospital')}</button>)}</div>}
      <div class={`paper p-${l.to}`}>
        <p class="subject">{subject}</p>
        <textarea aria-label={t(l.to === 'insurer' ? 'toInsurer' : 'toHospital')} value={text[on]} spellcheck={false} onInput={(e) => setText(text.map((x, i) => (i === on ? e.currentTarget.value : x)))} />
        <pre class="printed">{`${subject}\n\n${text[on]}`}</pre>
      </div>
      <div class="go">
        <button class="main" onClick={copy}>{copied ? t('copied') : t('copy')}</button>
        <button class="line" onClick={() => print()}>{t('print')}</button>
      </div>
    </section>
  );
}

export function Dates({ lang, steps, claimNo, office }: { lang: Lang; steps: Step[]; claimNo: string; office: { office: Office; place: string } | null }) {
  const t = (k: Word) => word(k, lang);
  const save = () => {
    const reminders = steps.filter((s) => s.id !== 'last').map((s) => ({...s, title: `DEMO review reminder: ${s.title}`, text: 'Illustrative reminder, not a statutory deadline. Check the date of receipt and official rules independently.'}));
    const url = URL.createObjectURL(new Blob([calendarFile(claimNo, reminders)], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = 'claim-dates.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  return (
    <section class="dates" id="dates">
      <h2>{lang === 'hi' ? 'उदाहरण के स्मरण — आधिकारिक समयसीमा नहीं' : 'Illustrative review reminders'}</h2>
      <p class="sub">{lang === 'hi' ? 'प्राप्ति की तारीख़ और आधिकारिक नियम जाँचें।' : 'Not filing deadlines. Verify the actual date of receipt and official eligibility independently.'}</p>
      <ol>{steps.map((s) => (
        <li key={s.id}>{s.id !== 'last' && <time dateTime={s.date}>{showDate(s.date, lang)}</time>}<h3>{s.id === 'last' ? (lang === 'hi' ? 'लोकपाल की समयसीमा की पुष्टि करें' : 'Confirm the Ombudsman filing deadline') : t(`d.${s.id}` as Word)}</h3><p>{s.id === 'last' ? (lang === 'hi' ? 'आधिकारिक नियम और अस्वीकृति या जवाब की तारीख़ जाँचें।' : 'Check the official rule and the actual rejection or response date; no filing deadline is calculated here.') : t(`d.${s.id}.t` as Word)}</p>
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
