const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{launch}=require('./browser.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'standalone');fs.mkdirSync(out,{recursive:true});
const downloads=fs.mkdtempSync(path.join(out,'downloads-')),checks=[],external=[],errors=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function matching(ext){return fs.readdirSync(downloads).filter(name=>name.endsWith(ext));}
async function waitDownload(ext,before){const end=Date.now()+20000;while(Date.now()<end){const added=matching(ext).filter(name=>!before.includes(name));if(added.length)return path.join(downloads,added[0]);await sleep(100);}throw Error('No completed '+ext+' download');}
(async()=>{
 const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const file=({'/greetings/':'index.html','/greetings/index.html':'index.html','/greetings/tree.html':'tree.html'})[pathname];if(!file){res.writeHead(404);res.end();return;}res.setHeader('Content-Type','text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,'dist',file)));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port,b=await launch({allowFile:true});let p;
 try{
  await b.browser.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads,eventsEnabled:true});
  async function page(width,height,mobile=false){
   const tab=await b.newPage('about:blank',width,height);await tab.send('Network.disable');
   if(mobile)await tab.send('Network.setUserAgentOverride',{userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'});
   tab.ws.addEventListener('message',event=>{const msg=JSON.parse(event.data);if(msg.method!=='Fetch.requestPaused')return;const {requestId,request}=msg.params;const same=request.url.startsWith(origin+'/');if(!same)external.push(request.url);tab.send(same?'Fetch.continueRequest':'Fetch.failRequest',same?{requestId}:{requestId,errorReason:'BlockedByClient'}).catch(error=>errors.push(String(error)));});
   await tab.send('Fetch.enable',{patterns:[{urlPattern:'http://*'},{urlPattern:'https://*'}]});return tab;
  }
  let giftFile;
  for(const device of [{name:'desktop',width:1280,height:900},{name:'phone',width:390,height:844,mobile:true}]){
   p=await page(device.width,device.height,device.mobile);await p.navigate(origin+'/greetings/');await p.wait('WinterLetter.getStats().treeRender.bodyPoints===124100',20000);
   assert.equal(await p.eval('document.querySelectorAll("script[src],link[rel=stylesheet]").length'),0);checks.push({mode:device.name,check:'Nested static deployment loads without external scripts or styles'});
   await p.click('#edit-btn');await p.click('#tab-card');await p.wait('WinterLetter.getStats().cardRender.ready',20000);await p.fill('#recipient',device.mobile?'手机浏览器':'电脑浏览器');await p.fill('#message','写给你的独立网页来信');await p.wait('WinterLetter.getState().message==="写给你的独立网页来信"');await p.click('#editor-close');checks.push({mode:device.name,check:'Greeting editor works without a host account'});
   let before=matching('.html');await p.click('#save-menu-btn');await p.click('#gift-btn');giftFile=await waitDownload('.html',before);const gift=fs.readFileSync(giftFile,'utf8');
   assert(gift.includes('写给你的独立网页来信'));assert(gift.includes('data:font/ttf;base64,'));assert(gift.includes('data:image/webp;base64,'));assert(!/<script[^>]+src=/.test(gift));assert.equal(await p.eval('WinterLetter.getStats().save.channel'),'browser-download');checks.push({mode:device.name,check:'Gift HTML actually downloaded with embedded assets',bytes:fs.statSync(giftFile).size});
   if(device.mobile){before=matching('.png');await p.click('#save-menu-btn');await p.click('#png-btn');const image=await waitDownload('.png',before),bytes=fs.readFileSync(image);assert(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));assert(bytes.readUInt32BE(16)>=2000);checks.push({mode:'phone',check:'Full-resolution PNG actually downloaded',width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});}
   errors.push(...p.events.filter(e=>e.method==='Runtime.exceptionThrown'));p.close();p=null;
  }
  p=await page(390,844,true);await p.navigate(pathToFileURL(giftFile).href);await p.wait('WinterLetter.getStats().giftFlow.envelope?.ready',20000);await p.click('#seal-open');await p.wait('WinterLetter.getStats().giftFlow.stage==="reading"',15000);checks.push({mode:'offline',check:'Downloaded gift opens and reaches the letter without a server'});errors.push(...p.events.filter(e=>e.method==='Runtime.exceptionThrown'));p.close();p=null;
  p=await page(390,844,true);await p.navigate(origin+'/greetings/tree.html');await p.wait('WinterLetter.getStats().treeRender.bodyPoints===124100',20000);const before=matching('.html');await p.click('#save-menu-btn');await p.click('#draft-btn');await waitDownload('.html',before);checks.push({mode:'phone',check:'Standalone tree loads in a subdirectory and exports HTML'});errors.push(...p.events.filter(e=>e.method==='Runtime.exceptionThrown'));
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);checks.push({check:'No external network dependency or runtime exception'});
  fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({checks,externalRequests:external,errors,realMobileDeviceTested:false},null,2));console.log(JSON.stringify({checks:checks.length,externalRequests:external.length,errors:errors.length,realMobileDeviceTested:false}));
 }catch(error){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({error:String(error),files:fs.readdirSync(downloads),browserDownloads:b.browser.events.filter(e=>e.method.startsWith('Browser.download')),pageErrors:p?.events.filter(e=>e.method==='Runtime.exceptionThrown'),pageState:p?await p.eval('({stats:WinterLetter.getStats(),toast:document.getElementById("toast-text")?.textContent})').catch(e=>String(e)):null,external},null,2));throw error;}
 finally{p?.close();await b.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
