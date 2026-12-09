// Tree geometry, shading and ornament sprites extracted from the user-provided 圣诞树代码.html.
// Source SHA256 02896794d1e5126b1cf47d42aab8d3cd6ab6d5e0683211668b625d7306d3ea18
// Original file retained alongside this generated module. Camera and environment are local.
const SETTINGS = Object.freeze({
  treeParticles: 76500,
  lowerCanopyParticles: 29800,
  upperCanopyParticles: 17800,
  groundParticles: 14600,
  garlandParticles: 2480,
  garlandTurns: 5.85,
  garlandStreams: 7,
  garlandFlowSpeed: 0.052, // Fraction of the spiral traversed per second.
  rotationSpeed: 0.087, // Radians per second.
  dustColor: [0.49, 0.67, 0.88],
  silverColor: [0.84, 0.93, 1.00],
  whiteColor: [0.98, 0.99, 1.00],
  champagneColor: [1.00, 0.86, 0.66],
  festiveRed: [1.00, 0.21, 0.29],
  festiveGold: [1.00, 0.75, 0.31],
  bloomThreshold: 0.20,
  bloomStrength: 1.53,
  maxRenderHeight: 1080,
  phases: { firstTouch: .78, secondTouch: 1.62, ribbonStart: 1.62, ribbonEnd: 6.80, crown: 7.25, decor: 7.38, title: 8.05 },
});

