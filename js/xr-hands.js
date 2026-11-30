import * as THREE from 'three';
const MAP={wrist:'wrist',indexBase:'index-finger-metacarpal',middleBase:'middle-finger-metacarpal',pinkyBase:'pinky-finger-metacarpal',thumb:'thumb-tip',index:'index-finger-tip',ring:'ring-finger-tip',pinky:'pinky-finger-tip'};
// Proximal phalanx joint is the knuckle (MCP), matching MediaPipe landmark 5/9/17.
MAP.indexBase='index-finger-phalanx-proximal';MAP.middleBase='middle-finger-phalanx-proximal';MAP.pinkyBase='pinky-finger-phalanx-proximal';
export class XRHands {
  constructor(rig){
    this.geometry=new THREE.SphereGeometry(0.008,8,6);this.material=new THREE.MeshBasicMaterial({color:0xd5f5a0});this.matrix=new THREE.Matrix4();
    this.meshes=Array.from({length:2},()=>{const m=new THREE.InstancedMesh(this.geometry,this.material,Object.keys(MAP).length);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.visible=false;rig.add(m);return m;});
  }
  read(frame,space,session){
    this.hide();if(!frame||!space||!session||typeof frame.getJointPose!=='function')return [];
    const result=[];
    for(const source of session.inputSources){
      if(!source.hand)continue;const joints={};let complete=true;
      for(const [key,name] of Object.entries(MAP)){
        const joint=source.hand.get(name);const pose=joint?frame.getJointPose(joint,space):null;
        if(!pose){complete=false;break;}joints[key]=pose.transform.position;
      }
      if(!complete)continue;
      result.push({id:source,joints});const mesh=this.meshes[result.length-1];if(!mesh)continue;
      Object.values(joints).forEach((p,i)=>{this.matrix.makeTranslation(p.x,p.y,p.z);mesh.setMatrixAt(i,this.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.visible=true;
    }
    return result;
  }
  hide(){for(const mesh of this.meshes)mesh.visible=false;}
  dispose(){for(const mesh of this.meshes){mesh.removeFromParent();mesh.dispose();}this.geometry.dispose();this.material.dispose();}
}
