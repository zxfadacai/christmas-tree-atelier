const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {launch}=require('./browser.cjs');
const out=path.join(__dirname,'mobile-card');fs.mkdirSync(out,{recursive:true});
const source=path.resolve(__dirname,'../build/冬日来信.html');
const checks=[];
const settle=page=>page.eval('new Promise(resolve=>setTimeout(resolve,650))');
(async()=>{
 const b=await launch({allowFile:true});let p;
 try{
  p=await b.newPage('about:blank',424,720);await p.send('Network.disable');
  await p.send('Emulation.setDeviceMetricsOverride',{width:424,height:720,deviceScaleFactor:3,mobile:true});
  await p.navigate(pathToFileURL(source).href);
  const metrics=()=>p.eval(`(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}};return {card:WinterLetter.getStats().cardRender,editor:rect(document.getElementById('editor')),panels:rect(document.querySelector('.editor-panels')),header:rect(document.querySelector('.masthead')),stage:rect(document.getElementById('card-stage')),toggle:rect(document.getElementById('open-btn')),toggleDisplay:getComputedStyle(document.getElementById('open-btn')).display,recipient:rect(document.getElementById('recipient')),inputSize:parseFloat(getComputedStyle(document.getElementById('recipient')).fontSize),tabTargets:[...document.querySelectorAll('[role=tab],#editor-close')].map(rect)}})()`);
  await p.click('#edit-btn');await p.click('#tab-card');await p.click('[data-cover="winter-moonlight"]');
  await p.wait('WinterLetter.getStats().cardRender.ready&&WinterLetter.getStats().cardRender.key==="winter-moonlight"',25000);await settle(p);
  for(const [width,height]of [[424,720],[390,844],[360,640],[320,568]]){
   await p.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:3,mobile:true});await settle(p);
   await p.eval('document.querySelector(".editor-panels").scrollTop=0');
   let m=await metrics(),r=m.card.presentation;
   assert(m.card.mobileFraming);assert(r.y>=m.header.bottom-1&&r.y+r.height<=m.editor.y-8,JSON.stringify(m));assert.equal(m.toggleDisplay,'none');assert.equal(m.inputSize,16);assert(m.tabTargets.every(t=>t.height>=44&&t.width>=44));
   if(width===424){assert(m.recipient.bottom<=m.panels.bottom+1,JSON.stringify(m));await p.shot(path.join(out,'after-editing.png'));}
   checks.push({size:[width,height],mode:'editing',card:r,editor:m.editor,header:m.header,inputSize:m.inputSize});
   await p.click('#editor-close');await settle(p);m=await metrics();r=m.card.presentation;
   assert(r.y>=m.header.bottom&&r.y+r.height<m.toggle.y-8,JSON.stringify(m));assert(r.x>=0&&r.x+r.width<=width);assert.equal(m.card.pixelRatio,3);assert(m.card.renderSize.width<=4096&&m.card.renderSize.height<=4096);
   if(width===424)await p.shot(path.join(out,'after-viewing.png'));
   checks.push({size:[width,height],mode:'viewing',card:r,toggle:m.toggle,pixelRatio:m.card.pixelRatio,renderSize:m.card.renderSize});
   await p.click('#open-btn');await p.wait('WinterLetter.getStats().open');await settle(p);m=await metrics();r=m.card.presentation;
   assert(r.x>=-1&&r.x+r.width<=width+1&&r.y>=m.header.bottom-1,JSON.stringify(m));
   if(width===424)await p.shot(path.join(out,'after-open.png'));
   checks.push({size:[width,height],mode:'open',card:r});
   await p.click('#open-btn');await p.wait('!WinterLetter.getStats().open');await p.click('#edit-btn');await settle(p);
  }
  await p.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});await settle(p);
  await p.fill('#message','想和你一起，\n把冬天过得慢一点。');await p.wait('WinterLetter.getState().message.includes("慢一点")&&WinterLetter.getStats().open');await settle(p);const reading=await metrics();assert(reading.card.presentation.y>=reading.header.bottom-1);checks.push({mode:'edit message opens the readable page without header overlap'});
  await p.send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});await p.click('#editor-close');await settle(p);const desktop=await metrics();assert.equal(desktop.card.mobileFraming,false);assert.equal(desktop.card.pixelRatio,2);checks.push({mode:'desktop retains original frame and sample limits',pixelRatio:desktop.card.pixelRatio});
  p.close();p=await b.newPage('about:blank',390,844);await p.send('Network.disable');
  await p.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
  await p.send('Network.setUserAgentOverride',{userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`const viewport=new EventTarget();Object.assign(viewport,{width:390,height:760,offsetTop:40,offsetLeft:0,scale:1});Object.defineProperty(window,'visualViewport',{configurable:true,value:viewport});`});
  await p.navigate(pathToFileURL(source).href);await p.click('#edit-btn');await p.click('#tab-card');await p.wait('WinterLetter.getStats().cardRender.ready',25000);await settle(p);
  const native=await metrics();assert(native.header.y>=40);assert(native.card.presentation.y>=native.header.bottom-1);assert(native.card.presentation.y+native.card.presentation.height<native.editor.y);checks.push({mode:'browser visual viewport reserves header and card space',visualViewportMocked:true,card:native.card.presentation,header:native.header});
  await p.click('#editor-close');await settle(p);
  await p.click('#preview-btn');await p.wait('WinterLetter.getStats().giftFlow.envelope?.ready',25000);await p.click('#seal-open');await p.wait('WinterLetter.getStats().giftFlow.stage==="reading"',15000);
  assert.equal(await p.eval('WinterLetter.getStats().cardRender.mobileFraming'),false);await p.click('#open-btn');await p.wait('WinterLetter.getStats().giftFlow.stage==="tree"',15000);checks.push({mode:'full animated envelope to card to particle bridge to tree retains original gift framing'});
  const errors=p.events.filter(e=>e.method==='Runtime.exceptionThrown');assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({checks,errors,realMobileDeviceTested:false},null,2));console.log(JSON.stringify({checks:checks.length,errors:0,realMobileDeviceTested:false}));
 }finally{p?.close();await b.close();}
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