const TAU = 2 * Math.PI;
const TREE_HEIGHT = 2.54;
const TREE_RADIUS = 1.29;
const TREE_TAPER = 0.84;
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (a, b, t) => a + (b - a) * t;
function smooth(low, high, value) {
  const fraction = clamp((value - low) / (high - low));
  return fraction * fraction * (3 - 2 * fraction);
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeTree(count, lowerCount = 0, upperCount = 0) {
  const random = seededRandom(181224);
  const total = count + lowerCount + upperCount;
  const data = new Float32Array(total * 10);
  const branches = [];
  for (let tier = 0; tier < 13; tier++) {
    const height = .018 + tier * .071;
    const branchCount = Math.round(19 - tier * 1.12);
    for (let index = 0; index < branchCount; index++) {
      const angle = (index + (random() - .5) * .73) * TAU / branchCount + tier * 1.41;
      const tip = height + (random() - .5) * .034;
      const radius = TREE_RADIUS * (1 - height) ** TREE_TAPER * (.86 + .17 * random());
      // Store branch direction and curvature once, then distribute needles along it.
      branches.push({ tip, radius, angle, bend: .10 + .09 * random() });
    }
  }

  for (let index = 0; index < total; index++) {
    const canopyFill = index >= count;
    const upperFill = index >= count + lowerCount;
    const onBranch = !canopyFill && random() < .82;
    let x, y, z;
    if (onBranch) {
      const branch = branches[Math.floor(random() * branches.length)];
      const length = .24 + .76 * random() ** .73;
      const along = branch.radius * length;
      const spread = branch.radius * (.70 - length * .56);
      const side = (random() + random() - 1) * spread * .52;
      const tuft = (random() + random() - 1) * spread * .092;
      const angle = branch.angle + (1 - length) * .22 * Math.sin(branch.angle * 3);
      x = Math.cos(angle) * along - Math.sin(angle) * side;
      z = Math.sin(angle) * along + Math.cos(angle) * side;
      const raisedTip = .020 * Math.pow(length, 5);
      y = TREE_HEIGHT * (branch.tip + branch.bend * (1 - length) ** 1.6 + raisedTip) + tuft;
    } else if (canopyFill) {
      // The upper fill falls off toward the apex to keep a well-defined taper.
      const level = random();
      const height = upperFill ? .490 + .464 * (1 - (1 - level) ** .69) : .012 + .55 * level ** .82;
      const angle = random() * TAU;
      const envelope = TREE_RADIUS * (1 - height) ** TREE_TAPER;
      const pocket = random() < .65 ? .64 + .30 * random() ** .84 : .20 + .57 * Math.sqrt(random());
      const grain = .976 + .023 * Math.sin(angle * 9 + height * 49);
      const radius = envelope * pocket * grain;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
      y = height * TREE_HEIGHT;
    } else {
      const height = random() < .30 ? random() : 1 - random() ** .65;
      const angle = random() * TAU;
      const halo = .75 + .307 * random() ** .72;
      const texture = 1 + .055 * Math.sin(height * 26 * Math.PI + Math.sin(angle * 3) * .8);
      const radius = TREE_RADIUS * (1 - height) ** TREE_TAPER * halo * texture;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
      y = TREE_HEIGHT * height;
    }

    // The opening cloud travels around the base before it rises into the branches.
    let approach = random() * TAU;
    if (index % 3 === 0) {
      approach = Math.floor(approach / TAU * 3) * TAU / 3 + (random() + random() - 1) * .73;
    }
    const reach = canopyFill ? .32 + 1.36 * random() ** .82 : .38 + 1.96 * random() ** .88;
    const fromX = Math.cos(approach) * reach;
    const fromY = -.021 + Math.sin(approach * 2) * .087 + .40 * random() ** 2.2;
    const fromZ = Math.sin(approach) * reach;
    const lightType = random();
    const lamp = !canopyFill && lightType < .012;
    const glint = lamp && random() < .09;
    const mist = lightType > .987 && onBranch;
    const festive = onBranch && lightType > .920 && lightType < .945;
    const size = lamp ? (glint ? 7.0 : 2.0 + random() * 2.20) : .91 + random() ** 1.90 * 1.52;
    const canopyLight = upperFill ? .88 : onBranch || canopyFill ? 1 : .79;
    const luminance = lamp ? .65 + random() * .39 : (.19 + random() ** 1.48 * .60) * canopyLight;
    const seed = random();
    let kind = 0;
    if (lamp) kind = glint ? 2 : 1;
    if (mist) kind = 3;
    if (festive) kind = lightType < .933 ? 4 : 5;
    data.set([x, y, z, fromX, fromY, fromZ,
      mist ? 11 + size * 8.3 : festive ? 1.60 + size * .88 : size * (upperFill ? .93 : 1),
      mist ? .025 + .080 * luminance : festive ? .52 + .43 * seed : luminance, seed, kind], index * 10);
  }
  return data;
}

function makeGarlandMesh() {
  const samples = 1080;
  const data = new Float32Array((samples + 1) * 4);
  for (let index = 0; index <= samples; index++) {
    data.set([index / samples, -1, index / samples, 1], index * 4);
  }
  return data;
}

function makeGarlandDust(count, streams) {
  const random = seededRandom(401827);
  const tailDots = 66;
  const data = new Float32Array((count + streams * tailDots) * 4);
  for (let index = 0; index < count; index++) {
    const drift = (random() + random() - 1) * 1.12;
    const style = index % 3 === 0 ? 2 : 0;
    data.set([random(), drift, random(), style], index * 4);
  }

  // Each stream shares one moving head. The other points fan out into its short tail.
  for (let stream = 0; stream < streams; stream++) {
    const phase = (stream + .13 * Math.sin(stream * 9.1)) / streams;
    const style = stream % 3 === 1 ? 4 : 3;
    for (let index = 0; index < tailDots; index++) {
      const delay = index === 0 ? 0 : .0015 + .036 * random() ** 1.42;
      data.set([phase, delay, random(), style], (count + stream * tailDots + index) * 4);
    }
  }
  return data;
}


const cameraGLSL = `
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
`;
const pointFragment = `#version 300 es
  precision highp float;
  in vec3 vColor;
  in float vKind;
  out vec4 outputColor;

  void main() {
    vec2 offset = abs(gl_PointCoord * 2.0 - 1.0);
    float distance2 = dot(offset, offset);
    float core = exp(-2.85 * distance2) * (1.0 - smoothstep(.47, 1.0, distance2));
    if (vKind > 1.5 && vKind < 2.5) {
      float arms = exp(-min(offset.x, offset.y) * 19.0) * exp(-max(offset.x, offset.y) * 2.35);
      core = exp(-8.0 * distance2) + arms * .72 * (1.0 - smoothstep(.64, 1.0, max(offset.x, offset.y)));
    }
    outputColor = vec4(vColor * core, 1.0);
  }
`;

const treeVertex = `#version 300 es
  precision highp float;
  layout(location = 0) in vec3 aPosition;
  layout(location = 1) in vec3 aOrigin;
  layout(location = 2) in vec4 aStyle;
  uniform float uGrowth;
  uniform vec3 uDust;
  uniform vec3 uSilver;
  uniform vec3 uWhite;
  uniform vec3 uFestiveRed;
  uniform vec3 uFestiveGold;
  out vec3 vColor;
  out float vKind;
  ${cameraGLSL}

  void main() {
    float seed = aStyle.z;
    float height = clamp(aPosition.y / TREE_HEIGHT, 0.0, 1.0);
    vec3 target = turn(aPosition, uRotation);
    target.xz *= 1.0 + .007 * sin(uTime * .93 + target.y * 3.1);
    float gather = 1.0;
    float opening = 1.0;
    vec3 position = target;
    if (uGrowth < 1.15) {
      float wake = uGrowth - height + (seed - .5) * .056;
      opening = smoothstep(-.029, .066, wake);
      gather = smoothstep(-.034, .096, wake);
      vec3 scattered = turn(aOrigin, uTime * .69 - gather);
      vec3 approach = target;
      approach.xz = target.xz * (1.06 + .12 * seed) + scattered.xz * .092;
      approach.y -= .043 + .138 * seed;
      position = mix(approach, target, gather);
      position.y += sin(gather * 3.14159265) * (.019 + .069 * seed);
    }
    vec3 p = project(position);
    gl_Position = vec4(p.xy, 0.0, 1.0);

    float depth = viewDepth(target);
    float nearSide = smoothstep(-1.05, .96, depth);
    float edge = .64 + .36 * smoothstep(-.18, .21, depth);
    float breathing = .93 + .07 * sin(uTime * 1.13 + target.y * 1.85);
    float flicker = .60 + .40 * pow(.5 + .5 * sin(seed * 127.0 + uTime * (1.22 + 4.5 * seed)), 2.0);
    float festive = step(3.5, aStyle.w);
    float mist = step(2.5, aStyle.w) - festive;
    float bulb = step(.5, aStyle.w) - step(2.5, aStyle.w);
    float sparkle = pow(.5 + .5 * sin(seed * 352.0 + uTime * (2.25 + 4.6 * seed)), 7.0);
    float light = aStyle.y * mix(.49 + .59 * nearSide, .57 + .43 * edge, bulb)
      * (.55 + .45 * gather) * mix(flicker, .39 + .91 * sparkle, bulb)
      * opening * breathing;
    float folds = sin(aPosition.y * 18.0 + 1.7 * sin(aPosition.x * 11.0 + aPosition.z * 8.0))
      * sin(aPosition.z * 7.0 + aPosition.x * 8.0 - aPosition.y * 12.0);
    float frost = smoothstep(.16, .82, folds);
    light *= mix(1.0 + .50 * frost, (.57 + .65 * frost) * gather, mist);
    light *= 1.0 + .145 * (1.0 - smoothstep(.16, .60, height)) * gather;
    float colorMix = clamp(seed * .63 + nearSide * .38, 0.0, 1.0);
    vec3 silver = mix(uDust, uSilver, colorMix);
    vec3 accent = mix(uFestiveRed, uFestiveGold, step(4.5, aStyle.w));
    float accentOn = festive * smoothstep(.66, 1.11, uGrowth);
    vColor = mix(mix(silver, uWhite, bulb), accent, accentOn) * light;
    vKind = aStyle.w;
    float pixelSize=aStyle.x*uPixels*p.z*mix(1.07,.91+.28*sparkle,bulb);
    vColor*=uBrightness*min(1.,pow(pixelSize/uQuality,2.));gl_PointSize=max(uQuality,pixelSize);
  }
`;

const garlandGLSL = `
  uniform float uTurns;
  uniform float uLaunchLift;

  vec3 garland(float along, float across) {
    float h = mix(.009, .994, along);
    float angle = along * TAU * uTurns + 1.11 + uRotation * .87;
    float bend = 1.0 + .027 * sin(along * 39.0) + .013 * sin(angle * 3.0 - along * 12.0);
    float radius = (TREE_RADIUS * pow(1.0 - h, TREE_TAPER) + mix(.185, .016, along)) * bend;
    radius += across * mix(.021, .004, along);
    float halfWidth = (.0065 + .026 * pow(1.0 - along, .76))*uRibbonWidth;
    float lift = (sin(angle + .77) * .038 + cos(along * 21.0) * .035) * (1.0 - along);
    float jump = uLaunchLift * sin(3.14159265 * clamp(along / .164, 0.0, 1.0));
    return vec3(cos(angle) * radius, TREE_HEIGHT * h + lift + jump + halfWidth * across, sin(angle) * radius);
  }

  vec3 beadLine(float along, float across) {
    float h = mix(.034, .981, along);
    float angle = along * TAU * 8.50 - .84 + uRotation;
    float scallop = pow(.5 + .5 * cos(angle * 3.0 + 1.30), 1.5);
    float radius = (TREE_RADIUS * pow(1.0 - h, TREE_TAPER) + .016) * (1.0 + .057 * sin(angle * 4.0));
    float y = TREE_HEIGHT * h - (.100 * scallop - .016 * across) * (1.0 - h);
    return vec3(cos(angle) * radius, y, sin(angle) * radius);
  }

  float frontLight(vec3 position, float along) {
    float radius = length(position.xz);
    float nearSide = viewDepth(position) / max(radius, .03);
    return mix(.30 + .70 * smoothstep(-.55, .59, nearSide), .88, smoothstep(.91, 1.0, along));
  }
`;

const garlandVertex = `#version 300 es
  precision highp float;
  layout(location = 0) in vec2 aRibbon;
  out float vAlong;
  out float vAcross;
  out float vNear;
  ${cameraGLSL}
  ${garlandGLSL}

  void main() {
    vec3 position = garland(aRibbon.x, aRibbon.y);
    gl_Position = vec4(project(position).xy, 0.0, 1.0);
    vAlong = aRibbon.x;
    vAcross = aRibbon.y;
    vNear = frontLight(position, aRibbon.x);
  }
`;

const garlandFragment = `#version 300 es
  precision highp float;
  in float vAlong;
  in float vAcross;
  in float vNear;
  uniform float uTime;
  uniform float uLit;
  uniform vec3 uDust;
  uniform vec3 uSilver;
  uniform vec3 uWhite;
  uniform float uGain;
  out vec4 outputColor;

  void main() {
    float reveal = smoothstep(0.0, .009, uLit - vAlong);
    float tip = exp(-pow((uLit - vAlong) * 44.0, 2.0)) * (1.0 - smoothstep(.97, 1.02, uLit));
    float crest = vAcross + .12 + .045 * sin(vAlong * 219.0 - uTime * 2.4);
    float core = exp(-29.0 * crest * crest) * 1.04;
    float fabric = exp(-5.3 * pow(vAcross - .10, 2.0)) * .15;
    float flow = pow(.5 + .5 * cos(vAlong * 108.0 - uTime * 6.9 + sin(vAlong * 94.0)), 9.0);
    float taper = smoothstep(0.0, .019, vAlong) * (1.0 - .52 * smoothstep(.975, 1.0, vAlong));
    float light = (core + fabric) * (.88 + .13 * flow + .49 * tip)
      * vNear * reveal * taper * (1.0 - smoothstep(.73, 1.0, abs(vAcross)));
    vec3 color = mix(uSilver, uWhite, clamp(core, 0.0, 1.0));
    outputColor = vec4(mix(uDust, color, .72 + .26 * core) * light*uGain, 1.0);
  }
`;

const garlandDustVertex = `#version 300 es
  precision highp float;
  layout(location = 0) in vec4 aStyle;
  uniform float uLit;
  uniform float uFlowSpeed;
  uniform vec3 uSilver;
  uniform vec3 uWhite;
  uniform vec3 uChampagne;
  out vec3 vColor;
  out float vKind;
  ${cameraGLSL}
  ${garlandGLSL}

  float visiblePart(float along) {
    return smoothstep(0.0, .019, uLit - along) * smoothstep(.003, .036, along)
      * (1.0 - smoothstep(.960, .999, along));
  }

  void drawStream() {
    float delay = aStyle.y;
    float seed = aStyle.z;
    float head = 1.0 - step(.0004, delay);
    float life = 1.0 - smoothstep(.004, .037, delay);
    float along = fract(aStyle.x + uFlowSpeed * uTime) - delay;
    float flutter = sin(seed * 125.0 + uTime * (3.0 + 3.0 * seed));
    float across = -.10 + flutter * (.05 + 11.0 * delay);
    vec3 position = garland(clamp(along, 0.0, 1.0), across);
    vec3 p = project(position);
    gl_Position = vec4(p.xy, 0.0, 1.0);
    float light = mix((.35 + .49 * seed) * life, 1.43 + .14 * flutter, head);
    vec3 tone = mix(vec3(.59, .88, 1.0), uChampagne * vec3(1.0, .93, .72), step(3.5, aStyle.w));
    float depth = mix(.22, 1.0, frontLight(position, along));
    vColor = mix(tone, uWhite, head * .23) * light * visiblePart(along) * depth;
    vKind = 0.0;
    float pixelSize=uPixels*p.z*mix(.93+2.*seed*life,10.7+.70*flutter,head);
    vColor*=uGain*min(1.,pow(pixelSize/uQuality,2.));gl_PointSize=max(uQuality,pixelSize);
  }

  void main() {
    if (aStyle.w > 2.5) {
      drawStream();
      return;
    }
    float seed = aStyle.z;
    float beads = step(1.5, aStyle.w);
    float along = fract(aStyle.x + uTime * (.021 + .023 * seed) * (1.0 - beads));
    float across = aStyle.y + .09 * sin(seed * 70.0 + uTime * 2.0);
    vec3 position = beads > .5 ? beadLine(along, across) : garland(along, across);
    vec3 p = project(position);
    gl_Position = vec4(p.xy, 0.0, 1.0);
    float glimmer = pow(.5 + .5 * sin(seed * 137.0 + uTime * 2.35 + along * 12.0), 3.6);
    float pixelSize=uPixels*p.z*(.80+1.48*seed);gl_PointSize=max(uQuality,pixelSize);
    vec3 color = mix(uSilver, uChampagne, beads * (.48 + .47 * seed));
    float light = mix(.10 + .29 * glimmer, .35 + .46 * glimmer, beads);
    vColor = color * light * visiblePart(along) * frontLight(position, along)*uGain*min(1.,pow(pixelSize/uQuality,2.));
    vKind = 0.0;
  }
`;


const WORLD_SCALE=(9.5-.88)/TREE_HEIGHT;
const colorRGB=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
function colorRatio(hex,base){const a=colorRGB(hex),b=colorRGB(base);return a.map((v,i)=>Math.pow(v/Math.max(.01,b[i]),1.7));}

// Rotate the needle shadows with the selected palette. Multiplying a new
// pale color by the original blue dust leaves blue needles inside a pink tree.
const luminance=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
function hsl(c){const hi=Math.max(...c),lo=Math.min(...c),d=hi-lo,l=(hi+lo)/2;let h=0;if(d){h=hi===c[0]?((c[1]-c[2])/d+6)%6:hi===c[1]?(c[2]-c[0])/d+2:(c[0]-c[1])/d+4;}return[h/6,d?d/(1-Math.abs(2*l-1)):0,l];}
function fromHsl(h,s,l){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h*12)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1));};return[f(0),f(8),f(4)];}
function paletteShadow(source,hex,baseline,original){const pick=hsl(colorRGB(hex)),base=hsl(colorRGB(baseline));let shift=pick[0]-base[0];if(Math.abs(shift)<.00001)return original;const light=luminance(original);if(pick[1]<.005)return[light,light,light];const shade=hsl(source),rotated=fromHsl((shade[0]+shift+1)%1,Math.max(shade[1],pick[1]),shade[2]),gain=light/Math.max(.0001,luminance(rotated));return rotated.map(v=>v*gain);}

