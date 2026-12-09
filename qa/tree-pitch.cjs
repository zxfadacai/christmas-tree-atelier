// Tree-only page: proves vertical drag / arrows / wheel actually move the camera.
const fs = require('node:fs');
const path = require('node:path');
const { launch } = require('./browser.cjs');
const out = path.join(__dirname, 'real');
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const race = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Error('slow')), ms))]);
const CAM = `(()=>{const t=WinterLetter.getStats().treeRender;return {pitch:+t.camera.pitch.toFixed(3),distance:+t.camera.distance.toFixed(2),yaw:+t.camera.yaw.toFixed(3),zoom:(()=>{const v=WinterLetter.getStats().treeRender;return v.camera.distance})()}})()`;

(async () => {
  const browser = await launch({ allowFile: true });
  let page;
  const report = {};
  try {
    page = await browser.newPage('about:blank', 900, 700);
    page.send('Page.navigate', { url: 'http://127.0.0.1:8793/tree.html' }).catch(() => {});
    const t0 = Date.now();
    for (let i = 0; i < 12; i++) {
      try { if (await race(page.eval("typeof WinterLetter!=='undefined'"), 10000)) break; } catch {}
      await sleep(2500);
    }
    report.boot = Math.round((Date.now() - t0) / 1000);
    report.start = await race(page.eval(CAM), 15000);

    const click = async (x, y) => {
      await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    };
    await click(450, 300);

    for (let i = 0; i < 3; i++) {
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
    }
    await sleep(500);
    report.afterKeys = await race(page.eval(CAM), 12000);

    await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 450, y: 360, button: 'left', clickCount: 1 });
    for (let i = 1; i <= 6; i++) {
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 450, y: 360 - i * 20, button: 'left', buttons: 1 });
      await sleep(20);
    }
    await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 450, y: 240, button: 'left', clickCount: 1 });
    await sleep(600);
    report.afterDrag = await race(page.eval(CAM), 12000);

    await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 450, y: 300, deltaX: 0, deltaY: -420 });
    await sleep(500);
    report.afterWheel = await race(page.eval(CAM), 12000);

    await page.shot(path.join(out, 'tree-view.png'));
    console.log(JSON.stringify(report, null, 2));
  } catch (e) {
    report.error = String(e);
    console.log(JSON.stringify(report, null, 2));
  } finally {
    try { page.close(); } catch {}
    try { browser.close(); } catch {}
    process.exit(0);
  }
})();