// DOM-level verification with WebGL switched off: validates the one-piece bottom dock, the reserved
// card stage, the editor's first-screen fields, and that the page boots without exceptions.
const fs = require('node:fs');
const path = require('node:path');
const { launch } = require('./browser.cjs');
const out = path.join(__dirname, 'dom');
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SHAPE = `(()=>{
  const b = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),bottom:Math.round(r.bottom),right:Math.round(r.right)}; };
  const picker = document.querySelector('#card-picker'), rail = document.querySelector('#card-rail');
  return {
    scene: document.body.dataset.scene,
    stage: b('#card-stage'), dock: b('.atelier-dock'), picker: b('#card-picker'), nav: b('.dock'),
    rail: b('#card-rail'), railRoom: rail ? rail.scrollWidth - rail.clientWidth : 0,
    pickerClass: picker ? picker.className : '',
    openLabel: (document.querySelector('#open-btn .btn-label--open')||{}).textContent || '',
    makeLabel: (document.querySelector('#make-card-btn')||{}).textContent || '',
    docWidth: document.documentElement.scrollWidth,
    cardError: WinterLetter.getStats().cardRender ? WinterLetter.getStats().cardRender.error : null,
    cover: WinterLetter.getState().cover,
  };
})()`;

(async () => {
  const browser = await launch({ allowFile: true, args: ['--disable-webgl'] });
  const report = {};
  let page;
  try {
    page = await browser.newPage('about:blank', 1100, 780);
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await page.navigate('http://127.0.0.1:8793/index.html');
    await page.click('[data-scene="card"]');
    await sleep(900);
    report.desktop = await page.eval(SHAPE);
    await page.shot(path.join(out, 'desktop.png'));

    await page.eval(`document.getElementById('make-card-btn').click()`);
    await sleep(600);
    report.editor = await page.eval(`(()=>{
      const r=(s)=>{const el=document.querySelector(s);if(!el)return null;const b=el.getBoundingClientRect();return {y:Math.round(b.y),bottom:Math.round(b.bottom),h:Math.round(b.height)}};
      return {open:!document.getElementById('editor').hidden, recipient:r('#recipient'), panels:r('.editor-panels'), active:document.activeElement&&document.activeElement.id, dockDisplay:getComputedStyle(document.querySelector('.atelier-dock')).display};
    })()`);
    await page.shot(path.join(out, 'editor.png'));

    await page.eval(`document.getElementById('editor-close').click()`);
    await sleep(400);
    await page.click('[data-cover-rail="first-snow"]');
    await sleep(1200);
    report.afterSwitch = await page.eval(SHAPE);
    await page.shot(path.join(out, 'after-switch.png'));

    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(900);
    report.mobile = await page.eval(SHAPE);
    report.mobileEditor = await page.eval(`(()=>{
      document.getElementById('make-card-btn').click();
      const ed=document.getElementById('editor').getBoundingClientRect();
      const rec=document.getElementById('recipient').getBoundingClientRect();
      return {editor:{y:Math.round(ed.y),bottom:Math.round(ed.bottom),h:Math.round(ed.height)},recipient:{y:Math.round(rec.y),bottom:Math.round(rec.bottom)},active:document.activeElement&&document.activeElement.id};
    })()`);
    await page.shot(path.join(out, 'mobile-editor.png'));

    report.exceptions = page.events.filter((e) => e.method === 'Runtime.exceptionThrown').map((e) => JSON.stringify(e.params).slice(0, 300));
    fs.writeFileSync(path.join(out, 'dom.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    report.failure = String(error);
    fs.writeFileSync(path.join(out, 'failure.json'), JSON.stringify(report, null, 2));
    throw error;
  } finally {
    page?.close();
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});