function themedHex(hex,target){return '#'+paletteShadow(colorRGB(hex),target,'#d6edff',colorRGB(hex)).map(v=>Math.max(0,Math.min(255,Math.round(v*255))).toString(16).padStart(2,'0')).join('');}

export function createReferenceTreePass(gl){
 const programs=[],buffers=[],vaos=[];
 function program(vs,fs){const p=gl.createProgram();for(const [type,code]of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,code.trimStart());gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));programs.push(p);return {p,u:new Map()};}
 function uniform(s,key){if(!s.u.has(key))s.u.set(key,gl.getUniformLocation(s.p,key));return s.u.get(key);}
 const f=(s,key,value)=>gl.uniform1f(uniform(s,key),value),v3=(s,key,value)=>gl.uniform3fv(uniform(s,key),value);
 function geometry(data,fields){const buffer=gl.createBuffer(),vao=gl.createVertexArray();buffers.push(buffer);vaos.push(vao);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);const stride=fields.reduce((a,b)=>a+b,0);let offset=0;fields.forEach((count,index)=>{gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,count,gl.FLOAT,false,stride*4,offset*4);offset+=count;});gl.bindVertexArray(null);return {buffer,vao,count:data.length/stride};}
 const tree=program(treeVertex,pointFragment),band=program(garlandVertex,garlandFragment),threads=program(garlandDustVertex,pointFragment);
 const canopy=geometry(new Float32Array(),[3,3,4]),ribbon=geometry(makeGarlandMesh(),[2]),dust=geometry(makeGarlandDust(SETTINGS.garlandParticles,SETTINGS.garlandStreams),[4]);
 let densityKey='',lastPalette=null;
 function update(style){const factor=.45+style.ornaments/80,key=factor.toFixed(3);if(key===densityKey)return;densityKey=key;const data=makeTree(Math.round(SETTINGS.treeParticles*factor),Math.round(SETTINGS.lowerCanopyParticles*factor),Math.round(SETTINGS.upperCanopyParticles*factor));canopy.count=data.length/10;gl.bindBuffer(gl.ARRAY_BUFFER,canopy.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);}
 function draw({mvp,pixelScale,pixelDensity,time,stage,style,yaw}){
  update(style);const body=colorRGB(style.bodyColor),light=colorRGB(style.light),bodyDust=paletteShadow(SETTINGS.dustColor,style.bodyColor,'#d6edff',body.map((v,k)=>v*SETTINGS.dustColor[k]/SETTINGS.silverColor[k])),lineRatio=colorRatio(style.ribbonColor,'#d6edff'),ribbonGain=style.ribbon?style.ribbonGlow/75*style.brightness/100*3.2:0;
  lastPalette={dust:bodyDust,silver:body,highlight:light};
  for(const shader of [tree,band,threads]){gl.useProgram(shader.p);f(shader,'uQuality',pixelDensity);}
  const sourceTime=time+12,growth=stage>=7.6?1.2:mix(-.05,1.2,smooth(4.,7.6,stage)),lit=stage>=8.9?1.1:mix(-.02,1.1,smooth(6.3,8.9,stage));
  function common(s,isRibbon){gl.useProgram(s.p);gl.uniformMatrix4fv(uniform(s,'uMVP'),false,mvp);gl.uniform2f(uniform(s,'uViewYaw'),Math.cos(yaw+Math.PI/2),Math.sin(yaw+Math.PI/2));f(s,'uTime',sourceTime);f(s,'uRotation',12*SETTINGS.rotationSpeed);f(s,'uTreeScale',style.treeScale/100);f(s,'uPixels',pixelScale*WORLD_SCALE/225*style.pointSize/72*style.treeScale/100);f(s,'uBrightness',style.brightness/100*2.6);f(s,'uRibbonWidth',style.ribbonWidth/70);f(s,'uShape',style.shape==='fir'?1:style.shape==='spiral'?2:0);f(s,'uGain',ribbonGain);const ratio=isRibbon?lineRatio:[1,1,1];v3(s,'uDust',isRibbon?paletteShadow(SETTINGS.dustColor,style.ribbonColor,'#d6edff',SETTINGS.dustColor.map((v,k)=>v*ratio[k])):bodyDust);v3(s,'uSilver',isRibbon?SETTINGS.silverColor.map((v,k)=>v*ratio[k]):body);v3(s,'uWhite',isRibbon?SETTINGS.whiteColor.map((v,k)=>v*ratio[k]):light);v3(s,'uChampagne',SETTINGS.champagneColor.map((v,k)=>v*ratio[k]));f(s,'uLit',lit);f(s,'uTurns',style.ribbonLoops);f(s,'uLaunchLift',0);}
  if(stage>3.8){common(tree,false);f(tree,'uGrowth',growth);v3(tree,'uFestiveRed',SETTINGS.festiveRed);v3(tree,'uFestiveGold',SETTINGS.festiveGold);gl.bindVertexArray(canopy.vao);gl.drawArrays(gl.POINTS,0,canopy.count);}
  if(ribbonGain>0&&lit>-.02){common(band,true);gl.bindVertexArray(ribbon.vao);gl.drawArrays(gl.TRIANGLE_STRIP,0,ribbon.count);common(threads,true);gl.bindVertexArray(dust.vao);gl.drawArrays(gl.POINTS,0,dust.count);}
 }
 function dispose(){for(const p of programs)gl.deleteProgram(p);for(const b of buffers)gl.deleteBuffer(b);for(const v of vaos)gl.deleteVertexArray(v);}
 return {draw,update,dispose,stats:()=>({bodyPalette:lastPalette,bodyPoints:canopy.count,garlandPoints:dust.count,source:'圣诞树代码.html'})};
}

