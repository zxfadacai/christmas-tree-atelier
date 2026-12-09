/* Particle choreography for the full-screen tree. Geometry builds on credited MIT helpers. */
var WinterTree = class {
  constructor(canvas,readState,onProgress,onPhoto){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.readState=readState;this.onProgress=onProgress;this.onPhoto=onPhoto;
    this.elapsed=0;this.clock=0;this.started=false;this.paused=matchMedia('(prefers-reduced-motion: reduce)').matches;this.angle=0;this.images=[];this.hits=[];this.dirty=true;this.last=0;this.active=true;this.drag=null;this.glows=new Map();
    this.resize=()=>{const r=canvas.getBoundingClientRect();this.w=r.width;this.h=r.height;const d=Math.min(devicePixelRatio||1,1.7);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);this.ctx.setTransform(d,0,0,d,0,0);this.dirty=true;};
    this.observer=new ResizeObserver(this.resize);this.observer.observe(canvas);this.update();
    canvas.addEventListener('pointerdown',e=>{if(this.elapsed<5)return;this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:this.angle,moved:false};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{if(!this.drag)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(Math.abs(dx)>5){this.drag.moved=true;this.angle=this.drag.angle+dx*.008;this.dirty=true;}if(Math.abs(dy)>15)this.drag.moved=true;});
    canvas.addEventListener('pointerup',e=>{const d=this.drag;this.drag=null;if(!d||d.moved)return;const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const hit=this.hits.find(p=>Math.abs(p.x-x)<p.w*.6&&Math.abs(p.y-y)<p.h*.6);if(hit)this.onPhoto(hit.index);});
    canvas.addEventListener('pointercancel',()=>{this.drag=null;});canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();this.angle+=e.key==='ArrowLeft'?-.15:.15;this.dirty=true;}if(e.key==='Enter'&&this.images.length)this.onPhoto(0);});
    requestAnimationFrame(t=>this.frame(t));
  }
  update(){
    const s=this.readState(),key=[s.shape,s.ornaments].join(':');this.dirty=true;if(this.geometryKey===key)return;this.geometryKey=key;
    const r=WinterCore.rng(251225);this.points=[];const count=12000+s.ornaments*235;
    for(let i=0;i<count;i++){
      const p=WinterCore.treePoint(r,s.shape),n=p.y/3.7;
      const tier=.70+.30*Math.pow(Math.abs(Math.sin(n*Math.PI*10.5)),.7);
      if(s.shape==='spiral'){const q=WinterCore.spiralPoint(n,5,.015);p.x=q.x+(r()-.5)*.13;p.z=q.z+(r()-.5)*.13;}
      else if(n<.88){
        // Fine curved skirts give the dust a branching silhouette instead of a solid cone.
        const layer=Math.floor(n*15),origin=(layer+.7)/15,rr=Math.min(1,Math.hypot(p.x,p.z)/(1.38*(1-n)+.001));
        const radius=1.40*(1-origin)*(.18+.82*Math.sqrt(r()));
        const angle=r()*Math.PI*2;p.x=Math.cos(angle)*radius;p.z=Math.sin(angle)*radius;
        p.y=origin*3.7-Math.pow(radius/(1.40*(1-origin)+.001),1.5)*(.17+origin*.03)+(r()-.5)*.10*Math.sqrt(1-origin);
        if(s.shape==='fir'){p.x*=.85+.15*tier;p.z*=.85+.15*tier;p.y+=(1-rr)*.09;}
      }
      this.points.push({...p,scatterX:(r()-.5)*7,scatterZ:(r()-.5)*7,scatterY:r()*1.1+1.25,phase:r()*Math.PI*2,size:.25+r()*.9});
    }
    this.ribbonDust=Array.from({length:2400},()=>({t:r(),j:(r()-.5)*.045,k:(r()-.5)*.045,alpha:r(),size:.3+r()*.65}));
  }
  start(instant=false){this.started=true;this.elapsed=instant?12:0;this.angle=0;this.dirty=true;this.onProgress(this.elapsed);}
  seek(t){this.started=true;this.elapsed=t;this.dirty=true;this.onProgress(t);}
  setImages(images){this.images=images;this.dirty=true;}
  glow(color){if(this.glows.has(color))return this.glows.get(color);const c=document.createElement('canvas');c.width=c.height=80;const x=c.getContext('2d'),g=x.createRadialGradient(40,40,0,40,40,40);g.addColorStop(0,color);g.addColorStop(.05,color+'ee');g.addColorStop(.20,color+'54');g.addColorStop(1,color+'00');x.fillStyle=g;x.fillRect(0,0,80,80);this.glows.set(color,c);return c;}
  ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
  gift(ctx,x,y,size,alpha=1){ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;ctx.fillStyle='#c3afb8';ctx.fillRect(-size*.46,-size*.26,size*.76,size*.68);ctx.fillStyle='#eadde4';ctx.beginPath();ctx.moveTo(-size*.46,-size*.26);ctx.lineTo(-size*.14,-size*.46);ctx.lineTo(size*.60,-size*.46);ctx.lineTo(size*.30,-size*.26);ctx.closePath();ctx.fill();ctx.fillStyle='#938492';ctx.beginPath();ctx.moveTo(size*.30,-size*.26);ctx.lineTo(size*.60,-size*.46);ctx.lineTo(size*.60,size*.21);ctx.lineTo(size*.30,size*.42);ctx.closePath();ctx.fill();ctx.fillStyle='#efcfda';ctx.fillRect(-size*.12,-size*.26,size*.11,size*.68);ctx.strokeStyle='#f2d4df';ctx.lineWidth=size*.065;ctx.lineCap='round';ctx.beginPath();ctx.ellipse(-size*.12,-size*.58,size*.19,size*.1,.5,0,Math.PI*2);ctx.ellipse(size*.18,-size*.58,size*.22,size*.10,-.5,0,Math.PI*2);ctx.stroke();ctx.restore();}
  draw(ctx,w,h,{elapsed=this.elapsed,clock=this.clock,angle=this.angle,poster=false}={}){
    const s=this.readState(),mobile=w<700;ctx.fillStyle='#08080c';ctx.fillRect(0,0,w,h);this.hits=[];
    const completed=this.ease((elapsed-8.6)/1.8),height=Math.min(h*(mobile?.48:.65),mobile?470:690),unit=height/4;
    const cx=w*(mobile?.5:.5-completed*.11),base=h*(mobile?.65:.82),cos=Math.cos(angle),sin=Math.sin(angle);
    const project=p=>{const x=p.x*cos+p.z*sin,z=-p.x*sin+p.z*cos,d=8/(8-z*.35);return{x:cx+x*unit*d,y:base-(p.y+z*.075)*unit*d,z,d};};
    const light=s.light,white=s.theme==='moon'?'#eff7ff':s.theme==='forest'?'#fff2db':'#fff0f7';
    // Quiet, deterministic background. The tree owns the light and color.
    const sr=WinterCore.rng(66);ctx.fillStyle='#e2d9e8';for(let i=0;i<s.snow*5;i++){const x=sr()*w,y=(sr()*h+clock*(2+sr()*3))%h,r=.3+sr()*.5;ctx.globalAlpha=.05+sr()*.2;ctx.fillRect(x,y,r,r);}ctx.globalAlpha=1;
    const formation=this.ease((elapsed-4.1)/2.7),treeAlpha=this.ease((elapsed-4.1)/1.5);
    if(!this.started&&elapsed===0)return;
    // The first light climbs a loose spiral, then opens out into a disc of dust.
    if(elapsed>.65&&elapsed<4.15){const progress=this.ease((elapsed-.65)/2.45),fade=1-this.ease((elapsed-3.1)/.8);ctx.globalAlpha=fade;ctx.lineWidth=.75;ctx.strokeStyle=light;ctx.beginPath();let last;
      for(let i=0;i<=160*progress;i++){const t=i/160,p=project(WinterCore.spiralPoint(t,2.25,.06));if(!i)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);last=p;}ctx.stroke();if(last){const g=unit*.65;ctx.drawImage(this.glow(light),last.x-g/2,last.y-g/2,g,g);ctx.fillStyle=white;ctx.beginPath();ctx.arc(last.x,last.y,unit*.028,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
    if(elapsed>3.05&&elapsed<5.2){const spread=this.ease((elapsed-3.05)/.65),fade=1-this.ease((elapsed-4.05)/1.1);ctx.fillStyle=light;const dr=WinterCore.rng(444);for(let i=0;i<2600;i++){const a=dr()*Math.PI*2,r=Math.sqrt(dr())*(.2+spread*2.3),p=project({x:Math.cos(a)*r,y:2.3+(dr()-.5)*.25,z:Math.sin(a)*r});ctx.globalAlpha=fade*(.08+dr()*.4);ctx.fillRect(p.x,p.y,.65,.65);}ctx.globalAlpha=1;}
    if(treeAlpha>0){
      const ground=ctx.createRadialGradient(cx,base+unit*.05,0,cx,base+unit*.05,unit*1.6);ground.addColorStop(0,light+'18');ground.addColorStop(.35,light+'05');ground.addColorStop(1,light+'00');ctx.save();ctx.translate(cx,base);ctx.scale(1,.17);ctx.fillStyle=ground;ctx.translate(-cx,-base);ctx.fillRect(cx-unit*2,base-unit*2,unit*4,unit*4);ctx.restore();
      const ribbon=s.ribbon?this.ease((elapsed-6.6)/2.3):0;
      const ribbonPass=front=>{if(ribbon<=0)return;ctx.save();ctx.lineJoin='round';ctx.lineCap='round';for(const [width,alpha,color]of [[unit*.055,.08*s.ribbonGlow/75,s.ribbonColor],[unit*.018,.22*s.ribbonGlow/75,s.ribbonColor],[unit*.0035,.72*s.ribbonGlow/75,white]]){ctx.strokeStyle=color;ctx.lineWidth=width*s.ribbonWidth/70;ctx.globalAlpha=Math.min(1,alpha);ctx.beginPath();let pen=false;for(let i=0;i<=Math.floor(260*ribbon);i++){const t=.025+i/260*.94,p=project(WinterCore.spiralPoint(t,s.ribbonLoops,.10));if((p.z>0)===front){if(pen)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);pen=true;}else pen=false;}ctx.stroke();}
        ctx.fillStyle=s.ribbonColor;for(const dust of this.ribbonDust){if(dust.t>ribbon)continue;const p=WinterCore.spiralPoint(.025+dust.t*.94,s.ribbonLoops,.10);p.x+=dust.j*s.ribbonWidth/70;p.y+=dust.k*s.ribbonWidth/70;const q=project(p);if((q.z>0)!==front)continue;ctx.globalAlpha=Math.min(1,(.12+dust.alpha*.7)*s.ribbonGlow/75);const size=dust.size*unit/150;ctx.fillRect(q.x,q.y,size,size);}ctx.restore();};
      ribbonPass(false);
      // Additive-looking fine points, with a soft stepped outline instead of large ornaments.
      let tint='';for(const p of this.points){const pt=formation<1?{x:p.scatterX*(1-formation)+p.x*formation,y:p.scatterY*(1-formation)+p.y*formation,z:p.scatterZ*(1-formation)+p.z*formation}:p;const q=project(pt),twinkle=.80+.20*Math.sin(clock*1.15+p.phase),alpha=treeAlpha*(.26+p.seed*.7)*twinkle;
        const color=p.seed>.82?light:p.seed>.1?s.bodyColor:'#b991aa';if(tint!==color){ctx.fillStyle=color;tint=color;}ctx.globalAlpha=Math.min(1,alpha*s.brightness/100);const size=p.size*unit/110*q.d*s.pointSize/72;ctx.fillRect(q.x,q.y,size,size);
        if(p.seed>.996&&s.glow>0){ctx.globalAlpha=alpha*.22*s.glow/48;const g=unit*.075*(.6+s.glow/100);ctx.drawImage(this.glow(light),q.x-g/2,q.y-g/2,g,g);}
      }ctx.globalAlpha=1;ribbonPass(true);
      const pr=this.ease((elapsed-7.5)/1.3);if(pr>0){const positions=WinterCore.photoPositions(s.photos.length).map((p,i)=>({...project(p),index:i})).sort((a,b)=>a.z-b.z);for(const q of positions){const img=this.images[q.index];if(!img)continue;const pw=unit*.39*q.d,ph=pw*1.2;ctx.globalAlpha=pr*(q.z<0?.55:1);ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.sin(q.index+1)*.09);ctx.fillStyle='#eeece7';ctx.fillRect(-pw/2,-ph/2,pw,ph);const sw=img.naturalWidth,sh=img.naturalHeight,m=Math.min(sw,sh);ctx.drawImage(img,(sw-m)/2,(sh-m)/2,m,m,-pw*.44,-ph*.44,pw*.88,pw*.88);ctx.restore();this.hits.unshift({x:q.x,y:q.y,w:pw,h:ph,index:q.index});}ctx.globalAlpha=1;}
      const top=s.topper==='none'?0:this.ease((elapsed-8.3)/1.1);if(top>0){const center=project({x:0,y:4.0,z:0}),r=unit*.16*s.topperSize/95;ctx.globalAlpha=top*s.topperGlow/150;ctx.drawImage(this.glow(s.topperColor),center.x-r*2.5,center.y-r*2.5,r*5,r*5);ctx.globalAlpha=top;ctx.strokeStyle=s.topperColor;ctx.lineWidth=unit*.006;
        if(s.topper==='star'){ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.42:r;ctx.lineTo(center.x+Math.cos(a)*rr,center.y+Math.sin(a)*rr);}ctx.closePath();ctx.stroke();}
        else{ctx.fillStyle=s.topperColor;const hr=WinterCore.rng(98);for(let i=0;i<1300;i++){const t=hr()*Math.PI*2,a=16*Math.sin(t)**3/17,b=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/17,fill=i<350?1:Math.sqrt(hr());const scatter=(hr()-.5)*.06;ctx.globalAlpha=top*(.20+hr()*.65);ctx.fillRect(center.x+(a*fill+scatter)*r,center.y+(b*fill+scatter)*r,.45+hr()*.6,.45+hr()*.6);}}ctx.globalAlpha=1;
      }
      this.gift(ctx,cx,base+unit*.065,unit*.09,.8);
    }
    if(poster)return {x:w*.65,y:h*.31,width:w*.27};
  }
  frame(now){const dt=Math.min((now-(this.last||now))/1000,.035);this.last=now;if(!document.hidden&&this.active&&this.w&&this.h){if(this.started&&!this.paused){this.clock+=dt;if(this.elapsed<12){this.elapsed=Math.min(12,this.elapsed+dt*this.readState().speed/100);this.onProgress(this.elapsed);}if(this.readState().rotate&&this.elapsed>6&&!this.drag)this.angle+=dt*.04;this.dirty=true;}if(this.dirty&&(!this.drawTime||now-this.drawTime>32)){this.draw(this.ctx,this.w,this.h);this.drawTime=now;this.dirty=false;}}requestAnimationFrame(t=>this.frame(t));}
};
