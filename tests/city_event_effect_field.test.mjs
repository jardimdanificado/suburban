import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityEventEffectField} from '../js/city_event_effect_field.js';
import {cityEventTextLayout} from '../js/city_event_effect_geometry.js';
import {CITY_EVENT_DYNAMIC_KINDS,emitCityEventDynamicRows,sampleCityEventDynamicRow} from '../js/city_event_effect_dynamics.js';

// Record the public Three.js transform/material boundary. Geometry tessellation
// belongs to Three.js; these tests exercise event lifetime, poses and ownership.
class Attribute{
  constructor(array,itemSize){this.array=new Float32Array(array);this.itemSize=itemSize;this.count=this.array.length/itemSize;}
  getX(index){return this.array[index*this.itemSize];}
  getY(index){return this.array[index*this.itemSize+1];}
  getZ(index){return this.array[index*this.itemSize+2];}
  setUsage(){return this;}
}
class Geometry{
  constructor(){this.attributes={};this.index=null;this.disposeCount=0;}
  setAttribute(name,value){this.attributes[name]=value;return this;}
  getAttribute(name){return this.attributes[name];}
  setIndex(value){this.index=value;return this;}
  computeVertexNormals(){this.attributes.normal??=new Attribute(Array(this.attributes.position?.array.length||0).fill(0),3);return this;}
  scale(){return this;}
  rotateX(){return this;}
  rotateY(){return this;}
  rotateZ(){return this;}
  translate(){return this;}
  dispose(){this.disposeCount++;}
}
class Primitive extends Geometry{
  constructor(){super();this.setAttribute('position',new Attribute([0,0,0,1,0,0,0,1,0],3));this.setAttribute('normal',new Attribute([0,0,1,0,0,1,0,0,1],3));}
}
class Path{
  constructor(){this.holes=[];}
  moveTo(){return this;}
  lineTo(){return this;}
  closePath(){return this;}
}
class Vector3{
  constructor(x=0,y=0,z=0){this.set(x,y,z);}
  set(x,y,z){Object.assign(this,{x,y,z});return this;}
  setScalar(value){return this.set(value,value,value);}
  copy(vector){return this.set(vector.x,vector.y,vector.z);}
  applyQuaternion(q){
    const {x,y,z}=this,ix=q.w*x+q.y*z-q.z*y,iy=q.w*y+q.z*x-q.x*z,iz=q.w*z+q.x*y-q.y*x,iw=-q.x*x-q.y*y-q.z*z;
    return this.set(ix*q.w-iw*q.x-iy*q.z+iz*q.y,iy*q.w-iw*q.y-iz*q.x+ix*q.z,iz*q.w-iw*q.z-ix*q.y+iy*q.x);
  }
}
class Euler extends Vector3{}
class Quaternion{
  constructor(x=0,y=0,z=0,w=1){Object.assign(this,{x,y,z,w});}
  copy(q){Object.assign(this,{x:q.x,y:q.y,z:q.z,w:q.w});return this;}
  setFromEuler(e){
    const a=Math.cos(e.x/2),b=Math.cos(e.y/2),c=Math.cos(e.z/2),d=Math.sin(e.x/2),f=Math.sin(e.y/2),g=Math.sin(e.z/2);
    Object.assign(this,{x:d*b*c+a*f*g,y:a*f*c-d*b*g,z:a*b*g+d*f*c,w:a*b*c-d*f*g});return this;
  }
  setFromAxisAngle(axis,angle){const s=Math.sin(angle/2);Object.assign(this,{x:axis.x*s,y:axis.y*s,z:axis.z*s,w:Math.cos(angle/2)});return this;}
  multiply(q){
    const {x,y,z,w}=this;Object.assign(this,{x:x*q.w+w*q.x+y*q.z-z*q.y,y:y*q.w+w*q.y+z*q.x-x*q.z,z:z*q.w+w*q.z+x*q.y-y*q.x,w:w*q.w-x*q.x-y*q.y-z*q.z});return this;
  }
}
class Matrix4{
  compose(position,quaternion,scale){this.position={...position};this.quaternion={...quaternion};this.scale={...scale};return this;}
}
class Color{
  constructor(){this.setHex(0xffffff);}
  setHex(value){this.value=value;this.r=(value>>16&255)/255;this.g=(value>>8&255)/255;this.b=(value&255)/255;return this;}
}
class Group{
  constructor(){this.children=[];}
  add(child){this.children.push(child);child.parent=this;}
  removeFromParent(){if(this.parent)this.parent.children=this.parent.children.filter(child=>child!==this);this.parent=null;}
}
class Material{
  constructor(options){Object.assign(this,options);this.disposeCount=0;}
  dispose(){this.disposeCount++;}
}
class Lambert extends Material{}
class Basic extends Material{}
class Mesh{
  constructor(geometry,material,capacity){Object.assign(this,{geometry,material,capacity,count:0,matrices:[],colors:[],instanceMatrix:{setUsage(){}},disposeCount:0});}
  setMatrixAt(index,matrix){this.matrices[index]=structuredClone({position:matrix.position,quaternion:matrix.quaternion,scale:matrix.scale});}
  setColorAt(index,color){this.colors[index]=color.value;this.instanceColor??={};}
  dispose(){this.disposeCount++;}
}
const THREE={BufferGeometry:Geometry,Float32BufferAttribute:Attribute,Shape:Path,Path,Vector3,Euler,Quaternion,Matrix4,Color,Group,
  InstancedMesh:Mesh,MeshLambertMaterial:Lambert,MeshBasicMaterial:Basic,DoubleSide:2,DynamicDrawUsage:1,
  BoxGeometry:Primitive,CylinderGeometry:Primitive,PlaneGeometry:Primitive,ConeGeometry:Primitive,
  OctahedronGeometry:Primitive,IcosahedronGeometry:Primitive,TetrahedronGeometry:Primitive,ExtrudeGeometry:Primitive};
