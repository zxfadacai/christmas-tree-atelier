// Extract only the user-supplied tree. Its backdrop, ground and camera stay out.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../third_party/reference-tree');
const sourceBytes=fs.readFileSync(path.join(root,'original.html'));
const original=sourceBytes.toString('utf8').replace(/\r\n/g,'\n');
function section(from,to){const start=original.indexOf(from),end=original.indexOf(to,start+from.length);if(start<0||end<0)throw Error('Reference boundary missing: '+from);return original.slice(start,end);}
function change(text,from,to){if(!text.includes(from))throw Error('Reference anchor missing: '+from.slice(0,80));return text.replace(from,to);}
const settings=section('const SETTINGS = Object.freeze({','  </script>');
const geometry=section('const TAU = 2 * Math.PI;','function makeRings(')+section('function makeGarlandMesh()','// The star, particle tree, ribbon');
let shaders=section('const cameraGLSL = `','const ringVertex = `')+section('const garlandGLSL = `','const lakeVertex = `');
const camera=`const cameraGLSL = \`
  const float TAU=6.28318530718,TREE_HEIGHT=2.54,TREE_RADIUS=1.29,TREE_TAPER=.84;
  uniform float uTime,uRotation,uPixels,uBrightness,uRibbonWidth,uGain;
  uniform mat4 uMVP;uniform vec2 uViewYaw;uniform float uShape,uTreeScale,uQuality;
  vec3 turn(vec3 position,float angle){float cs=cos(angle),sn=sin(angle);return vec3(position.x*cs-position.z*sn,position.y,position.z*cs+position.x*sn);}
  float viewDepth(vec3 position){return position.z*uViewYaw.x+position.x*uViewYaw.y;}
  vec3 project(vec3 position){
    if(uShape>.5&&uShape<1.5)position.xz*=.91+.09*cos(position.y*31.);
    if(uShape>1.5)position.xz*=.76;
    vec3 world=vec3(position.x,-position.z,position.y)*((9.5-.88)/2.54)*uTreeScale+vec3(0.,0.,.88);
    vec4 clip=uMVP*vec4(world,1.);return vec3(clip.xy/clip.w,1./clip.w);
  }
\`;
`;
shaders=camera+shaders.slice(shaders.indexOf('const pointFragment = `'));
shaders=change(shaders,'    gl_PointSize = max(.9, aStyle.x * uPixels * p.z * mix(1.07, .91 + .28 * sparkle, bulb));',`    float pixelSize=aStyle.x*uPixels*p.z*mix(1.07,.91+.28*sparkle,bulb);
    vColor*=uBrightness*min(1.,pow(pixelSize/uQuality,2.));gl_PointSize=max(uQuality,pixelSize);`);
shaders=change(shaders,'float halfWidth = .0065 + .026 * pow(1.0 - along, .76);','float halfWidth = (.0065 + .026 * pow(1.0 - along, .76))*uRibbonWidth;');
shaders=change(shaders,'  uniform vec3 uWhite;\n  out vec4 outputColor;', '  uniform vec3 uWhite;\n  uniform float uGain;\n  out vec4 outputColor;');
shaders=change(shaders,'outputColor = vec4(mix(uDust, color, .72 + .26 * core) * light, 1.0);','outputColor = vec4(mix(uDust, color, .72 + .26 * core) * light*uGain, 1.0);');
shaders=change(shaders,'    gl_PointSize = max(.85, uPixels * p.z * mix(.93 + 2.00 * seed * life, 10.7 + .70 * flutter, head));',`    float pixelSize=uPixels*p.z*mix(.93+2.*seed*life,10.7+.70*flutter,head);
    vColor*=uGain*min(1.,pow(pixelSize/uQuality,2.));gl_PointSize=max(uQuality,pixelSize);`);
