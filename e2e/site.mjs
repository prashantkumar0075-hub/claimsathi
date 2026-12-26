// Drives the built site in a real browser, with the real model. Usage: node e2e/site.mjs [url]
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync, copyFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const URL_ = process.argv[2] ?? 'http://localhost:4173/';
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const b = await chromium.launch(); mkdirSync('test-results', { recursive: true });
let failed = 0;
const ok = (name, cond, extra = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };
const open = async (q = '', vp = { width: 1366, height: 768 }) => {
  const ctx = await b.newContext({ viewport: vp, acceptDownloads: true }); const p = await ctx.newPage();
  p.errors = []; p.hosts = new Set();
  p.on('pageerror', (e) => p.errors.push(e.message)); // A private test window keeps its cache in memory and cannot store the 23 MB model. The model still loads, which "model is running" checks.
  p.on('console', (m) => m.type() === 'error' && !/ERR_CACHE_WRITE_FAILURE/.test(m.text()) && p.errors.push(m.text()));
  p.on('response', (r) => { if (r.status() >= 400) console.log('     ', r.status(), r.url()); }); p.on('requestfailed', (r) => console.log('     ', r.failure()?.errorText, r.url())); p.on('console', (m) => m.type() === 'warning' && console.log('      warning', m.text().slice(0, 300)));
  p.on('request', (r) => { const u = new URL(r.url()); if (/^http/.test(u.protocol)) p.hosts.add(u.host); });
  await p.goto(`${URL_}?pace=40&${q}`); return p;
};
/** Answers each question with the given picks, then returns the three totals. */
const solve = async (p, picks = []) => {
  const asked = [];
  for (;;) {
    const r = await Promise.race([p.waitForSelector('.slips', { timeout: 60000 }).then(() => 'done'), p.waitForSelector('.card', { timeout: 60000 }).then(() => 'ask')]);
    if (r === 'done') break;
    asked.push(await p.locator('.card .q').textContent());
    const pick = picks.shift(); await (pick ? p.locator('.card button', { hasText: pick }) : p.locator('.card button').last()).click(); await p.waitForTimeout(150);
  }
  return { asked, totals: await p.locator('.slip .big').allTextContents(), log: await p.locator('.log ol').textContent() };
};
const axeRun = async (p, name) => { await p.waitForTimeout(1500); await p.evaluate(axe); const v = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then((r) => r.violations.map((x) => `${x.id} ${x.nodes[0].target}`))); ok(`accessibility: ${name}`, v.length === 0, v.join('; ')); ok(`no sideways scroll: ${name}`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); };

