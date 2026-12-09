// Keep controls inside the browser's visual viewport and CSS safe areas.
export class ViewportLayout {
  constructor(){
    this.probe=document.createElement('div');this.probe.setAttribute('aria-hidden','true');
    this.probe.style.cssText='position:fixed;bottom:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    document.body.append(this.probe);
    this.schedule=()=>{if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.update();});};
    for(const name of ['resize','orientationchange','pageshow'])window.addEventListener(name,this.schedule,{passive:true});
    for(const name of ['resize','scroll'])window.visualViewport?.addEventListener(name,this.schedule,{passive:true});
    document.fonts?.ready.then(this.schedule);this.update();
  }
  update(){
    const vv=window.visualViewport,height=window.innerHeight,top=Number(vv?.offsetTop)||0;
    const visible=Number(vv?.height)||height,bottom=Math.min(height,top+visible);
    const mobile=matchMedia('(max-width:767px)').matches,computed=getComputedStyle(this.probe);
    const safeBottom=parseFloat(computed.paddingBottom)||0,safeTop=parseFloat(computed.paddingTop)||0;
    const gap=Math.max(mobile?18:24,safeBottom),origin=this.probe.getBoundingClientRect().bottom;
    const offset=gap+Math.max(0,origin-bottom),style=document.documentElement.style;
    style.setProperty('--ui-dock-bottom',offset+'px');
    style.setProperty('--ui-visible-height',Math.max(1,Math.min(visible,bottom-top))+'px');
    style.setProperty('--ui-visible-top',top+'px');style.setProperty('--ui-safe-top',safeTop+'px');
    this.stats={height,visibleHeight:visible,visibleBottom:bottom,dockBottom:offset,safeTop,safeBottom};
  }
  getStats(){return {...this.stats};}
}