export function createReferenceTreeDecor(project,dimensions,view,readStyle){
 let treeDecorAlpha=1;
 function projectScenePoint(camera,x,y,z,aspect,result={}){const style=readStyle(),scale=style.treeScale/100;if(style.shape==='fir'){const factor=.91+.09*Math.cos(y*31);x*=factor;z*=factor;}else if(style.shape==='spiral'){x*=.76;z*=.76;}const p=project(x*WORLD_SCALE*scale,-z*WORLD_SCALE*scale,.88+y*WORLD_SCALE*scale);result.x=p.x;result.y=p.y;result.scale=p.scale*WORLD_SCALE*scale/225;return result;}
 function createRadiantStar(topColor,topGlow) {
  const random = seededRandom(48151);
  const metal = document.createElement('canvas');
  metal.width = metal.height = 384;
  const metalContext = metal.getContext('2d');
  metalContext.translate(192, 192);
  metalContext.scale(3, 3);

  const starRadius = 33;
  const vertices = Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI / 5;
    const radius = index % 2 === 0 ? starRadius : starRadius * 0.43;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });

  // Touching triangular facets give each point a raised metal ridge.
  const brightMetal = ['#c2d7e4', '#f2fcff', '#96b3c7', '#d7e6ee', '#809caf',
    '#c2d7e3', '#93b0c4', '#edf8ff', '#afc7d7', '#f3fbff'];
  const darkMetal = ['#324654', '#8ba2b2', '#415766', '#8098a6', '#344650',
    '#718c9e', '#324656', '#6e889a', '#496473', '#78909c'];

  const outline = new Path2D();
  vertices.forEach(([x, y], index) => {
    if (index === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  });
  outline.closePath();

  metalContext.save();
  metalContext.clip(outline);
  vertices.forEach(([x, y], index) => {
    const [nextX, nextY] = vertices[(index + 1) % 10];
    const gradient = metalContext.createLinearGradient(-x * 0.15, -y * 0.15, x, y);
    gradient.addColorStop(0, darkMetal[index]);
    gradient.addColorStop(0.55, brightMetal[index]);
    gradient.addColorStop(0.8, darkMetal[index]);
    gradient.addColorStop(1, brightMetal[index]);
    metalContext.beginPath();
    metalContext.moveTo(0, 0);
    metalContext.lineTo(x * 1.02, y * 1.02);
    metalContext.lineTo(nextX * 1.02, nextY * 1.02);
    metalContext.closePath();
    metalContext.fillStyle = gradient;
    metalContext.fill();
    metalContext.strokeStyle = 'rgba(182,209,228,.18)';
    metalContext.lineWidth = 0.47;
    metalContext.stroke();

    // Repeated fine arcs and short oblique marks suggest embroidered thread.
    for (let row = 1; row <= 12; row++) {
      const inset = row / 13;
      metalContext.beginPath();
      metalContext.moveTo(x * inset, y * inset);
      metalContext.quadraticCurveTo((x + nextX) * inset * 0.43, (y + nextY) * inset * 0.43,
        nextX * inset, nextY * inset);
      metalContext.strokeStyle = index % 2 === 0 ? 'rgba(245,252,255,.22)' : 'rgba(20,42,59,.26)';
      metalContext.lineWidth = row % 3 === 0 ? 0.45 : 0.25;
      metalContext.stroke();
    }
  });

  for (let stitch = 0; stitch < 1430; stitch++) {
    const x = (random() - 0.5) * 2 * starRadius;
    const y = (random() - 0.5) * 2 * starRadius;
    const highlight = random();
    const length = 0.17 + random() ** 1.75 * 1.2;
    metalContext.strokeStyle = highlight > 0.27 ? `rgba(232,247,255,${highlight * 0.59})` : 'rgba(11,35,52,.34)';
    metalContext.lineWidth = 0.37;
    metalContext.beginPath();
    metalContext.moveTo(x, y);
    metalContext.lineTo(x + length * 0.65, y - length * 0.6);
    metalContext.stroke();
  }

  metalContext.restore();
  metalContext.strokeStyle = 'rgba(227,243,252,.7)';
  metalContext.lineWidth = 0.72;
  metalContext.stroke(outline);
  metalContext.save();
  metalContext.scale(0.89, 0.89);
  metalContext.setLineDash([0.7, 1.8]);
  metalContext.strokeStyle = 'rgba(232,250,255,.62)';
  metalContext.lineWidth = 0.52;
  metalContext.stroke(outline);
  metalContext.restore();

  vertices.forEach(([x, y], index) => {
    if (index % 2 !== 0) return;
    const ridge = metalContext.createLinearGradient(0, 0, x, y);
    ridge.addColorStop(0, 'rgba(226,245,255,.81)');
    ridge.addColorStop(0.5, 'rgba(227,243,255,.15)');
    ridge.addColorStop(1, 'rgba(238,250,255,.67)');
    metalContext.strokeStyle = ridge;
    metalContext.lineWidth = 0.7;
    metalContext.beginPath();
    metalContext.moveTo(0, 0);
    metalContext.lineTo(x * 0.985, y * 0.985);
    metalContext.stroke();
  });

  const corona = document.createElement('canvas');
  corona.width = corona.height = 768;
  const optics = corona.getContext('2d');
  optics.translate(384, 384);
  optics.scale(2, 2);

  const glow = optics.createRadialGradient(0, 0, 2, 0, 0, 117);
  glow.addColorStop(0, 'rgba(202,241,255,.52)');
  glow.addColorStop(.16, 'rgba(150,219,255,.30)');
  glow.addColorStop(.36, 'rgba(91,172,245,.13)');
  glow.addColorStop(.64, 'rgba(70,138,222,.052)');
  glow.addColorStop(1, 'rgba(70,138,222,0)');
  optics.fillStyle = glow;
  optics.fillRect(-117, -117, 234, 234);

  // Broader blue rays sit under a set of fine, sharp rays from the same center.
  const rays = [
    [-.033, 149, 1.8, .83], [Math.PI - .033, 128, 1.6, .74],
    [-1.48, 102, 1.6, .78], [1.59, 93, 1.55, .64],
    [-.70, 103, 1.15, .69], [-2.38, 106, 1.27, .69],
    [.64, 98, 1.00, .62], [2.40, 96, .97, .59],
    [-1.11, 71, .69, .41], [2.90, 85, .61, .47],
    [.30, 86, .68, .45], [1.99, 65, .69, .39],
  ];

  for (const [angle, length, width, alpha] of rays) {
    optics.save();
    optics.rotate(angle);
    const soft = optics.createLinearGradient(0, 0, length, 0);
    soft.addColorStop(0, `rgba(145,205,255,${alpha * .36})`);
    soft.addColorStop(.57, `rgba(101,172,249,${alpha * .13})`);
    soft.addColorStop(1, 'rgba(101,172,249,0)');
    optics.fillStyle = soft;
    optics.beginPath();
    optics.moveTo(0, -width * 4.9);
    optics.quadraticCurveTo(length * .37, -width * .40, length, 0);
    optics.quadraticCurveTo(length * .37, width * .40, 0, width * 4.9);
    optics.closePath();
    optics.fill();

    const sharp = optics.createLinearGradient(0, 0, length, 0);
    sharp.addColorStop(0, `rgba(250,255,255,${alpha})`);
    sharp.addColorStop(.26, `rgba(229,249,255,${alpha * .99})`);
    sharp.addColorStop(.58, `rgba(175,223,253,${alpha * .52})`);
    sharp.addColorStop(1, 'rgba(148,201,248,0)');
    optics.fillStyle = sharp;
    optics.beginPath();
    optics.moveTo(0, -width);
    optics.quadraticCurveTo(length * .34, -width * .41, length, 0);
    optics.quadraticCurveTo(length * .34, width * .41, 0, width);
    optics.closePath();
    optics.fill();
    optics.restore();
  }

  const glints = Array.from({ length: 15 }, () => ({
    angle: random() * TAU, distance: 37 + random() * 50,
    phase: random() * TAU, size: .28 + random() ** 1.8 * .92,
  }));

  for(const sprite of [metal,corona]){const ctx=sprite.getContext('2d'),pixels=ctx.getImageData(0,0,sprite.width,sprite.height),tone=colorRatio(topColor,'#d8f8ff');for(let i=0;i<pixels.data.length;i+=4)for(let k=0;k<3;k++)pixels.data[i+k]*=tone[k];ctx.putImageData(pixels,0,0);}
  return function drawRadiantStar(context, time, star, camera) {
    const screen = projectScenePoint(camera, star.x, star.y, star.z);
    const size = screen.scale * star.radius * 225 / starRadius;
    const settle = smooth(SETTINGS.phases.ribbonEnd - .1, SETTINGS.phases.crown + .45, time);
    const breathe = .96 + .04 * Math.sin(time * 1.73);
    const impact = clamp((star.light - .93) * 2.15);
    context.save();
    context.translate(screen.x,screen.y);
    context.scale(size, size);

    const spread = (.64 + .42 * settle + .115 * impact) * breathe;
    const radius = 192 * spread;
    context.globalAlpha = treeDecorAlpha*(Math.min(1,(.73+.20*settle+.06*impact)*topGlow/65));
    context.drawImage(corona, -radius, -radius, radius * 2, radius * 2);

    context.fillStyle = topColor;
    for (const glint of glints) {
      const blink = (.5 + .5 * Math.sin(glint.phase + time * 1.70)) ** 3;
      const distance = glint.distance * spread;
      context.globalAlpha = treeDecorAlpha*(blink * (.32 + .25 * settle));
      context.beginPath();
      context.arc(Math.cos(glint.angle) * distance, Math.sin(glint.angle) * distance, glint.size, 0, TAU);
      context.fill();
    }

    context.save();
    context.rotate(star.roll);
    context.scale(Math.cos(star.yaw), 1);
    context.globalAlpha = treeDecorAlpha*(.98);
    context.drawImage(metal, -64, -64, 128, 128);

    const center = context.createRadialGradient(0, 0, 0, 0, 0, 14);
    center.addColorStop(0, 'rgba(255,255,255,.82)');
    center.addColorStop(.25, topColor==='#d8f8ff'?'rgba(232,253,255,.49)':topColor+'7d');
    center.addColorStop(1, topColor==='#d8f8ff'?'rgba(166,218,253,0)':topColor+'00');
    context.globalAlpha = treeDecorAlpha*(.60 + .24 * settle + .13 * impact);
    context.fillStyle = center;
    context.fillRect(-14, -14, 28, 28);
    context.restore();
    context.restore();
  };
}

