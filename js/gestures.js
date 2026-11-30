import { CONFIG } from './config.js';
export const ACTION = Object.freeze({ STOP:'STOP', FORWARD:'FORWARD', RIGHT:'RIGHT', LEFT:'LEFT' });
const FINGERS = [[ACTION.FORWARD,'index'],[ACTION.RIGHT,'pinky'],[ACTION.LEFT,'ring']];
const KEYS = ['wrist','indexBase','middleBase','pinkyBase','thumb','index','ring','pinky'];
const finite = p => p && [p.x,p.y,p.z].every(Number.isFinite);
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function pinchRatios(joints) {
  if (!joints || !KEYS.every(k=>finite(joints[k]))) return null;
  const size = (dist(joints.wrist,joints.middleBase)+dist(joints.indexBase,joints.pinkyBase))/2;
  if (!Number.isFinite(size) || size < 1e-6) return null;
  return Object.fromEntries(FINGERS.map(([action,finger])=>[action,dist(joints.thumb,joints[finger])/size]));
}
export class GestureEngine {
  constructor({pinchPress=CONFIG.pinchPress,pinchRelease=CONFIG.pinchRelease,ambiguityMargin=CONFIG.ambiguityMargin}={}) {
    if (!(pinchPress>0 && pinchRelease>pinchPress && ambiguityMargin>=0)) throw new Error('Invalid thresholds');
    this.press=pinchPress; this.release=pinchRelease; this.margin=ambiguityMargin; this.reset();
  }
  reset(){this.previous=new Set();this.latches=new Map();this.blocked=new Set();this.rearm=false;}
  update(samples) {
    const valid=new Map();
    for(const {id,joints} of samples){const ratios=pinchRatios(joints);if(ratios)valid.set(id,ratios);}
    const ids=new Set(valid.keys());
    const lost=[...this.previous].some(id=>!ids.has(id));
    this.previous=ids;
    if(lost){this.latches.clear();this.blocked.clear();this.rearm=true;}
    const result=(action,reason)=>({action,reason,count:valid.size});
    if(!valid.size) return result(ACTION.STOP,'No hands');
    if(this.rearm){
      if([...valid.values()].every(r=>Object.values(r).every(v=>v>=this.release))) this.rearm=false;
      return result(ACTION.STOP,'Tracking reset: open hands');
    }
    const active=[]; let ambiguity=false;
    for(const [id,ratios] of valid){
      const ranked=Object.entries(ratios).sort((a,b)=>a[1]-b[1]);
      const [best,second]=ranked;
      const allOpen=ranked.every(([,v])=>v>=this.release);
      if(this.blocked.has(id)) { if(allOpen)this.blocked.delete(id);else ambiguity=true;continue; }
      const held=this.latches.get(id);
      if(held){
        if(ratios[held]>=this.release){
          this.latches.delete(id);
          // No rollover into another pinch without a neutral frame.
          if(!allOpen){this.blocked.add(id);ambiguity=true;}
        }else if(second[1]<this.press && second[1]-best[1]<this.margin){
          this.latches.delete(id);this.blocked.add(id);ambiguity=true;
        }else if(best[0]!==held && best[1]<this.press){
          this.latches.delete(id);this.blocked.add(id);ambiguity=true;
        }else active.push(held);
        continue;
      }
      if(best[1]<this.press){
        if(second[1]<this.release && second[1]-best[1]<this.margin){this.blocked.add(id);ambiguity=true;}
        else {this.latches.set(id,best[0]);active.push(best[0]);}
      }
    }
    if(ambiguity) return result(ACTION.STOP,'Ambiguous contact: open hand');
    if(active.includes(ACTION.LEFT)&&active.includes(ACTION.RIGHT)){
      this.latches.clear();this.blocked.clear();this.rearm=true;
      return result(ACTION.STOP,'Conflicting turns: open hands');
    }
    // One action globally: forward has priority over either single turn.
    return result([ACTION.FORWARD,ACTION.RIGHT,ACTION.LEFT].find(a=>active.includes(a))??ACTION.STOP,'');
  }
}