const kinds=['fireworks','coins','confetti','streamers','feast','music','harvest','baking','delivery','repair','gardening','laundry','cleaning','recycling','art','research','combat','damage','friendship','love','poop','sleep'];
const dynamicKinds=['breakdown','braking','pothole','pipe-burst','electrical-fault','construction','demolition','machine-jam','burnt-food','pressure-cooker','sneeze','fright','slip','dizzy','water-exit','breakage','argument','goal'];
const camera={quaternion:new Quaternion()};
function fixture(){
  const parent=new Group(),decorated=[],field=createCityEventEffectField(THREE,parent,group=>decorated.push(group));
  return {field,parent,group:parent.children[0],decorated};
}
function emit(field,kind,details={}){return field.emit({kind,x:4.123,y:.37,z:7.456,seed:14,amount:12.4,crop:'milho',citizenId:11,...details});}
function liveMeshes(group){return group.children.filter(mesh=>mesh.count>0);}
function poses(group){return liveMeshes(group).map(mesh=>({name:mesh.name,poses:mesh.matrices.slice(0,mesh.count)}));}
function assertFinitePoses(group,label){
  for(const mesh of liveMeshes(group)){
    assert(mesh.count<=mesh.capacity,`${label}: batch overflow`);
    for(const matrix of mesh.matrices.slice(0,mesh.count))for(const component of ['position','quaternion','scale']){
      assert(Object.values(matrix[component]).every(Number.isFinite),`${label}: nonfinite ${mesh.name} ${component}`);
    }
  }
}
function dynamicRows(kind,details={}){
  const rows=[],cue={kind,...details};
  emitCityEventDynamicRows(cue,row=>rows.push(row),(bucket,i,overrides)=>({bucket,phase:0,spin:0,delay:0,life:1,size:1,...overrides}),()=>.5);
  return rows;
}

test('the full requested dynamic repertoire has finite, ground-safe poses and directional motion',()=>{
  assert.deepEqual([...CITY_EVENT_DYNAMIC_KINDS],dynamicKinds,'all 18 requested events are available');
  for(const kind of dynamicKinds){
    for(const wet of [false,true]){
      const rows=dynamicRows(kind,{wet});assert(rows.length>0,`${kind} emits local geometry`);
      for(const row of rows){
        assert(row.life>0&&Number.isFinite(row.life)&&row.delay>=0,`${kind} has a bounded lifetime`);
        for(let t=0;t<row.life;t+=1/12){
          const a=sampleCityEventDynamicRow({kind,direction:{x:1,y:0}},row,t);
          const b=sampleCityEventDynamicRow({kind,direction:{x:0,y:10}},row,t);
          assert(Object.values(a).filter(value=>typeof value==='number').every(Number.isFinite),`${kind}: finite trajectory`);
          assert(a.y>=0,`${kind}: particles never pass through the ground`);
          assert(Math.abs(b.x+a.z)<1e-9&&Math.abs(b.z-a.x)<1e-9,`${kind}: motion follows a quarter-turn in source direction`);
          assert.equal(b.y,a.y,`${kind}: changing direction preserves height`);
        }
      }
    }
  }
});