function createVintageBaubles(bodyColor) {
  const random = seededRandom(684231);
  const spriteSize = 96;
  const scarlet = { highlight: '#ffcebc', light: '#ed4c53', middle: '#c12638', shade: '#52121e', edge: '#ba3745', cold: '#e5a4a3' };
  const honey = { highlight: '#fff3c8', light: '#f4c565', middle: '#c78c31', shade: '#6b3e19', edge: '#dfb162', cold: '#fbe1a0' };
  const silver = { highlight: '#f5faff', light: '#c9d8e4', middle: '#9eacbe', shade: '#42586b', edge: '#a7bdcb', cold: '#d6ecfa' };
  for(const key of Object.keys(silver))silver[key]=themedHex(silver[key],bodyColor);
  const spruce = { highlight: '#cfecda', light: '#66aa82', middle: '#337653', shade: '#132d22', edge: '#569271', cold: '#a8c7ad' };

  function makeSprite(palette, style, shape = 'round', metal = honey) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = spriteSize;
    const brush = sprite.getContext('2d');
    const centerX = 48;
    const centerY = 58;
    const shell = new Path2D();
    if (shape === 'drop') {
      shell.moveTo(48, 31);
      shell.bezierCurveTo(34, 33, 26, 43, 27, 56);
      shell.bezierCurveTo(28, 70, 36, 82, 48, 92);
      shell.bezierCurveTo(60, 82, 68, 70, 69, 56);
      shell.bezierCurveTo(70, 43, 62, 33, 48, 31);
      shell.closePath();
    } else {
      shell.arc(centerX, centerY, 27, 0, TAU);
    }

    // Keep the reflections inside the lacquer, foil or frosted shell.
    brush.save();
    brush.clip(shell);
    const body = brush.createRadialGradient(39, 44, 3, 51, 60, 37);
    body.addColorStop(0, palette.highlight);
    body.addColorStop(style === 'matte' ? .19 : .11, palette.light);
    body.addColorStop(.53, palette.middle);
    body.addColorStop(.79, palette.shade);
    body.addColorStop(1, palette.edge);
    brush.fillStyle = body;
    brush.fillRect(18, 28, 60, 66);

    const sky = brush.createLinearGradient(24, 49, 75, 64);
    sky.addColorStop(0, 'transparent');
    sky.addColorStop(.28, palette.cold);
    sky.addColorStop(.73, palette.light);
    sky.addColorStop(1, 'transparent');
    brush.fillStyle = sky;
    brush.globalAlpha = style === 'mirror' ? .30 : .15;
    brush.beginPath();
    brush.moveTo(18, 54);
    brush.bezierCurveTo(34, 60, 56, 55, 78, 47);
    brush.lineTo(78, 68);
    brush.bezierCurveTo(54, 69, 36, 72, 18, 60);
    brush.closePath();
    brush.fill();

    if (style === 'etched') {
      brush.strokeStyle = palette.highlight;
      brush.lineWidth = 1.05;
      for (let groove = -3; groove <= 3; groove++) {
        brush.globalAlpha = .18 + .10 * (1 - Math.abs(groove) / 3);
        brush.beginPath();
        brush.moveTo(centerX + groove * 3, 32);
        brush.bezierCurveTo(centerX + groove * 9, 49, centerX + groove * 7, 73, centerX + groove * 1.7, 92);
        brush.stroke();
      }
    } else if (style === 'matte') {
      brush.globalAlpha = .36;
      for (let fleck = 0; fleck < 155; fleck++) {
        const sparkle = random();
        brush.fillStyle = sparkle > .42 ? palette.highlight : palette.shade;
        brush.fillRect(23 + random() * 50, 32 + random() * 52, .8 + sparkle * 1.25, .8 + sparkle);
      }
    }

    brush.globalAlpha = style === 'matte' ? .36 : .72;
    brush.strokeStyle = palette.highlight;
    brush.lineWidth = style === 'mirror' ? 2.7 : 1.7;
    brush.lineCap = 'round';
    brush.beginPath();
    brush.ellipse(43, 55, 19, 16, -.81, 3.22, 4.74);
    brush.stroke();
    brush.restore();

    brush.strokeStyle = palette.edge;
    brush.lineWidth = 1.1;
    brush.globalAlpha = .58;
    brush.stroke(shell);
    brush.globalAlpha = 1;

    // A crimped cap and loop catch the same light as the shell.
    brush.strokeStyle = metal.cold;
    brush.lineWidth = 1.65;
    brush.beginPath();
    brush.ellipse(48, 23, 4, 5.4, .12, 0, TAU);
    brush.stroke();
    const cap = brush.createLinearGradient(39, 28, 56, 28);
    cap.addColorStop(0, metal.shade);
    cap.addColorStop(.28, metal.light);
    cap.addColorStop(.49, metal.highlight);
    cap.addColorStop(.68, metal.middle);
    cap.addColorStop(1, metal.shade);
    brush.fillStyle = cap;
    brush.beginPath();
    brush.roundRect(40, 26, 16, 9, [1, 1, 3, 3]);
    brush.fill();
    return sprite;
  }

  const sprites = {
    red: [makeSprite(scarlet, 'mirror'), makeSprite(scarlet, 'mirror', 'drop')],
    gold: [makeSprite(honey, 'etched'), makeSprite(honey, 'etched', 'drop')],
    silver: [makeSprite(silver, 'matte', 'round', silver)],
    spruce: [makeSprite(spruce, 'mirror')],
  };

  // Height, azimuth, branch radius factor, diameter, material, and shell variant.
  const layout = [
    [0.1367, 5.6655, 0.8929, 14.91, 'red', 0],
    [0.1376, 1.2673, 0.9310, 16.29, 'gold', 0],
    [0.1368, 2.3838, 0.9176, 15.40, 'silver', 0],
    [0.1367, 4.5321, 0.9038, 17.35, 'gold', 0],
    [0.2165, 2.9806, 0.9492, 14.78, 'gold', 0],
    [0.2194, 4.0310, 0.8519, 13.28, 'red', 0],
    [0.2184, 5.2446, 0.8898, 14.47, 'gold', 0],
    [0.2179, 1.3954, 0.8999, 14.80, 'spruce', 0],
    [0.2938, 5.3800, 0.9307, 15.52, 'red', 0],
    [0.3428, 0.5584, 0.8577, 14.40, 'silver', 0],
    [0.3126, 2.3733, 0.9449, 10.56, 'red', 0],
    [0.3126, 3.4287, 0.8784, 11.16, 'gold', 0],
    [0.3960, 0.7867, 0.9595, 10.94, 'gold', 0],
    [0.4017, 2.5398, 0.8543, 14.88, 'red', 0],
    [0.3978, 4.9931, 0.8962, 15.18, 'gold', 0],
    [0.4282, 5.3887, 0.9345, 14.16, 'red', 1],
    [0.4949, 3.1841, 0.9594, 14.73, 'red', 0],
    [0.4974, 3.9886, 0.8873, 11.32, 'silver', 0],
    [0.5185, 0.5582, 0.9132, 10.20, 'red', 0],
    [0.4963, 2.6139, 0.9558, 12.68, 'gold', 1],
    [0.5985, 5.0683, 0.8751, 12.31, 'gold', 0],
    [0.5905, 2.4530, 0.8805, 12.46, 'spruce', 0],
    [0.5930, 3.0236, 0.8720, 11.51, 'gold', 0],
    [0.6362, 1.0704, 0.8508, 10.54, 'red', 0],
    [0.6756, 3.1923, 0.9014, 9.43, 'gold', 0],
    [0.7144, 5.8034, 0.9243, 10.56, 'red', 0],
    [0.7622, 4.2680, 0.9496, 8.69, 'gold', 0],
    [0.7509, 5.4865, 0.8849, 8.28, 'red', 1],
    [0.7715, 2.2933, 0.8720, 9.50, 'silver', 0],
    [0.8452, 1.1127, 0.9612, 10.56, 'spruce', 0],
    [0.8429, 2.8316, 0.9377, 8.45, 'gold', 1],
  ];
  const ornaments = layout.map(([height, angle, shell, diameter, material, finish], index) => ({
    height,
    angle,
    radius: TREE_RADIUS * (1 - height) ** TREE_TAPER * shell,
    diameter,
    sprite: sprites[material][finish] ?? sprites[material][0],
    start: SETTINGS.phases.decor + .15 + .70 * height + .29 * random(),
    phase: index * 2.3999632,
    light: .76 + .18 * random(),
    front: 0,
    screen: {},
  }));

  return function drawVintageBaubles(context, time, camera) {
    if (time < SETTINGS.phases.decor) return;
    const rotation = 12 * SETTINGS.rotationSpeed;
    const [cosYaw, sinYaw] = camera.orientation;
    for (const ornament of ornaments) {
      const angle = ornament.angle + rotation;
      const cosine = Math.cos(angle), sine = Math.sin(angle);
      const y = TREE_HEIGHT * ornament.height;
      const radius = ornament.radius * (1 + .007 * Math.sin(time * .93 + y * 3.1));
      ornament.front = sine * cosYaw + cosine * sinYaw;
      projectScenePoint(camera, cosine * radius, y, sine * radius, 16 / 9, ornament.screen);
    }
    ornaments.sort((left, right) => left.front - right.front);

    for (const ornament of ornaments) {
      const appear = smooth(ornament.start, ornament.start + .71, time);
      const face = smooth(-.12, .62, ornament.front);
      const alpha = appear * face * ornament.light;
      if (alpha < .015) continue;
      const { x, y, scale } = ornament.screen;
      const diameter = ornament.diameter * scale;
      const size = diameter * spriteSize / 54;
      const swing = Math.sin(time * 1.27 + ornament.phase) * .13 + .045 * Math.cos(ornament.angle + rotation);

      context.save();
      context.globalAlpha = treeDecorAlpha*(alpha);
      context.translate(x,y);
      context.rotate(swing);
      context.strokeStyle = 'rgba(158, 193, 215, .61)';
      context.lineWidth = .63;
      context.beginPath();
      context.moveTo(0, -diameter * .50);
      context.lineTo(0, 1.1);
      context.stroke();
      context.drawImage(ornament.sprite, -size * .5, -size * .24, size, size);
      context.restore();
    }
  };
}

