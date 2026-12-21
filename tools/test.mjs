import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errs = [];
async function run(vp, name) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ': ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text()); });
  await p.goto('http://localhost:8765/#accueil'); await p.waitForTimeout(800);
  await p.screenshot({ path: `/tmp/shots/${name}-home.png`, fullPage: true });
  await p.goto('http://localhost:8765/#quiz'); await p.waitForTimeout(300);
  for (let i = 0; i < 10; i++) {
    const ch = await p.$$('.choices button');
    if (ch.length) await ch[i % ch.length].click(); else { await p.fill('#ti', 'test'); await p.click('#tf button'); }
    if (i === 1) await p.screenshot({ path: `/tmp/shots/${name}-quiz.png`, fullPage: true });
    await p.click('#next');
  }
  await p.screenshot({ path: `/tmp/shots/${name}-end.png`, fullPage: true });
  await p.goto('http://localhost:8765/#calendrier'); await p.waitForTimeout(300);
  await p.screenshot({ path: `/tmp/shots/${name}-cal.png`, fullPage: true });
  await p.goto('http://localhost:8765/#cours'); await p.waitForTimeout(300);
  await p.screenshot({ path: `/tmp/shots/${name}-cours.png`, fullPage: true });
  await p.goto('http://localhost:8765/#lecon-c-ja2'); await p.waitForTimeout(300);
  await p.screenshot({ path: `/tmp/shots/${name}-lecon.png`, fullPage: true });
  await p.goto('http://localhost:8765/#test-maths'); await p.click('#go');
  for (let i = 0; i < 30; i++) { const ch = await p.$$('.choices button'); if (!ch.length && !(await p.$('#ti'))) break;
    const q = await p.textContent('.qtext'); 
    if (ch.length) await ch[0].click(); else { await p.fill('#ti', '4'); await p.click('#tf button'); }
    await p.click('#next'); }
  await p.screenshot({ path: `/tmp/shots/${name}-test.png`, fullPage: true });
  await p.goto('http://localhost:8765/#dictee-d04'); await p.waitForTimeout(300);
  await p.fill('#dt', "Les feuilles que le vent avait arrachés tourbillonaient dans l'allée. Quelques passants, qu'on aurait cru pressés");
  await p.click('#corr');
  await p.screenshot({ path: `/tmp/shots/${name}-dictee.png`, fullPage: true });
  await p.goto('http://localhost:8765/#savoir'); await p.waitForTimeout(300);
  await p.screenshot({ path: `/tmp/shots/${name}-savoir.png`, fullPage: true });
  await p.goto('http://localhost:8765/#reglages'); await p.waitForTimeout(300);
  await p.screenshot({ path: `/tmp/shots/${name}-reglages.png`, fullPage: true });
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
  console.log(name, 'sw', sw);
  await ctx.close();
}
await run({ width: 390, height: 844 }, 'mobile');
await run({ width: 1280, height: 800 }, 'pc');
console.log(errs.join('\n') || 'no errors');
await b.close();
