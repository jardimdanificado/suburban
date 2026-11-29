// Moving shadow casters must invalidate cached shadows before the same frame is drawn.
export function trackShadowTransform(renderer,object){
 const prev=object.userData.shadowTransform;
 const vis=object.visible,px=object.position.x,py=object.position.y,pz=object.position.z,rx=object.rotation.x,ry=object.rotation.y,rz=object.rotation.z,sx=object.scale.x,sy=object.scale.y,sz=object.scale.z;
 if(!prev){
  object.userData.shadowTransform=[vis,px,py,pz,rx,ry,rz,sx,sy,sz];
  renderer.watercraftShadowDirty=true;
  return;
 }
 if(prev[0]!==vis||prev[1]!==px||prev[2]!==py||prev[3]!==pz||prev[4]!==rx||prev[5]!==ry||prev[6]!==rz||prev[7]!==sx||prev[8]!==sy||prev[9]!==sz){
  prev[0]=vis;prev[1]=px;prev[2]=py;prev[3]=pz;prev[4]=rx;prev[5]=ry;prev[6]=rz;prev[7]=sx;prev[8]=sy;prev[9]=sz;
  renderer.watercraftShadowDirty=true;
 }
}
