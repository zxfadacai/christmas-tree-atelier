(() => {
  'use strict';
  const C=WinterCore,$=id=>document.getElementById(id),sourceHTML='<!doctype html>\n'+document.documentElement.outerHTML;
  let seed={},artData={layouts:{},files:{}},paintData={cards:{}},paintImages={};
  try{seed=JSON.parse($('card-data').textContent);}catch{}
  try{artData=JSON.parse($('art-data').textContent);}catch{}
  try{paintData=JSON.parse($('paint-data').textContent);}catch{}
  let sfxData={};try{sfxData=JSON.parse($('sfx-data').textContent);}catch{}
  const CARD_ORDER=[...Object.keys(artData.layouts),...Object.keys(paintData.cards)];
  const lowPower=(navigator.hardwareConcurrency||8)<=4||((navigator.deviceMemory||8)<=4);const autoSwitchDelay=lowPower?20000:16000;
  const gift=seed.mode==='gift',storageKey='winter-letter:'+String(seed.draftId||'winter-letter-v6').slice(0,100);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width: 767px)');
  const glOK=(()=>{try{const c=document.createElement('canvas');return Boolean(c.getContext('webgl2')||c.getContext('webgl'));}catch{return false;}})();
  let state=C.normalize(seed.state),scene='tree',cardOpen=false,viewing=gift,editorOpen=false,saveTimer,toastTimer,undoAction;
  let photoImages=[],photoVersion=0,photoIndex=0,storageProblem=false,artKey='',artPointer={x:0,y:0,tx:0,ty:0},quietCardSfx=false,pendingCardCover=null;let cardAuto=(()=>{try{return localStorage.getItem("winter-letter.autoCards.v2")==="1";}catch{return false;}})(),cardIdleTimer=null,cardOpenTimer=null,deckToken=0,cardTouchAt=0;
  const hinge={x:0,v:0},coverCanvas=$('cover-canvas'),coverCtx=coverCanvas.getContext('2d');
  let coverW=400,coverH=560,lastFrame=0,hoverAt=0;
  if(!gift)try{const saved=localStorage.getItem(storageKey);if(saved)state=C.normalize(JSON.parse(saved));else if(seed.draftId==='winter-letter-v6'){const previous=localStorage.getItem('winter-letter:winter-letter-v4')||localStorage.getItem('winter-letter:winter-letter-v2');if(previous)state={...C.normalize(JSON.parse(previous)),...C.referenceTreeDefaults};}}catch{storageProblem=true;}
  // Old drafts inherited music:false before an explicit mute preference existed.
  // Migrate that default once while preserving subsequent choices and exports.
  const musicChoiceKey=storageKey+':music-choice';
  if(!gift){state.music=typeof seed.musicPreference==='boolean'?seed.musicPreference:C.defaults.music;try{const choice=localStorage.getItem(musicChoiceKey);if(choice==='on'||choice==='off')state.music=choice==='on';}catch{}}
  const fileSave=new WinterGL.FileSave();
  const colorPicker=new WinterGL.ColorPicker();
  const viewport=new WinterGL.ViewportLayout();
  let tree,cardHost,giftFlow;try{tree=new WinterGL.Tree($('tree-canvas'),()=>state,progress,showPhoto);}catch(error){const old=$('tree-canvas'),fresh=old.cloneNode();old.replaceWith(fresh);tree=new WinterTree(fresh,()=>state,progress,showPhoto);}
  cardHost=new WinterGL.CardHost($('card-gl'),()=>state,artData,instant=>toggleCard(instant),()=>notice('卡片材质暂未载入，已保留可阅读的卡片。'),paintData);
  cardHost.onOpenState=open=>syncCardChrome(open);
  const bridgeGuide=()=>tree.getIntroGuide?.()||{point:{x:innerWidth*.5,y:innerHeight*.72},tangent:{x:1,y:-.3}};
  giftFlow=new WinterGL.GiftFlow({state:()=>state,art:()=>artData,paint:()=>paintData,isOpen:()=>cardOpen,setScene,setOpen:setCardOpen,startTree,cardReady:()=>cardHost.ready||Boolean(cardHost.error),pauseCard:value=>cardHost.engine?.setActive(!value&&cardHost.active),bridge:{
    prepareTree:()=>{$('tree-scene').hidden=false;tree.prepareIntro?.();tree.resize();tree.active=true;},
    resizeTree:()=>{tree.resize();if(!tree.started)tree.render?.();},guide:bridgeGuide,tip:()=>tree.getIntroTip?.()||bridgeGuide().point,
    color:()=>state.ribbonColor,cover:()=>coverAsset(state.cover),cardRect:()=>cardHost.engine?.getPresentation(),
    cardPose:value=>{if(cardHost.engine?.setDeparture)cardHost.engine.setDeparture(value);else{const wrap=document.querySelector('.book-wrap');wrap.style.transform=value?`translate(${value.x-innerWidth/2}px,${value.y-innerHeight/2}px) scale(${value.scale}) rotate(${value.roll}rad)`:'';wrap.style.opacity=value?String(1-value.dissolve):'';}}
  },reduced:()=>reduced.matches,glOK,onGesture:()=>{if(state.music)startMusic();},onError:error=>{notice('暂时无法显示拆封材质，可继续阅读贺卡。');console.warn(error);}});
  $('pause-btn').textContent=tree.paused?'继续':'暂停';$('pause-btn').setAttribute('aria-pressed',String(tree.paused));
  function progress(t){const alpha=tree.ease((t-8.7)/1.7);$('tree-letter').style.opacity=alpha;$('tree-letter').setAttribute('aria-hidden',String(alpha===0));$('begin-btn').hidden=tree.started||viewing;}
  function notice(text,undo){clearTimeout(toastTimer);$('toast-text').textContent=text;$('toast').hidden=false;$('toast-undo').hidden=!undo;undoAction=undo;toastTimer=setTimeout(()=>{$('toast').hidden=true;undoAction=null;},undo?8000:3800);}
  $('toast-undo').onclick=()=>{const f=undoAction;$('toast').hidden=true;undoAction=null;if(f)f();};
  function saveSoon(){if(gift)return;clearTimeout(saveTimer);$('save-status').textContent='正在保存';saveTimer=setTimeout(()=>{try{localStorage.setItem(storageKey,JSON.stringify(state));storageProblem=false;$('save-status').textContent='已保存在本机';}catch{storageProblem=true;$('save-status').textContent='请下载可编辑副本';}},450);}
  function fillFields(){for(const el of document.querySelectorAll('[data-field]')){const key=el.dataset.field;if(el.type==='checkbox')el.checked=state[key];else el.value=state[key];}colorPicker.sync();syncText();syncAutoControl();}
  function syncText(){
    $('cover-title').textContent=state.title;$('cover-recipient').textContent=state.recipient;
    document.body.dataset.letterFont=state.letterFont||'hand';
    $('letter-to').textContent=state.recipient?state.recipient+'：':'';$('letter-to').hidden=!state.recipient;$('letter-title').textContent=state.title;$('letter-message').textContent=state.message;$('letter-sender').textContent=state.sender;$('letter-date').textContent=state.date.replaceAll('-','.');$('letter-date').dateTime=state.date;
    $('tree-to').textContent=state.recipient||'';$('tree-to').hidden=!state.recipient;$('tree-message').textContent=state.message;$('tree-sign').textContent=state.sender;$('tree-sign').hidden=!state.sender;
    $('message-count').textContent=Array.from(state.message).length+' / 400';$('photo-count').textContent=state.photos.length;$('inside-year').textContent=state.date.slice(0,4);
    $('photos-btn').hidden=!state.photos.length;
    for(const el of document.querySelectorAll('output[id$="-value"]')){const key=el.id.slice(0,-6);el.value=key==='ornaments'?tree.points.length.toLocaleString():key==='ribbonLoops'?Number(state[key]).toFixed(2):['pointSize','ribbonWidth','topperSize'].includes(key)?(state[key]/C.defaults[key]).toFixed(2)+'×':['treeScale','speed','particleSize','particleSpeed','galaxySpeed','sceneZoom'].includes(key)?(state[key]/100).toFixed(2)+'×':key==='particleWind'?(state[key]===0?'无风':(state[key]<0?'向左 ':'向右 ')+Math.abs(state[key])+'%'):key==='sceneTilt'?Math.round(state[key]*180/Math.PI/100)+'°':state[key]+'%';}
    for(const b of document.querySelectorAll('[data-scene-preset]'))b.setAttribute('aria-pressed',String(C.currentScenePreset(state)===b.dataset.scenePreset));
    for(const key of ['cover','theme','shape','topper'])for(const b of document.querySelectorAll('[data-'+key+']'))b.setAttribute('aria-pressed',String(b.dataset[key]===state[key]));
    renderArt();drawCover();cardHost?.update();requestAnimationFrame(fitLetter);
  }
  function changed(photos=false){state=C.normalize(state);tree.update();syncText();saveSoon();if(photos){renderPhotos();loadPhotos();}}
  for(const b of document.querySelectorAll('[data-scene-preset]'))b.onclick=()=>{state=C.applyScenePreset(state,b.dataset.scenePreset);changed();fillFields();setScene('tree');tree.seek(12);};
  function setScene(value){
    scene=value;document.body.dataset.scene=value;$('tree-scene').hidden=value!=='tree';$('card-scene').hidden=value!=='card';tree.active=value==='tree';cardHost?.setActive(value==='card');$('replay-btn').hidden=value!=='tree';$('pause-btn').hidden=value!=='tree';
    if(value==='card')restartCardAuto();else{stopCardAuto();pendingCardCover=null;deckToken++;const deck=$('card-deck');if(deck){deck.hidden=true;deck.classList.remove('leaving');}$('card-stage').classList.remove('switching');}
    for(const b of document.querySelectorAll('button[data-scene]'))b.setAttribute('aria-pressed',String(b.dataset.scene===value));requestAnimationFrame(()=>{if(value==='tree')tree.resize();else resizeCard();});
  }
  function setEditor(value){editorOpen=value&&!viewing;$('editor').hidden=!editorOpen;document.body.classList.toggle('editing',editorOpen);$('edit-btn').setAttribute('aria-expanded',String(editorOpen));$('make-card-btn').setAttribute('aria-expanded',String(editorOpen));if(editorOpen&&scene==='tree')tree.seek(12);requestAnimationFrame(()=>{tree.resize();resizeCard();});if(editorOpen)stopCardAuto();else restartCardAuto();}
  const clearScreen=new WinterGL.ClearScreen(()=>{setEditor(false);if($('save-menu').matches(':popover-open'))$('save-menu').hidePopover();});
  function setViewing(value){viewing=value;document.body.classList.toggle('preview-mode',viewing&&!gift);$('exit-preview').hidden=gift||!viewing;$('preview-btn').hidden=viewing;if($('demo-btn'))$('demo-btn').hidden=gift||viewing;setEditor(false);if(viewing){tree.started=false;tree.elapsed=0;tree.dirty=true;progress(0);giftFlow.start();}else{giftFlow.cancel();setScene('tree');tree.start(true);}if(viewing)stopCardAuto();else restartCardAuto();}
  function startTree(lineStart=false){tree.paused=reduced.matches;$('pause-btn').textContent=tree.paused?'继续':'暂停';$('pause-btn').setAttribute('aria-pressed',String(tree.paused));tree.start(reduced.matches);if(lineStart===true&&!reduced.matches){tree.seek(.5,0);tree.render?.();}if(state.music)startMusic();}
  $('begin-btn').onclick=startTree;$('replay-btn').onclick=startTree;
  $('pause-btn').onclick=()=>{tree.paused=!tree.paused;$('pause-btn').textContent=tree.paused?'继续':'暂停';$('pause-btn').setAttribute('aria-pressed',String(tree.paused));tree.dirty=true;};
  $('edit-btn').onclick=()=>setEditor(!editorOpen);function closeEditor(){setEditor(false);$(scene==='card'?'make-card-btn':'edit-btn').focus();}
  $('editor-close').onclick=closeEditor;
  $('preview-btn').onclick=()=>setViewing(true);$('exit-preview').onclick=()=>setViewing(false);
  let demoRunning=false;const demoWait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function playDemo(){
    if(demoRunning||gift)return;demoRunning=true;const btn=$('demo-btn');if(btn)btn.disabled=true;
    try{
      setViewing(true);
      const t0=performance.now();let envReady=false;
      while(performance.now()-t0<6000){const env=giftFlow?.envelope;if(env&&env.getStats?.().ready){envReady=true;break;}await demoWait(60);}
      if(envReady){await demoWait(260);giftFlow?.envelope?.breakSeal(false);}
      else giftFlow?.openCard?.(giftFlow.token);
      const t1=performance.now();
      while(performance.now()-t1<20000&&giftFlow?.stage!=='reading')await demoWait(80);
      if(giftFlow?.stage!=='reading')return;
      await demoWait(1500);
      await giftFlow.continue();
    }catch(err){console.warn(err);notice('演示没能走完，可手动翻开贺卡。');}finally{demoRunning=false;if(btn)btn.disabled=false;}
  }
  if($('demo-btn'))$('demo-btn').onclick=playDemo;
  for(const b of document.querySelectorAll('button[data-scene]'))b.onclick=()=>setScene(b.dataset.scene);
  function selectTab(name,focus=false){for(const b of document.querySelectorAll('[data-tab]')){const yes=b.dataset.tab===name;b.setAttribute('aria-selected',String(yes));b.tabIndex=yes?0:-1;$('panel-'+b.dataset.tab).hidden=!yes;if(yes&&focus)b.focus();}if(name==='tree'){setScene('tree');tree.seek(12);}if(name==='card')setScene('card');}
  for(const b of document.querySelectorAll('[data-tab]')){b.onclick=()=>selectTab(b.dataset.tab);b.onkeydown=e=>{const names=['card','tree','photos'],i=names.indexOf(b.dataset.tab);if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();selectTab(e.key==='Home'?'card':e.key==='End'?'photos':names[(i+(e.key==='ArrowRight'?1:2))%3],true);}};}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&editorOpen&&!document.querySelector('dialog[open]')){closeEditor();}});
  for(const el of document.querySelectorAll('[data-field]'))el.addEventListener('input',()=>{const key=el.dataset.field;state[key]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;changed();if(C.styleKeys.includes(key)){setScene('tree');tree.seek(12);}if(['message','sender','date'].includes(key)){setScene('card');setCardOpen(true,true);}if(key==='music'){rememberMusic();if(state.music)startMusic(true);else stopMusic();syncSound();}});
  const themes={rose:{bodyColor:'#f5e8f3',light:'#e8b6d3',ribbonColor:'#eeb9d5',topperColor:'#f4bedc'},moon:{bodyColor:'#e4eff8',light:'#b1d4ef',ribbonColor:'#a4c9e7',topperColor:'#dce9fa'},forest:{bodyColor:'#f1e9db',light:'#e4c693',ribbonColor:'#e1c18e',topperColor:'#f0d9ab'},berry:{bodyColor:'#efebf4',light:'#d3cede',ribbonColor:'#d8d0e5',topperColor:'#f1e5f4'}};
  for(const key of ['cover','theme','shape','topper'])for(const b of document.querySelectorAll('[data-'+key+']'))b.onclick=()=>{
    if(key==='cover'){selectCard(b.dataset.cover);return;}
    state[key]=b.dataset[key];if(key==='theme')Object.assign(state,themes[state.theme]);changed();fillFields();setScene('tree');tree.seek(12);
  };
  $('reset-tree-btn').onclick=()=>{const old=C.treeStyle(state);Object.assign(state,C.treeStyle(C.defaults));fillFields();changed();tree.seek(12);notice('已恢复默认样式',()=>{Object.assign(state,old);fillFields();changed();});};
  function syncCardChrome(value){const changed=cardOpen!==value;cardOpen=value;$('card-stage').dataset.open=String(value);$('open-btn').setAttribute('aria-expanded',String(value));$('open-btn').setAttribute('aria-label',value?'合上贺卡':'翻开贺卡');$('open-btn').setAttribute('title',value?'合上贺卡':'翻开贺卡');$('open-btn').querySelector('.btn-label--open').textContent=value?'合上贺卡':'翻开贺卡';document.querySelector('.cover-front').inert=value;document.querySelector('.letter-sheet').inert=!value;if(changed&&!quietCardSfx)sfx(value?'open':'close');requestAnimationFrame(fitLetter);}
  function setCardOpen(value,instant=false){cardHost?.setOpen(value,instant||reduced.matches);if(instant||mobile.matches||reduced.matches){hinge.x=value?Math.PI:0;hinge.v=0;}syncCardChrome(value);applyBook();}
  function toggleCard(instant=false){if(viewing&&giftFlow.stage!=='inactive'&&giftFlow.stage!=='tree'){if(giftFlow.stage==='reading')giftFlow.continue();return;}setCardOpen(!cardOpen,instant);}
  $('open-btn').onclick=e=>toggleCard(e.detail===0);$('cover-open').onclick=e=>toggleCard(e.detail===0);
  function moveCard(delta){const i=CARD_ORDER.indexOf(state.cover),n=CARD_ORDER.length;if(n<2)return;selectCard(CARD_ORDER[(i+delta+n)%n]);}
  function stopCardAuto(){clearTimeout(cardIdleTimer);clearTimeout(cardOpenTimer);cardIdleTimer=null;cardOpenTimer=null;}
  function syncAutoControl(){const c=$('card-auto-toggle');if(!c)return;c.checked=cardAuto;c.disabled=reduced.matches;const h=$('card-auto-help');if(h)h.textContent=reduced.matches?'系统已开启减少动态效果，自动播放暂停。':'空闲时自动展开当前贺卡，并在一段时间后切换下一张。';}
  function restartCardAuto(){
    stopCardAuto();
    if(!cardAuto||reduced.matches||scene!=='card'||editorOpen||viewing||document.hidden)return;
    if(cardOpen){
      cardOpenTimer=setTimeout(()=>{if(cardAuto&&scene==='card'&&cardOpen&&!editorOpen&&!viewing){setCardOpen(false);setTimeout(restartCardAuto,800);}},8000);
      return;
    }
    cardOpenTimer=setTimeout(()=>{if(cardAuto&&scene==='card'&&!cardOpen&&!editorOpen&&!viewing)setCardOpen(true);},3800);
    const switchNext=()=>{
      if(!cardAuto||scene!=='card'||editorOpen||viewing)return;
      if(cardHost?.getStats?.().pending){cardIdleTimer=setTimeout(switchNext,2000);return;}
      if(cardOpen){setCardOpen(false);setTimeout(()=>{if(cardAuto&&scene==='card'&&!editorOpen&&!viewing)moveCard(1);},700);}else moveCard(1);
    };
    cardIdleTimer=setTimeout(switchNext,autoSwitchDelay);
  }
  $('card-prev').onclick=()=>moveCard(-1);$('card-next').onclick=()=>moveCard(1);$('card-auto-toggle').addEventListener('change',e=>{if(reduced.matches){e.target.checked=cardAuto;return;}cardAuto=e.target.checked;try{localStorage.setItem('winter-letter.autoCards.v2',cardAuto?'1':'0');}catch{}syncAutoControl();if(cardAuto)restartCardAuto();else stopCardAuto();});$('card-stage').addEventListener('pointerdown',restartCardAuto,{passive:true});const touchCard=()=>{const now=performance.now();if(now-cardTouchAt<700)return;cardTouchAt=now;restartCardAuto();};$('card-stage').addEventListener('pointermove',touchCard,{passive:true});$('card-stage').addEventListener('wheel',touchCard,{passive:true});$('card-stage').addEventListener('pointermove',updateCardHover,{passive:true});$('card-stage').addEventListener('pointerleave',()=>$('card-stage').classList.remove('card-hover'));
  $('make-card-btn').onclick=()=>{setEditor(true);selectTab('card');requestAnimationFrame(()=>$('recipient').focus());};
  document.addEventListener('keydown',e=>{if(e.defaultPrevented||viewing||scene!=='card'||editorOpen||e.metaKey||e.ctrlKey||e.altKey)return;if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;if(e.key==='ArrowLeft'){e.preventDefault();moveCard(-1);}if(e.key==='ArrowRight'){e.preventDefault();moveCard(1);}});
  function applyBook(){const p=Math.max(0,Math.min(1,hinge.x/Math.PI));$('book').style.transform=mobile.matches?'none':`translateX(${-25*(1-p)}%)`;$('cover').style.transform=mobile.matches?'none':`rotateY(${-hinge.x*180/Math.PI}deg)`;}
  function fitLetter(){const e=$('letter-message'),parent=e.parentElement;if(!parent.clientHeight)return;let size=mobile.matches?15:C.clamp(parent.clientWidth/19,12,18,16);e.style.fontSize=size+'px';while(e.scrollHeight>e.clientHeight+2&&size>12){size-=.5;e.style.fontSize=size+'px';}}
  function resizeCard(){if(scene!=='card')return;cardHost?.resize();const d=Math.min(devicePixelRatio||1,2),r=coverCanvas.getBoundingClientRect();if(r.width>0){coverW=r.width;coverH=r.height;coverCanvas.width=Math.round(coverW*d);coverCanvas.height=Math.round(coverH*d);coverCtx.setTransform(d,0,0,d,0,0);drawCover();}fitLetter();updateRailCue();}
  function updateCardHover(e){
    if(e.pointerType==='touch')return;
    const now=performance.now();if(now-hoverAt<50)return;hoverAt=now;
    const rect=cardHost?.getPresentation?.()||document.querySelector('.cover')?.getBoundingClientRect();
    if(!rect)return;
    const pad=8;
    const inside=e.clientX>=rect.x-pad&&e.clientX<=rect.x+rect.width+pad&&e.clientY>=rect.y-pad&&e.clientY<=rect.y+rect.height+pad;
    $('card-stage').classList.toggle('card-hover',inside);
  }
  const cardObserver=new ResizeObserver(resizeCard);cardObserver.observe($('book-wrap'));
  function coverAsset(id){const layout=artData.layouts[id];return layout?artData.files[layout.cover]:(paintData.cards[id]?.image||'');}
  const sfxAudio={};
  for(const [kind,src] of Object.entries(sfxData)){try{const a=new Audio(src);a.preload='auto';a.volume=kind==='switch'?.58:.72;sfxAudio[kind]=a;}catch{}}
  function cardName(id){return document.querySelector('[data-cover="'+id+'"] span')?.textContent||id;}
  function sfx(kind){
    if(reduced.matches||!state.music||!sfxData[kind])return;
    try{
      const a=sfxAudio[kind]||(sfxAudio[kind]=new Audio(sfxData[kind]));a.currentTime=0;a.volume=kind==='switch'?.58:.72;a.play().catch(()=>{});
    }catch{}
  }
  function buildCardRail(){
    const rail=$('card-rail');if(!rail)return;rail.replaceChildren();
    CARD_ORDER.forEach((id,i)=>{
      if(i===4){const line=document.createElement('span');line.className='card-rail-line';line.setAttribute('aria-hidden','true');rail.append(line);}
      const b=document.createElement('button');b.type='button';b.className='card-thumb';b.dataset.coverRail=id;b.setAttribute('aria-label','选择「'+cardName(id)+'」');
      const img=document.createElement('img');img.alt='';img.src=coverAsset(id);b.append(img);
      const dot=document.createElement('span');dot.className='card-thumb-dot';dot.setAttribute('aria-hidden','true');b.append(dot);
      b.onclick=()=>selectCard(id);
      rail.append(b);
    });
    updateCardRail();rail.addEventListener('scroll',updateRailCue,{passive:true});
    window.addEventListener('resize',updateRailCue,{passive:true});
  }
  function updateRailCue(){
    const rail=$('card-rail'),picker=$('card-picker');
    if(!rail||!picker)return;
    const room=rail.scrollWidth-rail.clientWidth;
    picker.classList.toggle('has-overflow-left',room>2&&rail.scrollLeft>2);
    picker.classList.toggle('has-overflow-right',room>2&&rail.scrollLeft<room-2);
  }
  function updateCardRail(){
    for(const b of document.querySelectorAll('[data-cover-rail]')){
      const selected=b.dataset.coverRail===state.cover;
      b.setAttribute('aria-pressed',String(selected));
      if(!selected||!b.offsetWidth)continue;
      const rail=$('card-rail'),box=rail.getBoundingClientRect(),thumb=b.getBoundingClientRect();
      if(thumb.left<box.left||thumb.right>box.right-20)rail.scrollLeft+=thumb.left-box.left-(box.width-thumb.width)/2;
    }
    updateRailCue();
  }
  function placeDeck(deck, image, face) {
    if (!face || ![face.x, face.y, face.width, face.height].every(Number.isFinite) || face.width < 8 || face.height < 8) return;
    const box = deck.getBoundingClientRect();
    Object.assign(image.style, {left: (face.x-box.left)+'px', top: (face.y-box.top)+'px', width: face.width+'px', height: face.height+'px'});
  }
  function animateCardSwitch(target, apply) {
    const deck = $('card-deck'), outgoing = $('deck-a'), incoming = $('deck-b'), stage = $('card-stage');
    const cover = coverAsset(target);
    if (reduced.matches || !cover || scene !== 'card') { apply(); updateCardRail(); return; }
    const current = cardHost.getPresentation() || $('book-wrap').getBoundingClientRect();
    const token = ++deckToken;
    deck.hidden = false;
    deck.classList.remove('leaving');
    outgoing.className = incoming.className = 'deck-card';
    outgoing.removeAttribute('style');
    incoming.removeAttribute('style');
    outgoing.hidden = incoming.hidden = false;
    placeDeck(deck, outgoing, current);
    placeDeck(deck, incoming, current);
    outgoing.src = coverAsset(state.cover);
    incoming.src = cover;
    void deck.offsetWidth;
    outgoing.classList.add('deck-out');
    incoming.classList.add('deck-in');
    stage.classList.add('switching');
    pendingCardCover = target;
    sfx('switch');
    apply();
    updateCardRail();
    const start = performance.now();
    const settle = () => {
      if (token !== deckToken) return;
      const elapsed = performance.now() - start;
      const ready = cardHost.ready;
      if (elapsed < 540 || (!ready && !cardHost.error && elapsed < 3500)) {
        setTimeout(settle, 60);
        return;
      }
      if (ready) placeDeck(deck, incoming, cardHost.getPresentation());
      deck.classList.add('leaving');
      stage.classList.remove('switching');
      setTimeout(() => {
        if (token !== deckToken) return;
        deck.hidden = true;
        deck.classList.remove('leaving');
        pendingCardCover = null;
      }, 180);
    };
    setTimeout(settle, 60);
  }
  function selectCard(id){
    if(!id||id===state.cover||!CARD_ORDER.includes(id))return;
    quietCardSfx=true;setCardOpen(false,true);quietCardSfx=false;
    animateCardSwitch(id,()=>{state.cover=id;changed();fillFields();if(scene!=='card')setScene('card');else restartCardAuto();});
  }
  function renderArt(){const layout=artData.layouts[state.cover],paint=paintData.cards[state.cover],root=$('cover-art'),front=document.querySelector('.cover-front');if(paint){front.dataset.coverType='paint';root.hidden=true;$('inside-motif').hidden=true;document.querySelector('.cover-front').dataset.art=state.cover;artKey=state.cover;drawCover();return;}front.dataset.coverType='paper';root.hidden=!layout;document.querySelector('.cover-front').dataset.art=state.cover;if(artKey===state.cover)return;artKey=state.cover;root.replaceChildren();$('inside-motif').hidden=true;if(!layout)return;
    const base=document.createElement('img');base.className='art-base';base.alt='';base.src=artData.files[layout.base];root.append(base);
    for(const piece of layout.items){const img=document.createElement('img');img.alt='';img.className='art-piece';img.dataset.lift=piece.lift;img.onload=()=>{const f=C.layerFrame(piece.box,img.naturalWidth,img.naturalHeight,layout.size);for(const[k,v]of Object.entries(f))img.style[k]=v+'%';};img.src=artData.files[piece.src];root.append(img);}
    const motif=layout.motifs?.find(p=>artData.files[p.src]);if(motif){$('inside-motif').src=artData.files[motif.src];$('inside-motif').hidden=false;}
  }
  for(const img of document.querySelectorAll('[data-art-thumb]')){const layout=artData.layouts[img.dataset.artThumb];if(layout)img.src=artData.files[layout.cover];}
  for(const img of document.querySelectorAll('[data-paint-thumb]')){const card=paintData.cards[img.dataset.paintThumb];if(card)img.src=card.image;}
  document.querySelector('.cover-front').addEventListener('pointermove',e=>{if(reduced.matches)return;const r=e.currentTarget.getBoundingClientRect();artPointer.tx=(e.clientX-r.left)/r.width*2-1;artPointer.ty=(e.clientY-r.top)/r.height*2-1;});
  document.querySelector('.cover-front').addEventListener('pointerleave',()=>{artPointer.tx=artPointer.ty=0;});
  function frame(now){const dt=Math.min((now-(lastFrame||now))/1000,.03);lastFrame=now;if(!document.hidden&&scene==='card'){

    if(!reduced.matches&&!mobile.matches)for(let i=0;i<3;i++)C.step(hinge,cardOpen?Math.PI:0,100,20,dt/3);applyBook();
    if(!cardOpen&&!reduced.matches){const follow=1-Math.exp(-dt*9);artPointer.x+=(artPointer.tx-artPointer.x)*follow;artPointer.y+=(artPointer.ty-artPointer.y)*follow;const stamp=[artPointer.x.toFixed(3),artPointer.y.toFixed(3),state.paperDepth,coverW,artKey].join(':');if(frame.stamp!==stamp){frame.stamp=stamp;for(const img of $('cover-art').querySelectorAll('[data-lift]')){const lift=Number(img.dataset.lift)*coverW/2.6*state.paperDepth/60;img.style.transform=`translate3d(${artPointer.x*lift}px,${artPointer.y*lift*.8}px,${lift}px)`;img.style.filter=`drop-shadow(${-artPointer.x*lift*.2}px ${lift*.25}px ${Math.max(.5,lift*.2)}px #25312335)`;}}}
  }requestAnimationFrame(frame);}
  function drawCover(){const ctx=coverCtx,w=coverW,h=coverH;ctx.fillStyle='#24232b';ctx.fillRect(0,0,w,h);const paint=paintData.cards[state.cover];if(paint){const img=paintImages[state.cover];if(img)drawImageCrop(ctx,img,0,0,w,h);return;}if(artData.layouts[state.cover]){const img=artCovers[state.cover];if(img)drawImageCrop(ctx,img,0,0,w,h);return;}
    if(state.cover==='photo'&&photoImages[0]){drawImageCrop(ctx,photoImages[0],0,0,w,h);return;}
    ctx.strokeStyle='#d8c8b1';ctx.lineWidth=.7;ctx.globalAlpha=.8;for(let i=0;i<12;i++){const t=i/12,yy=h*.48-t*h*.26,half=(1-t)*w*.2;ctx.beginPath();ctx.moveTo(w/2-half,yy);ctx.quadraticCurveTo(w/2,yy+h*.03,w/2+half,yy);ctx.stroke();}ctx.globalAlpha=1;}
  function drawImageCrop(ctx,img,x,y,w,h){const sw=img.naturalWidth||img.width,sh=img.naturalHeight||img.height,scale=Math.max(w/sw,h/sh),cw=w/scale,ch=h/scale;ctx.drawImage(img,(sw-cw)/2,(sh-ch)/2,cw,ch,x,y,w,h);}
  function readFile(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('读取失败'));r.readAsDataURL(file);});}
  function imageFromURL(data){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error('无法解码这张图片'));i.src=data;});}
  async function compressPhoto(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('请使用 JPG、PNG 或 WebP');if(file.size>16*1024*1024)throw new Error('单张照片需小于 16 MB');const img=await imageFromURL(await readFile(file)),scale=Math.min(1,900/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const x=canvas.getContext('2d');x.fillStyle='#f2eee8';x.fillRect(0,0,canvas.width,canvas.height);x.drawImage(img,0,0,canvas.width,canvas.height);return{data:canvas.toDataURL('image/jpeg',.82),caption:''};}
  $('photo-input').addEventListener('change',async e=>{const files=Array.from(e.target.files||[]);if(!files.length)return;const remaining=6-state.photos.length;if(!remaining){notice('最多保留 6 张照片');e.target.value='';return;}e.target.disabled=true;$('upload-label').textContent='正在添加';$('photo-error').textContent='';const errors=[];let count=0;try{for(const f of files.slice(0,remaining))try{state.photos.push(await compressPhoto(f));count++;}catch(err){errors.push(f.name+'：'+err.message);}if(files.length>remaining)errors.push('最多保留 6 张照片，超出的没有添加');if(count){changed(true);setScene('tree');tree.seek(12);notice(`已添加 ${count} 张照片`);}}finally{e.target.value='';e.target.disabled=false;$('upload-label').textContent='添加照片';$('photo-error').textContent=errors.join('。');}});
  async function loadPhotos(){const v=++photoVersion,images=await Promise.all(state.photos.map(p=>imageFromURL(p.data).catch(()=>null)));if(v!==photoVersion)return;photoImages=images;tree.setImages(images);drawCover();}
  async function loadPaintImages(){await Promise.all(Object.entries(paintData.cards).map(async ([id,card])=>{try{paintImages[id]=await imageFromURL(card.image);}catch{}}));drawCover();}
  const artCovers={};
  async function loadArtCovers(){await Promise.all(Object.entries(artData.layouts).map(async ([id,layout])=>{try{artCovers[id]=await imageFromURL(artData.files[layout.cover]);}catch{}}));drawCover();}
  function renderPhotos(){const root=$('photo-list');root.replaceChildren();state.photos.forEach((p,i)=>{const row=document.createElement('div');row.className='photo-row';const img=document.createElement('img');img.src=p.data;img.alt=p.caption||`照片 ${i+1}`;img.className='photo-thumb';const detail=document.createElement('div');detail.className='photo-detail';const label=document.createElement('label');label.textContent=`照片 ${i+1}`;label.htmlFor='caption-'+i;const input=document.createElement('input');input.id='caption-'+i;input.value=p.caption;input.maxLength=24;input.oninput=()=>{state.photos[i].caption=input.value;changed();};const tools=document.createElement('div');tools.className='photo-tools';const see=document.createElement('button');see.textContent='查看';see.onclick=()=>showPhoto(i);tools.append(see);if(i){const move=document.createElement('button');move.textContent='往前';move.onclick=()=>{[state.photos[i-1],state.photos[i]]=[state.photos[i],state.photos[i-1]];changed(true);};tools.append(move);}const remove=document.createElement('button');remove.textContent='移除';remove.setAttribute('aria-label',`取下照片 ${i+1}`);remove.onclick=()=>{const old=structuredClone(state.photos);state.photos.splice(i,1);changed(true);notice('照片已移除',()=>{state.photos=old;changed(true);});};tools.append(remove);detail.append(label,input,tools);row.append(img,detail);root.append(row);});}
  function showPhoto(index){if(!state.photos.length)return;photoIndex=(index+state.photos.length)%state.photos.length;const p=state.photos[photoIndex];$('full-photo').src=p.data;$('full-photo').alt=p.caption||'照片';$('full-caption').textContent=p.caption;$('photo-position').textContent=`${photoIndex+1} / ${state.photos.length}`;if(!$('photo-dialog').open)$('photo-dialog').showModal();}
  $('photo-close').onclick=()=>$('photo-dialog').close();$('photo-prev').onclick=()=>showPhoto(photoIndex-1);$('photo-next').onclick=()=>showPhoto(photoIndex+1);$('photo-dialog').addEventListener('keydown',e=>{if(e.key==='ArrowLeft')showPhoto(photoIndex-1);if(e.key==='ArrowRight')showPhoto(photoIndex+1);});
  $('photos-btn').onclick=()=>showPhoto(0);
  function download(blob,name){return fileSave.download(blob,name);}
  function filename(prefix,ext){return prefix+(state.recipient?'-'+state.recipient.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'').slice(0,24):'')+'.'+ext;}
  function exportHTML(mode){const doc=new DOMParser().parseFromString(sourceHTML,'text/html');doc.querySelectorAll('script:not([data-winter-source]),base').forEach(node=>node.remove());doc.getElementById('card-data').textContent=C.safeJSON({version:2,mode,draftId:'letter-'+Date.now().toString(36),musicPreference:state.music,state:C.normalize(state)});doc.title=state.title||'冬日来信';if(mode==='gift'){doc.body.dataset.scene='card';doc.body.classList.add('gift-mode','gift-running');doc.getElementById('tree-scene').hidden=true;doc.getElementById('card-scene').hidden=false;doc.getElementById('envelope-scene').hidden=false;const layout=artData.layouts[state.cover],files={};if(layout)for(const[key,value]of Object.entries(artData.files))if(key.startsWith('/assets/cards/'+state.cover+'/'))files[key]=value;doc.getElementById('art-data').textContent=C.safeJSON({layouts:layout?{[state.cover]:layout}:{},files});}const paint=paintData.cards[state.cover];doc.getElementById('paint-data').textContent=C.safeJSON({cards:mode==='gift'?(paint?{[state.cover]:paint}:{}):paintData.cards});return'<!doctype html>\n'+doc.documentElement.outerHTML;}
  function saveHTML(mode){try{const result=download(new Blob([exportHTML(mode)],{type:'text/html;charset=utf-8'}),filename(mode==='gift'?'圣诞来信':'圣诞来信-可编辑','html'));notice(result.message);}catch{notice('保存失败，请重试');}}
  $('gift-btn').onclick=()=>{saveHTML('gift');$('save-menu').hidePopover();};$('draft-btn').onclick=()=>{saveHTML('editor');$('save-menu').hidePopover();};
  $('export-style-btn').onclick=()=>{const payload={format:'winter-letter-tree',version:1,tree:C.treeStyle(state)};download(new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'}),'圣诞树样式.json');notice('已请求下载样式文件');$('save-menu').hidePopover();};
  $('import-style').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>100000)throw new Error('样式文件过大');const style=C.parseStyle(await f.text());if(!style)throw new Error('不是可识别的圣诞树样式文件');const previous=C.treeStyle(state);Object.assign(state,style);fillFields();changed();setScene('tree');tree.seek(12);notice('样式已导入',()=>{Object.assign(state,previous);fillFields();changed();});$('save-menu').hidePopover();}catch(err){notice(err.message);}finally{e.target.value='';}});
  function wrapText(ctx,text,width){const lines=[];for(const p of text.split('\n')){let line='';for(const ch of Array.from(p)){if(line&&ctx.measureText(line+ch).width>width){lines.push(line);line=ch;}else line+=ch;}lines.push(line);}return lines;}
