// Drives the built site in a real browser, with the real model. Usage: node e2e/site.mjs [url]
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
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
  await p.locator('.intro .main').click(); const r = await solve(p, ["I don't know", 'Used to treat me']);
  ok('Sunita totals', r.totals.join() === '₹64,583.75,₹3,090,₹11,830', r.totals.join(' '));
  ok('Sunita asks two questions', r.asked.length === 2); ok('model is running', await p.locator('.model[data-model=ready]').count() === 1);
  ok('model looked at Endobag', /Closest was/.test(r.log)); await axeRun(p, 'result');
  const d = p.waitForEvent('download'); await p.getByRole('button', { name: 'Add to calendar' }).click(); ok('calendar file', (await d).suggestedFilename() === 'claim-dates.ics');
  const ask = async (q) => { await p.locator('.ask form input').fill(q); await p.locator('.ask form button').click(); const n = await p.locator('.turn').count(); await p.waitForFunction((k) => document.querySelectorAll('.reply').length >= k, n + 0, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(400); return p.locator('.reply').last().textContent(); };
  ok('answers why', /₹11,805/.test(await ask('Why were the medicines cut?'))); ok('answers Hinglish', /Noida|Pune/.test(await ask('ombudsman pune ka phone number'))); ok('answers what if', /at most/.test(await ask('What would I have saved in a shared room?')));
  await p.getByRole('tab', { name: 'To the hospital' }).click(); ok('hospital letter', /Billing Manager/.test(await p.locator('.paper textarea').inputValue()));
  ok('no errors', p.errors.length === 0, p.errors.join('; ')); ok('no other host is contacted', p.hosts.size === 1, [...p.hosts].join()); await p.screenshot({ path: 'test-results/sunita.png', fullPage: true }); }
{ const p = await open('claim=thomas'); await p.locator('.intro .main').click(); const r = await solve(p); ok('Thomas totals', r.totals.join() === '₹72,125,₹1,200,₹34,825', r.totals.join(' ')); ok('Thomas is asked once', r.asked.length === 1); ok('skips a useless question', /TR band: I will not ask/.test(r.log)); ok('late notice', await p.locator('.late').count() === 1); }
{ const p = await open('claim=meenakshi&lang=hi', { width: 390, height: 844 }); await p.locator('.intro .main').click(); const r = await solve(p); ok('Meenakshi totals', r.totals[0] === '₹0' && r.totals[1] === '₹1,410', r.totals.join(' ')); ok('Meenakshi is asked nothing', r.asked.length === 0); ok('one letter', await p.locator('.tabs').count() === 0 && await p.locator('.letters').count() === 1); await axeRun(p, 'phone, Hindi'); await p.screenshot({ path: 'test-results/meenakshi-hi.png', fullPage: true }); }
{ const p = await open(); await p.locator('.go .line').click(); await p.getByText('Load three sample PDFs').click(); await p.waitForFunction(() => [...document.querySelectorAll('.drop textarea')].every((t) => t.value.length > 50), null, { timeout: 30000 }); await p.getByRole('button', { name: 'Read my papers' }).click(); await axeRun(p, 'confirm'); await p.getByRole('button', { name: 'These are right' }).click(); const r = await solve(p); ok('uploaded PDFs give the same result', r.totals.join() === '₹72,125,₹1,200,₹34,825', r.totals.join(' ')); ok('no errors after upload', p.errors.length === 0, p.errors.join('; ')); }
{ const p = await open(); await p.locator('.go .line').click(); await p.locator('.drop textarea').first().fill('Dear customer, your claim is settled.'); await p.getByRole('button', { name: 'Read my papers' }).click(); ok('a letter with no table is explained', /could not read a deduction table/.test(await p.locator('.own .lead').textContent())); }
await b.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
