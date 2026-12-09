import * as THREE from './vendor/three.module.min.js';

// A presentation rig around the living card. The normal reader is untouched
// at identity; departure minifies the real geometry and erodes its paper.
export function createCardDeparture({canvas,camera,scene,root,rig,face,width,height}) {
  const amount={value:0},bounds={value:new THREE.Vector4(0,0,1,1)},ink={value:new THREE.Color('#d6edff')};
  let pose=null;
  const materials=new Set();
  root.traverse(object=>{for(const material of object.material?(Array.isArray(object.material)?object.material:[object.material]):[]){
    if(materials.has(material))continue;materials.add(material);
    const previous=material.onBeforeCompile,cache=material.customProgramCacheKey.bind(material);
    material.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      Object.assign(shader.uniforms,{uDeparture:amount,uDepartureRect:bounds,uDepartureInk:ink});
      shader.fragmentShader=`uniform float uDeparture;uniform vec4 uDepartureRect;uniform vec3 uDepartureInk;\n`+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        if(uDeparture>0.00001){
          vec2 uv=(gl_FragCoord.xy-uDepartureRect.xy)/max(uDepartureRect.zw,vec2(1.));
          vec2 cell=floor(uv*vec2(126.,180.));
          float grain=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
          float radius=length((uv-.5)*vec2(1.,.78));
          float field=clamp((.66-radius)*1.50+grain*.27,.008,.995);
          float remaining=field-uDeparture;
          if(remaining<0.)discard;
          float hotEdge=1.-smoothstep(0.,.040,remaining);
          diffuseColor.rgb=mix(diffuseColor.rgb,uDepartureInk*2.6,hotEdge*.90);
        }
      `);
    };
    material.customProgramCacheKey=()=>cache()+':paper-departure-v1';
  }});
  const corner=new THREE.Vector3(),center=new THREE.Vector3();
  function rect(){
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const [x,y] of [[-width/2,-height/2],[-width/2,height/2],[width/2,height/2],[width/2,-height/2]]){
      corner.set(x,y,0);face.localToWorld(corner);corner.project(camera);
      const xCss=(corner.x+1)*canvas.clientWidth/2,yCss=(1-corner.y)*canvas.clientHeight/2;
      x0=Math.min(x0,xCss);x1=Math.max(x1,xCss);y0=Math.min(y0,yCss);y1=Math.max(y1,yCss);
    }
    const box=canvas.getBoundingClientRect();
    return {x:box.left+x0,y:box.top+y0,width:x1-x0,height:y1-y0,cx:box.left+(x0+x1)/2,cy:box.top+(y0+y1)/2};
  }
  function reset(){pose=null;amount.value=0;rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.setScalar(1);}
  function set(value){if(!value){reset();return;}pose={...value};amount.value=Math.max(0,Math.min(1,value.dissolve||0));if(value.color)ink.value.set(value.color);}
  function update(){
    if(!pose)return;
    const box=canvas.getBoundingClientRect(),scale=Math.max(.001,pose.scale);
    rig.position.set(0,0,0);rig.rotation.set(0,0,pose.roll||0);rig.scale.setScalar(scale);
    scene.updateMatrixWorld(true);face.getWorldPosition(center);
    const distance=camera.position.z-center.z,tan=Math.tan(camera.fov*Math.PI/360);
    const x=camera.position.x+((pose.x-box.left)/box.width*2-1)*distance*tan*camera.aspect;
    const y=camera.position.y+(1-(pose.y-box.top)/box.height*2)*distance*tan;
    rig.position.set(x-center.x,y-center.y,0);
    const r=rect(),ratio=canvas.width/Math.max(1,box.width);
    bounds.value.set((r.x-box.left)*ratio,(box.height-r.y+box.top-r.height)*ratio,Math.max(1,r.width*ratio),Math.max(1,r.height*ratio));
  }
  return {set,reset,update,rect,stats:()=>({active:Boolean(pose),scale:pose?.scale??1,dissolve:amount.value})};
}
