// Extract the repository's actual WebGL renderer. The original file is kept
// unchanged beside the generated module, so the adaptation can be inspected.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
require('./prepare-reference-tree.cjs');
const dir=path.join(__dirname,'../third_party/pink-gold-tree');
const original=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const shaders={};let runtime='';
for(const m of original.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
 const id=m[1].match(/id="([^"]+)"/);if(id)shaders[id[1]]=m[2].trimStart();else runtime=m[2];
}
function change(source,from,to){if(!source.includes(from))throw Error('Upstream anchor changed: '+from.slice(0,70));return source.replace(from,to);}
const start=runtime.indexOf('let gl,prog,'),end=runtime.indexOf('function frame(now)');
if(start<0||end<0)throw Error('Missing renderer boundaries');
let body=runtime.slice(start,end);
body=change(body,"const TAU=Math.PI*2,HEIGHT=9.5,TURNS=4.85,BASE_R=3.72,BOTTOM=.88;","const TAU=Math.PI*2,HEIGHT=9.5,BASE_R=3.72,BOTTOM=.88; let TURNS=4.85;");
body=change(body,"const mobile=matchMedia('(pointer:coarse)').matches || Math.min(innerWidth,innerHeight)<650;","const mobile=matchMedia('(pointer:coarse)').matches || matchMedia('(max-width:767px)').matches;");
body=change(body,'const isPortraitPhone=()=>mobile&&innerHeight>innerWidth*1.1;',"const isPortraitPhone=()=>matchMedia('(max-width:767px)').matches&&canvas.clientHeight>canvas.clientWidth*1.1;");
body=change(body,'const defaultDistance=()=>isPortraitPhone()?20.7:23;','const defaultDistance=()=>isPortraitPhone()?23.0:31.45;');
body=change(body,'let targetZ=isPortraitPhone()?5.15:4.1;','let targetZ=isPortraitPhone()?5.55:4.2;');
const arcStart=body.indexOf('const gridN=1600,'),arcEnd=body.indexOf('\n',arcStart);
body=body.slice(0,arcStart)+`const gridN=1600,arc=new Float64Array(gridN+1);let arcMax=0;
function rebuildArc(){let x=helix(0),last=[x[0]*Math.cos(x[1]),x[0]*Math.sin(x[1]),x[2]],c=0;arc[0]=0;for(let i=1;i<=gridN;i++){let[r,a,z]=helix(i/gridN),p=[r*Math.cos(a),r*Math.sin(a),z];c+=Math.hypot(p[0]-last[0],p[1]-last[1],p[2]-last[2]);arc[i]=c;last=p;}arcMax=c;}
rebuildArc();`+body.slice(arcEnd);
body=change(body,"function buildQuality(){const scale=","function buildQuality(){const density=1;const scale=density*(");
body=change(body,"(mobile?.57:.90);let t=performance.now();","(mobile?.57:.90));qualityScale=scale;let t=performance.now();");
body=change(body,'const data=buildParticles(scale);particleCount=data.length/10;','rawData=buildParticles(scale);const data=applyStyle(rawData);particleCount=data.length/10;');
const resizeStart=body.indexOf('function resize(){');
body=body.slice(0,resizeStart)+`function sizeTo(w,h){w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));if(w===renderW&&h===renderH)return;canvas.width=w;canvas.height=h;renderW=w;renderH=h;targets(w,h);}
function resize(){const rect=canvas.getBoundingClientRect(),dpr=Math.min(Math.max(devicePixelRatio||1,2),2.5),cap=3840,scale=Math.min(1,cap/Math.max(rect.width*dpr,rect.height*dpr));sizeTo(rect.width*dpr*scale,rect.height*dpr*scale);}
`;
// Keep the source's complete draw passes, including its particle kinds, two
// ribbon tracks, HDR target, threshold, two blur passes and final tone mapping.
const drawStart=runtime.indexOf('  let mvp=matrix(',end),drawEnd=runtime.indexOf('  if(++frameNum',drawStart);
let draw=runtime.slice(drawStart,drawEnd);
draw=change(draw,'let mvp=matrix(renderW/renderH),ps=',`const viewPitch=Math.min(1.12,Math.max(0.055,options.pitch??style.sceneTilt/100)),viewZoom=Math.min(2.2,Math.max(0.6,options.zoom??1));let mvp=matrix(renderW/renderH,viewPitch,viewZoom);for(let i=0;i<16;i+=4)mvp[i]+=.03*mvp[i+3];lastMVP=mvp;let ps=`);
draw=change(draw,"f1(prog,'u_pixel_scale',ps);gl.bindVertexArray",`f1(prog,'u_pixel_scale',ps);f1(prog,'u_stage',stage);f1(prog,'u_topper',style.topper==='none'?0:style.topper==='heart'?2:1);f1(prog,'u_topglow',style.topperGlow/65);gl.uniform3fv(uniform(prog,'u_top_tint'),topTint());gl.bindVertexArray`);
draw=change(draw,"f1(ribbonProg,'u_time',elapsed);gl.bindVertexArray",`f1(ribbonProg,'u_time',elapsed);f1(ribbonProg,'u_stage',stage);f1(ribbonProg,'u_ribbon_gain',style.ribbon?style.ribbonGlow/75:0);gl.uniform3fv(uniform(ribbonProg,'u_ribbon_tint'),tint(style.ribbonColor,'#eeb9d5'));gl.bindVertexArray`);
// New uniforms default to identity in the video preset. The original rendering
// expressions remain intact for that preset.
shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'uniform float u_time;','uniform float u_time;\nuniform float u_stage;');
shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'uniform float u_stage;','uniform float u_stage;uniform float u_tree_scale,u_sample_scale;');
shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'    vec4 clip = u_mvp * vec4(p, 1.0);',`    bool treePart=kind==1||kind==2||kind==3||kind==8||kind==11||(kind==10&&p.z>.5);
    float assembly=smoothstep(4.0+fract(in_phase)*.3,7.15+fract(in_phase)*.3,u_stage);
    if(treePart&&assembly<1.){float a=in_phase*5.+u_time*.25;float r=4.+fract(in_phase*13.)*5.;p=mix(vec3(cos(a)*r,sin(a)*r,4.5+sin(in_phase)*.3),p,assembly);}
    if(treePart||kind==9){p.xy*=u_tree_scale;p.z=.88+(p.z-.88)*u_tree_scale;}
    vec4 clip = u_mvp * vec4(p, 1.0);`);
shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'    float sz = in_size * u_pixel_scale / max(clip.w, 0.1);','    float sz = in_size * u_pixel_scale / max(clip.w, 0.1);if(treePart||kind==9)sz*=u_tree_scale;');
shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'gl_PointSize = clamp(sz, 1.5, max_size);','gl_PointSize = clamp(sz, 1.5*u_sample_scale, max_size*u_sample_scale);');
shaders.RIBBON_VS=change(shaders.RIBBON_VS,'uniform float u_time;','uniform float u_time;uniform float u_tree_scale;');
shaders.RIBBON_VS=change(shaders.RIBBON_VS,'    vec4 clip = u_mvp * vec4(p, 1.0);','    p.xy*=u_tree_scale;p.z=.88+(p.z-.88)*u_tree_scale;\n    vec4 clip = u_mvp * vec4(p, 1.0);');
shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'    v_color = in_color;',`    v_color = in_color;
    if(treePart)v_color*=smoothstep(3.2,4.2,u_stage);
    else if(kind!=9)v_color*=smoothstep(2.9,4.,u_stage);`);
shaders.PARTICLE_FS=change(shaders.PARTICLE_FS,'uniform float u_time;','uniform float u_time;\nuniform float u_stage,u_topper,u_topglow;uniform vec3 u_top_tint;');
shaders.PARTICLE_FS=change(shaders.PARTICLE_FS,'        frag = vec4(star5_emission(p,u_time),1.0);',`        vec3 emitted=star5_emission(p,u_time);
        if(u_topper>1.5){vec2 q=vec2(p.x,-p.y)*1.55;q.y+=.17;float a=dot(q,q)-.72;float f=a*a*a-q.x*q.x*q.y*q.y*q.y;float aa=max(fwidth(f),.006);float cover=1.-smoothstep(-aa,aa,f);float center=exp(-dot(q,q)*3.);emitted=mix(vec3(3.55,2.26,.75),vec3(9.5,8.6,6.8),center)*cover+vec3(.3,.2,.12)*exp(-abs(f)*7.);}
        emitted*=u_top_tint*mix(.35,1.,u_topglow)*smoothstep(8.2,9.4,u_stage)*step(.5,u_topper);
        frag = vec4(emitted,1.0);`);