test('braking settles gravel while demolition pulls debris inward before ground dust rises',()=>{
  const gravel=dynamicRows('braking').find(row=>row.role==='dynamic-rolling-gravel');
  const early=sampleCityEventDynamicRow({kind:'braking'},gravel,.15),late=sampleCityEventDynamicRow({kind:'braking'},gravel,1.4);
  assert(early.x<0,'a brake throws gravel behind the vehicle');assert(early.y>late.y,'gravel lands after its initial hop');
  assert(late.y<.1,'landed gravel remains near the pavement');
  assert.equal(late.y,sampleCityEventDynamicRow({kind:'braking'},gravel,1.55).y,'the grounded gravel stops bouncing');
  const rows=dynamicRows('demolition'),debris=rows.find(row=>row.role==='dynamic-demolition-debris');
  const a=sampleCityEventDynamicRow({kind:'demolition'},debris,0),b=sampleCityEventDynamicRow({kind:'demolition'},debris,.5);
  assert(Math.hypot(b.x,b.z)<Math.hypot(a.x,a.z),'demolition fragments fold into the footprint');
  const dust=rows.find(row=>row.role==='dynamic-demolition-dust');
  const low=sampleCityEventDynamicRow({kind:'demolition'},dust,.2),spread=sampleCityEventDynamicRow({kind:'demolition'},dust,.4),rising=sampleCityEventDynamicRow({kind:'demolition'},dust,.8);
  assert.equal(low.y,spread.y,'the first dust wave spreads along the ground');assert(rising.y>spread.y,'the dust rises only after spreading');
});

test('comic pulses keep pauses, delayed reactions and a final stubborn bounce',()=>{
  const exhaust=dynamicRows('breakdown').sort((a,b)=>a.delay-b.delay);
  assert(exhaust.at(-1).delay-exhaust.at(-2).delay>.5,'the last exhaust cough arrives after a comic pause');
  assert(exhaust.at(-1).size>exhaust[0].size,'the final cough is heavier');
  const fright=dynamicRows('fright');
  assert(fright.some(row=>row.delay>.2)&&fright.some(row=>row.delay===0),'one fright mark reacts later than the others');
  const shards=dynamicRows('breakage').filter(row=>row.role==='dynamic-broken-shard'),last=shards.find(row=>row.late);
  assert(last.life>Math.max(...shards.filter(row=>!row.late).map(row=>row.life)),'one fragment stays after the ordinary shards');
  const at=(row,t)=>sampleCityEventDynamicRow({kind:'breakage'},row,t).y;
  assert(at(last,1.15)>at(last,2.4)+.005,'the last fragment still bounces');
  assert(shards.filter(row=>!row.late).every(row=>at(row,1.15)===at(row,1.65)),'the other fragments have landed');
});

test('dizzy orbits slow down and release their stars at different times',()=>{
  const rows=dynamicRows('dizzy'),row=rows[0],point=t=>sampleCityEventDynamicRow({kind:'dizzy'},row,t);
  const step=(a,b)=>Math.abs(Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z));
  assert(step(point(1.1),point(1.2))<step(point(.2),point(.3)),'angular travel slows near the end of the orbit');
  const released=rows.map(row=>sampleCityEventDynamicRow({kind:'dizzy'},row,1.8));
  assert(released[0].y<released[1].y&&released[1].y<released[2].y,'stars drop one at a time rather than disappearing together');
});

test('a goal gives the net two short recoils and then settles',()=>{
  const net=dynamicRows('goal').find(row=>row.role==='dynamic-goal-net'),at=t=>sampleCityEventDynamicRow({kind:'goal'},net,t).x;
  const rest=at(0);
  assert(at(.08)>rest,'first impact pushes the net');assert(at(.25)<rest,'the net rebounds');
  assert(at(.43)>rest,'a smaller second recoil follows');assert.equal(at(.8),rest,'the net settles promptly');
});

