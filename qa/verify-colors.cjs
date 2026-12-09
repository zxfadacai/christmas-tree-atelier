const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{launch}=require('./browser.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'colors');fs.mkdirSync(out,{recursive:true});
const checks=[],errors=[],sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const routes={'/full':path.join(root,'dist/index.html'),'/tree':path.join(root,'dist/tree.html')};
if(process.argv.includes('--legacy')){const delivery=path.resolve(root,'../../成品/冬日来信');routes['/legacy']=path.join(delivery,'冬日来信.html');routes['/legacy-tree']=path.join(delivery,'圣诞树-独立版.html');}
(async()=>{
 const server=http.createServer((req,res)=>{if(!routes[req.url]){res.writeHead(404);res.end();return;}res.setHeader('Content-Type','text/html;charset=utf-8');res.end(fs.readFileSync(routes[req.url]));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port,browser=await launch({allowFile:true});let page,downloaded;
 const downloads=fs.mkdtempSync(path.join(out,'downloads-'));
 try{
  await browser.browser.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads,eventsEnabled:true});
  async function tap(selector){
   const rect=await page.eval(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};})()`);
   await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x,y:rect.y}]});await page.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function openColor(id){await tap('[data-color-for="'+id+'"]');await page.wait('document.getElementById("color-dialog").open');}
  const cases=[{route:'/full',width:390,height:844},{route:'/tree',width:320,height:640},...(routes['/legacy']?[{route:'/legacy',width:390,height:844},{route:'/legacy-tree',width:320,height:640}]:[]),{route:'/full',width:320,height:540,fallback:true},{route:'/tree',width:844,height:390}];
  for(const test of cases){
   page=await browser.newPage('about:blank',test.width,test.height);await page.send('Network.disable');await page.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
   await page.send('Network.setUserAgentOverride',{userAgent:test.width===320?'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1':'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'});
   await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__nativeColorCalls=0;HTMLInputElement.prototype.showPicker=function(){__nativeColorCalls++;throw Error('Native picker unavailable');};${test.fallback?'HTMLDialogElement.prototype.showModal=undefined;':''}`});
   await page.navigate(origin+test.route);await page.click('#edit-btn');if(await page.eval('Boolean(document.getElementById("tab-tree"))'))await page.click('#tab-tree');
   await page.eval('document.querySelectorAll("#editor details").forEach(el=>el.open=true)');
   const ids=await page.eval('Array.from(document.querySelectorAll("input[type=color][data-field]"),el=>el.id)');assert(ids.includes('sceneBackground'));assert.equal(await page.eval('document.querySelectorAll(".color-trigger").length'),ids.length);
   const box=await page.eval('(()=>{const r=document.querySelector("[data-color-for=sceneBackground]").getBoundingClientRect();return {width:r.width,height:r.height};})()');assert(box.width>=44&&box.height>=44);
   for(let i=0;i<ids.length;i++){
    const id=ids[i],color=['#162638','#aabbcc','#ff0000','#faf9f7','#345678','#000000','#d6edff','#e5b8cf'][i%8];await openColor(id);
    if(i===0){const size=await page.eval('(()=>{const r=document.getElementById("color-dialog").getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,presets:Array.from(document.querySelectorAll("[data-color-preset]"),el=>el.getBoundingClientRect().width)};})()');assert(size.left>=15&&size.right<=test.width-15&&size.top>=15&&size.bottom<=test.height-15);assert(size.presets.every(width=>width>=44));}
    await page.fill('[data-color-hex]',color);assert.equal(await page.eval('WinterLetter.getState()['+JSON.stringify(id)+']'),color);
    await tap('.color-apply');await page.wait('!document.getElementById("color-dialog").open');
    checks.push({route:test.route,width:test.width,fallback:!!test.fallback,color:id,value:color,touch:true});
   }
   const original=await page.eval('WinterLetter.getState().sceneBackground');await openColor('sceneBackground');
   await tap('[data-color-hex]');await page.fill('[data-color-hex]','#abcdef');await page.fill('[data-color-hex]','#zzzzzz');await page.eval('document.querySelector("[data-color-hex]").blur()');
   assert(await page.eval('document.querySelector(".color-apply").disabled&&!document.getElementById("color-error").hidden'));
   await tap('[data-color-cancel]');assert.equal(await page.eval('WinterLetter.getState().sceneBackground'),original);
   await openColor('sceneBackground');await tap('[data-color-preset="#d6edff"]');assert.equal(await page.eval('WinterLetter.getState().sceneBackground'),'#d6edff');
   await tap('[data-color-hue]');const beforeDrag=await page.eval('WinterLetter.getState().sceneBackground');assert.notEqual(beforeDrag,'#d6edff');
   await page.eval('document.querySelector(".color-plane").scrollIntoView({block:"center"})');
   const rect=await page.eval('(()=>{const r=document.querySelector(".color-plane").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()');
   await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.w*.25,y:rect.y+rect.h*.25}]});
   await page.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rect.x+rect.w*.75,y:rect.y+rect.h*.6}]});
   await page.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.notEqual(await page.eval('WinterLetter.getState().sceneBackground'),beforeDrag);
   await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});assert.equal(await page.eval('WinterLetter.getState().sceneBackground'),original);assert(await page.eval('WinterLetter.getStats().editorOpen'));
   checks.push({route:test.route,width:test.width,check:'Touch drag, presets, invalid HEX, cancel and Escape work without changing editor state'});
   assert.equal(await page.eval('__nativeColorCalls'),0);
   if(test.route==='/full'&&test.width===390){
    await openColor('sceneBackground');await page.fill('[data-color-hex]','#182637');await page.shot(path.join(out,'picker-390.png'));await tap('.color-apply');
    await page.click('[data-scene-preset="motes"]');const expected=await page.eval('WinterLetter.getState().bodyColor'),swatch=await page.eval('document.querySelector("[data-color-for=bodyColor]").getAttribute("aria-label")');assert(swatch.includes(expected));
    await openColor('sceneBackground');await page.fill('[data-color-hex]','#182637');await tap('.color-apply');await page.click('#editor-close');await page.click('#save-menu-btn');await page.click('#draft-btn');
    const end=Date.now()+20000;while(Date.now()<end){const name=fs.readdirSync(downloads).find(name=>name.endsWith('.html'));if(name){downloaded=path.join(downloads,name);break;}await sleep(100);}assert(downloaded,'Edited HTML did not download');
    const html=fs.readFileSync(downloaded,'utf8');assert(html.includes('#182637'));checks.push({check:'Preset swatches update; edited HTML actually downloads with chosen colors'});
   }
   errors.push(...page.events.filter(event=>event.method==='Runtime.exceptionThrown'));page.close();page=null;
  }
  page=await browser.newPage('about:blank',390,844);await page.send('Network.disable');await page.navigate(pathToFileURL(downloaded).href);assert.equal(await page.eval('WinterLetter.getState().sceneBackground'),'#182637');assert.equal(await page.eval('document.querySelectorAll("#color-dialog").length'),1);
  await page.click('#edit-btn');await page.click('#tab-tree');await page.eval('document.querySelectorAll("#editor details").forEach(el=>el.open=true)');await openColor('sceneBackground');await page.fill('[data-color-hex]','#334455');await tap('.color-apply');assert.equal(await page.eval('WinterLetter.getState().sceneBackground'),'#334455');checks.push({check:'Downloaded HTML reopens offline and colors remain editable'});
  errors.push(...page.events.filter(event=>event.method==='Runtime.exceptionThrown'));assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({checks,errors,realMobileDeviceTested:false,engine:'Chrome with mobile metrics, UA and touch events',nativeColorPickerDisabled:true},null,2));console.log(JSON.stringify({checks:checks.length,errors:errors.length,realMobileDeviceTested:false}));
 }catch(error){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({error:String(error),checks,state:page?await page.eval('({dialogOpen:document.getElementById("color-dialog")?.open,hex:document.querySelector("[data-color-hex]")?.value,invalid:document.querySelector("[data-color-hex]")?.getAttribute("aria-invalid"),errorHidden:document.getElementById("color-error")?.hidden,stats:WinterLetter.getStats()})').catch(String):null},null,2));throw error;}
 finally{page?.close();await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
