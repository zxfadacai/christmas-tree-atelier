(()=>{
 'use strict';
 const C=WinterCore,$=id=>document.getElementById(id),sourceHTML='<!doctype html>\n'+document.documentElement.outerHTML;
 const fileSave=new WinterTreeNative.FileSave();
 const colorPicker=new WinterTreeNative.ColorPicker();
 const viewport=new WinterTreeNative.ViewportLayout();
 let seed={};try{seed=JSON.parse($('scene-data').textContent);}catch{}
 let state=C.normalize(seed.state),tree,editorOpen=false,timer,toastTimer;
 const key='winter-particles:'+String(seed.draftId||'tree-spruce-v6');
 try{const stored=localStorage.getItem(key);if(stored)state=C.normalize(JSON.parse(stored));else if(seed.draftId==='tree-spruce-v6'){const previous=localStorage.getItem('winter-particles:snow-v5');if(previous)state={...C.normalize(JSON.parse(previous)),...C.referenceTreeDefaults};}}catch{}
 function notice(message){clearTimeout(toastTimer);$('toast-text').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3200);}
 function persist(){clearTimeout(timer);$('save-status').textContent='正在保存';timer=setTimeout(()=>{try{localStorage.setItem(key,JSON.stringify(state));$('save-status').textContent='已保存在本机';}catch{$('save-status').textContent='请下载 HTML 保存';}},350);}
 function format(name){const value=state[name];if(['treeScale','particleSize','particleSpeed','galaxySpeed','sceneZoom'].includes(name))return(value/100).toFixed(2)+'×';if(name==='sceneTilt')return Math.round(value*180/Math.PI/100)+'°';if(name==='particleWind')return value===0?'无风':(value<0?'向左 ':'向右 ')+Math.abs(value)+'%';return value+'%';}
 function fields(){for(const e of document.querySelectorAll('[data-field]')){if(e.type==='checkbox')e.checked=state[e.dataset.field];else e.value=state[e.dataset.field];}colorPicker.sync();for(const e of document.querySelectorAll('output[id$="-value"]'))e.value=format(e.id.slice(0,-6));for(const b of document.querySelectorAll('[data-scene-preset]'))b.setAttribute('aria-pressed',String(C.currentScenePreset(state)===b.dataset.scenePreset));}
 function changed(){state=C.normalize(state);tree.update();fields();persist();}
 function setEditor(value){editorOpen=value;$('editor').hidden=!value;document.body.classList.toggle('editing',value);$('edit-btn').setAttribute('aria-expanded',String(value));requestAnimationFrame(()=>tree.resize());}
 const clearScreen=new WinterTreeNative.ClearScreen(()=>{setEditor(false);if($('save-menu').matches(':popover-open'))$('save-menu').hidePopover();});
 function pause(value){tree.paused=value;$('pause-btn').textContent=value?'继续':'暂停';$('pause-btn').setAttribute('aria-pressed',String(value));}
 try{tree=new WinterTreeNative.Tree($('tree-canvas'),()=>state,()=>{},()=>{});tree.start(true);pause(tree.paused);}
 catch(error){$('problem').hidden=false;$('problem').textContent='请用开启硬件加速的 Chrome 或 Edge 打开此文件。';console.error(error);return;}
 for(const e of document.querySelectorAll('[data-field]'))e.oninput=()=>{state[e.dataset.field]=e.type==='checkbox'?e.checked:e.type==='range'?Number(e.value):e.value;changed();};
 for(const b of document.querySelectorAll('[data-scene-preset]'))b.onclick=()=>{state=C.applyScenePreset(state,b.dataset.scenePreset);changed();};
 $('edit-btn').onclick=()=>setEditor(!editorOpen);$('editor-close').onclick=()=>{setEditor(false);$('edit-btn').focus();};$('pause-btn').onclick=()=>pause(!tree.paused);
 $('reset-scene-btn').onclick=()=>{Object.assign(state,C.sceneDefaults);state.snow=C.defaults.snow;changed();notice('已恢复场景默认设置');};
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&editorOpen){setEditor(false);$('edit-btn').focus();}if(e.code==='Space'&&!['INPUT','TEXTAREA','BUTTON'].includes(e.target.tagName)){e.preventDefault();pause(!tree.paused);}});
 function download(blob,name){return fileSave.download(blob,name);}
 function exportHTML(){const doc=new DOMParser().parseFromString(sourceHTML,'text/html');doc.querySelectorAll('script:not([data-winter-source]),base').forEach(node=>node.remove());doc.getElementById('scene-data').textContent=C.safeJSON({version:1,draftId:'scene-'+Date.now().toString(36),state:C.normalize(state)});return '<!doctype html>\n'+doc.documentElement.outerHTML;}
 $('draft-btn').onclick=()=>{$('save-menu').hidePopover();download(new Blob([exportHTML()],{type:'text/html;charset=utf-8'}),'圣诞树-落雪版.html');notice('已请求下载可编辑文件');};
 $('export-style-btn').onclick=()=>{download(new Blob([JSON.stringify({format:'winter-letter-tree',version:1,tree:C.treeStyle(state)},null,2)],{type:'application/json;charset=utf-8'}),'树与落雪样式.json');$('save-menu').hidePopover();};
 $('import-style').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>100000)throw Error('文件过大');const value=C.parseStyle(await f.text());if(!value)throw Error('不是可识别的样式文件');Object.assign(state,value);changed();$('save-menu').hidePopover();notice('样式已载入');}catch(error){notice(error.message);}finally{e.target.value='';}};
 $('png-btn').onclick=async()=>{const button=$('png-btn');button.disabled=true;try{await document.fonts.ready;const ratio=$('tree-canvas').clientHeight/$('tree-canvas').clientWidth,c=document.createElement('canvas');c.width=Math.round(Math.min(4000,4096/ratio));c.height=Math.round(c.width*ratio);const ctx=c.getContext('2d');tree.draw(ctx,c.width,c.height);const rect=$('greeting').getBoundingClientRect(),canvasRect=$('tree-canvas').getBoundingClientRect(),style=getComputedStyle($('greeting')),sx=c.width/canvasRect.width,sy=c.height/canvasRect.height;ctx.font=`${parseFloat(style.fontSize)*sx}px ChristmasScript,cursive`;ctx.fillStyle='#f7e4f0';ctx.shadowColor='#e7b4d477';ctx.shadowBlur=5*sx;ctx.fillText($('greeting').textContent,(rect.left-canvasRect.left)*sx,(rect.top-canvasRect.top+rect.height*.81)*sy);const result=await fileSave.image(c,'圣诞树-落雪.png');$('save-menu').hidePopover();notice(result.message);}catch(error){notice(fileSave.errorMessage(error));}finally{button.disabled=false;}};
 window.addEventListener('beforeunload',()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}});
 fields();
 Object.defineProperty(window,'WinterLetter',{value:{getState:()=>structuredClone(state),getStats:()=>({scene:'tree',editorOpen,paused:tree.paused,elapsed:tree.elapsed,save:fileSave.getStats(),viewport:viewport.getStats(),treeRender:tree.getStats()}),exportHTML,seek:(t,clock)=>tree.seek(t,clock),pause:()=>pause(true)},writable:false});
})();