test('hollow water ripples stay flat for every source direction',()=>{
  const row=dynamicRows('pipe-burst').find(row=>row.role==='dynamic-water-ring');
  for(const direction of [{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:1,y:1}]){
    const pose=sampleCityEventDynamicRow({kind:'pipe-burst',direction},row,.3);
    const normal=new Vector3(0,0,1).applyQuaternion(new Quaternion().setFromEuler(new Euler(pose.rx,pose.ry,pose.rz)));
    assert(Math.abs(normal.y)>.999,'the hollow rim faces up even when the pipe points along another map axis');
  }
});

test('floating labels keep bold eight-pixel bitmaps, a generated shadow and tabular digit spacing',()=>{
  const {field,group}=fixture(),pixel=.032;
  function bitmap(char,width,shadow=false){
    const geometry=group.children.find(mesh=>mesh.name===`event-glyph-${char}`).geometry;
    const position=geometry.getAttribute('position'),color=geometry.getAttribute('color');
    const rows=Array.from({length:shadow?9:8},()=>Array(width+(shadow?1:0)).fill('0'));
    for(let i=0;i<position.count;i+=6)if(color.getX(i)===(shadow?0:1)){
      const x=Math.round(position.getX(i)/pixel+width/2),y=Math.round(4-position.getY(i+2)/pixel);
      assert(x>=0&&x<rows[0].length&&y>=0&&y<rows.length,'pixel must keep its source grid position');
      rows[y][x]='1';
    }
    return rows.map(row=>row.join(''));
  }
  const zero=bitmap('0',6);
  assert.equal(zero[0],zero[1],'the rounded top retains its bold two-pixel weight');
  assert(zero.slice(2,6).every(row=>row.startsWith('11')&&row.endsWith('11')),'both vertical strokes stay two pixels wide');
  assert(bitmap('z',6).slice(0,2).every(row=>!row.includes('1')),'lowercase z shares the baseline below the uppercase cap');
  assert(bitmap('Z',7)[0].includes('1'),'uppercase Z reaches the cap height');
  for(const char of '0123456789-.Zz'){
    const width=char==='Z'?7:char==='-'?4:char==='.'?3:6,ink=bitmap(char,width);
    const expected=Array.from({length:9},()=>Array(width+1).fill('0'));
    for(let y=0;y<8;y++)for(let x=0;x<width;x++)if(ink[y][x]==='1'&&ink[y+1]?.[x+1]!=='1')expected[y+1][x+1]='1';
    assert.deepEqual(bitmap(char,width,true),expected.map(row=>row.join('')),`${char} shadow is generated one pixel down and right`);
  }
  const digits=cityEventTextLayout('0123456789');
  for(let i=1;i<digits.length;i++)assert(Math.abs(digits[i].offset-digits[i-1].offset-7*pixel)<1e-10,'normal digits advance seven source pixels');
  const punctuation=cityEventTextLayout('-0.');
  assert(Math.abs(punctuation[1].offset-punctuation[0].offset-6*pixel)<1e-10);
  assert(Math.abs(punctuation[2].offset-punctuation[1].offset-5.5*pixel)<1e-10);
  field.dispose();
});

test('every local effect renders finite poses and releases all particles after its full lifetime',()=>{
  const {field,group}=fixture();
  const cases=[...[...kinds,...dynamicKinds].map(kind=>({kind})),{kind:'art',variant:'sculpture'},{kind:'pothole',wet:true},...['harvest','delivery','art'].map(kind=>({kind,milestone:true}))];
  for(const details of cases){
    field.clear();
    if(details.kind==='coins'||details.kind==='delivery'){assert.equal(emit(field,details.kind,details),false);continue;}
    assert.equal(emit(field,details.kind,details),true,`${details.kind} must emit`);
    let visible=false;
    for(let frame=0;frame<100;frame++){
      field.update(1/12,camera);visible||=liveMeshes(group).length>0;assertFinitePoses(group,`${details.kind} frame ${frame}`);
    }
    assert(visible,`${details.kind} must appear before expiring`);
    assert.equal(field.activeCount,0);assert.equal(field.particleCount,0);assert.equal(liveMeshes(group).length,0);
  }
  field.dispose();
});

