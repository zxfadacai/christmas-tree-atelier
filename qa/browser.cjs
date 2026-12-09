const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawn} = require('node:child_process');
class CDP {
  constructor(ws) { this.ws=ws;this.id=0;this.pending=new Map();this.events=[];ws.onmessage=e=>{const msg=JSON.parse(e.data);if(msg.id){const p=this.pending.get(msg.id);if(p){this.pending.delete(msg.id);msg.error?p.reject(Error(JSON.stringify(msg.error))):p.resolve(msg.result);}}else this.events.push(msg);}; }
  send(method,params={}){return new Promise((resolve,reject)=>{const id=++this.id;this.pending.set(id,{resolve,reject});this.ws.send(JSON.stringify({id,method,params}));setTimeout(()=>{if(this.pending.has(id)){this.pending.delete(id);reject(Error('Timeout '+method));}},120000).unref();});}
  async eval(expression){const r=await this.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
  async click(selector){await this.send('Page.bringToFront');const r=await this.eval(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing target');el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);await this.send('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});await this.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1});}
  async fill(selector,value){await this.eval(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`);}
  async files(selector,files){const {root}=await this.send('DOM.getDocument');const {nodeId}=await this.send('DOM.querySelector',{nodeId:root.nodeId,selector});await this.send('DOM.setFileInputFiles',{nodeId,files});}
  async wait(expression,timeout=8000){const end=Date.now()+timeout;while(Date.now()<end){if(await this.eval(expression))return;await new Promise(r=>setTimeout(r,80));}throw Error('Wait failed: '+expression);}
  async shot(file){const r=await this.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(file,Buffer.from(r.data,'base64'));}
  async navigate(url){await this.send('Page.navigate',{url});await this.wait('Boolean(window.WinterLetter)');}
  close(){this.ws.close();}
}
async function connect(url){const ws=new WebSocket(url);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});return new CDP(ws);}
async function launch(options={}){
  const userDir=fs.mkdtempSync(path.join(os.tmpdir(),'winter-letter-chrome-'));
  const executable=process.env.CHROME_PATH||['C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(file=>fs.existsSync(file));
  if(!executable)throw Error('Set CHROME_PATH to a Chrome or Chromium executable.');
  const p0=9200+Math.floor(Math.random()*600);
  const proc=spawn(executable,['--headless=new','--remote-debugging-port='+p0,'--user-data-dir='+userDir,'--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-features=OptimizationHints,MediaRouter',...(options.args || []),...(options.allowFile?['--allow-file-access-from-files']:[]),...(options.autoplayPolicy?['--autoplay-policy='+options.autoplayPolicy]:[]),'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
  let endpoint='';
  for(let i=0;i<80;i++){
    try{const r=await fetch('http://127.0.0.1:'+p0+'/json/version');if(r.ok){const v=await r.json();if(v.webSocketDebuggerUrl){endpoint=v.webSocketDebuggerUrl;break;}}}catch{}
    await new Promise(resolve=>setTimeout(resolve,150));
  }
  if(!endpoint){try{proc.kill();}catch{}throw Error('DevTools endpoint did not come up on port '+p0);}
  const browser=await connect(endpoint),port=new URL(endpoint).port;
  const newPage=async(url,width=1440,height=1000)=>{const r=await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'});const target=await r.json();const page=await connect(target.webSocketDebuggerUrl);await page.send('Page.enable');await page.send('Runtime.enable');await page.send('Network.enable');await page.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<768});if(url!=='about:blank')await page.wait('Boolean(window.WinterLetter)');return page;};
  return {proc,userDir,browser,newPage,async close(){try{await browser.send('Browser.close');}catch{}browser.close();}};
}
module.exports={launch,connect};