const LETTER_FONTS={hand:'LetterHand,"Kaiti SC","STKaiti",cursive',kai:'LetterKai,"Kaiti SC","STKaiti",cursive',xiao:'LetterXiao,"Kaiti SC","STKaiti",cursive',yozai:'LetterYozai,"Kaiti SC","STKaiti",cursive'};
  function textBlock(ctx,text,x,y,width,size,lineHeight,color,maxHeight=Infinity,font=LETTER_FONTS[state.letterFont]||LETTER_FONTS.hand){let lines;while(size>=11){ctx.font=`${size}px ${font}`;lines=wrapText(ctx,text,width);if(lines.length*size*lineHeight<=maxHeight)break;size--;}if(size<11)throw new Error('换行较多，请保存 HTML 保留完整文字');ctx.fillStyle=color;ctx.textAlign='left';ctx.textBaseline='top';lines.forEach((line,i)=>ctx.fillText(line,x,y+i*size*lineHeight));return lines.length*size*lineHeight;}
  async function savePNG(){const button=$('png-btn');button.disabled=true;button.textContent='正在绘制';try{await document.fonts.ready;await loadPhotos();const c=document.createElement('canvas');let x;
    if(scene==='tree'){c.width=4000;c.height=2800;x=c.getContext('2d');tree.draw(x,c.width,c.height,{elapsed:12,clock:tree.clock,poster:true});x.font='156px ChristmasScript,cursive';x.fillStyle='#f7e4f0';x.textAlign='left';x.shadowColor='#e7b4d477';x.shadowBlur=10;x.fillText(document.querySelector('#tree-letter h1').textContent,c.width*.068,c.height*.192);x.shadowBlur=0;}
    else if(cardHost?.ready){const shot=cardHost.capture(cardOpen?4000:2800,cardOpen?2800:3920);c.width=shot.width;c.height=shot.height;x=c.getContext('2d');x.drawImage(shot,0,0);}
    else if(!cardOpen&&paintData.cards[state.cover]){c.width=1400;c.height=1960;x=c.getContext('2d');const img=await imageFromURL(paintData.cards[state.cover].image);x.drawImage(img,0,0,c.width,c.height);}
    else if(!cardOpen&&artData.layouts[state.cover]){c.width=1400;c.height=1960;x=c.getContext('2d');const img=await imageFromURL(artData.files[artData.layouts[state.cover].cover]);x.drawImage(img,0,0,c.width,c.height);textBlock(x,state.title,c.width*.12,c.height*.937,c.width*.76,37,1.35,state.cover==='gift-atelier'?'#f5e3c1':'#355347',c.height*.06);}
    else{c.width=2000;c.height=1400;x=c.getContext('2d');x.fillStyle='#faf9f7';x.fillRect(0,0,c.width,c.height);const layout=artData.layouts[state.cover];if(layout){const img=await imageFromURL(artData.files[layout.cover]);x.drawImage(img,150,130,785,1100);}x.fillStyle='#efede7';x.fillRect(1010,130,840,1100);let y=245;y+=textBlock(x,state.recipient?state.recipient+'：':'',1100,y,660,28,1.6,'#3e3a36')+30;y+=textBlock(x,state.title,1100,y,660,45,1.5,'#3e3a36')+38;textBlock(x,state.message,1100,y,660,30,1.8,'#3e3a36',1080-y);textBlock(x,state.sender,1100,1120,660,25,1.5,'#3e3a36');}
    button.textContent='正在保存';const result=await fileSave.image(c,filename(scene==='tree'?'圣诞树':'圣诞贺卡','png'));notice(result.message);$('save-menu').hidePopover();
  }catch(err){notice(fileSave.errorMessage(err));}finally{button.disabled=false;button.innerHTML='保存图片 <span>'+fileSave.imageLabel()+'</span>';tree.dirty=true;}}
  $('png-btn').onclick=savePNG;
  let audio,audioGain,musicTimer,nextNote=0,noteIndex=0,musicVersion=0;
  const melody=[0,7,12,9,7,4,2,7,4,12,14,9,7,4,2,0];
  function syncSound(){const active=!!musicTimer&&audio?.state==='running',button=$('sound-btn');button.textContent=state.music?'静音':'声音';button.setAttribute('aria-pressed',String(state.music));button.dataset.playback=active?'playing':state.music?'waiting':'muted';button.title=state.music?'关闭背景音乐和贺卡音效':'开启背景音乐和贺卡音效';}
  function rememberMusic(){try{localStorage.setItem(musicChoiceKey,state.music?'on':'off');}catch{}}
  function scheduleMusic(){if(!audio||!musicTimer)return;while(nextNote<audio.currentTime+.8){for(let h=0;h<2;h++){const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=261.63*Math.pow(2,melody[noteIndex%melody.length]/12)*(h?2:1);g.gain.setValueAtTime(0,nextNote);g.gain.linearRampToValueAtTime(h?.025:.10,nextNote+.015);g.gain.exponentialRampToValueAtTime(.0001,nextNote+2);o.connect(g);g.connect(audioGain);o.start(nextNote);o.stop(nextNote+2.05);}noteIndex++;nextNote+=.62;}}
  async function startMusic(fromGesture=false){if(!state.music||document.hidden||musicTimer&&audio?.state==='running')return;const version=musicVersion;try{const API=window.AudioContext||window.webkitAudioContext;if(!API)throw Error();if(!audio){audio=new API();audioGain=audio.createGain();audioGain.gain.value=0;audioGain.connect(audio.destination);audio.onstatechange=syncSound;}if(audio.state!=='running'){if(!fromGesture&&!navigator.userActivation?.isActive&&!navigator.userActivation?.hasBeenActive){syncSound();return;}await audio.resume();}if(version!==musicVersion||!state.music||document.hidden||audio.state!=='running'||musicTimer)return;audioGain.gain.setTargetAtTime(.5,audio.currentTime,.05);nextNote=audio.currentTime+.05;musicTimer=setInterval(scheduleMusic,300);scheduleMusic();syncSound();}catch{syncSound();if(fromGesture)notice('当前浏览器无法播放音乐');}}
  function stopMusic(){for(const sound of Object.values(sfxAudio))sound.pause();musicVersion++;if(musicTimer)clearInterval(musicTimer);musicTimer=null;if(audio&&audioGain)audioGain.gain.setTargetAtTime(0,audio.currentTime,.04);syncSound();}
  $('sound-btn').onclick=()=>{state.music=!state.music;rememberMusic();fillFields();saveSoon();if(state.music)startMusic(true);else stopMusic();syncSound();};
  document.addEventListener('click',event=>{if(!event.target.closest?.('#sound-btn,[data-field="music"]')&&state.music)startMusic(true);},{capture:true});
  document.addEventListener('visibilitychange',()=>{tree.last=0;lastFrame=0;if(document.hidden){stopMusic();stopCardAuto();}else{if(state.music)startMusic();restartCardAuto();}});
  $('credits-btn').onclick=()=>$('credits-dialog').showModal();$('credits-close').onclick=()=>$('credits-dialog').close();
  mobile.addEventListener('change',()=>{hinge.x=cardOpen?Math.PI:0;hinge.v=0;applyBook();tree.resize();resizeCard();});reduced.addEventListener('change',()=>{if(reduced.matches){tree.paused=true;if(tree.started)tree.seek(12);hinge.x=cardOpen?Math.PI:0;hinge.v=0;stopCardAuto();}else restartCardAuto();syncAutoControl();});
  window.addEventListener('beforeunload',()=>{if(!gift)try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}});
  document.body.classList.toggle('gift-mode',gift);if(gift){$('gift-btn').hidden=true;$('draft-btn').hidden=true;$('export-style-btn').hidden=true;document.querySelector('.menu-file').hidden=true;}
  buildCardRail();fillFields();renderPhotos();loadPhotos();loadPaintImages();loadArtCovers();setScene('card');setCardOpen(false,true);requestAnimationFrame(()=>document.body.classList.add('card-enter'));syncAutoControl();restartCardAuto();if(gift)setViewing(true);$('save-status').textContent=storageProblem?'请下载可编辑副本':'已保存在本机';if(new URLSearchParams(location.search).get('debug')==='rect'){const stage=$('card-stage');setInterval(()=>{const s=cardHost?.getStats?.()||{};const r=cardHost?.getPresentation?.();const box=el=>{if(!el)return null;const b=el.getBoundingClientRect();return {w:b.width,h:b.height,x:b.x,y:b.y,display:getComputedStyle(el).display};};stage.dataset.debugRect=JSON.stringify({mode:s.mode,ready:s.ready,rect:r?{x:r.x,y:r.y,w:r.width,h:r.height,cx:r.cx,cy:r.cy,faceW:r.faceWidth,faceH:r.faceHeight,snow:r.snow,tiltX:r.tiltX,tiltY:r.tiltY}:null,gl:box($('card-gl')),paint:box($('paint-gl')),book:box($('book-wrap')),dock:box(document.querySelector('.atelier-dock')),picker:box($('card-picker')),rail:box($('card-rail')),railRoom:$('card-rail').scrollWidth-$('card-rail').clientWidth,cover:state.cover,open:cardOpen});},250);}progress(0);requestAnimationFrame(frame);
  if(!gift)tree.start(true);
  syncSound();startMusic();
  Object.defineProperty(window,'WinterLetter',{value:{getState:()=>structuredClone(state),exportHTML,getStats:()=>({scene,editorOpen,open:cardOpen,viewing,giftFlow:giftFlow?.getStats(),paused:tree.paused,elapsed:tree.elapsed,save:fileSave.getStats(),music:{enabled:state.music,playing:!!musicTimer&&audio?.state==='running',context:audio?.state||'unavailable'},viewport:viewport.getStats(),photoCount:photoImages.filter(Boolean).length,storageProblem,pointCount:tree.points.length,treeRender:tree.getStats?.()||{renderer:'Canvas2D'},cardRender:cardHost?.getStats()}),seek:(t,clock)=>tree.seek(t,clock)},writable:false});
})();