function createChristmasDecor(bodyColor) {
  const spriteSize = 140;
  const resolution = 2;
  const appearance = SETTINGS.phases.decor;
  const amber = { halo: '#e8a258', line: '#ffdda3', shadow: '#21152b', grains: ['#e7a261', '#ffce86', '#ffe7ad', '#fff6d9'] };
  const ice = { halo: '#7ebceb', line: '#def8ff', shadow: '#111f3b', grains: ['#86bce7', '#baecff', '#dcf9ff', '#f4ffff'] };
  for(const key of ['halo','line','shadow'])ice[key]=themedHex(ice[key],bodyColor);ice.grains=ice.grains.map(c=>themedHex(c,bodyColor));

  function createSprite() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = spriteSize * resolution;
    const context = canvas.getContext('2d');
    context.scale(resolution, resolution);
    context.translate(spriteSize / 2, spriteSize / 2);
    context.lineCap = context.lineJoin = 'round';
    return { canvas, context };
  }

  function cubic(start, shoulder, bend, end, count = 25) {
    return Array.from({ length: count + 1 }, (_, index) => {
      const t = index / count, s = 1 - t;
      return [0, 1].map((axis) => start[axis] * s ** 3 + 3 * shoulder[axis] * s * s * t
        + 3 * bend[axis] * s * t * t + end[axis] * t ** 3);
    });
  }

  function ellipse(x, y, width, height, from = 0, to = TAU) {
    return Array.from({ length: 41 }, (_, index) => {
      const angle = mix(from, to, index / 40);
      return [x + width * Math.cos(angle), y + height * Math.sin(angle)];
    });
  }

  // A thin connected light keeps the motif readable at small sizes. The visible grain comes from separate dots.
  function stitch(context, points, palette, random, strength = 1, density = 1) {
    context.save();
    context.beginPath();
    context.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) context.lineTo(...points[i]);
    context.strokeStyle = palette.shadow;
    context.globalAlpha = treeDecorAlpha*(.49 * strength);
    context.lineWidth = 5.4;
    context.stroke();
    context.strokeStyle = palette.halo;
    context.globalAlpha = treeDecorAlpha*(.24 * strength);
    context.lineWidth = 6.1;
    context.stroke();
    context.strokeStyle = palette.line;
    context.globalAlpha = treeDecorAlpha*(.86 * strength);
    context.lineWidth = 2.15;
    context.stroke();

    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const length = Math.hypot(x1 - x0, y1 - y0);
      const count = Math.max(1, Math.round(length * .37 * density));
      for (let point = 0; point < count; point++) {
        if (random() < .15) continue;
        const t = (point + random()) / count;
        const scatter = random() ** 2.6 * 2.65;
        const direction = random() * TAU;
        const x = mix(x0, x1, t) + Math.cos(direction) * scatter;
        const y = mix(y0, y1, t) + Math.sin(direction) * scatter;
        const bright = random();
        context.globalAlpha = treeDecorAlpha*(strength * (.40 + .59 * bright));
        context.fillStyle = palette.grains[Math.floor(random() * palette.grains.length)];
        context.beginPath();
        context.arc(x, y, .74 + bright ** 1.93 * 1.94, 0, TAU);
        context.fill();
      }
    }
    context.restore();
  }

  function node(context, x, y, palette, radius, alpha) {
    const bloom = context.createRadialGradient(x, y, 0, x, y, radius);
    bloom.addColorStop(0, palette.grains[3]);
    bloom.addColorStop(.29, palette.grains[2]);
    bloom.addColorStop(1, `${palette.halo}00`);
    context.save();
    context.globalAlpha = treeDecorAlpha*(alpha);
    context.fillStyle = bloom;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    context.restore();
  }

  function makeBell(flare, seed) {
    const { canvas, context } = createSprite();
    const random = seededRandom(seed);
    const left = cubic([-7, -42], [-34, -43], [-23, 3], [-flare, 28]);
    const right = left.map(([x, y]) => [-x, y]);
    stitch(context, left, amber, random, .99);
    stitch(context, right, amber, random, .72);
    stitch(context, ellipse(0, -49, 5.4, 6.8), amber, random, .85);
    stitch(context, cubic([-8, -41], [-5, -44], [5, -44], [8, -41], 9), amber, random, .78);

    for (const rib of [-.59, -.25, .18, .59]) {
      const strand = cubic([rib * 11, -39], [rib * 38, -33], [rib * 27, 10], [rib * flare, 25]);
      stitch(context, strand, amber, random, rib < 0 ? .51 : .36, .64);
    }

    stitch(context, ellipse(0, 29.5, flare, 8.8, Math.PI, TAU), amber, random, .61);
    stitch(context, ellipse(0, 29.5, flare, 9.7, 0, Math.PI), amber, random, 1);
    stitch(context, ellipse(0, 24.4, flare - 5, 7.1, .14, Math.PI - .14), amber, random, .48);
    stitch(context, [[0, 26], [1.9, 42]], amber, random, .64);
    stitch(context, ellipse(1.9, 44.4, 4.5, 4.7), amber, random, .66);
    node(context, 1.4, 43.5, amber, 5.1, .82);
    node(context, -flare + 7, 34, amber, 5.0, .73);
    node(context, -17, -36, amber, 4.4, .67);
    return { canvas, span: flare * 2 + 3, attachY: spriteSize / 2 - 55 };
  }

  function makeSnowflake(length, cutout, seed) {
    const { canvas, context } = createSprite();
    const random = seededRandom(seed);
    const hub = 12 + cutout * 4;
    const hubPoints = Array.from({ length: 7 }, (_, arm) => {
      const angle = arm * Math.PI / 3;
      return [Math.sin(angle) * hub, -Math.cos(angle) * hub];
    });
    stitch(context, hubPoints, ice, random, .85);
    for (let arm = 0; arm < 6; arm++) {
      const angle = arm * Math.PI / 3;
      const cosine = Math.cos(angle), sine = Math.sin(angle);
      const point = (x, y) => [x * cosine - y * sine, x * sine + y * cosine];
      const strength = .72 + .24 * random();
      stitch(context, [point(0, -hub), point(0, -length + 9)], ice, random, strength);
      for (const side of [-1, 1]) {
        const branch = 24 + cutout * 3;
        stitch(context, [point(0, -branch), point(side * (9 + cutout * 4), -branch - 9),
          point(side * (14 + cutout), -branch - 10)], ice, random, strength * .81);
        stitch(context, [point(0, -length + 17), point(side * (8.8 - cutout), -length + 9),
          point(side * (11.8 - cutout), -length + 7)], ice, random, strength * .69);
      }
      stitch(context, [point(0, -length + 11), point(4, -length + 4),
        point(0, -length - 1), point(-4, -length + 4), point(0, -length + 11)], ice, random, strength * .82);
      const [x, y] = point(0, -length + 1.3);
      node(context, x, y, ice, 4.8 + 1.8 * random(), .65 + .30 * random());
    }
    return { canvas, span: 2 * (length + 3), attachY: spriteSize / 2 - length };
  }

  const bellArt = [makeBell(39, 78253), makeBell(43, 64758), makeBell(46, 88151)];
  const snowArt = [makeSnowflake(51, .18, 97240), makeSnowflake(54, .66, 81852), makeSnowflake(56, 1.1, 22716)];
  const layouts = [
    { h: .475, angle: .12, shell: .91, diameter: 28.0, onset: .02, bell: true, art: bellArt[1] },
    { h: .681, angle: 2.20, shell: .90, diameter: 25.6, onset: .30, bell: true, art: bellArt[0] },
    { h: .339, angle: 4.30, shell: .93, diameter: 30.3, onset: .56, bell: true, art: bellArt[2] },
    { h: .827, angle: -.19, shell: .96, diameter: 23.7, onset: .37, bell: true, art: bellArt[0] },
    { h: .577, angle: -.41, shell: .94, diameter: 28.0, onset: .62, bell: true, art: bellArt[1] },
    { h: .371, angle: -.33, shell: .87, diameter: 32.6, onset: .24, bell: false, art: snowArt[0] },
    { h: .574, angle: 1.49, shell: .96, diameter: 28.8, onset: .43, bell: false, art: snowArt[2] },
    { h: .763, angle: 3.11, shell: .92, diameter: 26.2, onset: .70, bell: false, art: snowArt[0] },
    { h: .521, angle: 4.88, shell: .91, diameter: 30.6, onset: .84, bell: false, art: snowArt[1] },
    { h: .710, angle: .36, shell: .90, diameter: 26.8, onset: .53, bell: false, art: snowArt[2] },
    { h: .424, angle: 1.72, shell: .94, diameter: 31.1, onset: .68, bell: false, art: snowArt[0] },
    { h: .632, angle: 4.05, shell: .96, diameter: 28.5, onset: .77, bell: false, art: snowArt[1] },
    { h: .329, angle: 1.24, shell: .93, diameter: 29.2, onset: .23, bell: true, art: bellArt[1] },
    { h: .756, angle: 1.49, shell: .93, diameter: 25.0, onset: .51, bell: true, art: bellArt[0] },
    { h: .414, angle: 3.58, shell: .90, diameter: 27.5, onset: .72, bell: true, art: bellArt[2] },
    { h: .303, angle: .11, shell: .91, diameter: 31.9, onset: .18, bell: false, art: snowArt[1] },
    { h: .502, angle: 1.61, shell: .94, diameter: 30.0, onset: .56, bell: false, art: snowArt[2] },
    { h: .635, angle: .19, shell: .91, diameter: 28.8, onset: .35, bell: false, art: snowArt[0] },
    { h: .805, angle: .60, shell: .94, diameter: 26.1, onset: .76, bell: false, art: snowArt[1] },
    { h: .690, angle: 5.20, shell: .93, diameter: 29.5, onset: .66, bell: false, art: snowArt[2] },
  ];
  const ornaments = layouts.map((item, index) => ({
    ...item,
    radius: TREE_RADIUS * (1 - item.h) ** TREE_TAPER * item.shell,
    phase: index * 2.3999632 + .72,
    point: {},
  }));

  return function drawChristmasDecor(context, time, camera) {
    if (time < appearance) return;
    const rotation = 12 * SETTINGS.rotationSpeed;
    const [cosYaw, sinYaw] = camera.orientation;
    for (const item of ornaments) {
      const angle = item.angle + rotation;
      const cosine = Math.cos(angle), sine = Math.sin(angle);
      const worldY = TREE_HEIGHT * item.h;
      const radius = item.radius * (1 + .007 * Math.sin(time * .93 + worldY * 3.1));
      item.front = sine * cosYaw + cosine * sinYaw;
      projectScenePoint(camera, cosine * radius, worldY, sine * radius, 16 / 9, item.point);
    }
    ornaments.sort((a, b) => a.front - b.front);

    for (const item of ornaments) {
      const age = time - appearance - item.onset;
      if (age <= 0) continue;
      const rise = smooth(0, .57, age);
      const face = smooth(-.46, .39, item.front);
      const breath = .96 + .04 * Math.sin(time * 1.24 + item.phase);
      const alpha = rise * (.14 + .86 * face) * breath;
      const { x, y, scale } = item.point;
      const diameter = item.diameter * scale * (.98 + .09 * rise);
      const textureScale = diameter / item.art.span;
      const drawSize = spriteSize * textureScale;
      const stringLength = diameter * (item.bell ? .23 : .20);
      const swing = (.132 + .044 * (1 - rise)) * Math.sin(time * 1.61 + item.phase)
        + .028 * Math.cos(time * 2.14 - item.phase);

      context.save();
      context.globalAlpha = treeDecorAlpha*(alpha);
      context.translate(x,y);
      context.rotate(swing);
      context.lineWidth = .62;
      context.strokeStyle = item.bell ? 'rgba(245,218,161,.52)' : 'rgba(179,227,244,.52)';
      context.beginPath();
      context.moveTo(0, -.6);
      context.lineTo(0, stringLength + .5);
      context.stroke();
      context.scale((item.bell ? .91 : .80) + .14 * face, 1);
      context.drawImage(item.art.canvas, -drawSize / 2, stringLength - item.art.attachY * textureScale, drawSize, drawSize);

      const gleam = Math.max(0, Math.sin(time * 1.01 + item.phase + .39)) ** 6;
      context.globalAlpha = treeDecorAlpha*(alpha * gleam * .73);
      context.fillStyle = item.bell ? '#fff0c3' : '#effdff';
      context.beginPath();
      context.arc(-diameter * .18, stringLength + diameter * (item.bell ? .46 : .29), .70 + .24 * scale, 0, TAU);
      context.fill();
      context.restore();
    }
  };
}


 let baubles,decor,decorKey='',star,starKey='';
 return function draw(context,time,stage){const style=readStyle();if(style.treeModel!=='spruce')return;if(style.bodyColor!==decorKey){decorKey=style.bodyColor;baubles=createVintageBaubles(decorKey);decor=createChristmasDecor(decorKey);}const camera={orientation:[Math.cos(view().yaw+Math.PI/2),Math.sin(view().yaw+Math.PI/2)]};
  if(stage>7.6){context.save();treeDecorAlpha=smooth(7.6,8.7,stage);baubles(context,time+12,camera);decor(context,time+12,camera);context.restore();
  }
  if(style.topper==='star'&&stage>8.2){const key=style.topperColor+':'+style.topperGlow;if(key!==starKey){starKey=key;star=createRadiantStar(style.topperColor,style.topperGlow);}context.save();treeDecorAlpha=smooth(8.2,9.4,stage);star(context,time+12,{x:0,y:TREE_HEIGHT,z:0,radius:.12*style.topperSize/75,light:1,roll:0,yaw:Math.sin(time*.33)*.10},camera);context.restore();}
 };
}

// Exposed only as source-level helpers for deterministic geometry verification.
export const referenceTreeGeometry={makeTree,makeGarlandMesh,makeGarlandDust};

