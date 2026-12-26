import { useEffect, useRef, useState } from 'preact/hooks';
import type { LogEntry, Question } from '../agent/agent';
import { inr, readAmount } from '../core/money';
import type { Msg } from '../core/types';
import { say, type Lang } from '../core/text';
import { step, word, type Word } from './words';

const answerText = (raw: string, lang: Lang): string => {
  const [kind, a] = raw.split(':');
  return kind === 'roomLimit' && /^\d+$/.test(a) ? inr(Number(a)) : word(`a.${kind}.${a}` as Word, lang);
};
const show = (m: Msg, lang: Lang): string => (m.k === 'saw.ask' ? say({ k: m.k, v: { answer: answerText(m.v!.answer, lang) } }, lang) : say(m, lang));

function Card({ q, lang, onAnswer }: { q: Question; lang: Lang; onAnswer: (a: string) => void }) {
  const [amount, setAmount] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [q.id]);
  const v = readAmount(amount);
  return (
    <div class="card" tabIndex={-1} ref={box} role="group" aria-labelledby="q">
      <p id="q" class="q">{word(`q.${q.kind}` as Word, lang, { item: q.item ?? '' })}</p>
      <p class="help">{word(`q.${q.kind}.help` as Word, lang)}</p>
      {q.kind === 'roomLimit' ? (
        <form onSubmit={(e) => { e.preventDefault(); if (v) onAnswer(String(v)); }}>
          <label><span class="sr">{word('f.limit', lang)}</span><b aria-hidden="true">₹</b><input inputMode="numeric" value={amount} onInput={(e) => setAmount(e.currentTarget.value)} placeholder="5,000" /></label>
          <button class="main" disabled={!v}>{word('save', lang)}</button>
          <button type="button" class="line" onClick={() => onAnswer('none')}>{word('a.roomLimit.none', lang)}</button>
          <button type="button" class="line" onClick={() => onAnswer('unsure')}>{word('a.roomLimit.unsure', lang)}</button>
        </form>
      ) : <div class="opts">{q.options.map((o) => <button key={o} class="line" onClick={() => onAnswer(o)}>{word(`a.${q.kind}.${o}` as Word, lang)}</button>)}</div>}
    </div>
  );
}

export function Log({ lang, log, phase, model, onAnswer, onAgain, onOther, onResult }: {
  lang: Lang; log: LogEntry[]; phase: string; model: { pct: number; off?: boolean }; onAnswer: (a: string) => void; onAgain: () => void; onOther: () => void; onResult: () => void;
}) {
  const list = useRef<HTMLOListElement>(null);
  const waiting = log.at(-1)?.status === 'waiting';
  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [log.length, log.at(-1)?.saw.length, waiting, phase]);
  return (
    <section class="log" aria-live="polite">
      <h1>{word(phase === 'error' ? 'error' : phase === 'done' ? 'finished' : waiting ? 'waiting' : 'working', lang)}</h1>
      <ol ref={list} tabIndex={0} aria-label={word('working', lang)}>
        {log.map((e) => (
          <li key={e.n} class={e.status}>
            <h2>{step(e.tool, lang)}</h2>
            <p class="why">{say(e.why, lang)}</p>
            {e.status === 'waiting' && e.question ? <Card q={e.question} lang={lang} onAnswer={onAnswer} />
              : e.saw.map((m, i) => <p key={i} class="saw">{show(m, lang)}</p>)}
          </li>
        ))}
      </ol>
      {phase === 'done' ? (
        <div class="go"><button class="main" onClick={onResult}>{word('see', lang)}</button><button class="line" onClick={onOther}>{word('other', lang)}</button></div>
      ) : phase === 'error' ? <div class="go"><button class="main" onClick={onAgain}>{word('again', lang)}</button></div> : null}
      <p class="model" data-model={model.off ? 'off' : model.pct >= 100 ? 'ready' : 'loading'}>{model.off ? word('m.off', lang) : model.pct >= 100 ? word('m.ready', lang) : word('m.loading', lang, { n: String(model.pct) })}</p>
    </section>
  );
}
