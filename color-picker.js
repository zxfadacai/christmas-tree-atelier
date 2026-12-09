// Page-owned controls avoid relying on a browser or WebView's native color dialog.
const clamp=value=>Math.max(0,Math.min(1,value));
function parseHex(value){
  const text=value.trim().replace(/^#/,'');
  if(/^[\da-f]{6}$/i.test(text))return '#'+text.toLowerCase();
  if(/^[\da-f]{3}$/i.test(text))return '#'+[...text].map(c=>c+c).join('').toLowerCase();
  return null;
}
function toHSV(hex){
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),[r,g,b]=rgb,max=Math.max(...rgb),min=Math.min(...rgb),d=max-min;
  let h=0;if(d)h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;
  return {h:h*60,s:max?d/max:0,v:max};
}
function toHex({h,s,v}){
  const sector=(h/60)%6,c=v*s,x=c*(1-Math.abs(sector%2-1)),m=v-c;
  const rgb=sector<1?[c,x,0]:sector<2?[x,c,0]:sector<3?[0,c,x]:sector<4?[0,x,c]:sector<5?[x,0,c]:[c,0,x];
  return '#'+rgb.map(value=>Math.round((value+m)*255).toString(16).padStart(2,'0')).join('');
}
const styles=`
:root{--z-color-picker:35}
.color-trigger{display:inline-flex;align-items:center;justify-content:center;width:44px;min-width:44px;height:44px;padding:7px;border:1px solid var(--line);border-radius:4px;background:transparent;cursor:pointer;touch-action:manipulation}
.color-trigger>span{width:100%;height:100%;border-radius:2px;box-shadow:inset 0 0 0 1px #80808055;pointer-events:none}
.color-trigger:active{opacity:.7}.color-trigger:disabled{opacity:.4;cursor:default}
.color-field,.color-dialog{-webkit-tap-highlight-color:transparent}
.color-picker-backdrop{position:fixed;inset:0;z-index:var(--z-color-picker);background:#08080c66}
.color-dialog{box-sizing:border-box;position:fixed;inset:auto;top:calc(var(--ui-visible-top,0px) + var(--ui-visible-height,100vh) * .5);left:50%;transform:translate(-50%,-50%);margin:0;width:min(336px,calc(100vw - 32px));max-height:calc(var(--ui-visible-height,100vh) - 32px);overflow:auto;overscroll-behavior:contain;padding:16px;background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:8px;z-index:var(--z-color-picker);font:14px/1.5 "Segoe UI","Microsoft YaHei",sans-serif}
.color-dialog::backdrop{background:#08080c66}
.color-dialog:focus{outline:1px solid var(--line);outline-offset:0}
.color-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.color-heading h2{font-size:16px;font-weight:500;margin:0}.color-heading button{min-width:44px;min-height:44px;padding:0;color:var(--muted);font-size:13px}
.color-plane{position:relative;height:160px;border-radius:4px;background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),hsl(var(--color-hue),100%,50%);touch-action:none;cursor:crosshair;outline-offset:3px;user-select:none;-webkit-user-select:none}
.color-cursor{box-sizing:border-box;position:absolute;width:16px;height:16px;border:2px solid #fff;box-shadow:0 0 0 1px #222;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none}
.color-hue-label{display:flex;align-items:center;gap:14px;font-size:12px;margin:12px 0}
.color-hue-label input{flex:1;min-width:0;width:auto;height:44px;margin:0;appearance:none;-webkit-appearance:none;background:transparent;cursor:pointer;touch-action:pan-y}
.color-hue-label input::-webkit-slider-runnable-track{height:12px;border:1px solid #80808055;border-radius:3px;background:linear-gradient(to right,red,#ff0,#0f0,#0ff,#00f,#f0f,red)}
.color-hue-label input::-moz-range-track{height:12px;border:1px solid #80808055;border-radius:3px;background:linear-gradient(to right,red,#ff0,#0f0,#0ff,#00f,#f0f,red)}
.color-hue-label input::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:16px;height:24px;margin-top:-7px;border:2px solid var(--ink);border-radius:3px;background:var(--paper)}
.color-hue-label input::-moz-range-thumb{width:12px;height:20px;border:2px solid var(--ink);border-radius:3px;background:var(--paper)}
.color-hex-label{display:block;margin-bottom:12px;font-size:12px}
.color-hex-row{display:flex;align-items:center;gap:10px;margin-top:6px}.color-preview{flex:none;box-sizing:border-box;width:44px;height:44px;border:1px solid #80808066;border-radius:4px}
.color-hex-row input{box-sizing:border-box;width:100%;min-width:0;height:44px;border:1px solid var(--line);border-radius:4px;padding:0 10px;background:transparent;color:var(--ink);font:16px/1.4 Consolas,monospace}
.color-hex-row input[aria-invalid=true]{border-color:var(--ink)}.color-error{font-size:12px;color:var(--ink);margin:6px 0 0}
.color-presets{display:grid;grid-template-columns:repeat(5,minmax(44px,1fr));gap:8px;margin:0 0 16px}
.color-presets button{height:44px;min-width:44px;box-sizing:border-box;padding:7px;border:1px solid var(--line);border-radius:4px;background:transparent;touch-action:manipulation}
.color-presets span{display:block;width:100%;height:100%;border-radius:2px;box-shadow:inset 0 0 0 1px #80808055;pointer-events:none}
.color-presets button[aria-pressed=true]{border-color:var(--ink)}
.color-presets button:active{opacity:.7}
.color-apply{width:100%;min-height:44px;padding:10px;background:var(--ink);color:var(--paper);border-radius:4px;font-size:14px}
.color-apply:active{opacity:.8}.color-apply:disabled{opacity:.4;cursor:default}
.color-dialog :is(button,input,.color-plane):focus-visible{outline:2px solid var(--ink);outline-offset:3px}
@media(hover:hover){.color-heading button:hover{color:var(--ink)}.color-presets button:hover,.color-trigger:hover{border-color:var(--muted)}}
`;
export class ColorPicker {
  constructor(){
    this.entries=[];this.input=null;
    if(!document.getElementById('color-picker-style')){const style=document.createElement('style');style.id='color-picker-style';style.textContent=styles;document.head.append(style);}
    this.dialog=document.createElement('dialog');this.dialog.className='color-dialog';this.dialog.id='color-dialog';this.dialog.tabIndex=-1;this.dialog.setAttribute('aria-labelledby','color-dialog-title');
    this.dialog.innerHTML=`<div class="color-heading"><h2 id="color-dialog-title">选择颜色</h2><button type="button" data-color-cancel>取消</button></div>
      <div class="color-plane" tabindex="0" role="group" aria-label="选色区域，左右调整饱和度，上下调整明暗"><span class="color-cursor"></span></div>
      <label class="color-hue-label">色相<input data-color-hue type="range" min="0" max="360" step="1" aria-label="色相"></label>
      <label class="color-hex-label">色号<span class="color-hex-row"><span class="color-preview" aria-hidden="true"></span><input data-color-hex type="text" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="7" aria-describedby="color-error"></span></label>
      <p id="color-error" class="color-error" role="status" hidden>请输入 3 位或 6 位十六进制色号</p>
      <div class="color-presets" role="group" aria-label="常用颜色"></div><button type="button" class="color-apply">完成</button>`;
    this.backdrop=document.createElement('div');this.backdrop.className='color-picker-backdrop';this.backdrop.hidden=true;document.body.append(this.backdrop,this.dialog);
    const find=selector=>this.dialog.querySelector(selector);
    this.plane=find('.color-plane');this.cursor=find('.color-cursor');this.hue=find('[data-color-hue]');this.hex=find('[data-color-hex]');this.preview=find('.color-preview');this.apply=find('.color-apply');this.error=find('.color-error');this.cancel=find('[data-color-cancel]');
    for(const [color,name] of [['#08090d','夜色'],['#faf9f7','纸白'],['#d6edff','冰蓝'],['#e5b8cf','浅粉'],['#dcb66b','暖金']]){
      const button=document.createElement('button');button.type='button';button.dataset.colorPreset=color;button.setAttribute('aria-label',name+' '+color);button.setAttribute('aria-pressed','false');const swatch=document.createElement('span');swatch.style.backgroundColor=color;button.append(swatch);button.onclick=()=>{this.hsv=toHSV(color);this.update();};find('.color-presets').append(button);
    }
    for(const input of document.querySelectorAll('input[type="color"][data-field]')){
      const label=input.closest('label'),title=label?.textContent.trim()||'颜色',button=document.createElement('button'),swatch=document.createElement('span');
      button.type='button';button.className='color-trigger';button.dataset.colorFor=input.id;button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',this.dialog.id);button.append(swatch);
      const entry={input,button,swatch,title};input.hidden=true;input.after(button);this.entries.push(entry);
      (label||button).addEventListener('click',event=>{if(input.disabled)return;event.preventDefault();this.open(entry);});
      input.addEventListener('input',()=>this.sync());input.addEventListener('change',()=>this.sync());
    }
    this.hue.oninput=()=>{this.hsv.h=Number(this.hue.value);this.update();};
    this.hex.oninput=()=>{const color=parseHex(this.hex.value);this.apply.disabled=!color;this.hex.setAttribute('aria-invalid',String(!color));if(color){this.hsv=toHSV(color);this.error.hidden=true;this.update(false);}};
    this.hex.onblur=()=>{this.error.hidden=Boolean(parseHex(this.hex.value));};
    this.cancel.onclick=()=>this.close(false);this.apply.onclick=()=>{if(!this.apply.disabled)this.close(true);};this.backdrop.onclick=()=>this.close(false);
    this.dialog.addEventListener('cancel',event=>{event.preventDefault();this.close(false);});
    this.dialog.addEventListener('click',event=>{if(event.target!==this.dialog)return;const r=this.dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)this.close(false);});
    this.dialog.addEventListener('keydown',event=>{
      event.stopPropagation();if(event.key==='Escape'){event.preventDefault();this.close(false);}
      if(event.key==='Enter'&&event.target===this.hex&&!this.apply.disabled){event.preventDefault();this.close(true);}
      if(event.key==='Tab'){const nodes=[...this.dialog.querySelectorAll('button:not(:disabled),input,[tabindex="0"]')],first=nodes[0],last=nodes.at(-1);if(document.activeElement===this.dialog){event.preventDefault();(event.shiftKey?last:first).focus();}else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
    });
    this.plane.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();this.pointer=event.pointerId;this.plane.setPointerCapture(event.pointerId);this.move(event);});
    this.plane.addEventListener('pointermove',event=>{if(event.pointerId===this.pointer)this.move(event);});
    for(const name of ['pointerup','pointercancel','lostpointercapture'])this.plane.addEventListener(name,()=>{this.pointer=null;});
    this.plane.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();const step=event.shiftKey?0.1:0.01;this.hsv.s=clamp(this.hsv.s+(event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0));this.hsv.v=clamp(this.hsv.v+(event.key==='ArrowUp'?step:event.key==='ArrowDown'?-step:0));this.update();});
    this.sync();
  }
  sync(){for(const entry of this.entries){entry.swatch.style.backgroundColor=entry.input.value;entry.button.disabled=entry.input.disabled;entry.button.setAttribute('aria-label',entry.title+'，'+entry.input.value);}}
  open(entry){
    if(this.input||entry.input.disabled)return;this.input=entry.input;this.trigger=entry.button;this.original=this.input.value;this.hsv=toHSV(this.original);this.dialog.querySelector('h2').textContent=entry.title;this.render();
    this.modal=typeof this.dialog.showModal==='function';if(this.modal)this.dialog.showModal();else{this.dialog.setAttribute('open','');this.dialog.setAttribute('aria-modal','true');this.backdrop.hidden=false;}
    this.dialog.scrollTop=0;this.dialog.focus({preventScroll:true});
  }
  render(updateText=true){
    const color=toHex(this.hsv);this.plane.style.setProperty('--color-hue',this.hsv.h);this.cursor.style.left=this.hsv.s*100+'%';this.cursor.style.top=(1-this.hsv.v)*100+'%';this.hue.value=this.hsv.h;this.preview.style.backgroundColor=color;
    if(updateText)this.hex.value=color;this.hex.setAttribute('aria-invalid','false');this.apply.disabled=false;this.error.hidden=true;
    for(const button of this.dialog.querySelectorAll('[data-color-preset]'))button.setAttribute('aria-pressed',String(button.dataset.colorPreset===color));
  }
  update(updateText=true){this.render(updateText);this.setValue(toHex(this.hsv));}
  setValue(color){if(!this.input||this.input.value===color)return;this.input.value=color;this.input.dispatchEvent(new Event('input',{bubbles:true}));this.sync();}
  move(event){const rect=this.plane.getBoundingClientRect();this.hsv.s=clamp((event.clientX-rect.left)/rect.width);this.hsv.v=1-clamp((event.clientY-rect.top)/rect.height);this.update();}
  close(commit){
    if(!this.input)return;if(!commit)this.setValue(this.original);else this.input.dispatchEvent(new Event('change',{bubbles:true}));this.input=null;this.pointer=null;
    if(this.modal)this.dialog.close();else this.dialog.removeAttribute('open');this.backdrop.hidden=true;this.trigger.focus({preventScroll:true});
  }
}