shaders=change(shaders,'    gl_PointSize = max(.9, uPixels * p.z * (.80 + 1.48 * seed));','    float pixelSize=uPixels*p.z*(.80+1.48*seed);gl_PointSize=max(uQuality,pixelSize);');
shaders=change(shaders,'    vColor = color * light * visiblePart(along) * frontLight(position, along);','    vColor = color * light * visiblePart(along) * frontLight(position, along)*uGain*min(1.,pow(pixelSize/uQuality,2.));');
let decorations=section('function createRadiantStar()','// The same projection and timeline')+section('function createVintageBaubles()','/*\nCopyright 2024 The Pinyon Project Authors');
decorations=change(decorations,'function createRadiantStar()','function createRadiantStar(topColor,topGlow)');
decorations=change(decorations,'  return function drawRadiantStar(context, time, star, camera) {',`  for(const sprite of [metal,corona]){const ctx=sprite.getContext('2d'),pixels=ctx.getImageData(0,0,sprite.width,sprite.height),tone=colorRatio(topColor,'#d8f8ff');for(let i=0;i<pixels.data.length;i+=4)for(let k=0;k<3;k++)pixels.data[i+k]*=tone[k];ctx.putImageData(pixels,0,0);}
  return function drawRadiantStar(context, time, star, camera) {`);
decorations=change(decorations,'    context.translate((screen.x + 1) * 800, (1 - screen.y) * 450);','    context.translate(screen.x,screen.y);');
decorations=change(decorations,'    context.globalAlpha = .73 + .20 * settle + .06 * impact;','    context.globalAlpha = Math.min(1,(.73+.20*settle+.06*impact)*topGlow/65);');
decorations=decorations.replaceAll('const rotation = time * SETTINGS.rotationSpeed;','const rotation = 12 * SETTINGS.rotationSpeed;');
decorations=decorations.replaceAll('context.translate(800 * (1 + x), 450 * (1 - y));','context.translate(x,y);');
decorations=decorations.replace(/context\.globalAlpha = ([^;\n]+);/g,(_,value)=>'context.globalAlpha = treeDecorAlpha*('+value+');');
decorations=change(decorations,'function createVintageBaubles()','function createVintageBaubles(bodyColor)');
decorations=change(decorations,'function createChristmasDecor()','function createChristmasDecor(bodyColor)');
decorations=change(decorations,"  const spruce = {","  for(const key of Object.keys(silver))silver[key]=themedHex(silver[key],bodyColor);\n  const spruce = {");
decorations=change(decorations,"  const ice = { halo: '#7ebceb', line: '#def8ff', shadow: '#111f3b', grains: ['#86bce7', '#baecff', '#dcf9ff', '#f4ffff'] };","  const ice = { halo: '#7ebceb', line: '#def8ff', shadow: '#111f3b', grains: ['#86bce7', '#baecff', '#dcf9ff', '#f4ffff'] };\n  for(const key of ['halo','line','shadow'])ice[key]=themedHex(ice[key],bodyColor);ice.grains=ice.grains.map(c=>themedHex(c,bodyColor));");
decorations=change(decorations,"    context.fillStyle = '#d8f8ff';","    context.fillStyle = topColor;");
decorations=change(decorations,"center.addColorStop(.25, 'rgba(232,253,255,.49)');","center.addColorStop(.25, topColor==='#d8f8ff'?'rgba(232,253,255,.49)':topColor+'7d');");
decorations=change(decorations,"center.addColorStop(1, 'rgba(166,218,253,0)');","center.addColorStop(1, topColor==='#d8f8ff'?'rgba(166,218,253,0)':topColor+'00');");
const adapter=fs.readFileSync(path.join(__dirname,'reference-tree-pass.txt'),'utf8');
const result=`// Tree geometry, shading and ornament sprites extracted from the user-provided 圣诞树代码.html.
// Source SHA256 ${crypto.createHash('sha256').update(sourceBytes).digest('hex')}
// Original file retained alongside this generated module. Camera and environment are local.
${settings}\n${geometry}\n${shaders}\n${adapter.replace('/* REFERENCE_DECORATIONS */',decorations)}
`;
fs.writeFileSync(path.join(root,'tree.js'),result);
console.log('Prepared attachment tree: layered branches, fine garland and ornaments.');