test('sales and deliveries do not spawn 3D coin or stacked-crate effects',()=>{
  const {field}=fixture();
  assert.equal(emit(field,'coins'),false);
  assert.equal(emit(field,'delivery'),false);
  assert.equal(field.activeCount,0);
  field.dispose();
});

test('new effects hold their pose while paused and move only at the next retro animation step',()=>{
  const {field,group}=fixture();emit(field,'damage');field.update(.1,camera);field.update(.1,camera);
  assertFinitePoses(group,'paused damage');
  const before=poses(group);field.update(.01,camera);assert.deepEqual(poses(group),before,'poses between 12 fps steps must hold');
  for(let frame=0;frame<120;frame++)field.update(0,camera);
  assert.deepEqual(poses(group),before,'pause must preserve the current pose and effect lifetime');assert.equal(field.activeCount,1);
  field.update(.05,camera);assert.notDeepEqual(poses(group),before,'next animation step must advance');field.dispose();
});

test('every dynamic effect holds its retro pose between animation steps and while paused',()=>{
  const {field,group}=fixture();
  for(const kind of dynamicKinds){
    field.clear();assert.equal(emit(field,kind,{direction:{x:1,y:.25},wet:true,intensity:.8}),true);
    field.update(.1,camera);field.update(.1,camera);
    const before=poses(group);assert(before.length>0,`${kind} has a visible opening`);
    field.update(.01,camera);assert.deepEqual(poses(group),before,`${kind} holds between 12 fps samples`);
    for(let frame=0;frame<12;frame++)field.update(0,camera);
    assert.deepEqual(poses(group),before,`${kind} stays frozen while the simulation is paused`);
  }
  field.dispose();
});

test('dynamic world props use ambient lighting and remain inside the shared particle budget',()=>{
  const {field,group}=fixture();
  for(const kind of dynamicKinds){
    field.clear();assert.equal(emit(field,kind,{direction:{x:1,y:0},wet:true}),true);
    for(let frame=0;frame<48;frame++){
      field.update(1/12,camera);
      for(const mesh of liveMeshes(group)){
        assert(mesh.material instanceof Lambert,`${kind}: ${mesh.name} reacts to scene lighting`);
        assert.equal(mesh.receiveShadow,true,`${kind}: ${mesh.name} receives world shadows`);
      }
    }
  }
  field.clear();
  for(let i=0;i<1000;i++)emit(field,dynamicKinds[i%dynamicKinds.length],{seed:i});
  assert(field.activeCount<=24);assert(field.particleCount<=512);
  assert.equal(emit(field,'combat'),true);assert.equal(emit(field,'damage'),true);
  field.update(.1,camera);assertFinitePoses(group,'crowded dynamic effects');field.dispose();
});

test('damage uses the supplied amount in ordered pixel glyphs and keeps facing a rotated camera',()=>{
  const {field,group}=fixture();emit(field,'damage');field.update(.1,camera);
  const glyphs=['-','1','2','.','4'].map(char=>group.children.find(mesh=>mesh.name===`event-glyph-${char}`));
  assert(glyphs.every(mesh=>mesh?.count===1),'show -12.4, including its decimal, without a fake damage value');
  const first= glyphs.map(mesh=>mesh.matrices[0]);
  assert(first.every((matrix,index)=>index===0||matrix.position.x>first[index-1].position.x),'digits read left to right');
  const rotated={quaternion:new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2)};
  field.update(0,rotated);
  const right=new Vector3(1,0,0).applyQuaternion(rotated.quaternion),matrices=glyphs.map(mesh=>mesh.matrices[0]);
  for(let i=0;i<matrices.length;i++){
    const q=matrices[i].quaternion,dot=Math.abs(q.x*rotated.quaternion.x+q.y*rotated.quaternion.y+q.z*rotated.quaternion.z+q.w*rotated.quaternion.w);
    assert(Math.abs(dot-1)<1e-6,'lettering must face the viewing camera');
    if(i){const a=matrices[i-1].position,b=matrices[i].position;assert((b.x-a.x)*right.x+(b.y-a.y)*right.y+(b.z-a.z)*right.z>0,'rotating the view must retain reading order');}
  }
  assertFinitePoses(group,'camera-facing damage');field.dispose();
});

