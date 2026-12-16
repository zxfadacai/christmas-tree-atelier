// Offline vanilla host for the pinned author's EnvelopeScene.tsx.
// Envelope/flap/wax geometry, seal fracture and opening time are upstream.
import * as THREE from './third_party/card-engine/vendor/three.module.min.js';
import {buildPaperEnvelope} from './third_party/christmas-cards/upstream/src/lib/envelope/paperEnvelope.ts';
import {buildWaxSeal} from './third_party/christmas-cards/upstream/src/lib/envelope/waxSeal.ts';
import {initialSeal,sealPressStep,sealVisual} from './third_party/christmas-cards/upstream/src/lib/envelope/sealPress.ts';
import {openPose,OPEN_TIMELINE_S} from './third_party/christmas-cards/upstream/src/lib/envelope/timeline.ts';
import {envelopeHint} from './third_party/christmas-cards/upstream/src/lib/envelope/sceneHints.ts';
import {createRoomEnvironment,fitStage} from './third_party/card-engine/scene.js';
import {CARD_W,CARD_H} from './third_party/card-engine/layout.js';
import {createCardShadowTexture,CARD_SHADOW_PAD_X,CARD_SHADOW_PAD_Y,CARD_SHADOW_OFFSET} from './third_party/card-engine/surfaces.js';

