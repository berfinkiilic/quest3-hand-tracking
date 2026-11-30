import { CONFIG } from './config.js';
const VERSION='0.10.21';
const CDN=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}`;
const MODEL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const MAP={wrist:0,indexBase:5,middleBase:9,pinkyBase:17,thumb:4,index:8,ring:16,pinky:20};
const LINKS=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
export class DesktopHands {
  constructor(video,canvas,onStatus){Object.assign(this,{video,canvas,onStatus});this.ctx=canvas.getContext('2d');this.generation=0;this.state='off';this.samples=[];this.lastSample=-Infinity;this.lastVideo=-1;this.lastAttempt=-Infinity;}
  async start(){
    if(this.state!=='off')return;
    const generation=++this.generation;this.state='loading';this.onStatus('Requesting webcam permission…');
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('Webcam requires HTTPS and a supported browser.');
      const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false});
      if(generation!==this.generation){stream.getTracks().forEach(t=>t.stop());return;}
      this.stream=stream;this.video.srcObject=stream;
      for(const track of stream.getVideoTracks())track.addEventListener('ended',()=>{if(generation===this.generation)this.stop('Camera disconnected.');},{once:true});
      await this.video.play();
      if(generation!==this.generation)return;
      this.onStatus('Loading hand tracking model…');
      const {FilesetResolver,HandLandmarker}=await import(`${CDN}/vision_bundle.mjs`);
      if(generation!==this.generation)return;
      const vision=await FilesetResolver.forVisionTasks(`${CDN}/wasm`);
      if(generation!==this.generation)return;
      const tracker=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:MODEL,delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:0.55,minHandPresenceConfidence:0.55,minTrackingConfidence:0.55});
      if(generation!==this.generation){tracker.close();return;}
      this.tracker=tracker;this.state='on';this.onStatus('Camera active. Show your palm and make one pinch.');
    }catch(e){if(generation!==this.generation)return;const message=e.name==='NotAllowedError'?'Permission denied. Allow camera access in the browser site settings, then retry.':e.name==='NotFoundError'?'No webcam found. Keyboard navigation is available.':`Camera unavailable: ${e.message}`;this.stop(message);}
  }
  stop(message='Camera off. Keyboard navigation available.'){
    ++this.generation;this.state='off';this.samples=[];this.lastSample=-Infinity;this.lastVideo=-1;this.lastAttempt=-Infinity;
    this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.video.pause();this.video.srcObject=null;
    this.tracker?.close();this.tracker=null;this.clear();this.onStatus(message);
  }
  clear(){this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);}
  draw(hands){
    const w=this.video.videoWidth,h=this.video.videoHeight;if(!w||!h)return;
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
    this.clear();const ctx=this.ctx;
    for(const hand of hands){ctx.strokeStyle='#d5f5a0';ctx.lineWidth=2.5;ctx.beginPath();for(const [a,b] of LINKS){if(!hand[a]||!hand[b])continue;ctx.moveTo(hand[a].x*w,hand[a].y*h);ctx.lineTo(hand[b].x*w,hand[b].y*h);}ctx.stroke();ctx.fillStyle='#fff';for(const p of hand){ctx.beginPath();ctx.arc(p.x*w,p.y*h,3,0,Math.PI*2);ctx.fill();}}
  }
  read(now){
    if(this.state!=='on')return [];
    const {video}=this;
    if(video.readyState>=2&&video.currentTime!==this.lastVideo&&now-this.lastAttempt>=1000/CONFIG.cameraInferenceHz){
      this.lastVideo=video.currentTime;this.lastAttempt=now;
      try{
        const r=this.tracker.detectForVideo(video,now);const samples=[];const counts=new Map();
        const handedness=r.handedness??r.handednesses??[];
        for(let i=0;i<(r.worldLandmarks??[]).length;i++){
          const points=r.worldLandmarks[i];const id=handedness[i]?.[0]?.categoryName;
          if(!id)continue;counts.set(id,(counts.get(id)??0)+1);
          samples.push({id,joints:Object.fromEntries(Object.entries(MAP).map(([key,index])=>[key,points[index]]))});
        }
        this.samples=samples.filter(s=>counts.get(s.id)===1);this.lastSample=now;this.draw(r.landmarks??[]);
      }catch(e){this.stop(`Hand inference failed: ${e.message}`);return [];}
    }
    if(now-this.lastSample>CONFIG.staleMs){this.samples=[];this.clear();}
    return this.samples;
  }
}
