// Patient real-render verification: this machine takes tens of seconds to compile the card shaders.
const fs = require('node:fs');
const path = require('node:path');
const { launch } = require('./browser.cjs');
const out = path.join(__dirname, 'real');
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const race = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Error('slow')), ms))]);

const M = `(()=>{const s=WinterLetter.getStats();const p=s.cardRender.presentation;const b=sel=>{const el=document.querySelector(sel);if(!el)return null;const r=el.getBoundingClientRect();return{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),bottom:Math.round(r.bottom)}};const rail=document.querySelector('#card-rail'),pick=document.querySelector('#card-picker');return{mode:s.cardRender.mode,ready:s.cardRender.ready,cover:WinterLetter.getState().cover,open:s.open,rect:p?{x:Math.round(p.x),y:Math.round(p.y),w:Math.round(p.width),h:Math.round(p.height),bottom:Math.round(p.y+p.height)}:null,picker:b('#card-picker'),dock:b('.atelier-dock'),railRoom:rail.scrollWidth-rail.clientWidth,pickerClass:pick.className,label:(document.querySelector('#open-btn .btn-label--open')||{}).textContent||''}})()`;

async function evalSlow(page, expr, label, tries = 8) {
  for (let i = 0; i < tries; i++) {
    try { return await race(page.eval(expr), 15000); }
    catch { console.log('retry', label, i + 1); await sleep(3000); }
  }
  throw Error('gave up: ' + label);
}
async function waitFor(page, expr, label, ms = 120000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await race(page.eval(expr), 12000)) return true; } catch {}
    await sleep(2500);
  }
  throw Error('wait failed: ' + label);
}

(async () => {
  const browser = await launch({ allowFile: true });
  const report = {};
  let page;
  try {
    page = await browser.newPage('about:blank', 1018, 730);
    const t0 = Date.now();
    page.send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html?quality=1' }).catch(() => {});
    await waitFor(page, "typeof WinterLetter!=='undefined'", 'boot', 180000);
    report.bootSeconds = Math.round((Date.now() - t0) / 1000);
    await sleep(2500);
    report.paper = await evalSlow(page, M, 'paper');
    await page.shot(path.join(out, 'desktop-paper.png'));

    await evalSlow(page, `document.querySelector('[data-cover-rail="first-snow"]').click()`, 'select paint');
    await waitFor(page, `WinterLetter.getStats().cardRender.mode==="paint"&&WinterLetter.getStats().cardRender.ready`, 'paint ready');
    await sleep(1500);
    report.paint = await evalSlow(page, M, 'paint');
    await page.shot(path.join(out, 'desktop-paint.png'));

    await evalSlow(page, `document.getElementById('open-btn').click()`, 'open');
    await waitFor(page, 'WinterLetter.getStats().open', 'open state', 30000);
    await sleep(1800);
    report.paintOpen = await evalSlow(page, M, 'paint open');
    await page.shot(path.join(out, 'desktop-paint-open.png'));

    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(3000);
    await evalSlow(page, `document.querySelector('[data-cover-rail="lantern-light"]').click()`, 'select mobile paint');
    await waitFor(page, `WinterLetter.getStats().cardRender.ready&&WinterLetter.getState().cover==="lantern-light"`, 'mobile paint ready');
    await sleep(1800);
    report.mobile = await evalSlow(page, M, 'mobile');
    await page.shot(path.join(out, 'mobile-paint.png'));

    report.heightDiff = Math.abs(report.paint.rect.h - report.paper.rect.h);
    report.paperGap = report.paper.picker.y - report.paper.rect.bottom;
    report.paintGap = report.paint.picker.y - report.paint.rect.bottom;
    report.exceptions = page.events.filter((e) => e.method === 'Runtime.exceptionThrown').length;
    fs.writeFileSync(path.join(out, 'real.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } catch (e) {
    report.failure = String(e);
    fs.writeFileSync(path.join(out, 'failure.json'), JSON.stringify(report, null, 2));
    console.error(JSON.stringify(report, null, 2));
    process.exitCode = 1;
  } finally {
    try { page.close(); } catch {}
    await browser.close().catch(() => {});
  }
})();