test('waking one sleeper removes its Zs while preserving another sleeper and unrelated effects',()=>{
  const {field,group}=fixture();emit(field,'sleep',{citizenId:11});emit(field,'sleep',{citizenId:12});emit(field,'love');field.update(.1,camera);
  assert.equal(field.activeCount,3);field.clearSleepEffects(new Set([12]));field.update(0,camera);
  assert.equal(field.activeCount,2);assert(group.children.find(mesh=>mesh.name==='event-glyph-Z').count>0);
  field.clearSleepEffects(new Set());field.update(0,camera);assert.equal(field.activeCount,1);
  assert.equal(group.children.find(mesh=>mesh.name==='event-glyph-Z').count,0);assert(group.children.find(mesh=>mesh.name==='event-heart').count>0);field.dispose();
});

test('routine effects stay bounded and leave room for actual combat and damage',()=>{
  const {field,group}=fixture();let accepted=0;
  for(let i=0;i<1000;i++)if(emit(field,'baking',{seed:i}))accepted++;
  assert(accepted>0&&accepted<24,'routine events reserve capacity for important reactions');
  assert.equal(emit(field,'combat'),true);assert.equal(emit(field,'damage'),true);assert(field.activeCount<=24);assert(field.particleCount<=512);
  field.update(.1,camera);assertFinitePoses(group,'busy frame');
  assert(group.children.find(mesh=>mesh.name==='event-slash').count>0,'combat impact remains visible');
  assert(group.children.find(mesh=>mesh.name==='event-glyph-4').count>0,'damage remains visible');field.dispose();
});

test('invalid damage and world coordinates never allocate an effect',()=>{
  const {field}=fixture();
  for(const amount of [undefined,NaN,Infinity,-1,0])assert.equal(emit(field,'damage',{amount}),false);
  assert.equal(emit(field,'love',{x:Infinity}),false);assert.equal(emit(field,'unknown'),false);
  assert.equal(field.activeCount,0);assert.equal(field.particleCount,0);field.dispose();
});

test('production cues keep their source height while swept debris stays on the floor',()=>{
  const {field,group}=fixture();
  for(const kind of ['baking','laundry','research']){
    field.clear();emit(field,kind);field.update(.1,camera);field.update(.1,camera);
    const ground=poses(group);
    field.clear();emit(field,kind,{sourceHeight:3});field.update(.1,camera);field.update(.1,camera);
    const raised=poses(group);
    assert.deepEqual(raised.map(batch=>batch.name),ground.map(batch=>batch.name));
    for(let b=0;b<raised.length;b++)for(let i=0;i<raised[b].poses.length;i++){
      const a=ground[b].poses[i],z=raised[b].poses[i];
      assert.equal(z.position.y-a.position.y,3,`${kind} begins at the actual workstation height`);
      assert.equal(z.position.x,a.position.x);assert.equal(z.position.z,a.position.z);
    }
  }
  field.clear();emit(field,'cleaning');field.update(.1,camera);
  const fragments=group.children.find(mesh=>mesh.name==='event-chip');
  const radius=()=>Math.max(...fragments.matrices.slice(0,fragments.count).map(({position:p})=>Math.hypot(p.x-4.123,p.z-7.456)));
  const start=radius();for(let i=0;i<5;i++)field.update(.1,camera);
  assert(radius()<start,'the sweep gathers litter into a local pile');
  assert(fragments.matrices.slice(0,fragments.count).every(({position:p})=>p.y<.5),'litter stays close to the floor');
  field.dispose();
});