shaders.RIBBON_FS=change(shaders.RIBBON_FS,'uniform float u_time;','uniform float u_time;\nuniform float u_stage,u_ribbon_gain;uniform vec3 u_ribbon_tint;');
shaders.RIBBON_FS=change(shaders.RIBBON_FS,'    frag = vec4(v_color * intensity, intensity);','    float reveal=u_stage>=8.9?1.0:smoothstep(v_progress-.01,v_progress+.01,smoothstep(6.3,8.9,u_stage));\n    intensity*=u_ribbon_gain*reveal;\n    frag = vec4(v_color * u_ribbon_tint * intensity, intensity);');
const extension=require('./extend-snow.cjs')({body,draw,shaders,change});body=extension.body;draw=extension.draw;
draw=change(draw,"f1(prog,'u_stage',stage);","f1(prog,'u_stage',stage);f1(prog,'u_tree_scale',style.treeScale/100);f1(prog,'u_sample_scale',sampleScale);");
draw=change(draw,"f1(ribbonProg,'u_stage',stage);","f1(ribbonProg,'u_stage',stage);f1(ribbonProg,'u_tree_scale',style.treeScale/100);");
const ribbonDraw=draw.indexOf('  gl.useProgram(ribbonProg);'),ribbonDrawEnd=draw.indexOf('\n',ribbonDraw);
if(ribbonDraw<0)throw Error('Missing ribbon draw pass');
draw=draw.slice(0,ribbonDraw)+`  if(style.treeModel==='ribbon'){${draw.slice(ribbonDraw,ribbonDrawEnd)}}else referenceTree.draw({mvp,pixelScale:ps,pixelDensity:sampleScale,time:elapsed,stage,style,yaw});`+draw.slice(ribbonDrawEnd);
body=body.replaceAll('w>>2','w>>1').replaceAll('h>>2','h>>1');
draw=change(draw,"f2(blurProg,'u_step',1/bloomA.w,0);","f2(blurProg,'u_step',2*sampleScale/bloomA.w,0);");
draw=change(draw,"f2(blurProg,'u_step',0,1/bloomA.h);","f2(blurProg,'u_step',0,2*sampleScale/bloomA.h);");
const extra=fs.readFileSync(path.join(__dirname,'upstream-adapter.txt'),'utf8');
const output=`// Adapted directly from zhufeng13579-lab/Pink-Gold-Christmas-Tree/index.html.
// Unmodified upstream and README are retained in this directory. No MIT claim.
// Upstream SHA256: ${crypto.createHash('sha256').update(original).digest('hex')}
import {createReferenceTreePass} from '../reference-tree/tree.js';
const SHADERS=${JSON.stringify(shaders)};
export function createUpstreamRenderer(canvas,initialStyle){
let style={...initialStyle},rawData,qualityScale=.9,lastMVP,referenceTree,stage=12,particleTime=0,galaxyTime=0,windOffset=0;
const status={textContent:''},nodes=new Map();const $=id=>{if(!nodes.has(id))nodes.set(id,{textContent:SHADERS[id]||'',value:'',setAttribute(){}});return nodes.get(id);};
function fail(message){throw Error(message);}
${body}
${extra}
function render(time,options={}){elapsed=time;particleTime=options.particleTime??time;galaxyTime=options.galaxyTime??time;windOffset=options.windOffset??0;stage=options.stage??12;yaw=-Math.PI/2+(options.angle||0)+(style.rotate&&options.auto!==false?time*.065:0);if(options.width)sizeTo(options.width,options.height);else resize();const sampleScale=renderH/Math.max(1,canvas.clientHeight||renderH);bloomStrength=.44*style.glow/65;exposure=.90;${draw}}
TURNS=4.85;rebuildArc();setup();particleCapacity=rawData.byteLength;referenceTree=createReferenceTreePass(gl);update(style);
return {render,resize,update,project,dimensions:()=>({width:renderW,height:renderH}),view:()=>({yaw,pitch,distance,targetZ:isPortraitPhone()?5.55:4.2,mvp:lastMVP?Array.from(lastMVP):null}),stats:()=>({renderer:'WebGL2',implementation:'Pink-Gold-Christmas-Tree',treeSource:style.treeModel==='spruce'?'圣诞树代码.html':'Pink-Gold-Christmas-Tree',treeModel:style.treeModel,treeScale:style.treeScale,bodyPalette:referenceTree.stats().bodyPalette,treeBounds:[project(0,0,.88),project(0,0,.88+8.62*style.treeScale/100)],pointCount:particleCount+(style.treeModel==='spruce'?referenceTree.stats().bodyPoints:0),bodyPoints:style.treeModel==='spruce'?referenceTree.stats().bodyPoints:bodyPoints,snowCount,groundSnowCount,snowSamples:currentSnowSamples(),particleTime,galaxyTime,windOffset,quality,clock:elapsed,hdr:mainTarget&&bloomReady,bloom:bloomReady,renderSize:{width:renderW,height:renderH},bloomSize:bloomA?{width:bloomA.w,height:bloomA.h}:null,distance,pitch,camera:{yaw,pitch,distance,targetZ:isPortraitPhone()?5.55:4.2,mvp:lastMVP?Array.from(lastMVP):null}}),dispose};
}
`;
fs.writeFileSync(path.join(dir,'renderer.js'),output);console.log('Prepared upstream renderer with 8 source shaders.');
