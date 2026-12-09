// Paper becomes a stream of light; its last tangent is the tree's first one.
// This is an ephemeral canvas over the native 3D card and native tree, not a
// screenshot or a replacement scene. All coordinates are viewport CSS pixels.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const smoother=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10);};
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const color=(a,b,p)=>a.map((v,i)=>mix(v,b[i],p));
function point(c,t){const a=1-t;return {x:a*a*a*c[0].x+3*a*a*t*c[1].x+3*a*t*t*c[2].x+t*t*t*c[3].x,y:a*a*a*c[0].y+3*a*a*t*c[1].y+3*a*t*t*c[2].y+t*t*t*c[3].y};}
function random(seed=251224){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}

export class GiftBridge {
  constructor(options){this.options=options;this.elapsed=0;this.handed=false;this.finished=false;this.disposed=false;this.raf=0;this.flight=2.75;this.tail=.62;this.metrics={};}
  start(){
    document.body.classList.add('gift-bridging');
    this.options.prepareTree();
    this.host=document.getElementById('gift-transition');this.host.hidden=false;
    this.canvas=document.createElement('canvas');this.canvas.id='gift-bridge-canvas';this.canvas.setAttribute('aria-hidden','true');this.host.replaceChildren(this.canvas);this.ctx=this.canvas.getContext('2d');
    const r=this.options.cardRect()||{x:innerWidth*.36,y:innerHeight*.17,width:innerWidth*.28,height:innerHeight*.66,cx:innerWidth*.5,cy:innerHeight*.5};
    this.source={cx:r.cx/innerWidth,cy:r.cy/innerHeight,width:r.width/innerWidth,height:r.height/innerHeight};
    this.tone=rgb(this.options.color());this.paper=[244,234,212];this.sampleCover();
    const rand=random();this.particles=Array.from({length:innerWidth<600?450:850},(_,id)=>{
      const u=rand(),v=rand(),radius=Math.max(Math.abs(u-.5)*2,Math.abs(v-.5)*2),birth=.20+(1-radius)*.95+rand()*.47;
      return {id,u,v,birth,join:.44+rand()*.55,speed:.91+rand()*.08,size:.42+rand()*.96,phase:rand()*Math.PI*2,twist:(rand()-.5)*1.4,glow:rand()<.23};
    });
    this.resize=()=>{const ratio=Math.min(Math.max(1.5,devicePixelRatio||1),2,4096/Math.max(innerWidth,innerHeight));this.canvas.width=Math.round(innerWidth*ratio);this.canvas.height=Math.round(innerHeight*ratio);this.canvas.style.width=innerWidth+'px';this.canvas.style.height=innerHeight+'px';this.ctx.setTransform(ratio,0,0,ratio,0,0);this.options.resizeTree();};
    addEventListener('resize',this.resize);this.resize();this.last=performance.now();this.raf=requestAnimationFrame(t=>this.frame(t));
    return new Promise(resolve=>this.resolve=resolve);
  }
  sampleCover(){const src=this.options.cover();if(!src)return;this.image=new Image();this.image.onload=()=>{if(this.disposed)return;const c=document.createElement('canvas');c.width=64;c.height=90;const x=c.getContext('2d');x.drawImage(this.image,0,0,64,90);this.pixels=x.getImageData(0,0,64,90).data;};this.image.src=src;}
  sample(u,v){if(!this.pixels)return this.paper;const i=(Math.min(89,Math.floor(v*90))*64+Math.min(63,Math.floor(u*64)))*4;return [this.pixels[i],this.pixels[i+1],this.pixels[i+2]];}
  geometry(){
    const guide=this.options.guide(),w=innerWidth,h=innerHeight;
    const a={x:this.source.cx*w,y:this.source.cy*h},b=guide.point;
    const reach=Math.min(w*.19,h*.25,Math.max(90,Math.hypot(b.x-a.x,b.y-a.y)*.65));
    const c1={x:Math.min(w*(w/h<.85?.74:.95),a.x+w*.40),y:Math.max(h*.10,a.y-h*.40)},c2={x:b.x-guide.tangent.x*reach,y:b.y-guide.tangent.y*reach};
    return {curve:[a,c1,c2,b],guide,w,h};
  }
  progress(t){return smooth(t/this.flight);}
  pose(t,curve){const p=this.progress(t),center=point(curve,p);return {x:center.x,y:center.y,scale:mix(1,.025,smoother(t/1.95)),roll:Math.sin(p*Math.PI)*-.16,dissolve:smooth((t-.42)/1.25),color:this.options.color()};}
  glow(x,y,r,alpha,tone){if(alpha<=0)return;const c=this.ctx,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,249,232,${alpha})`);g.addColorStop(.19,`rgba(${tone.join(',')},${alpha*.46})`);g.addColorStop(1,`rgba(${tone.join(',')},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
  frame(now){
    if(this.disposed)return;
    if(this.options.reduced?.()){if(!this.handed){this.handed=true;this.options.onHandoff();}this.finish();return;}
    const dt=document.hidden?0:Math.min(.05,Math.max(0,(now-this.last)/1000));this.last=now;this.elapsed+=dt;
    const t=this.elapsed,g=this.geometry(),c=this.ctx,pose=this.pose(t,g.curve),dark=smooth((t-.12)/1.50),paper=1-smooth((t-1.10)/.50),radius=mix(2.3,.025,smoother(t/1.50));
    document.body.style.setProperty('--bridge-paper',String(1-dark));
    document.getElementById('card-scene').style.background=`radial-gradient(ellipse ${g.w*radius}px ${g.h*radius}px at ${pose.x}px ${pose.y}px,rgba(250,249,247,${paper}) 0%,rgba(250,249,247,${paper*.97}) 34%,rgba(250,249,247,${paper*.72}) 49%,rgba(250,249,247,${paper*.20}) 70%,rgba(250,249,247,0) 100%)`;
    this.options.cardPose(pose);
    c.clearRect(0,0,g.w,g.h);
    if(t>=this.flight&&!this.handed){this.handed=true;this.metrics.anchor={...g.guide.point};this.metrics.tangent={...g.guide.tangent};this.options.onHandoff();const actual=this.options.tip();this.metrics.receivedAt={...actual};this.metrics.handoffError=Math.hypot(actual.x-g.guide.point.x,actual.y-g.guide.point.y);}
    const drift=this.handed?this.options.tip():g.guide.point;
    let count=0;
    c.globalCompositeOperation='lighter';
    for(const mote of this.particles){
      const age=t-mote.birth;if(age<0)continue;
      const born=this.pose(mote.birth,g.curve),dx=(mote.u-.5)*this.source.width*g.w*born.scale,dy=(mote.v-.5)*this.source.height*g.h*born.scale;
      const from={x:born.x+dx*Math.cos(born.roll)-dy*Math.sin(born.roll),y:born.y+dx*Math.sin(born.roll)+dy*Math.cos(born.roll)};
      const joinTime=Math.min(this.flight-.03,mote.birth+mote.join),join=point(g.curve,this.progress(joinTime));
      let p,travel,alpha;
      if(age<mote.join){travel=smooth(age/mote.join);const bend=Math.sin(travel*Math.PI)*mote.twist*12;p={x:mix(from.x,join.x,travel)+bend,y:mix(from.y,join.y,travel)-Math.sin(travel*Math.PI)*(8+10*mote.size)};alpha=smooth(age/.12);}
      else{travel=this.progress(joinTime+(age-mote.join)*mote.speed);p=point(g.curve,travel);const jitter=Math.sin((t+mote.phase)*4.1)*3.2*(1-travel);p.x+=jitter;p.y+=Math.cos(mote.phase+t*3.4)*2.1*(1-travel);alpha=1;}
      const feed=smooth((travel-.74)/.26);p.x+=(drift.x-g.guide.point.x)*feed;p.y+=(drift.y-g.guide.point.y)*feed;
      const gone=joinTime+(age-mote.join)*mote.speed-this.flight;
      alpha*=1-smooth(gone/.24);alpha*=1-smooth((t-this.flight-.12)/.50);alpha*=1-.94*smooth((travel-.86)/.14);if(alpha<.005)continue;
      const tone=color(this.sample(mote.u,mote.v),color(this.tone,[255,245,217],.48),smooth(age/.65)).map(Math.round);
      const size=mote.size*(1.0-.25*smooth(age));c.fillStyle=`rgba(${tone.join(',')},${alpha*(.48+.24*Math.sin(mote.phase+t*3.1)**2)})`;
      c.beginPath();c.ellipse(p.x,p.y,size*(age<.25?1.7:1),size,Math.sin(mote.phase+t)*.5,0,Math.PI*2);c.fill();if(mote.glow)this.glow(p.x,p.y,5+size*3,alpha*.19,tone);count++;
    }
    if(!this.handed){
      const head=point(g.curve,this.progress(t)),visibility=smooth((t-.40)/.65);
      for(let strand=0;strand<3;strand++){
        c.beginPath();for(let i=0;i<=60;i++){const age=i/60*(.76+strand*.045),stamp=Math.max(0,t-age),u=this.progress(stamp),p=point(g.curve,u),j=Math.sin(u*34+strand*2.1)*(.7+strand*.35)*Math.sin(i/60*Math.PI);i?c.lineTo(p.x+j,p.y+j*.3):c.moveTo(p.x,p.y);}
        c.strokeStyle=`rgba(${this.tone.join(',')},${visibility*(.42-strand*.09)})`;c.lineWidth=1.1-strand*.22;c.stroke();
      }
      this.glow(head.x,head.y,19,visibility*.48,this.tone);c.fillStyle=`rgba(255,242,220,${visibility})`;c.beginPath();c.arc(head.x,head.y,mix(2.5,Math.max(1,g.h*.002),smooth(t/this.flight)),0,Math.PI*2);c.fill();this.metrics.head=head;
    }
    c.globalCompositeOperation='source-over';this.metrics={...this.metrics,elapsed:t,particles:count,card:pose,paperOpacity:1-dark,handed:this.handed};
    if(t>=this.flight+this.tail){this.finish();return;}this.raf=requestAnimationFrame(t=>this.frame(t));
  }
  getStats(){return {...this.metrics,flight:this.flight,active:!this.disposed};}
  clean(){cancelAnimationFrame(this.raf);removeEventListener('resize',this.resize);this.options.cardPose(null);document.body.classList.remove('gift-bridging');document.body.style.removeProperty('--bridge-paper');document.getElementById('card-scene').style.removeProperty('background');if(this.host){this.host.hidden=true;this.host.replaceChildren();}if(this.image)this.image.onload=null;this.pixels=null;}
  finish(){if(this.disposed)return;this.disposed=true;this.finished=true;this.clean();this.resolve?.(true);}
  cancel(){if(this.disposed)return;this.disposed=true;this.clean();this.resolve?.(false);}
}
