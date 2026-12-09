import {createUpstreamRenderer} from './third_party/pink-gold-tree/renderer.js';
import {createReferenceTreeDecor} from './third_party/reference-tree/tree.js';

// Host the repository's renderer, without replacing its scene geometry or
// shading. This class connects our editor, saved state, photos and PNG export.
export class Tree {
  constructor(canvas,readState,onProgress,onPhoto){
    Object.assign(this,{canvas,readState,onProgress,onPhoto,elapsed:0,clock:0,particleClock:0,galaxyClock:0,windOffset:0,pointerWind:0,angle:0,pitchOffset:0,zoom:1,angleV:0,pitchV:0,lastInput:0,autoOn:true,pointers:new Map(),pinchDist:0,lastMove:null,started:false,active:true,dirty:true,last:0,frames:0,images:[],hits:[]});
    this.paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.engine=createUpstreamRenderer(canvas,readState());
    this.overlay=document.createElement('canvas');this.overlay.setAttribute('aria-hidden','true');
    Object.assign(this.overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
    canvas.parentElement.append(this.overlay);this.ctx=this.overlay.getContext('2d');
    this.treeDecor=createReferenceTreeDecor((x,y,z)=>this.engine.project(x,y,z),()=>this.engine.dimensions(),()=>this.engine.view(),readState);
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas.parentElement);
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    const gap=()=>{const p=[...this.pointers.values()];return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};
    canvas.addEventListener('pointerdown',e=>{if(!this.started)return;this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});this.lastInput=performance.now();if(this.pointers.size===2){this.pinchDist=gap();this.drag=null;return;}this.drag={x:e.clientX,y:e.clientY,angle:this.angle,pitch:this.pitchOffset,moved:false};this.lastX=e.clientX;this.lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{const now=performance.now();if(!this.drag&&this.pointer){const vx=(e.clientX-this.pointer.x)/Math.max(.016,(now-this.pointer.t)/1000);this.pointerWind=WinterCore.clamp(this.pointerWind+vx*.0008,-2,2,0);}this.pointer={x:e.clientX,t:now};if(this.pointers.has(e.pointerId))this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});this.lastInput=now;if(this.pointers.size>=2){const d=gap();if(this.pinchDist&&d){this.zoom=clamp(this.zoom*(d/this.pinchDist),.6,2.2);this.dirty=true;}this.pinchDist=d;return;}if(!this.drag)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(!this.drag.moved&&Math.hypot(dx,dy)>12)this.drag.moved=true;if(this.drag.moved){this.angle=this.drag.angle-dx*.006;this.pitchOffset=clamp(this.drag.pitch-dy*.005,-.37,.67);}this.lastMove={dx:e.clientX-(this.lastX??e.clientX),dy:e.clientY-(this.lastY??e.clientY),t:now};this.lastX=e.clientX;this.lastY=e.clientY;this.dirty=true;});
    canvas.addEventListener('pointerleave',()=>this.pointer=null);
    const endDrag=e=>{this.pointers.delete(e.pointerId);if(this.pointers.size<2)this.pinchDist=0;const d=this.drag;this.drag=null;if(!d)return;if(d.moved){const dt=Math.max(.016,(performance.now()-(this.lastMove?.t||performance.now()))/1000);this.angleV=clamp(-(this.lastMove?.dx||0)*.006/dt,-5,5);this.pitchV=clamp(-(this.lastMove?.dy||0)*.005/dt,-2,2);this.dirty=true;return;}const rect=canvas.getBoundingClientRect(),sx=this.overlay.width/rect.width,sy=this.overlay.height/rect.height,x=(e.clientX-rect.left)*sx,y=(e.clientY-rect.top)*sy;const hit=this.hits.find(h=>Math.abs(h.x-x)<h.w*.6&&Math.abs(h.y-y)<h.h*.6);if(hit)this.onPhoto(hit.index);};
    canvas.addEventListener('pointerup',endDrag);
    canvas.addEventListener('pointercancel',endDrag);
    canvas.addEventListener('wheel',e=>{if(!this.started)return;e.preventDefault();this.zoom=clamp(this.zoom*Math.exp(-e.deltaY*.001),.6,2.2);this.lastInput=performance.now();this.dirty=true;},{passive:false});
    canvas.addEventListener('dblclick',()=>{this.angle=0;this.pitchOffset=0;this.zoom=1;this.angleV=this.pitchV=0;this.dirty=true;});
    canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','Home'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')this.angle-=.15;else if(e.key==='ArrowRight')this.angle+=.15;else if(e.key==='ArrowUp')this.pitchOffset=clamp(this.pitchOffset+.08,-.37,.67);else if(e.key==='ArrowDown')this.pitchOffset=clamp(this.pitchOffset-.08,-.37,.67);else if(e.key==='+'||e.key==='=')this.zoom=clamp(this.zoom*1.12,.6,2.2);else if(e.key==='-'||e.key==='_')this.zoom=clamp(this.zoom/1.12,.6,2.2);else{this.angle=0;this.pitchOffset=0;this.zoom=1;this.angleV=this.pitchV=0;}this.lastInput=performance.now();this.dirty=true;}if(e.key==='Enter'&&this.images.length)this.onPhoto(0);});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.contextLost=true;});
    canvas.addEventListener('webglcontextrestored',()=>{this.engine=createUpstreamRenderer(canvas,this.readState());this.contextLost=false;this.dirty=true;});
    this.update();this.resize();requestAnimationFrame(t=>this.frame(t));
  }
  ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
  update(){const state=this.readState(),key=JSON.stringify(WinterCore.treeStyle(state));if(key!==this.styleKey){this.styleKey=key;this.engine.update(state);}this.points={length:this.engine.stats().bodyPoints};this.dirty=true;}
  resize(){if(!this.canvas.clientWidth||!this.canvas.clientHeight)return;this.engine.resize();this.resizeOverlay();this.dirty=true;}
  resizeOverlay(){const {width,height}=this.engine.dimensions();if(this.overlay.width!==width||this.overlay.height!==height){this.overlay.width=width;this.overlay.height=height;}}
  setImages(images){this.images=images;this.dirty=true;}
  start(instant=false){this.started=true;this.elapsed=instant?12:0;this.clock=this.particleClock=this.galaxyClock=this.windOffset=this.pointerWind=0;this.angle=0;this.pitchOffset=0;this.zoom=1;this.angleV=this.pitchV=0;this.lastInput=performance.now();this.autoOn=true;this.dirty=true;this.onProgress(this.elapsed);}
  prepareIntro(){this.start(false);this.started=false;this.active=true;this.resize();this.render();}
  introPoint(u){const scale=this.readState().treeScale/100,r=3.72*(1-u)**.90,a=u*Math.PI*2*2.3+.35;return this.engine.project(Math.cos(a)*r*scale,Math.sin(a)*r*scale,.88+8.62*u*scale);}
  getIntroGuide(u=0){const p=this.introPoint(u),next=this.introPoint(Math.min(1,u+.0001)),box=this.canvas.getBoundingClientRect(),size=this.engine.dimensions(),sx=box.width/size.width,sy=box.height/size.height,dx=(next.x-p.x)*sx,dy=(next.y-p.y)*sy,length=Math.hypot(dx,dy)||1;return {point:{x:box.left+p.x*sx,y:box.top+p.y*sy},tangent:{x:dx/length,y:dy/length}};}
  getIntroTip(){return this.getIntroGuide(this.ease((this.elapsed-.5)/2.5)).point;}
  seek(t,clock){this.started=true;this.elapsed=Math.max(0,Math.min(12,t));if(Number.isFinite(clock)){const s=this.readState();this.clock=clock;this.particleClock=clock*s.particleSpeed/100;this.galaxyClock=clock*s.galaxySpeed/100;this.windOffset=clock*s.particleWind/100;this.pointerWind=0;}this.dirty=true;this.onProgress(this.elapsed);}
  drawOverlay(){
    this.resizeOverlay();const x=this.ctx,w=this.overlay.width,h=this.overlay.height,s=this.readState();x.clearRect(0,0,w,h);this.hits=[];
    if(this.started&&this.elapsed>=.5&&this.elapsed<4.0){const head=this.ease((this.elapsed-.5)/2.5),fade=1-this.ease((this.elapsed-3.1)/.8);x.strokeStyle=s.ribbonColor;x.lineWidth=Math.max(.7,h*.001);x.globalAlpha=fade;x.beginPath();for(let i=0;i<=Math.floor(head*350);i++){const p=this.introPoint(i/350);i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y);}const last=this.introPoint(head);x.lineTo(last.x,last.y);x.stroke();x.fillStyle='#fff2dc';x.shadowColor=s.ribbonColor;x.shadowBlur=h*.025;x.beginPath();x.arc(last.x,last.y,Math.max(1,h*.002),0,Math.PI*2);x.fill();x.shadowBlur=0;x.globalAlpha=1;}
    this.treeDecor(x,this.clock,this.elapsed);
    if(this.elapsed<7.6)return;const alpha=this.ease((this.elapsed-7.6)/1.1),rot=this.clock*.065,cos=Math.cos(rot),sin=Math.sin(rot);
    const positions=WinterCore.photoPositions(this.images.length);
    this.images.forEach((img,i)=>{if(!img)return;const scale=s.treeScale/100,p=positions[i],px=p.x*2.7*scale,py=p.z*2.7*scale,z=.88+(p.y*2.4-.88)*scale,q=this.engine.project(px*cos+py*sin,-px*sin+py*cos,z),pw=q.scale*.85*scale,ph=pw*1.2;x.save();x.globalAlpha=alpha;x.translate(q.x,q.y);x.rotate(Math.sin(i+1)*.07);x.fillStyle='#eeebe5';x.fillRect(-pw/2,-ph/2,pw,ph);const side=Math.min(img.naturalWidth,img.naturalHeight);x.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,-pw*.44,-ph*.44,pw*.88,pw*.88);x.restore();this.hits.push({x:q.x,y:q.y,w:pw,h:ph,index:i});});
  }
  render(options={}){const s=this.readState(),pitch=WinterCore.clamp(s.sceneTilt/100+this.pitchOffset,.055,1.12);this.engine.render(this.clock,{stage:this.started?this.elapsed:0,angle:this.angle,pitch,zoom:this.zoom,auto:this.autoOn,particleTime:this.particleClock,galaxyTime:this.galaxyClock,windOffset:this.windOffset,...options});this.drawOverlay();this.frames++;}
  draw(ctx,w,h,{elapsed=this.elapsed,clock=this.clock}={}){const before={elapsed:this.elapsed,clock:this.clock};try{this.elapsed=elapsed;this.clock=clock;this.render({width:w,height:h,angle:this.angle,pitch:WinterCore.clamp(this.readState().sceneTilt/100+this.pitchOffset,.055,1.12),zoom:this.zoom,auto:false});ctx.drawImage(this.canvas,0,0,w,h);ctx.drawImage(this.overlay,0,0,w,h);}finally{Object.assign(this,before);this.resize();this.render();}}
  getStats(){return {...this.engine.stats(),frames:this.frames,contextLost:!!this.contextLost,view:{angle:this.angle,pitchOffset:this.pitchOffset,zoom:this.zoom}};}
  frame(now){const dt=Math.min((now-(this.last||now))/1000,.08);this.last=now;if(!document.hidden&&this.active&&!this.contextLost){this.autoOn=now-this.lastInput>1500;if(this.started&&!this.paused){const s=this.readState();this.clock+=dt;this.particleClock+=dt*s.particleSpeed/100;this.galaxyClock+=dt*s.galaxySpeed/100;this.windOffset+=dt*(s.particleWind/100+this.pointerWind*.6);this.pointerWind*=Math.exp(-dt*3);if(!this.drag){this.angle+=this.angleV*dt;this.pitchOffset=WinterCore.clamp(this.pitchOffset+this.pitchV*dt,-.37,.67);this.angleV*=Math.exp(-3*dt);this.pitchV*=Math.exp(-3*dt);if(Math.abs(this.angleV)<.001)this.angleV=0;if(Math.abs(this.pitchV)<.001)this.pitchV=0;}if(this.elapsed<12){this.elapsed=Math.min(12,this.elapsed+dt*s.speed/100);this.onProgress(this.elapsed);}this.dirty=true;}if(this.dirty&&(!this.drawTime||now-this.drawTime>15)){this.render();this.drawTime=now;this.dirty=false;}}requestAnimationFrame(t=>this.frame(t));}
}
