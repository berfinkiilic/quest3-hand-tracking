import { ACTION } from './gestures.js';
export const radians = degrees => degrees*Math.PI/180;
export function horizontalForward(q, fallback={x:0,z:-1}) {
  // Quaternion rotating the local -Z axis; yaw only for translation.
  const x=-2*(q.x*q.z+q.w*q.y), z=-(1-2*(q.x*q.x+q.y*q.y));
  const length=Math.hypot(x,z);
  return length>0.0001 ? {x:x/length,z:z/length} : {...fallback};
}
export function rotateXZ(x,z,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);return{x:c*x+s*z,z:-s*x+c*z};}
export function stepLocomotion(state, action, dt, {walkMps,turnDegPerSec}, headForward, headLocal={x:0,z:0}) {
  const next={...state};
  if(!(dt>0))return next;
  if(action===ACTION.FORWARD){const f=rotateXZ(headForward.x,headForward.z,state.yaw);next.x+=f.x*walkMps*dt;next.z+=f.z*walkMps*dt;}
  if(action===ACTION.LEFT||action===ACTION.RIGHT){
    // Rotate around the current physical head's horizontal location, not the tracking origin.
    const before=rotateXZ(headLocal.x,headLocal.z,state.yaw);
    next.yaw=state.yaw+(action===ACTION.LEFT?1:-1)*radians(turnDegPerSec)*dt;
    next.yaw=Math.atan2(Math.sin(next.yaw),Math.cos(next.yaw));
    const after=rotateXZ(headLocal.x,headLocal.z,next.yaw);
    next.x+=before.x-after.x;next.z+=before.z-after.z;
  }
  return next;
}