{ const p = await open('claim=sunita'); await axeRun(p, 'start');
  ok('training-only intake and redaction notice', /Training demo.*synthetic or fully redacted/.test(await p.locator('main > p[role=note]').textContent()));
  ok('numbered synthetic fixture labels', (await p.locator('.pick label').allTextContents()).every((label, i) => label.includes(`Synthetic case ${i+1}`)));
  await p.locator('.intro .main').click(); const r = await solve(p, ["I don't know", 'Used to treat me']);
  ok('Sunita totals', r.totals.join() === '₹64,583.75,₹3,090,₹11,830', r.totals.join(' '));
  ok('Sunita asks two questions', r.asked.length === 2); ok('model is running', await p.locator('.model[data-model=ready]').count() === 1);
  ok('model looked at Endobag', /Closest was/.test(r.log)); await axeRun(p, 'result');
  ok('results present candidate amounts only', (await p.locator('.slip h3').allTextContents()).join('|') === 'Insurer review candidate|Hospital review candidate|Estimated patient share');
  ok('no guarantee caveat at results', /not a determination of liability or refund/.test(await p.locator('.slips > .sub').textContent()));
  const historical = p.locator('.slip.s-insurer details').first(); await historical.locator('summary').click();
  ok('historical rule flagged review required', /Historical benchmark.*review required/.test(await historical.locator('.rule').textContent()));
  await historical.locator('summary').click();
  const d = p.waitForEvent('download'); await p.getByRole('button', { name: 'Add to calendar' }).click(); const cal = await d; ok('calendar file', cal.suggestedFilename() === 'claim-dates.ics');
  const ics = readFileSync(await cal.path(), 'utf8'); ok('calendar marked demo and excludes speculative statutory deadline', ics.includes('DEMO review reminder') && !ics.includes('Last day for the Ombudsman'));
  const ask = async (q) => { await p.locator('.ask form input').fill(q); await p.locator('.ask form button').click(); const n = await p.locator('.turn').count(); await p.waitForFunction((k) => document.querySelectorAll('.reply').length >= k, n + 0, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(400); return p.locator('.reply').last().textContent(); };
  ok('answers why', /₹11,805/.test(await ask('Why were the medicines cut?'))); ok('answers Hinglish', /Noida|Pune/.test(await ask('ombudsman pune ka phone number'))); ok('answers what if', /at most/.test(await ask('What would I have saved in a shared room?')));
  await p.getByRole('tab', { name: 'To the hospital' }).click(); ok('hospital letter', /Billing Manager/.test(await p.locator('.paper textarea').inputValue()));
  ok('exported letter is labelled not-for-sending', (await p.locator('.paper textarea').inputValue()).startsWith('TRAINING ONLY') && /REVIEW ONLY/.test(await p.locator('.paper .subject').textContent()));
  ok('no direct send link for training letter', await p.locator('.letters a[href^="mailto:"]').count() === 0);
  ok('no errors', p.errors.length === 0, p.errors.join('; ')); ok('no other host is contacted', p.hosts.size === 1, [...p.hosts].join()); await p.screenshot({ path: 'test-results/sunita.png', fullPage: true }); }
{ const p = await open('claim=thomas'); await p.locator('.intro .main').click(); const r = await solve(p); ok('Thomas totals', r.totals.join() === '₹72,125,₹1,200,₹34,825', r.totals.join(' ')); ok('Thomas is asked once', r.asked.length === 1); ok('skips a useless question', /TR band: I will not ask/.test(r.log)); ok('late notice', await p.locator('.late').count() === 1); }
{ const p = await open('claim=meenakshi&lang=hi', { width: 390, height: 844 }); await p.locator('.intro .main').click(); const r = await solve(p); ok('Meenakshi totals', r.totals[0] === '₹0' && r.totals[1] === '₹1,410', r.totals.join(' ')); ok('Meenakshi is asked nothing', r.asked.length === 0); ok('one letter', await p.locator('.tabs').count() === 0 && await p.locator('.letters').count() === 1); await axeRun(p, 'phone, Hindi'); ok('Hindi training caveat visible', /प्रशिक्षण डेमो/.test(await p.locator('main > p[role=note]').textContent())); await p.screenshot({ path: 'test-results/meenakshi-hi.png', fullPage: true }); }
{ const p = await open(); await p.locator('.go .line').click(); await p.getByText('Load three sample PDFs').click(); await p.waitForFunction(() => [...document.querySelectorAll('.drop textarea')].every((t) => t.value.length > 50), null, { timeout: 30000 }); await p.getByRole('button', { name: 'Read my papers' }).click(); await axeRun(p, 'confirm'); await p.getByRole('button', { name: 'These are right' }).click(); const r = await solve(p); ok('uploaded PDFs give the same result', r.totals.join() === '₹72,125,₹1,200,₹34,825', r.totals.join(' ')); ok('no errors after upload', p.errors.length === 0, p.errors.join('; ')); }
{ const p = await open(); await p.locator('.go .line').click(); await p.locator('.drop textarea').first().fill('Dear customer, your claim is settled.'); await p.getByRole('button', { name: 'Read my papers' }).click(); ok('a letter with no table is explained', /could not read a deduction table/.test(await p.locator('.own .lead').textContent())); }

// A judge demo is recorded from the same passing Chromium build, not reconstructed screenshots.
// Caption overlays are commentary only; every shown amount/tool action is produced by the app.
async function renderJudgeDemo() {
  const started = Date.now();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: 'test-results/demo', size: { width: 1280, height: 800 } } });
  const p = await ctx.newPage(); const recording = p.video();
  const cue = async (copy, ms = 4800) => {
    await p.evaluate((msg) => {
      let bar = document.getElementById('judge-demo-caption');
      if (!bar) { bar = document.createElement('aside'); bar.id = 'judge-demo-caption'; bar.setAttribute('aria-hidden','true'); Object.assign(bar.style,{position:'fixed',bottom:'10px',left:'12px',right:'12px',padding:'14px 22px',background:'rgba(10,32,43,.97)',color:'white',borderRadius:'12px',font:'600 20px/1.35 system-ui,sans-serif',zIndex:'9999',pointerEvents:'none',boxShadow:'0 9px 28px #0b243755'}); document.body.append(bar); }
      bar.textContent = 'CLAIMSATHI  •  ' + msg;
    },copy); await p.waitForTimeout(ms);
  };
  try {
    await p.goto(URL_ + '?pace=220&claim=sunita'); await p.locator('.intro').waitFor();
    await cue('Training demo: health-claim deductions can be hard to trace. Use only synthetic or fully redacted papers.', 7000);
    await p.locator('.intro .main').click();
    for (const [answer,caption] of [["I don't know",'The agent identifies missing billing information and asks only questions that may change the estimate.'],['Used to treat me','It checks the next unknown item and recalculates under the sample policy assumptions.']]) {
      const card = p.locator('.card'); await card.waitFor({state:'visible',timeout:60000});
      await card.scrollIntoViewIfNeeded(); await cue(caption,4200);
      await card.locator('button',{hasText:answer}).click(); await p.waitForTimeout(500);
    }
    await p.locator('.slips').waitFor({state:'visible',timeout:60000});
    const amounts = await p.locator('.slip .big').allTextContents();
    if (amounts.join() !== '₹64,583.75,₹3,090,₹11,830') throw new Error('Demo sample totals changed: ' + amounts.join());
    await p.locator('.model[data-model=ready]').waitFor({state:'visible',timeout:30000});
    await p.locator('.log').scrollIntoViewIfNeeded(); await cue('The real MiniLM model runs in the browser, alongside deterministic calculations and an auditable tool trace.',5300);
    await p.locator('.slips h2').scrollIntoViewIfNeeded(); await cue('Three candidate review amounts reconcile to the simulated deduction total. These are not a guaranteed refund.',7000);
    const item = p.locator('.slip.s-insurer details').first(); await item.locator('summary').click(); await item.locator('.rule').scrollIntoViewIfNeeded();
    await cue('Every proposed line review shows the calculation and a historical-rule warning. Check the applicable policy and current sources.',6500);
    await item.locator('summary').click(); await p.locator('#letters h2').scrollIntoViewIfNeeded();
    await cue('Review-only letter drafts retain the amounts and evidence. Training drafts are expressly not for sending.',6500);
    await p.locator('#dates h2').scrollIntoViewIfNeeded(); await cue('Illustrative review reminders can be exported. The app does not calculate a binding statutory filing deadline.',6200);
    await p.locator('.ask form input').scrollIntoViewIfNeeded(); await p.locator('.ask form input').fill('Why were the medicines cut?'); await p.locator('.ask form button').click();
    await p.locator('.reply').last().waitFor({state:'visible',timeout:30000}); await p.locator('.reply').last().scrollIntoViewIfNeeded();
    await cue('Ask follow-up questions in ordinary language. The sample answers are grounded in the demonstration, not legal advice.',6300);
    await p.evaluate(() => window.scrollTo({top:0,behavior:'instant'})); await cue('Built during Cosmicraft by First Divergence with Claude Code + ChatGPT assistance. Privacy-first agent, auditable arithmetic, bilingual training UI.',6500);
  } finally { await ctx.close(); }
  const file = await recording.path();
  if (Date.now()-started > 172000 || !file) throw new Error('Demo exceeds required duration or recording missing');
  copyFileSync(file,'dist/claimsathi-demo.webm');
  // MP4 is preferred when the runner has a supported FFmpeg encoder. WebM and a standard
  // HTML video-player remain live, no additional services, keys or paid hosting needed.
  const conversion = spawnSync('ffmpeg',['-y','-loglevel','error','-i','dist/claimsathi-demo.webm','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart','-crf','23','-an','dist/claimsathi-demo.mp4'],{encoding:'utf8',timeout:90000});
  const mp4 = conversion.status === 0 && existsSync('dist/claimsathi-demo.mp4');
  if (!mp4 && existsSync('dist/claimsathi-demo.mp4')) unlinkSync('dist/claimsathi-demo.mp4');
  const videoSources = (mp4 ? '<source src="claimsathi-demo.mp4" type="video/mp4">' : '') + '<source src="claimsathi-demo.webm" type="video/webm">';
  writeFileSync('dist/demo.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ClaimSathi | Judge walkthrough</title><style>body{margin:0;background:#0b2432;color:#f3faf7;font:16px/1.6 system-ui}main{max-width:1100px;margin:auto;padding:28px}h1{font-size:clamp(2rem,5vw,3.5rem);line-height:1.05}video{display:block;width:100%;border:2px solid #74b6a6;border-radius:14px;background:#000}a{color:#9ce5d1}p{max-width:72ch}</style><main><p>FIRST DIVERGENCE • COSMICRAFT AI AGENT HACKATHON</p><h1>ClaimSathi: judge walkthrough</h1><p>Actual browser recording of the synthetic training case. No real patient information; no legal or refund guarantees. Explanatory captions are added to the recording. Use the controls to play.</p><video controls playsinline preload="metadata" aria-label="ClaimSathi actual browser demonstration">'+videoSources+'Your browser does not support the video.</video><p><a href="./">Open the interactive training demo</a> · <a href="https://github.com/prashantkumar0075-hub/claimsathi">Public source and AI-assistance disclosure</a></p></main></html>');
  // Verify the exported player actually decodes to completion and is under three minutes.
  const verify = await b.newPage(); await verify.goto(URL_+'demo.html');
  const length = await verify.locator('video').evaluate(async (v) => {
    v.muted=true; v.playbackRate=8;
    await v.play(); await new Promise((resolve,reject)=>{v.addEventListener('ended',resolve,{once:true});v.addEventListener('error',()=>reject(new Error('Video decode error')),{once:true});setTimeout(()=>reject(new Error('Video did not complete')),35000);});
    return Number.isFinite(v.duration) ? v.duration : v.currentTime;
  });
  if (!Number.isFinite(length)||length<=15||length>180) throw new Error('Invalid judged demo duration: '+length);
  await verify.close(); console.log('DEMO VERIFIED: '+length.toFixed(2)+'s, '+(mp4?'MP4 + WebM':'WebM')+', playback reached end, captions from real app');
}
if (failed === 0 && !process.argv[2]) await renderJudgeDemo();

await b.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
