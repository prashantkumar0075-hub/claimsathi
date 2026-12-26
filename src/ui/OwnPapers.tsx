import { useState } from 'preact/hooks';
import type { Papers } from '../agent/agent';
import { inr, readAmount, rupees } from '../core/money';
import { readCase } from '../core/parse';
import type { ClaimCase, CutLine, Msg } from '../core/types';
import { say, type Lang } from '../core/text';
import { word, type Word } from './words';

type Kind = 'letter' | 'bill' | 'policy';
const KINDS: Kind[] = ['letter', 'bill', 'policy'];
const plain = (p: number | null | undefined) => (typeof p === 'number' ? inr(p).replace('₹', '') : '');

export function OwnPapers({ lang, base, onBack, onReady }: { lang: Lang; base: string; onBack: () => void; onReady: (p: Papers, c: ClaimCase) => void }) {
  const t = (k: Word, v?: Record<string, string>) => word(k, lang, v);
  const [text, setText] = useState<Record<Kind, string>>({ letter: '', bill: '', policy: '' });
  const [busy, setBusy] = useState<Partial<Record<Kind, string>>>({});
  const [bad, setBad] = useState<Partial<Record<Kind, boolean>>>({});
  const [failed, setFailed] = useState(false);
  const [c, setC] = useState<ClaimCase | null>(null);
  const [odd, setOdd] = useState<Msg[]>([]);

  const add = async (k: Kind, f?: File) => {
    if (!f) return;
    setBusy((b) => ({ ...b, [k]: f.name })); setBad((b) => ({ ...b, [k]: false }));
    try {
      const { fileText } = await import('./files');
      const got = (await fileText(f, base)).trim();
      if (!got) throw new Error('empty');
      setText((x) => ({ ...x, [k]: got }));
    } catch (e) { console.warn(e); setBad((b) => ({ ...b, [k]: true })); }
    setBusy((b) => ({ ...b, [k]: undefined }));
  };
  const sample = async () => {
    const names = { letter: 'settlement-letter.pdf', bill: 'hospital-bill.pdf', policy: 'policy-schedule.pdf' };
    await Promise.all(KINDS.map(async (k) => {
      const r = await fetch(`${base}papers/${names[k]}`);
      await add(k, r.ok ? new File([await r.blob()], names[k], { type: 'application/pdf' }) : new File([], names[k]));
    }));
  };
  const read = () => {
    const { claim, reading } = readCase('own', text.bill, text.letter, text.policy);
    setOdd(reading.problems);
    setFailed(claim.cuts.length === 0);
    if (!claim.cuts.length) claim.cuts = [{ id: 'c1', desc: '', billed: 0, cut: 0, remark: '' }];
    setC(claim);
  };
  const setLine = (i: number, v: Partial<CutLine>) => setC({ ...c!, cuts: c!.cuts.map((l, j) => (j === i ? { ...l, ...v } : l)) });

  if (c) {
    const p = c.policy, s = c.stay;
    const F = ({ k, v, on, num }: { k: Word; v: string; on: (v: string) => void; num?: boolean }) => <label><span>{t(k)}</span><input defaultValue={v} inputMode={num ? 'decimal' : 'text'} onChange={(e) => on(e.currentTarget.value)} /></label>;
    const lines = c.cuts.filter((l) => l.desc.trim() && (l.cut > 0 || l.billed > 0));
    return (
      <section class="own">
        <h1>{t('own.confirm')}</h1>
        <p class="lead">{failed ? t('own.fail') : t('own.confirmNote')}</p>
        {odd.length > 0 && <ul class="odd" role="alert">{odd.map((m, i) => <li key={i}>{say(m, lang)}</li>)}</ul>}
        <div class="facts">
          {F({ k: 'f.name', v: c.policyholder, on: (v) => setC({ ...c, policyholder: v, patient: c.patient || v }) })}
          {F({ k: 'f.insurer', v: c.insurer, on: (v) => setC({ ...c, insurer: v }) })}
          {F({ k: 'f.claimNo', v: c.claimNo, on: (v) => setC({ ...c, claimNo: v }) })}
          {F({ k: 'f.hospital', v: s.hospital, on: (v) => setC({ ...c, stay: { ...s, hospital: v } }) })}
          {F({ k: 'f.city', v: s.city, on: (v) => setC({ ...c, stay: { ...s, city: v } }) })}
          {F({ k: 'f.limit', v: plain(p.roomLimit), num: true, on: (v) => setC({ ...c, policy: { ...p, roomLimit: readAmount(v) ?? undefined } }) })}
          {F({ k: 'f.rate', v: plain(s.roomRate), num: true, on: (v) => setC({ ...c, stay: { ...s, roomRate: readAmount(v) } }) })}
          {F({ k: 'f.days', v: s.roomDays ? String(s.roomDays) : '', num: true, on: (v) => setC({ ...c, stay: { ...s, roomDays: parseInt(v, 10) || null } }) })}
          {F({ k: 'f.copay', v: String(p.copayPct), num: true, on: (v) => setC({ ...c, policy: { ...p, copayPct: Math.min(100, Math.max(0, parseFloat(v) || 0)) } }) })}
          <label class="tick"><input type="checkbox" checked={p.consumablesCover} onChange={(e) => setC({ ...c, policy: { ...p, consumablesCover: e.currentTarget.checked } })} /><span>{t('f.cover')}</span></label>
        </div>
        <div class="grid" role="group" aria-label={t('sheet')}>
          <div class="gh" aria-hidden="true"><span>{t('particulars')}</span><span>{t('billed')}</span><span>{t('cut')}</span><span>{t('own.reason')}</span><span /></div>
          {c.cuts.map((l, i) => (
            <div key={l.id}>
              <input aria-label={t('particulars')} value={l.desc} onInput={(e) => setLine(i, { desc: e.currentTarget.value })} />
              <label><span>{t('billed')}</span><input inputMode="decimal" defaultValue={plain(l.billed)} onChange={(e) => setLine(i, { billed: readAmount(e.currentTarget.value) ?? 0 })} /></label>
              <label><span>{t('cut')}</span><input inputMode="decimal" defaultValue={plain(l.cut)} onChange={(e) => setLine(i, { cut: readAmount(e.currentTarget.value) ?? rupees(0) })} /></label>
              <input aria-label={t('own.reason')} value={l.remark} onInput={(e) => setLine(i, { remark: e.currentTarget.value })} />
              <button class="x" aria-label={`${t('own.remove')} ${l.desc}`} onClick={() => setC({ ...c, cuts: c.cuts.filter((_, j) => j !== i) })}>×</button>
            </div>
          ))}
        </div>
        <button class="quiet" onClick={() => setC({ ...c, cuts: [...c.cuts, { id: `n${Date.now()}`, desc: '', billed: 0, cut: 0, remark: '' }] })}>{t('own.addLine')}</button>
        <div class="go">
          <button class="main" disabled={!lines.some((l) => l.cut > 0)} onClick={() => onReady({ id: 'own', ...text }, { ...c, patient: c.patient || c.policyholder, cuts: lines, statedPaid: lines.length === c.cuts.length ? c.statedPaid : null })}>{t('own.go')}</button>
          <button class="line" onClick={() => setC(null)}>{t('own.back')}</button>
        </div>
      </section>
    );
  }
  return (
    <section class="own">
      <h1>{t('own.title')}</h1>
      <p class="lead">{t('own.intro')}</p>
      <div class="papers">
        {KINDS.map((k) => (
          <div key={k} class="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void add(k, e.dataTransfer?.files[0]); }}>
            <h2>{t(`own.${k}` as Word)}</h2>
            <label class="line file"><input type="file" accept=".pdf,.txt,image/*" onChange={(e) => { void add(k, e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />{t('own.add')}</label>
            {busy[k] && <p class="busy" role="status">{t('own.reading', { name: busy[k]! })}</p>}
            {bad[k] && <p class="badfile" role="alert">{t('own.badfile')}</p>}
            <textarea aria-label={`${t(`own.${k}` as Word)}, ${t('own.paste')}`} placeholder={t('own.paste')} value={text[k]} onInput={(e) => setText({ ...text, [k]: e.currentTarget.value })} />
          </div>
        ))}
      </div>
      <button class="quiet flush" onClick={() => void sample()}>{t('own.sample')}</button>
      <p class="private">{t('private')}</p>
      <div class="go"><button class="main" disabled={!text.letter.trim() || Object.values(busy).some(Boolean)} onClick={read}>{t('own.next')}</button><button class="line" onClick={onBack}>{t('own.back')}</button></div>
    </section>
  );
}
