// A temporary presentation mode, never part of a saved card or draft.
// One same-document history entry lets the phone's Back gesture restore UI.
export class ClearScreen {
  constructor(beforeEnter){
    this.beforeEnter=beforeEnter;this.active=false;this.pending=false;this.sequence=0;
    this.button=document.getElementById('clear-screen-btn');
    this.button.addEventListener('click',()=>this.enter());
    addEventListener('popstate',()=>{this.pending=false;if(this.active)this.restore(false);});
    addEventListener('keydown',event=>{
      if(event.key!=='Escape'||!this.active)return;
      event.preventDefault();event.stopImmediatePropagation();this.exit();
    },{capture:true});
    const touchUI=()=>matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:767px)').matches;
    document.addEventListener('pointerdown',event=>{
      this.ignoreClick=false;
      this.tap=this.active&&touchUI()?{id:event.pointerId,x:event.clientX,y:event.clientY,moved:false}:null;
    },{capture:true});
    document.addEventListener('pointermove',event=>{
      if(this.tap?.id===event.pointerId&&Math.hypot(event.clientX-this.tap.x,event.clientY-this.tap.y)>10)this.tap.moved=true;
    },{capture:true});
    document.addEventListener('pointercancel',()=>{this.tap=null;},{capture:true});
    document.addEventListener('pointerup',event=>{
      const tap=this.tap;this.tap=null;
      if(!this.active||!tap||tap.id!==event.pointerId)return;
      this.ignoreClick=true;
      if(tap.moved)return;
      // Cancel the canvas's gesture before restoring UI, so this tap neither
      // flips a card nor opens a photo, and leaves no active drag behind.
      event.target.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:event.pointerId,pointerType:event.pointerType}));
      event.preventDefault();event.stopImmediatePropagation();this.exit();
    },{capture:true});
    document.addEventListener('click',event=>{
      if(this.ignoreClick){this.ignoreClick=false;event.preventDefault();event.stopImmediatePropagation();return;}
      if(this.active&&touchUI()){event.preventDefault();event.stopImmediatePropagation();this.exit();}
    },{capture:true});
  }
  enter(){
    if(this.active||this.pending)return;
    this.beforeEnter?.();
    this.token=++this.sequence;this.ownsEntry=false;
    try{const state=history.state;history.pushState({...(state&&typeof state==='object'?state:{}),__winterLetterClear:this.token},'',location.href);this.ownsEntry=true;}catch{}
    this.active=true;document.body.classList.add('clear-screen-mode');this.button.setAttribute('aria-pressed','true');
    document.querySelector(document.body.dataset.scene==='card'?'#card-gl':'#tree-canvas')?.focus({preventScroll:true});
  }
  restore(focus){
    this.active=false;this.ownsEntry=false;this.tap=null;document.body.classList.remove('clear-screen-mode');this.button.setAttribute('aria-pressed','false');
    if(focus)this.button.focus({preventScroll:true});
  }
  exit(){
    if(!this.active)return;
    const goBack=this.ownsEntry&&history.state?.__winterLetterClear===this.token;
    this.restore(true);
    if(goBack){this.pending=true;try{history.back();}catch{this.pending=false;}setTimeout(()=>{this.pending=false;},350);}
  }
  getStats(){return {active:this.active,pending:this.pending};}
}
