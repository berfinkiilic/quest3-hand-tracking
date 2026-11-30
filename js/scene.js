import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from './config.js';
import { toModel,assetToWorldFactor } from './scale.js';
export function createScene(){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xdbe4e1);scene.fog=new THREE.Fog(0xdbe4e1,32,75);
  scene.add(new THREE.HemisphereLight(0xf5faf5,0x77817c,2.2));const sun=new THREE.DirectionalLight(0xfff6df,2.2);sun.position.set(5,10,4);scene.add(sun);
  const modelRoot=new THREE.Group();modelRoot.name='1:70 physical model in meters';modelRoot.scale.setScalar(CONFIG.scaleDenominator);scene.add(modelRoot);
  const demo=new THREE.Group();modelRoot.add(demo);const m=v=>toModel(v,CONFIG.scaleDenominator);
  const materials={floor:new THREE.MeshStandardMaterial({color:0xc7ccc4,roughness:1}),wall:new THREE.MeshStandardMaterial({color:0xe8e4d8,roughness:0.9}),dark:new THREE.MeshStandardMaterial({color:0x53605c,roughness:0.8}),green:new THREE.MeshStandardMaterial({color:0x718c74,roughness:0.8}),orange:new THREE.MeshStandardMaterial({color:0xb96b50,roughness:0.8})};
  function box(w,h,d,x,y,z,mat){const mesh=new THREE.Mesh(new THREE.BoxGeometry(m(w),m(h),m(d)),mat);mesh.position.set(m(x),m(y),m(z));demo.add(mesh);return mesh;}
  box(18,.12,24,0,-.06,-3,materials.floor);
  const grid=new THREE.GridHelper(m(24),24,0x7b8984,0xa6b1aa);grid.position.set(0,m(.005),m(-3));demo.add(grid);
  // A clear central axis with a 1.2 m × 2.2 m doorway, room beyond.
  box(5.4,3.2,.2,-3.3,1.6,0,materials.wall);box(5.4,3.2,.2,3.3,1.6,0,materials.wall);box(1.2,1,.2,0,2.7,0,materials.wall);
  box(.2,3.2,12,-6,1.6,-6,materials.wall);box(.2,3.2,12,6,1.6,-6,materials.wall);box(12.2,3.2,.2,0,1.6,-12,materials.wall);
  for(const x of [-.68,.68])box(.12,2.2,.28,x,1.1,0,materials.dark);box(1.48,.12,.28,0,2.26,0,materials.dark);
  box(1.2,.75,1.2,-2.6,.375,3,materials.green);box(1.0,1.0,1.0,2.7,.5,3.2,materials.orange);
  box(2.2,.45,.65,-4.2,.225,-3.4,materials.green);box(1.5,1.4,1.5,3.5,.7,-5.5,materials.dark);box(1.8,.75,.8,-3,.375,-8.5,materials.orange);
  // 1.60 m eye-reference post and 1 m cube.
  box(.065,CONFIG.eyeHeightM,.065,2,CONFIG.eyeHeightM/2,-2.4,materials.dark);box(.28,.035,.18,2,CONFIG.eyeHeightM,-2.4,materials.orange);
  function sign(lines,x,y,z,w,h){
    const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#263b36';ctx.fillRect(0,0,512,256);ctx.fillStyle='#e8f0dc';ctx.font='bold 52px sans-serif';ctx.fillText(lines[0],30,90);ctx.font='30px sans-serif';ctx.fillText(lines[1],30,155);ctx.fillStyle='#a9ca8b';ctx.fillRect(30,190,450,4);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(m(w),m(h)),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));mesh.position.set(m(x),m(y),m(z));demo.add(mesh);
  }
  sign(['01  ↑','ENTRY / FORWARD'],0,2.72,.111,1.0,.5);sign(['←  LEFT','TURN / RING'], -3.3,2,.111,2,1);sign(['RIGHT  →','TURN / PINKY'],3.3,2,.111,2,1);sign(['1.00 m','REFERENCE CUBE'],2.7,1.35,3.2,1.05,.525);sign([`${CONFIG.eyeHeightM.toFixed(2)} m`,'EYE REFERENCE'],2,CONFIG.eyeHeightM+.35,-2.4,1.1,.55);sign(['02 / ROOM','WALK THROUGH'],0,2.3,-11.87,2.6,1.3);
  // Flat arrows on ground: -Z is forward.
  for(const z of [3,1,-2,-5,-8]){const shape=new THREE.Shape();shape.moveTo(m(-.12),m(-.32));shape.lineTo(m(.12),m(-.32));shape.lineTo(m(.12),m(.05));shape.lineTo(m(.27),m(.05));shape.lineTo(0,m(.35));shape.lineTo(m(-.27),m(.05));shape.lineTo(m(-.12),m(.05));shape.closePath();const arrow=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color:0x53665b}));arrow.rotation.x=-Math.PI/2;arrow.position.set(0,m(.012),m(z));demo.add(arrow);}
  const rig=new THREE.Group();scene.add(rig);const camera=new THREE.PerspectiveCamera(65,1,.03,100);rig.add(camera);
  return {scene,rig,camera,modelRoot,demo};
}
export async function loadArchitecture({modelRoot,demo},onStatus){
  if(!CONFIG.modelURL){onStatus('Built-in 1:70 source model.');return;}
  try{const url=new URL(CONFIG.modelURL,document.baseURI).href;const gltf=await new GLTFLoader().loadAsync(url);const object=gltf.scene;const factor=assetToWorldFactor(CONFIG.modelUnits,CONFIG.scaleDenominator)/CONFIG.scaleDenominator;const wrapper=new THREE.Group();wrapper.scale.setScalar(factor);const o=CONFIG.modelOffsetM;wrapper.position.set(o.x/CONFIG.scaleDenominator,o.y/CONFIG.scaleDenominator,o.z/CONFIG.scaleDenominator);wrapper.add(object);modelRoot.add(wrapper);demo.visible=!CONFIG.hideDemoOnModelLoad;onStatus(`Loaded ${CONFIG.modelURL}`);}catch(e){onStatus(`Model failed; built-in scene remains: ${e.message}`);}
}
export function disposeScene(scene){const geometries=new Set(),materials=new Set(),textures=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const mat of (Array.isArray(o.material)?o.material:[o.material]))if(mat){materials.add(mat);for(const v of Object.values(mat))if(v?.isTexture)textures.add(v);}});textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());}
