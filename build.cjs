const fs = require('node:fs');
const path = require('node:path');
const here = __dirname;
const root = path.join(here, 'build');
fs.mkdirSync(root, {recursive:true});
require('./research/prepare-upstream-tree.cjs');
let html = fs.readFileSync(path.join(here, 'template.html'), 'utf8');
const sceneControls=fs.readFileSync(path.join(here,'scene-controls.html'),'utf8');
html=html.replace('<!-- INLINE_SCENE_CONTROLS -->',()=>sceneControls);
const css = fs.readFileSync(path.join(here, 'style.css'), 'utf8');
const core = fs.readFileSync(path.join(here, 'core.js'), 'utf8');
const app = fs.readFileSync(path.join(here, 'app.js'), 'utf8');
const scene = fs.readFileSync(path.join(here, 'scene.js'), 'utf8');
const paintVendor = path.join(here, 'third_party/paint-card/vendor/three.module.min.js');
const paintAddons = path.join(here, 'third_party/paint-card/addons/postprocessing');
const gpu = require('esbuild').buildSync({entryPoints:[path.join(here,'renderers.js')],bundle:true,format:'iife',globalName:'WinterGL',alias:{'three':paintVendor,'@/lib':path.join(here,'third_party/christmas-cards/upstream/src/lib'),'three/addons/postprocessing/EffectComposer.js':path.join(paintAddons,'EffectComposer.js'),'three/addons/postprocessing/OutputPass.js':path.join(paintAddons,'OutputPass.js'),'three/addons/postprocessing/RenderPass.js':path.join(paintAddons,'RenderPass.js'),'three/addons/postprocessing/ShaderPass.js':path.join(paintAddons,'ShaderPass.js'),'three/addons/postprocessing/UnrealBloomPass.js':path.join(paintAddons,'UnrealBloomPass.js')},minify:true,legalComments:'none',write:false,target:'es2022'}).outputFiles[0].text;
const fontAsset=(base)=>{const w2=path.join(here,base+'.woff2');if(fs.existsSync(w2))return{data:'data:font/woff2;base64,'+fs.readFileSync(w2).toString('base64'),format:'woff2'};return{data:'data:font/ttf;base64,'+fs.readFileSync(path.join(here,base+'.ttf')).toString('base64'),format:'truetype'};};
const fPinyon=fontAsset('third_party/fonts/PinyonScript-Regular');
const fLetter=fontAsset('third_party/fonts/LongCang-Regular');
const fCaveat=fontAsset('third_party/fonts/Caveat-Variable');
const fKai=fontAsset('third_party/fonts/LXGWZhenKaiSlabGB-Regular');
const fXiao=fontAsset('third_party/fonts/Xiaolai-Regular');
const fYozai=fontAsset('third_party/fonts/Yozai-Regular');
const inlineCss=()=>css.replaceAll('INLINE_FONT_FORMAT',fPinyon.format).replaceAll('INLINE_LETTER_FORMAT',fLetter.format).replaceAll('INLINE_CAVEAT_FORMAT',fCaveat.format).replaceAll('INLINE_KAI_FORMAT',fKai.format).replaceAll('INLINE_XIAO_FORMAT',fXiao.format).replaceAll('INLINE_YOZAI_FORMAT',fYozai.format).replaceAll('INLINE_LETTER_FONT',fLetter.data).replaceAll('INLINE_CAVEAT_FONT',fCaveat.data).replaceAll('INLINE_KAI_FONT',fKai.data).replaceAll('INLINE_XIAO_FONT',fXiao.data).replaceAll('INLINE_YOZAI_FONT',fYozai.data).replaceAll('INLINE_FONT',fPinyon.data);
// 独立树页只用到标题花体：信纸字体的占位符填成空 data，别让 4 MB 字体白跟着走。
const inlineCssTree=()=>css.replaceAll('INLINE_FONT_FORMAT',fPinyon.format).replaceAll('INLINE_LETTER_FORMAT','woff2').replaceAll('INLINE_CAVEAT_FORMAT','woff2').replaceAll('INLINE_KAI_FORMAT','woff2').replaceAll('INLINE_XIAO_FORMAT','woff2').replaceAll('INLINE_YOZAI_FORMAT','woff2').replaceAll('INLINE_LETTER_FONT','data:font/woff2;base64,').replaceAll('INLINE_CAVEAT_FONT','data:font/woff2;base64,').replaceAll('INLINE_KAI_FONT','data:font/woff2;base64,').replaceAll('INLINE_XIAO_FONT','data:font/woff2;base64,').replaceAll('INLINE_YOZAI_FONT','data:font/woff2;base64,').replaceAll('INLINE_FONT',fPinyon.data);
const notices = fs.readFileSync(path.join(here, 'LICENSE'), 'utf8')+'\n'+fs.readFileSync(path.join(here, 'THIRD_PARTY_NOTICES.txt'), 'utf8')+'\n'+['LongCang','Caveat','LXGWZhenKaiSlabGB','Xiaolai','Yozai'].map(name=>fs.readFileSync(path.join(here,'third_party/fonts/'+name+'-OFL.txt'),'utf8')).join('\n')+'\n'+fs.readFileSync(path.join(here,'third_party/paint-card/LICENSE-Ann-Nguyen.txt'),'utf8')+'\nPaint card art: Ann Nguyen, used with permission of the project owner.\n';
const arts = {}, artFiles = {};
const artRoot = path.join(here, 'third_party/christmas-cards');
for (const id of ['winter-moonlight','forest-letter','gift-atelier','snow-town']) {
  const layout = JSON.parse(fs.readFileSync(path.join(artRoot,'layouts',id+'.layers.json'),'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(artRoot,'art',id,'baked/manifest.json'),'utf8'));
  layout.materials=manifest.entries.filter(e=>e.name==='base'||e.name.startsWith('layer-')||e.name==='snow-mask');
  const areas={'winter-moonlight':[218,140,504,655],'forest-letter':[215,130,510,720],'gift-atelier':[135,185,670,585],'snow-town':[150,180,640,560]};
  const lights={'winter-moonlight':[418,640],'forest-letter':[427,612],'gift-atelier':[470,252],'snow-town':[710,700]};
  layout.backLine='';layout.live=null;layout.winterEffects=true;
  layout.maskShape=id==='gift-atelier'?'rectangle':'arch';
  layout.particles={kind:'snow',area:areas[id],count:78,size:.065};
  layout.glow={at:lights[id],color:'#ffd27a',size:id==='gift-atelier'?.24:.22,intensity:.40,flicker:['gift-atelier','snow-town'].includes(id)};
  arts[id] = layout;
  for (const file of new Set([layout.base,layout.cover,...layout.items.map(x=>x.src)])) {
    const rel=file.replace('/assets/cards/','');
    artFiles[file] = 'data:image/webp;base64,'+fs.readFileSync(path.join(artRoot,'art',rel)).toString('base64');
  }
  for(const entry of layout.materials)for(const file of [entry.normal,entry.surface,entry.src].filter(Boolean)){
    const key='/assets/cards/'+id+'/baked/'+file;
    artFiles[key]='data:image/webp;base64,'+fs.readFileSync(path.join(artRoot,'art',id,'baked',file)).toString('base64');
  }
}
const paintRoot = path.join(here, 'third_party/paint-card');
const paintSpecs = JSON.parse(fs.readFileSync(path.join(paintRoot, 'paint-cards.json'), 'utf8'));
const paintCards = {};
for (const [id, spec] of Object.entries(paintSpecs)) {
  const image = 'data:image/webp;base64,' + fs.readFileSync(path.join(paintRoot, 'art', spec.file)).toString('base64');
  paintCards[id] = { ...spec, image };
  delete paintCards[id].file;
}
const paintData = { cards: paintCards };
const sfxData = {
  open: 'data:audio/mp4;base64,' + fs.readFileSync(path.join(here, 'assets/sfx/card-open.m4a')).toString('base64'),
  close: 'data:audio/mp4;base64,' + fs.readFileSync(path.join(here, 'assets/sfx/card-close.m4a')).toString('base64'),
  switch: 'data:audio/mp4;base64,' + fs.readFileSync(path.join(here, 'assets/sfx/rub-b.m4a')).toString('base64'),
};
const safe = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const authored = value => value.replace(/<(script|style)\b([^>]*)>/gi, '<$1$2 data-winter-source>');
html = html.replace('/* INLINE_STYLE */', () => inlineCss()).replace('/* INLINE_CORE */', () => core).replace('/* INLINE_SCENE */',() => scene).replace('/* INLINE_GPU */',() => gpu.replace(/<\/script/gi,'<\\/script')).replace('/* INLINE_APP */', () => app).replace('"INLINE_NOTICES"', () => safe(notices)).replace('"INLINE_ART"', () => safe({layouts:arts,files:artFiles})).replace('"INLINE_PAINT"', () => safe(paintData)).replace('"INLINE_SFX"', () => safe(sfxData));
const releaseFile=path.join(root,'冬日来信.html');
const dataPattern=/(<script\b[^>]*\bid="card-data"[^>]*>)([\s\S]*?)(<\/script>)/;
const seed={version:2,mode:'editor',draftId:'dear-you',state:{}};
seed.state={...seed.state,...require('./presets/display.json'),music:true};
seed.musicPreference=true;
const releaseHTML=html.replace(dataPattern,(_,start,data,end)=>start+safe(seed)+end);
fs.writeFileSync(releaseFile, authored(releaseHTML));
fs.writeFileSync(path.join(here, 'index.html'), authored(releaseHTML));
console.log(`Built 冬日来信.html: ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
const native = require('esbuild').buildSync({entryPoints:[path.join(here,'tree-only.js')],bundle:true,format:'iife',globalName:'WinterTreeNative',minify:true,legalComments:'none',write:false,target:'es2022'}).outputFiles[0].text;
const studio=fs.readFileSync(path.join(here,'studio-app.js'),'utf8');
const treeHTML=fs.readFileSync(path.join(here,'tree-reference.html'),'utf8').replace('/* INLINE_STYLE */',()=>inlineCssTree()).replace('<!-- INLINE_SCENE_CONTROLS -->',()=>sceneControls).replace('/* INLINE_CORE */',()=>core).replace('/* INLINE_NATIVE */',()=>native.replace(/<\/script/gi,'<\\/script')).replace('/* INLINE_STUDIO */',()=>studio).replace('"INLINE_NOTICES"',()=>safe(notices));
fs.writeFileSync(path.join(root,'圣诞树-独立版.html'),authored(treeHTML));
console.log(`Built 圣诞树-独立版.html: ${(Buffer.byteLength(treeHTML)/1024).toFixed(1)} KB`);

const site = path.join(here, 'dist');
fs.mkdirSync(site,{recursive:true});
fs.copyFileSync(releaseFile,path.join(site,'index.html'));
fs.copyFileSync(path.join(root,'圣诞树-独立版.html'),path.join(site,'tree.html'));
for(const file of ['LICENSE','THIRD_PARTY_NOTICES.txt'])fs.copyFileSync(path.join(here,file),path.join(site,file));
console.log('Built standalone website: dist/index.html and dist/tree.html');