test('harvests use the crop family and market opening remains a small counter reaction',()=>{
  const {field,group}=fixture();
  for(const [crop,bucket]of Object.entries({maca:'produce',goiaba:'produce',cebola:'produce',mandioca:'root',trigo:'grain',milho:'grain',feijao:'beans',coentro:'greens'})){
    field.clear();emit(field,'harvest',{crop});field.update(.1,camera);
    assert(group.children.find(mesh=>mesh.name===`event-${bucket}`).count>0,`${crop} has its own family silhouette`);
  }
  field.clear();emit(field,'feast');field.update(.1,camera);
  assert.deepEqual(liveMeshes(group).map(mesh=>mesh.name),['event-paper'],'opening any stall never launches meals');
  assert.equal(field.particleCount,5,'opening stays smaller than a celebration burst');
  for(let i=0;i<13;i++){
    field.update(.1,camera);
    for(const {position:p}of group.children.find(mesh=>mesh.name==='event-paper').matrices.slice(0,5))assert(p.y>.37+.8,'the gesture stays over the counter');
  }
  field.update(.1,camera);field.update(.1,camera);assert.equal(field.activeCount,0);
  field.dispose();
});

test('first achievements add a small later flourish to their normal local effect',()=>{
  const {field,group}=fixture();
  for(const kind of ['harvest','art']){
    field.clear();emit(field,kind);const normalCount=field.particleCount;
    field.clear();emit(field,kind,{milestone:true});assert(field.particleCount>normalCount,`${kind} first achievement has an extra sequence`);
    assert(field.particleCount<normalCount+12,'a first achievement stays small');
    for(let i=0;i<20;i++)field.update(.1,camera);
    assert(group.children.find(mesh=>mesh.name==='event-spark').count>0,`${kind} has a delayed flourish`);
    assertFinitePoses(group,`${kind} achievement`);
  }
  field.dispose();
});

test('material decoration runs once and clear/dispose return every shared resource exactly once',()=>{
  const {field,parent,group,decorated}=fixture(),meshes=[...group.children],materials=new Set(meshes.map(mesh=>mesh.material));
  assert.deepEqual(decorated,[group]);
  for(const kind of kinds)assert.equal(emit(field,kind),!['coins','delivery'].includes(kind));
  field.update(.1,camera);assertFinitePoses(group,'all 22 effects together');assert(field.particleCount<=512);
  field.clear();assert.equal(field.activeCount,0);assert.equal(field.particleCount,0);assert.equal(liveMeshes(group).length,0);
  for(const kind of dynamicKinds){
    assert.equal(emit(field,kind),true,`${kind} reuses the owned resources`);field.update(.1,camera);field.clear();
  }
  assert.equal(emit(field,'repair'),true,'clear must allow reuse');field.update(.1,camera);assert.deepEqual(decorated,[group]);
  field.dispose();field.dispose();assert.equal(parent.children.length,0);assert.equal(emit(field,'combat'),false);
  for(const mesh of meshes){assert.equal(mesh.disposeCount,1,`${mesh.name} batch disposal`);assert.equal(mesh.geometry.disposeCount,1,`${mesh.name} geometry disposal`);}
  for(const material of materials)assert.equal(material.disposeCount,1,'shared materials, including lettering, dispose exactly once');
});

test('physical fragments land before expiring even at the highest supported source and roof heights',()=>{
  const cases=[
    ['construction',{roofHeight:12},'dynamic-roof-crumb',.085],
    ['demolition',{roofHeight:12},'dynamic-demolition-debris',.16],
    ['pipe-burst',{sourceHeight:8},'dynamic-pipe-water',.035],
    ['electrical-fault',{sourceHeight:8},'dynamic-wire-fall',.035],
    ['machine-jam',{sourceHeight:8},'dynamic-jam-nut',.14],
    ['water-exit',{},'dynamic-water-shake',.025],
  ];
  for(const [kind,details,role,ground]of cases){
    const cue={kind,...details},rows=[];
    emitCityEventDynamicRows(cue,row=>rows.push(row),(bucket,i,overrides)=>({bucket,phase:0,spin:0,delay:0,life:1,size:1,...overrides}),()=>.999999);
    const physical=rows.filter(row=>row.role===role);assert(physical.length>0,`${kind}: physical rows exist`);
    for(const row of physical){
      assert(row.delay+row.life<8,`${kind}: delayed reaction finishes within eight seconds`);
      const beforeExpiry=sampleCityEventDynamicRow(cue,row,row.life-1/12);
      assert.equal(beforeExpiry.y,ground,`${kind}: last visible pose has landed`);
      assert.equal(sampleCityEventDynamicRow(cue,row,row.life-.2).y,ground,`${kind}: rests briefly before disappearing`);
    }
  }
});
