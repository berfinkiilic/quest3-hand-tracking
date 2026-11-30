import * as THREE from 'three';
import {CONFIG} from './config.js';
import {GestureEngine,ACTION} from './gestures.js';
import {horizontalForward,stepLocomotion} from './locomotion.js';
import {toModel,floorOffset} from './scale.js';
import {createScene,loadArchitecture,disposeScene} from './scene.js';
import {DesktopHands} from './desktop-hands.js';
import {XRHands} from './xr-hands.js';
import {HUD} from './hud.js';
const $=id=>document.getElementById(id);
const ui={enter:$('enter-vr'),exit:$('exit-vr'),reset:$('reset'),estimate:$('estimated-floor'),xrMessage:$('xr-message'),start:$('start-camera'),stop:$('stop-camera'),cameraMessage:$('camera-message'),previewEmpty:$('preview-empty'),gesture:$('gesture'),mode:$('mode'),hands:$('hands'),fps:$('fps'),position:$('position'),walk:$('walk'),turn:$('turn')};
function boot(){
 const world=createScene();const {scene,rig,camera}=world;
 let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){ui.xrMessage.textContent=`WebGL unavailable: ${e.message}`;ui.start.disabled=true;return;}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.xr.enabled=true;renderer.xr.setFramebufferScaleFactor(1);renderer.outputColorSpace=THREE.SRGBColorSpace;
 $('viewport').appendChild(renderer.domElement);
 const gestures=new GestureEngine(),xrHands=new XRHands(rig),hud=new HUD(rig);
 let state={...CONFIG.spawn},vertical=0,session=null,starting=false,supported=false,refType='local-floor',calibrated=false,lastTime=null,lastUI=-Infinity,lastForward={x:0,z:-1},pitch=0,frames=0,fps=0,fpsSince=null,disposed=false;
 const keys=new Set();const speeds={walkMps:CONFIG.walkMps,turnDegPerSec:CONFIG.turnDegPerSec};
 const desktop=new DesktopHands($('video'),$('landmarks'),message=>{ui.cameraMessage.textContent=message;sync();});
 function sync(){const busy=starting||!!session;ui.enter.disabled=!supported||busy;ui.enter.hidden=!!session&&!starting;ui.exit.hidden=!session||starting;ui.exit.disabled=starting;ui.estimate.disabled=busy;ui.start.disabled=busy||desktop.state!=='off';ui.stop.disabled=busy||desktop.state==='off';ui.previewEmpty.hidden=desktop.state==='on';ui.previewEmpty.textContent=desktop.state==='loading'?'Loading camera…':'Camera off';}
 function applyRig(){rig.position.set(state.x,vertical,state.z);rig.rotation.set(0,state.yaw,0);rig.updateMatrixWorld(true);}
 function desktopPose(){camera.position.set(0,CONFIG.eyeHeightM,0);camera.rotation.set(pitch,0,0,'YXZ');camera.updateMatrixWorld(true);}
 function reset(){state={...CONFIG.spawn};lastForward={x:0,z:-1};pitch=0;gestures.reset();keys.clear();if(!session){vertical=0;desktopPose();}applyRig();}
 reset();
 function resize(){if(renderer.xr.isPresenting)return;const v=$('viewport');const w=Math.max(1,v.clientWidth),h=Math.max(1,v.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 const observer=new ResizeObserver(resize);observer.observe($('viewport'));resize();
 function updateSpeeds(){speeds.walkMps=Number(ui.walk.value);speeds.turnDegPerSec=Number(ui.turn.value);$('walk-out').value=`${speeds.walkMps.toFixed(2)} m/s`;$('turn-out').value=`${speeds.turnDegPerSec}°/s`;}
 ui.walk.step='0.05';ui.walk.value=String(CONFIG.walkMps);ui.turn.value=String(CONFIG.turnDegPerSec);ui.walk.oninput=ui.turn.oninput=updateSpeeds;updateSpeeds();
 $('scale').textContent=`1:${CONFIG.scaleDenominator} → 1:1 world`;$('eye').textContent=`${CONFIG.eyeHeightM.toFixed(2)} m / ${toModel(CONFIG.eyeHeightM,CONFIG.scaleDenominator).toFixed(5)} model m`;
 loadArchitecture(world,message=>$('asset-message').textContent=message);
 async function checkXR(){try{supported=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr');ui.xrMessage.textContent=supported?'Immersive VR available. Enable hand tracking on Quest and put controllers down.':!window.isSecureContext?'VR requires HTTPS.':'Immersive VR unavailable here. Desktop mode is ready.';}catch(e){ui.xrMessage.textContent=`WebXR check failed: ${e.message}`;}sync();}
 checkXR();navigator.xr?.addEventListener?.('devicechange',checkXR);
 ui.start.onclick=()=>{keys.clear();gestures.reset();desktop.start();};ui.stop.onclick=()=>{desktop.stop();gestures.reset();keys.clear();};ui.reset.onclick=reset;
 function endSession(ended){if(session!==ended)return;if(disposed){session=null;return;}session=null;starting=false;calibrated=false;vertical=0;gestures.reset();xrHands.hide();hud.hide();lastTime=null;lastForward={x:0,z:-1};keys.clear();pitch=0;desktopPose();applyRig();ui.xrMessage.textContent='VR ended. Start Camera to resume webcam tracking.';ui.mode.textContent='Desktop';ui.gesture.textContent='STOP';ui.hands.textContent='0';sync();requestAnimationFrame(()=>{if(!disposed&&!session){desktopPose();applyRig();resize();}});}
 ui.enter.onclick=async()=>{
   if(!supported||starting||session)return;starting=true;keys.clear();gestures.reset();sync();
   desktop.stop('Webcam paused for immersive VR.');
   refType=ui.estimate.checked?'local':'local-floor';calibrated=false;vertical=0;
   let requested=null;
   try{
     // requestSession is invoked directly from the user click, before any await.
     requested=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:refType==='local-floor'?['local-floor']:[],optionalFeatures:['hand-tracking']});
     session=requested;session.addEventListener('end',()=>endSession(requested),{once:true});
     reset();renderer.xr.setReferenceSpaceType(refType);await renderer.xr.setSession(session);
     if(session!==requested)return;starting=false;lastTime=null;renderer.xr.setFoveation(1);
     ui.xrMessage.textContent=refType==='local-floor'?'VR active · floor reference.':'VR active · estimated floor; stand at reference height on entry.';sync();
   }catch(e){if(requested){try{await requested.end();}catch{}if(session===requested)endSession(requested);}starting=false;ui.xrMessage.textContent=`Could not enter VR: ${e.message}. ${refType==='local-floor'?'If floor space is unsupported, select estimated floor and click Enter VR again. ':''}Check headset/browser permissions.`;sync();}
 };
 ui.exit.onclick=async()=>{try{await session?.end();}catch(e){ui.xrMessage.textContent=`Could not exit: ${e.message}`;}};
 const relevant=new Set(['KeyW','KeyA','KeyD','ArrowUp','ArrowLeft','ArrowRight']);
 window.addEventListener('keydown',e=>{if(!relevant.has(e.code)||/INPUT|BUTTON|TEXTAREA|SELECT/.test(e.target.tagName))return;if(!session&&desktop.state==='off'){e.preventDefault();keys.add(e.code);}});window.addEventListener('keyup',e=>keys.delete(e.code));
 function keyboard(){const left=keys.has('KeyA')||keys.has('ArrowLeft'),right=keys.has('KeyD')||keys.has('ArrowRight');if(left&&right)return ACTION.STOP;if(keys.has('KeyW')||keys.has('ArrowUp'))return ACTION.FORWARD;return left?ACTION.LEFT:right?ACTION.RIGHT:ACTION.STOP;}
 window.addEventListener('blur',()=>{keys.clear();if(!session)gestures.update([]);});document.addEventListener('visibilitychange',()=>{keys.clear();gestures.update([]);lastTime=null;if(document.hidden&&!session&&desktop.state!=='off')desktop.stop('Camera stopped while page was hidden.');});
 let drag=null;const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{if(session||starting||e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id||session||starting)return;state.yaw-=(e.clientX-drag.x)*.003;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-drag.y)*.003,-Math.PI*.48,Math.PI*.48);drag.x=e.clientX;drag.y=e.clientY;desktopPose();applyRig();});for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>drag=null);
 function animate(time,frame){
   const dt=lastTime===null?0:Math.min(CONFIG.maxDeltaSeconds,Math.max(0,(time-lastTime)/1000));lastTime=time;
   if(fpsSince===null||time<fpsSince){fpsSince=time;frames=0;}frames++;if(time-fpsSince>=500){fps=frames*1000/(time-fpsSince);fpsSince=time;frames=0;}
   let result={action:ACTION.STOP,count:0,reason:''};let pose=null;let headLocal={x:0,z:0};let canMove=false;
   const presenting=!!session&&renderer.xr.isPresenting;
   if(presenting){
     const space=renderer.xr.getReferenceSpace();
     if(frame&&space&&session.visibilityState==='visible'){
       try{pose=frame.getViewerPose(space);if(pose){if(!calibrated){vertical=floorOffset(refType,CONFIG.eyeHeightM,pose.transform.position.y);calibrated=true;}headLocal=pose.transform.position;lastForward=horizontalForward(pose.transform.orientation,lastForward);result=gestures.update(xrHands.read(frame,space,session));canMove=true;}else{result=gestures.update([]);xrHands.hide();}}catch(e){result=gestures.update([]);xrHands.hide();result.reason='XR tracking unavailable';}
     }else{result=gestures.update([]);xrHands.hide();}
     if(!result.count&&!result.reason.includes('reset'))result.reason=Array.from(session.inputSources).some(s=>s.hand)?'Hands not tracked':'Enable hand tracking; put controllers down';
     if(pose)hud.update(pose,`${result.action}  ·  ${result.count} hand(s)`,result.reason||`${speeds.walkMps.toFixed(2)} m/s · ${speeds.turnDegPerSec}°/s · 1:${CONFIG.scaleDenominator}`);else hud.hide();
   }else if(!session&&!starting&&!document.hidden){
     lastForward=horizontalForward(camera.quaternion,lastForward);canMove=true;
     if(desktop.state==='on')result=gestures.update(desktop.read(time));else if(desktop.state==='off')result={action:keyboard(),count:0,reason:'Keyboard'};
   }
   if(canMove)state=stepLocomotion(state,result.action,dt,speeds,lastForward,headLocal);applyRig();
   if(time-lastUI>=150||time<lastUI){lastUI=time;ui.mode.textContent=presenting?`VR / ${refType}`:'Desktop';ui.hands.textContent=String(result.count);ui.gesture.textContent=result.action;ui.gesture.title=result.reason;$('gesture-reason').textContent=result.reason;ui.fps.textContent=fps?fps.toFixed(0):'—';ui.position.textContent=`${state.x.toFixed(2)}, ${state.z.toFixed(2)}`;if(presenting)ui.xrMessage.textContent=`VR · ${refType} · ${result.reason||'Native hand input'}`;}
   renderer.render(scene,camera);
 }
 renderer.setAnimationLoop(animate);
 function cleanup(){if(disposed)return;disposed=true;renderer.setAnimationLoop(null);desktop.stop();if(session)session.end().catch(()=>{});observer.disconnect();navigator.xr?.removeEventListener?.('devicechange',checkXR);xrHands.dispose();disposeScene(scene);renderer.dispose();}
 window.addEventListener('pagehide',e=>{if(!e.persisted)cleanup();});sync();
}
boot();