export function createEnvelope(host,options){
  const canvas=host.querySelector('canvas'),button=host.querySelector('button'),hint=host.querySelector('[role=status]');
  let disposed=false,ready=false,opening=false,opened=false,dirty=true,t=0,raf=0,last=performance.now(),instant=options.reduced,seal=initialSeal('sealed');
  const lowPower=(navigator.hardwareConcurrency||8)<=4||((navigator.deviceMemory||8)<=4);const renderer=new THREE.WebGLRenderer({canvas,antialias:!lowPower,alpha:true,powerPreference:'high-performance'});
  renderer.localClippingEnabled=true;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=!lowPower;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.NeutralToneMapping;renderer.setClearAlpha(0);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.1,100),pmrem=new THREE.PMREMGenerator(renderer),room=createRoomEnvironment(),environment=pmrem.fromScene(room,.10);
  scene.environment=environment.texture;scene.environmentIntensity=.25;
  room.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
  scene.add(new THREE.AmbientLight(0xfff9f8,1.3),new THREE.HemisphereLight(0xfffaf6,0xe0d2cc,.45));
  const key=new THREE.DirectionalLight(0xfff8f0,1.45);key.position.set(6.8,4.8,3.2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{near:1,far:20,left:-4,right:4,top:6.5,bottom:-5});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0006;scene.add(key);
  const rim=new THREE.DirectionalLight(0xdce8ff,.65);rim.position.set(-5.5,-2,2.8);scene.add(rim);
  const envelope=buildPaperEnvelope('ivory',Math.min(16,renderer.capabilities.getMaxAnisotropy()));scene.add(envelope.group);
  const wax=buildWaxSeal({color:'red',stamp:'snowflake'});wax.group.position.copy(envelope.sealAt);envelope.group.add(wax.group);
  const edge=new THREE.MeshStandardMaterial({color:0xe6ddd1,roughness:.9}),cover=new THREE.MeshStandardMaterial({roughness:.8,metalness:.02}),geo=new THREE.BoxGeometry(CARD_W,CARD_H,.022),card=new THREE.Mesh(geo,[edge,edge,edge,edge,cover,edge]);card.castShadow=true;card.receiveShadow=true;scene.add(card);
  const shadowTex=new THREE.CanvasTexture(createCardShadowTexture()),shadowMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:1}),shadowGeo=new THREE.PlaneGeometry(CARD_W*CARD_SHADOW_PAD_X,CARD_H*CARD_SHADOW_PAD_Y),shadow=new THREE.Mesh(shadowGeo,shadowMat);shadow.position.set(CARD_SHADOW_OFFSET.x,CARD_SHADOW_OFFSET.y,CARD_SHADOW_OFFSET.z);card.add(shadow);
  const textures=[];let stage;
  function resize(){dirty=true;const w=host.clientWidth||1,h=host.clientHeight||1;renderer.setPixelRatio(Math.min(Math.max(1.5,devicePixelRatio||1),2,2048/Math.max(w,h)));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();stage=fitStage(CARD_W,CARD_H,30,w/h);}
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  const load=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('信封内的卡面暂未载入'));img.src=src;});
  const texture=(img,color)=>{const tex=new THREE.Texture(img);if(color)tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;textures.push(tex);return tex;};
  const readyPromise=Promise.all([load(options.coverSrc),options.normalSrc?load(options.normalSrc):null,options.surfaceSrc?load(options.surfaceSrc):null]).then(([img,normal,surface])=>{if(disposed)return;cover.map=texture(img,true);if(normal)cover.normalMap=texture(normal,false);if(surface){cover.metalnessMap=cover.roughnessMap=texture(surface,false);cover.metalness=cover.roughness=1;}cover.needsUpdate=true;ready=true;button.disabled=false;hint.textContent=envelopeHint({mode:'open',stage:'sealed',ready:true,deliverLabel:null});options.onReady?.();}).catch(error=>{if(!disposed){hint.textContent='信封暂未载入，点此阅读贺卡';button.disabled=false;button.onclick=()=>options.onOpened?.();options.onError?.(error);}});
  function breakSeal(skip=false){if(!ready||seal.stage!=='sealed')return;instant=options.reduced||skip;seal=sealPressStep(seal,{type:'break'},instant);button.disabled=true;hint.textContent='';options.onBreak?.();}
  button.disabled=true;button.onclick=e=>breakSeal(e.detail===0);
  const look=new THREE.Vector3(),sealWorld=new THREE.Vector3();
  function frame(now){if(disposed)return;raf=requestAnimationFrame(frame);const dt=document.hidden?0:Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(!ready||(seal.stage==='sealed'&&!dirty))return;
    if(opening)t=Math.min(OPEN_TIMELINE_S,t+(instant?OPEN_TIMELINE_S:dt));seal=sealPressStep(seal,{type:'tick',dt:dt*1000},instant);const v=sealVisual(seal);if(seal.stage==='broken'&&!opening){opening=true;t=instant?OPEN_TIMELINE_S:0;}
    const pose=openPose(t);envelope.group.position.y=pose.envelope.y;envelope.setFold(pose.flapFold);card.visible=opening;card.position.set(pose.card.x,pose.card.y,pose.card.z);card.rotation.set(pose.card.rotX,pose.card.rotY,pose.card.rotZ);
    const z=stage.closedZ*pose.camera.distance,ob=pose.camera.oblique;look.set(0,pose.camera.lookY+stage.camYPerZ*z*(1-ob),0);camera.position.set(ob*.07*z,look.y-ob*.065*z,z);camera.lookAt(look);
    wax.group.visible=v.crack<1;const split=.06*(1-(1-v.crack)**3),fall=1.8*v.crack*v.crack;wax.halves[0].position.set(-split,-fall,0);wax.halves[1].position.set(split,-fall*.8,0);wax.halves[0].rotation.z=.5*v.crack;wax.halves[1].rotation.z=-.4*v.crack;for(const mat of wax.material)mat.opacity=1-Math.max(0,v.crack-.5)*2;
    scene.updateMatrixWorld(true);wax.group.getWorldPosition(sealWorld);wax.planes[0].constant=sealWorld.x;wax.planes[1].constant=-sealWorld.x;shadowMat.opacity=Math.min(1,Math.max(0,1-pose.card.z/.3));renderer.render(scene,camera);dirty=false;
    if(opening&&!opened&&t>=OPEN_TIMELINE_S){opened=true;options.onOpened?.();}
  }
  raf=requestAnimationFrame(frame);
  return {readyPromise,breakSeal,getStats:()=>({ready,seal:seal.stage,time:t,phase:openPose(t).phase,opening,opened,renderSize:{width:canvas.width,height:canvas.height}}),dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);observer.disconnect();button.onclick=null;envelope.dispose();wax.dispose();geo.dispose();edge.dispose();cover.dispose();shadowGeo.dispose();shadowMat.dispose();shadowTex.dispose();textures.forEach(t=>t.dispose());key.shadow.dispose();environment.dispose();pmrem.dispose();renderer.dispose();}};
}
