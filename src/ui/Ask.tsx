import { useRef, useState } from 'preact/hooks';
import type { State } from '../agent/agent';
import { answer, type Answer } from '../agent/ask';
import type { Meaning } from '../agent/meaning';
import type { Lang } from '../core/text';
import { word } from './words';

export function Ask({ lang, state, meaning }: { lang: Lang; state: State; meaning: Meaning | null }) {
  const [q, setQ] = useState('');
  const [turns, setTurns] = useState<{ q: string; a: Answer | null }[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const t = (k: Parameters<typeof word>[0]) => word(k, lang);
  const ask = async (text: string) => {
    const x = text.trim(); if (!x) return;
    setQ(''); setTurns((v) => [...v, { q: x, a: null }]);
    let a: Answer;
    try { a = await answer(x, state, meaning, lang); } catch (e) { console.warn('Answered without the language model', e); a = await answer(x, state, null, lang); }
    setTurns((v) => v.map((r, i) => (i === v.length - 1 ? { ...r, a } : r)));
  };
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  return (
    <section class="ask">
      <h2>{t('ask')}</h2>
      <div class="turns" aria-live="polite">
        {turns.map((r, i) => (
          <div key={i} class="turn"><p class="mine">{r.q}</p>
            {r.a && <div class="reply"><p>{r.a.text}</p>
              {r.a.choices && <div class="chips">{r.a.choices.map((c) => <button key={c} onClick={() => ask(`Why was ${c} cut?`)}>{c}</button>)}</div>}
              {r.a.source?.url && <a href={r.a.source.url} target="_blank" rel="noreferrer">{r.a.source.title}</a>}
              {r.a.go && <button class="line" onClick={() => jump(r.a!.go!)}>{t(r.a.go === 'letters' ? 'goLetters' : 'goDates')}</button>}
            </div>}
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void ask(q); }}>
        <input ref={input} value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder={t('askHint')} aria-label={t('ask')} />
        <button class="main">{t('send')}</button>
      </form>
      <div class="chips">{(['s1', 's2', 's3'] as const).map((k) => <button key={k} onClick={() => ask(t(k))}>{t(k)}</button>)}</div>
    </section>
  );
}
