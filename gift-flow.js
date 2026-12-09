import {createEnvelope} from './envelope-host.js';
import {GiftBridge} from './gift-bridge.js';
export class GiftFlow {
  constructor(options){this.options=options;this.token=0;this.stage='inactive';this.waits=new Set();this.animations=[];}
  getStats(){return {stage:this.stage,envelope:this.envelope?.getStats()||null,bridge:this.bridge?.getStats()||null};}
  delay(ms,token){return new Promise(resolve=>{const item={resolve,id:setTimeout(()=>{this.waits.delete(item);resolve(token===this.token);},ms)};this.waits.add(item);});}
  setStage(value){this.stage=value;document.body.dataset.giftStage=value;document.getElementById('card-stage').inert=!['reading','tree','inactive'].includes(value);const btn=document.getElementById('open-btn');btn.hidden=!['reading','tree','inactive'].includes(value);const label=value==='reading'?'看看圣诞树':this.options.isOpen()?'合上贺卡':'翻开贺卡';btn.querySelector('.btn-label--open').textContent=label;btn.setAttribute('aria-label',label);btn.title=label;}
  cancel(){this.token++;this.bridge?.cancel();this.bridge=null;for(const item of this.waits){clearTimeout(item.id);item.resolve(false);}this.waits.clear();this.animations.forEach(a=>a.cancel());this.animations=[];this.envelope?.dispose();this.envelope=null;document.getElementById('envelope-scene').hidden=true;document.getElementById('gift-transition').hidden=true;document.body.classList.remove('gift-running');this.setStage('inactive');}
  async warmCard(token){while(token===this.token&&!this.options.cardReady()){if(!await this.delay(50,token))return;}if(token===this.token&&['envelope','unsealing'].includes(this.stage))this.options.pauseCard(true);}
  start(){this.cancel();const token=this.token;document.body.classList.add('gift-running');this.setStage('envelope');this.options.setScene('card');this.options.setOpen(false,true);this.warmCard(token);const host=document.getElementById('envelope-scene'),hint=document.getElementById('envelope-hint');host.hidden=false;host.style.opacity='1';hint.textContent='正在取信…';
    const state=this.options.state(),art=this.options.art(),layout=art.layouts[state.cover],baked=layout?.materials?.find(m=>m.name==='base'),paint=this.options.paint?.().cards?.[state.cover],coverSrc=layout?art.files[layout.cover]:(paint?.image||null);if(!coverSrc){this.openCard(token);return;}
    try{this.envelope=createEnvelope(host,{coverSrc,normalSrc:baked?.normal?art.files['/assets/cards/'+state.cover+'/baked/'+baked.normal]:null,surfaceSrc:baked?.surface?art.files['/assets/cards/'+state.cover+'/baked/'+baked.surface]:null,reduced:this.options.reduced(),onBreak:()=>{if(token!==this.token)return;this.setStage('unsealing');this.options.onGesture();},onOpened:()=>this.openCard(token),onError:error=>this.options.onError(error)});}
    catch(error){hint.textContent='点此阅读贺卡';const button=host.querySelector('button');button.disabled=false;button.onclick=()=>this.openCard(token);this.options.onError(error);}
  }
  async openCard(token){if(token!==this.token||this.stage==='card-opening'||this.stage==='reading')return;this.setStage('card-opening');const until=performance.now()+10000;while(!this.options.cardReady()&&performance.now()<until){if(!await this.delay(50,token))return;}if(token!==this.token)return;this.options.pauseCard(false);
    const host=document.getElementById('envelope-scene');host.style.opacity='0';if(!await this.delay(this.options.reduced()?0:220,token))return;host.hidden=true;this.envelope?.dispose();this.envelope=null;this.options.setOpen(true,this.options.reduced());if(!await this.delay(this.options.reduced()?0:1050,token))return;this.setStage('reading');document.getElementById('open-btn').focus({preventScroll:true});
  }
  async continue(){if(this.stage!=='reading')return;const token=this.token;this.setStage('closing');this.options.setOpen(false,this.options.reduced());document.activeElement?.blur();if(!await this.delay(this.options.reduced()?0:550,token))return;
    if(this.options.reduced()){this.options.setScene('tree');this.options.startTree();this.setStage('tree');return;}
    this.setStage('transition');this.bridge=new GiftBridge({...this.options.bridge,reduced:this.options.reduced,onHandoff:()=>{if(token!==this.token)return;this.options.setScene('tree');this.options.startTree(true);}});
    if(!await this.bridge.start()||token!==this.token)return;this.setStage('tree');
  }
}
