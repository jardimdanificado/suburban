import {citizenHair} from './city_hair.js';
import {citizenHairFrame,hairFrameAtWeight,hairSurface} from './city_hair_geometry.js';

/** Compose the complete posed head frame with the citizen's world transform. */
export function hairWorldMatrix(target,body,frame){
  const a=body.elements,e=target.elements,{right,up,forward,position,scale}=frame;
  const axes=[right,up,forward],sizes=[scale.x,scale.y,scale.z];
  for(let column=0;column<3;column++){
    const v=axes[column],s=sizes[column],offset=column*4;
    for(let row=0;row<3;row++)e[offset+row]=(a[row]*v.x+a[4+row]*v.y+a[8+row]*v.z)*s;
    e[offset+3]=0;
  }
  for(let row=0;row<3;row++)e[12+row]=a[row]*position.x+a[4+row]*position.y+a[8+row]*position.z+a[12+row];
  e[15]=1;
  return target;
}

/** Existing hats are authored in normalized idle-body units, relative to their base. */
export function headwearWorldMatrix(target,body,posed,bind,anchor){
  const bindAxes=[bind.right,bind.up,bind.forward],axes=[posed.right,posed.up,posed.forward],sizes=['x','y','z'];
  const map=(x,y,z)=>{
    const out={x:0,y:0,z:0};
    for(let i=0;i<3;i++){
      const b=bindAxes[i],axis=axes[i],s=sizes[i],amount=(x*b.x+y*b.y+z*b.z)*posed.scale[s]/bind.scale[s];
      out.x+=axis.x*amount;out.y+=axis.y*amount;out.z+=axis.z*amount;
    }
    return out;
  };
  const delta=map(anchor.x-bind.position.x,anchor.y-bind.position.y,anchor.z-bind.position.z),position={x:posed.position.x+delta.x,y:posed.position.y+delta.y,z:posed.position.z+delta.z};
  return hairWorldMatrix(target,body,{position,right:map(1,0,0),up:map(0,1,0),forward:map(0,0,1),scale:{x:1,y:1,z:1}});
}

/** One shared mesh per hairstyle; colors and head transforms remain per citizen. */
export class CityCitizenHair {
  constructor(THREE,group,decorateMaterial=()=>{}){
    this.THREE=THREE;this.group=group;this.frames=new Map();this.geometries=new Map();this.batches=new Map();this.active=new Set();this.motion=new WeakMap();
    this.matrix=new THREE.Matrix4();this.color=new THREE.Color();
    this.material=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});
    decorateMaterial(this.material);
  }
  setFrame(key,data,morphVertex){this.frames.set(key,citizenHairFrame(data,morphVertex));}
  poseFor(c, frame, fat) {
    let motion = this.motion.get(c);
    if (!motion) {
      motion = {};
      this.motion.set(c, motion);
    }
    if (motion.frame !== frame || motion.fat !== fat) {
      motion.frame = frame;
      motion.fat = fat;
      motion.posed = hairFrameAtWeight(frame, fat);
    }
    return motion;
  }
  frameFor(c, key, fat = 0) {
    const frame = this.frames.get(key);
    return frame ? this.poseFor(c, frame, fat).posed : null;
  }
  begin(){
    for(const batch of this.active){batch.count=0;batch.mesh.count=0;batch.mesh.visible=false;}
    this.active.clear();
  }
  add(c,key,body,{fat=0,covered=false,dimmed=false,combatFlash=false,outline=null}={}){
    const frame=this.frames.get(key);if(!frame)return;
    const hair = citizenHair(c), motion = this.poseFor(c, frame, fat);
    if (motion.hair !== hair || motion.covered !== covered) {
      motion.hair = hair;
      motion.covered = covered;
      motion.hex = Number.parseInt(hair.color.slice(1), 16);
      motion.batch = this.batchFor(hair, covered);
    }
    const batch = motion.batch, geometry = batch.geometry;
    if(batch.count===batch.capacity){
      const capacity=Math.max(32,batch.capacity*2),mesh=new this.THREE.InstancedMesh(geometry,this.material,capacity);
      mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
      mesh.name = 'citizen-hair-' + batch.key;
      if(batch.mesh){
        for(let i=0;i<batch.count;i++){batch.mesh.getMatrixAt(i,this.matrix);mesh.setMatrixAt(i,this.matrix);batch.mesh.getColorAt(i,this.color);mesh.setColorAt(i,this.color);}
        this.group.remove(batch.mesh);batch.mesh.dispose();
      }
      this.group.add(mesh);batch.mesh=mesh;batch.capacity=capacity;
    }
    hairWorldMatrix(this.matrix, body, motion.posed);
    const index=batch.count,matrices=batch.mesh.instanceMatrix.array,offset=index*16;
    let changed=false;for(let i=0;i<16;i++)if(Math.abs(matrices[offset+i]-this.matrix.elements[i])>1e-6){changed=true;break;}
    if(changed){batch.mesh.setMatrixAt(index,this.matrix);batch.matrixDirty=true;}
    const hex = combatFlash ? 0xff3333 : dimmed ? 0x555555 : motion.hex;
    // Colors belong to slots, since a different citizen can use this slot next frame.
    if (batch.hexes[index] !== hex) {
      this.color.setHex(hex);
      batch.mesh.setColorAt(index, this.color);
      batch.hexes[index] = hex;
      batch.colorDirty = true;
    }
    batch.count++;this.active.add(batch);
    if(outline)outline.add(geometry,this.matrix,0);
  }
  batchFor(hair, covered) {
    const batchKey=`${hair.style}:${covered?'covered':'open'}`;
    let batch = this.batches.get(batchKey);
    if (batch) return batch;
    let geometry=this.geometries.get(batchKey);
    if(!geometry){
      const data=hairSurface(hair.style,{covered});
      geometry=new this.THREE.BufferGeometry();
      geometry.setAttribute('position',new this.THREE.Float32BufferAttribute(data.positions,3));
      geometry.setAttribute('normal',new this.THREE.Float32BufferAttribute(data.normals,3));
      geometry.computeBoundingSphere();this.geometries.set(batchKey,geometry);
    }
    batch = {key: batchKey, geometry, count: 0, capacity: 0, mesh: null, hexes: []};
    this.batches.set(batchKey, batch);
    return batch;
  }
  end(){
    for(const batch of this.active){
      batch.mesh.count=batch.count;batch.mesh.visible=batch.count>0;
      if(batch.matrixDirty){batch.mesh.instanceMatrix.needsUpdate=true;batch.matrixDirty=false;}
      if(batch.colorDirty&&batch.mesh.instanceColor){batch.mesh.instanceColor.needsUpdate=true;batch.colorDirty=false;}
    }
  }
  clear(){
    for(const batch of this.batches.values()){this.group.remove(batch.mesh);batch.mesh.dispose();}
    this.batches.clear();this.active.clear();this.motion=new WeakMap();
  }
}
