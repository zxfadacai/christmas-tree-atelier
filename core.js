/* Independent geometry adapted from MIT projects; full credits are embedded in the HTML. */
var WinterCore = (() => {
  'use strict';
  const sceneDefaults={sceneBackground:'#040306',sceneHazeColor:'#6d7988',sceneHaze:100,sceneZoom:100,sceneTilt:43,galaxyVisible:true,galaxyColor:'#dce8ef',galaxyDensity:100,galaxySpeed:100,particleMode:'snow',groundMode:'snow',particleColor:'#eef4f8',particleSize:100,particleSpeed:100,particleOpacity:85,particleWind:0,particleDepth:100};
  const sceneLimits={sceneHaze:[0,200],sceneZoom:[65,150],sceneTilt:[0,85],galaxyDensity:[0,100],galaxySpeed:[0,200],particleSize:[20,240],particleSpeed:[0,200],particleOpacity:[0,100],particleWind:[-100,100],particleDepth:[0,100]};
  const referenceTreeDefaults={shape:'classic',bodyColor:'#d6edff',light:'#fafcff',ribbonColor:'#d6edff',ribbonLoops:5.85,topperColor:'#d8f8ff'};
  const ribbonTreeDefaults={shape:'classic',bodyColor:'#f5e8f3',light:'#e8b6d3',ribbonColor:'#eeb9d5',ribbonLoops:4.85,topperColor:'#ffe7a5'};
  const treeLookKeys=['shape','bodyColor','light','ornaments','pointSize','brightness','glow','ribbon','ribbonColor','ribbonWidth','ribbonLoops','ribbonGlow','topper','topperColor','topperSize','topperGlow'];
  const defaults = {
    recipient: '', sender: '', title: '圣诞快乐',
    message: '想和你一起，\n度过这个冬天。',
    date: '2026-12-25', theme: 'rose', shape: 'classic', cover: 'forest-letter', paperDepth:60,
    light: '#e8b6d3', bodyColor:'#f5e8f3', pointSize:72, brightness:100, glow:48,
    ribbon:true, ribbonColor:'#eeb9d5',ribbonWidth:70,ribbonLoops:4.85,ribbonGlow:75,
    topper:'star',topperColor:'#ffe7a5',topperSize:75,topperGlow:65,speed:100,
    ornaments:44, snow:100, rotate:true, music:true, letterFont:'hand', photos:[],treeModel:'spruce',treeScale:100,...referenceTreeDefaults,...sceneDefaults
  };
  const presetEnvironment=Object.fromEntries(Object.entries(sceneDefaults).filter(([k])=>!['sceneZoom','sceneTilt'].includes(k)));
  const scenePresets={
    snow:{name:'银蓝落雪',values:{...presetEnvironment,theme:'moon',bodyColor:referenceTreeDefaults.bodyColor,light:referenceTreeDefaults.light,ribbonColor:referenceTreeDefaults.ribbonColor,topperColor:referenceTreeDefaults.topperColor,snow:100}},
    motes:{name:'粉金光点',values:{...presetEnvironment,theme:'rose',bodyColor:ribbonTreeDefaults.bodyColor,light:ribbonTreeDefaults.light,ribbonColor:ribbonTreeDefaults.ribbonColor,topperColor:ribbonTreeDefaults.topperColor,particleMode:'motes',groundMode:'motes',sceneHazeColor:'#6c3a21',snow:100}}
  };
  function applyScenePreset(state,id){return normalize({...state,...(scenePresets[id]?.values||{})});}
  function currentScenePreset(state){return Object.keys(scenePresets).find(id=>Object.entries(scenePresets[id].values).every(([k,v])=>k==='theme'||state[k]===v))||null;}
  // Range-table normalization adapted from christmas-tree-gesture/core/presets.ts (MIT).
  // These limits target this renderer; line and topper controls extend the upstream schema.
  const treeLimits={treeScale:[40,180],pointSize:[20,180],brightness:[15,140],glow:[0,100],ribbonWidth:[15,180],ribbonLoops:[2,7],ribbonGlow:[10,150],topperSize:[40,160],topperGlow:[0,150],speed:[50,160]};
  const styleKeys=['theme','shape','bodyColor','light','ornaments','pointSize','brightness','glow','ribbon','ribbonColor','ribbonWidth','ribbonLoops','ribbonGlow','topper','topperColor','topperSize','topperGlow','speed','snow','rotate'];
  styleKeys.push(...Object.keys(sceneDefaults));
  styleKeys.push('treeModel','treeScale','treeLooks');
  const palettes = {
    forest: { name: '松林暖灯', bg: '#102c2d', deep: '#0b1d22', foliage: ['#226354','#3a8065','#6b9472','#335d4c'], gold: '#e9c58b', ball: ['#bc6552','#d6b583','#dce0d0'], paper: '#f2f0e9', ink: '#233e3d' },
    moon: { name: '月光银蓝', bg: '#203344', deep: '#101e30', foliage: ['#426276','#608598','#94bac4','#425d6d'], gold: '#d0e5ea', ball: ['#cbdfe8','#748baf','#e3e1d8'], paper: '#eef2f4', ink: '#30475d' },
    berry: { name: '莓果雪夜', bg: '#392831', deep: '#201d29', foliage: ['#555669','#77808a','#a7b0ad','#505e67'], gold: '#e4b59c', ball: ['#b75b70','#d7a59a','#e9d9cd'], paper: '#f3eceb', ink: '#65414e' },
    rose: { name: '玫瑰微光', bg: '#47343c', deep: '#2b232f', foliage: ['#826970','#a78b90','#d8bbb6','#7c6e7a'], gold: '#f1cdb3', ball: ['#d8aca8','#ece0d1','#a2707b'], paper: '#f4eeea', ink: '#69505b' }
  };
  const clamp = (v, lo, hi, fallback) => Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : fallback;
  const text = (v, limit, fallback = '') => typeof v === 'string' ? Array.from(v).slice(0, limit).join('').replace(/\r/g, '') : fallback;
  function normalize(raw,includeLooks=true) {
    const s = raw && typeof raw === 'object' ? raw : {};
    const out = { ...defaults };
    for (const [key, max] of [['recipient',30],['sender',30],['title',36],['message',400]]) out[key] = text(s[key], max, defaults[key]);
    out.date = /^\d{4}-\d{2}-\d{2}$/.test(s.date || '') ? s.date : defaults.date;
    for (const [key, values] of [['theme',Object.keys(palettes)],['shape',['classic','spiral','fir']],['cover',['forest-letter','winter-moonlight','gift-atelier','snow-town','first-snow','home-christmas','sweet-dreams','lantern-light','stars','letter','photo']]]) out[key] = values.includes(s[key]) ? s[key] : defaults[key];
    out.paperDepth = Math.round(clamp(s.paperDepth ?? defaults.paperDepth,0,100,defaults.paperDepth));
    out.light = /^#[\da-f]{6}$/i.test(s.light || '') ? s.light : defaults.light;
    out.ornaments = Math.round(clamp(s.ornaments ?? defaults.ornaments, 0, 80, defaults.ornaments));
    out.snow = Math.round(clamp(s.snow ?? defaults.snow, 0, 100, defaults.snow));
    out.rotate = typeof s.rotate === 'boolean' ? s.rotate : defaults.rotate;
    out.music = typeof s.music === 'boolean' ? s.music : defaults.music;
    out.letterFont = ['hand','kai','xiao','yozai'].includes(s.letterFont) ? s.letterFont : defaults.letterFont;
    out.ribbon=typeof s.ribbon==='boolean'?s.ribbon:defaults.ribbon;
    out.topper=['heart','star','none'].includes(s.topper)?s.topper:defaults.topper;
    for(const key of ['bodyColor','ribbonColor','topperColor'])out[key]=/^#[\da-f]{6}$/i.test(s[key]||'')?s[key]:defaults[key];
    for(const [key,[min,max]]of Object.entries(treeLimits))out[key]=clamp(s[key]??defaults[key],min,max,defaults[key]);
    for(const [key,[min,max]]of Object.entries(sceneLimits))out[key]=clamp(s[key]??defaults[key],min,max,defaults[key]);
    for(const key of ['sceneBackground','sceneHazeColor','galaxyColor','particleColor'])out[key]=/^#[\da-f]{6}$/i.test(s[key]||'')?s[key]:defaults[key];
    out.galaxyVisible=typeof s.galaxyVisible==='boolean'?s.galaxyVisible:defaults.galaxyVisible;
    out.particleMode=['snow','motes'].includes(s.particleMode)?s.particleMode:'snow';
    out.groundMode=['snow','motes'].includes(s.groundMode)?s.groundMode:'snow';
    out.treeModel='spruce';
    out.photos = (Array.isArray(s.photos) ? s.photos : []).slice(0,6).filter(p => p && typeof p.data === 'string' && /^data:image\/(jpeg|png|webp);base64,[a-z\d+/=]+$/i.test(p.data) && p.data.length <= 1800000).map(p => ({ data: p.data, caption: text(p.caption,24) }));
    if(includeLooks){out.treeLooks={};for(const model of ['spruce','ribbon']){const saved=s.treeLooks&&typeof s.treeLooks[model]==='object'?s.treeLooks[model]:null;const look=normalize(saved||{...defaults,...(model==='spruce'?referenceTreeDefaults:ribbonTreeDefaults)},false);out.treeLooks[model]=Object.fromEntries(treeLookKeys.map(k=>[k,look[k]]));}out.treeLooks[out.treeModel]=Object.fromEntries(treeLookKeys.map(k=>[k,out[k]]));}
    return out;
  }
  function rng(seed = 10925) { return () => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296; }; }
  // Adapted from album-xmas-tree/src-app/src/App.tsx getTreePosition (MIT).
  function treePoint(random, shape = 'classic') {
    const y = random() * 3.7, n = y / 3.7;
    const theta = random() * Math.PI * 2;
    const tier = shape === 'fir' ? 0.70 + 0.30 * (1 - (n * 8) % 1) : 1;
    const radius = 1.38 * (1 - n) * tier * (0.25 + 0.75 * Math.sqrt(random()));
    return { x: radius * Math.cos(theta), y, z: radius * Math.sin(theta), seed: random(), tint: Math.floor(random()*4) };
  }
  // Adapted from gracetyy/christmas-tree/utils/math.ts getSpiralPoint (MIT).
  function spiralPoint(t, loops = 4, offset = 0.06) {
    const radius = 1.38 * (1 - t) + offset, angle = t * loops * Math.PI * 2;
    return { x: Math.cos(angle) * radius, y: t * 3.7, z: Math.sin(angle) * radius };
  }
  function photoPositions(count) {
    return Array.from({length:count}, (_, i) => spiralPoint(count === 1 ? 0.45 : 0.16 + i / (count-1) * 0.61, 1.7, 0.24));
  }
  // Adapted from Ann Nguyen renderer/src/stage.js step (MIT). Call with bounded dt.
  function step(s, target, k, c, dt) { s.v += (k * (target - s.x) - c * s.v) * dt; s.x += s.v * dt; }
  // Adapted from dongliang1993/3d-card-master assets/template/layout.js (PolyForm Noncommercial).
  // Preserve the original 940x1316 frame and source image aspect ratio in CSS percentages.
  function layerFrame(box,imgW,imgH,size=[940,1316]) {
    const [x,y,w]=box,h=w*imgH/imgW;
    return {left:x/size[0]*100,top:y/size[1]*100,width:w/size[0]*100,height:h/size[1]*100};
  }
  const safeJSON = value => JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  function treeStyle(state){const s=normalize(state);return Object.fromEntries(styleKeys.map(key=>[key,s[key]]));}
  function parseStyle(input){try{const raw=JSON.parse(input);if(!raw||Array.isArray(raw)||raw.format!=='winter-letter-tree'||raw.version!==1||!raw.tree||typeof raw.tree!=='object'||Array.isArray(raw.tree))return null;return treeStyle(raw.tree);}catch{return null;}}
  return { defaults, scenePresets, applyScenePreset, currentScenePreset, palettes, treeLimits, sceneDefaults, sceneLimits, referenceTreeDefaults, ribbonTreeDefaults, treeLookKeys, styleKeys, treeStyle, parseStyle, normalize, clamp, rng, treePoint, spiralPoint, photoPositions, step, layerFrame, safeJSON };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WinterCore;
