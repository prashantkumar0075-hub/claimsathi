import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { run, start, type LogEntry, type Papers, type Question, type State } from '../agent/agent';
import type { Meaning } from '../agent/meaning';
import { lateDays } from '../core/letters';
import { todayIST } from '../core/dates';
import { readCase } from '../core/parse';
import type { ClaimCase } from '../core/types';
import type { Lang } from '../core/text';
import { SAMPLES } from '../samples/cases';
import { Ask } from './Ask';
import { Log } from './Log';
import { Dates, Letters, Slips, Sources } from './Result';
import { OwnPapers } from './OwnPapers';
import { Sheet } from './Sheet';
import { word } from './words';

const BASE = import.meta.env.BASE_URL;
const params = new URLSearchParams(location.search);
type Phase = 'pick' | 'own' | 'running' | 'done' | 'error';

/** The model loads once, after the first check is asked for. */
let loading: Promise<Meaning | null> | null = null;

export function App() {
  const [lang, setLang] = useState<Lang>(params.get('lang') === 'hi' ? 'hi' : 'en');
  const [phase, setPhase] = useState<Phase>('pick');
  const [papers, setPapers] = useState<Papers>(SAMPLES.find((s) => s.id === params.get('claim')) ?? SAMPLES[0]);
  const [own, setOwn] = useState<ClaimCase | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [state, setState] = useState<State | null>(null);
  const [model, setModel] = useState<{ pct: number; m: Meaning | null; off?: boolean }>({ pct: 0, m: null });
  const answer = useRef<((a: string) => void) | null>(null);
  const abort = useRef<AbortController | null>(null);
  const stage = useRef<HTMLElement>(null), result = useRef<HTMLElement>(null);
  const t = (k: Parameters<typeof word>[0], v?: Record<string, string>) => word(k, lang, v);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const shown = useMemo(() => own ?? readCase(papers.id, papers.bill, papers.letter, papers.policy).claim, [papers, own]);

  const getModel = () => (loading ??= (async () => {
    try {
      const { loadMiniLM } = await import('../agent/minilm');
      const m = await loadMiniLM(BASE, (pct) => setModel((x) => (Math.floor(pct) > x.pct ? { ...x, pct: Math.floor(pct) } : x)));
      setModel({ pct: 100, m }); return m;
    } catch (e) { console.warn('The language model did not load', e); setModel({ pct: 0, m: null, off: true }); return null; }
  })());

  async function check(p: Papers, claim: ClaimCase | null) {
    abort.current?.abort();
    const ac = new AbortController(); abort.current = ac;
    setPhase('running'); setLog([]); setState(null);
    requestAnimationFrame(() => stage.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pace = params.has('pace') ? Number(params.get('pace')) : calm ? 150 : 700;
    // The model is only needed for lines the dictionary misses. If it is slow, the agent asks instead of waiting.
    const lazy: Meaning = { embed: async (xs) => {
      const m = await Promise.race([getModel(), new Promise<null>((r) => setTimeout(() => r(null), 25_000))]);
      if (!m) throw new Error('MODEL_OFF');
      return m.embed(xs);
    } };
    void getModel();
    try {
      const s0 = start(p, todayIST(), claim);
      const { state: s } = await run(s0, {
        meaning: lazy, pace, signal: ac.signal,
        ask: (_q: Question) => new Promise<string>((res) => { answer.current = res; ac.signal.addEventListener('abort', () => res('unsure')); }),
        onLog: (l, st) => { if (!ac.signal.aborted) { setLog(l); setState({ ...st }); } },
      });
      if (ac.signal.aborted) return;
      setState({ ...s }); setPhase('done');
    } catch (e) { if (!ac.signal.aborted) { console.error(e); setPhase('error'); } }
  }

  const reset = () => { abort.current?.abort(); setPhase('pick'); setLog([]); setState(null); setOwn(null); scrollTo({ top: 0 }); };
  const choose = (id: string) => { abort.current?.abort(); setOwn(null); setPapers(SAMPLES.find((s) => s.id === id)!); setPhase('pick'); setLog([]); setState(null); };
  const late = state?.claim ? lateDays(state.claim) : 0;
  const active = phase === 'running' || phase === 'done' || phase === 'error';

  return (
    <div class={`page ${lang}`}>
      <header class="top">
        <button class="brand" onClick={reset} aria-label="ClaimSathi"><img src={`${BASE}icon.svg`} alt="" width="34" height="34" />ClaimSathi</button>
        <div class="top-right">
          {phase !== 'own' && <button class="quiet" onClick={() => { reset(); setPhase('own'); }}>{lang === 'hi' ? 'नमूना या पहचान-मुक्त काग़ज़' : 'Sample or redacted papers'}</button>}
          <div class="lang" role="group" aria-label="Language">
            <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
            <button aria-pressed={lang === 'hi'} onClick={() => setLang('hi')} lang="hi">हिंदी</button>
          </div>
        </div>
      </header>

      <main>
        <p class="sub" role="note"><strong>{lang === 'hi' ? 'प्रशिक्षण डेमो — केवल काल्पनिक या पहचान-मुक्त काग़ज़ इस्तेमाल करें; वास्तविक दावे या कानूनी निर्णय के लिए नहीं।' : 'Training demo — use only synthetic or fully redacted papers. Do not enter real patient identifiers. Estimates and historical assumptions require review; this is not a claims determination or legal advice.'}</strong></p>
        {phase === 'own' ? (
          <OwnPapers lang={lang} base={BASE} onBack={reset} onReady={(p, c) => { setPapers(p); setOwn(c); void check(p, c); }} />
        ) : (
          <section class="desk" ref={stage}>
            <div class="side">
              {!active ? (
                <div class="intro">
                  <h1>{lang === 'hi' ? 'हेल्थ क्लेम कटौती की समीक्षा सीखिए' : 'Explore how claim deductions can be reviewed'}</h1>
                  <p class="lead">{lang === 'hi' ? 'तीन काल्पनिक उदाहरणों से कटौती का हिसाब, जानकारी की कमी और समीक्षा के सवाल समझिए।' : 'Three synthetic cases show how to trace deductions, identify missing evidence and prepare review questions. Results are simulated estimates under sample policy assumptions.'}</p>
                  <fieldset class="pick">
                    <legend>{t('pick')}</legend>
                    {SAMPLES.map((s, i) => (
                      <label key={s.id} class={papers.id === s.id ? 'on' : ''}>
                        <input type="radio" name="claim" checked={papers.id === s.id} onChange={() => choose(s.id)} />
                        <span><b>{lang === 'hi' ? 'नमूना ' : 'Synthetic case '}{i + 1}: {s.name}</b>{s.line}</span>
                      </label>
                    ))}
                  </fieldset>
                  <div class="go">
                    <button class="main" onClick={() => check(papers, null)}>{t('check')}</button>
                    <button class="line" onClick={() => setPhase('own')}>{lang === 'hi' ? 'नमूना या पहचान-मुक्त काग़ज़' : 'Sample or redacted papers'}</button>
                  </div>
                  <p class="private">{t('private')}</p>
                </div>
              ) : (
                <Log lang={lang} log={log} phase={phase} model={model} onAnswer={(a) => answer.current?.(a)}
                  onAgain={() => check(papers, own)} onOther={reset} onResult={() => result.current?.scrollIntoView({ behavior: 'smooth' })} />
              )}
            </div>
            <Sheet lang={lang} claim={state?.claim ?? shown} assessment={state?.assessment ?? null} sample={!own} />
          </section>
        )}

        {phase === 'done' && state?.assessment && (
          <div class="after">
            <Slips ref={result} lang={lang} a={state.assessment} />
            {late > 0 && state.letters?.some((l) => l.to === 'insurer') && <p class="late">{lang === 'hi' ? `उदाहरण का समय संकेत: ${late} दिन; वास्तविक समयसीमा व ब्याज की पुष्टि करें।` : `Illustrative timing flag: ${late} days under the sample assumption. Confirm applicability and actual dates before claiming any interest.`}</p>}
            {!!state.letters?.length && <Letters lang={lang} letters={state.letters} />}
            {state.dates && <Dates lang={lang} steps={state.dates} claimNo={state.claim!.claimNo} office={state.office} />}
            <p class="sub">{lang === 'hi' ? 'नीचे उत्तर केवल उदाहरण समझाते हैं। वर्तमान पॉलिसी व नियम जाँचें।' : 'Answers below explain the sample calculation only. Historical rules must not be treated as current advice.'}</p>
            <Ask lang={lang} state={state} meaning={model.m} />
          </div>
        )}
      </main>

      <footer>
        <div>
          <p>{t('notLegal')}</p>
          <Sources lang={lang} />
          <a href="https://github.com/prashantkumar0075-hub/claimsathi">{t('code')}</a>
        </div>
      </footer>
    </div>
  );
}
