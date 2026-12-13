import test from 'node:test';
import assert from 'node:assert/strict';
import {syncMovementDust} from '../js/city_movement_dust.js';

function harness({tile=0,vehicle=null}={}){
  class Group{constructor(){this.children=[];this.visible=true;}add(child){this.children.push(child);}}
  class BufferAttribute{constructor(array,itemSize){this.array=array;this.itemSize=itemSize;this.needsUpdate=false;}}
  class BufferGeometry{constructor(){this.attributes={};}setAttribute(name,attribute){this.attributes[name]=attribute;}setDrawRange(start,count){this.drawRange={start,count};}getAttribute(name){return this.attributes[name];}}
  class ShaderMaterial{constructor(options){Object.assign(this,options);}}
  class Points{constructor(geometry,material){this.geometry=geometry;this.material=material;}}
  class Vector3{constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){this.point=[x,y,z];return this;}normalize(){return this;}}
  class Color{constructor(value=0xffffff){this.value=value;}setRGB(r,g,b){this.r=r;this.g=g;this.b=b;return this;}}
  const THREE={Group,BufferGeometry,BufferAttribute,ShaderMaterial,Points,Vector3,Color};
  const group=new Group(),renderer={entityGroup:group,currentMap:[],getSurfaceElevation(){return 1;},
    sunLight:{color:{r:1,g:1,b:1},intensity:1.4,position:{x:40,y:80,z:50},target:{position:{x:0,y:0,z:0}}},
    ambientLight:{color:{r:.86,g:.91,b:.96},intensity:.9}};
  const world={width:100,height:100,getTile(){return tile;}};
  const entity={id:1,x:5,y:5,properties:vehicle?{cityVehicle:{good:vehicle,driverId:2,angle:0}}:{citizen:{}}};
  return {THREE,group,renderer,world,entity,step(distance,dt){entity.x+=distance;syncMovementDust(THREE,renderer,world,[entity],null,dt);},field(){return group.children[0].children[0];}};
}

test('land vehicles scatter loose soil and sand from their wheel contacts',()=>{
  for(const tile of [0,3]){
    const h=harness({tile,vehicle:'carrinho'});
    h.step(0,.1);assert.equal(h.field().geometry.drawRange.count,0);
    h.step(.1,.1);assert(h.field().geometry.drawRange.count>0);
  }
});

test('clean paving emits no dirt and carried grains stop at water',()=>{
  const clean=harness({tile:8,vehicle:'bicicleta'});
  clean.step(0,.1);clean.step(.4,.1);assert.equal(clean.field().geometry.drawRange.count,0);
  const h=harness({tile:3,vehicle:'bicicleta'});
  let tile=3;h.world.getTile=()=>tile;
  h.step(0,.1);h.step(.1,.1);assert(h.field().geometry.drawRange.count>0);
  tile=8;h.step(.1,.1);assert(h.field().geometry.drawRange.count>0);
  tile=2;h.step(.1,.1);
  // Let airborne grains expire before returning to clean pavement.
  for(let i=0;i<14;i++)h.step(0,.1);
  tile=8;h.step(.1,.1);assert.equal(h.field().geometry.drawRange.count,0);
});

test('people, boats and stopped vehicles leave no dust',()=>{
  const person=harness();person.step(0,.1);person.step(.8,.1);assert.equal(person.field().geometry.drawRange.count,0);
  const boat=harness({vehicle:'canoa'});boat.entity.properties.cityVehicle.boatClass='canoa';boat.step(0,.1);boat.step(.8,.1);assert.equal(boat.field().geometry.drawRange.count,0);
  const stopped=harness({vehicle:'bicicleta'});stopped.step(0,.1);stopped.step(0,.1);assert.equal(stopped.field().geometry.drawRange.count,0);
});

test('dust can be disabled',()=>{
  const h=harness({vehicle:'bicicleta'});
  h.step(0,.1);h.step(.4,.1);
  assert.equal(h.group.children[0].visible,true);
  syncMovementDust(h.THREE,h.renderer,h.world,[h.entity],null,.1,false);
  assert.equal(h.group.children[0].visible,false);
});

test('grains carry per-particle color and seed for variation',()=>{
  const h=harness({vehicle:'bicicleta'});
  h.step(0,.1);h.step(.4,.1);
  const field=h.field();
  assert.equal(field.geometry.getAttribute('aColor').array.length,3072*3);
  assert(new Set(Array.from(field.geometry.getAttribute('aSeed').array.slice(0,6))).size>1);
});

function positions(h){return Array.from(h.field().geometry.getAttribute('position').array.slice(0,h.field().geometry.drawRange.count*3));}

test('wheelbarrow dust starts on the centered front tire even when the vehicle angle is stale',()=>{
  const h=harness({vehicle:'carrinho'});
  h.entity.properties.cityVehicle.angle=Math.PI;
  h.step(0,.1);h.step(.4,.1);
  const points=positions(h);
  assert(points.length>0);
  const front=h.entity.x+.45;
  for(let i=0;i<points.length;i+=3){
    assert(points[i]>=front-.4&&points[i]<=front+1e-6);
    assert.equal(points[i+2],h.entity.y);
    assert(points[i+1]>=1&&points[i+1]<1.1);
  }
  assert(points.some((v,i)=>i%3===0&&Math.abs(v-front)<1e-6));
});

test('distance spacing keeps emission count stable across frame rates',()=>{
  const a=harness({vehicle:'carrinho'}),b=harness({vehicle:'carrinho'});
  a.step(0,.01);b.step(0,.01);
  a.step(.4,.1);
  for(let i=0;i<4;i++)b.step(.1,.025);
  assert.equal(a.field().geometry.drawRange.count,b.field().geometry.drawRange.count);
});

test('teleports and re-enabling dust do not create connecting trails',()=>{
  const h=harness({vehicle:'carrinho'});
  h.step(0,.1);h.step(10,.1);
  assert.equal(h.field().geometry.drawRange.count,0);
  syncMovementDust(h.THREE,h.renderer,h.world,[h.entity],null,.1,false);
  h.step(1,.1);
  assert.equal(h.field().geometry.drawRange.count,0);
});

test('dust uses vehicle coordinates rather than citizen crowd offsets',()=>{
  const h=harness({vehicle:'bicicleta'}),offsets=new Map([[1,{x:20,y:20}]]);
  syncMovementDust(h.THREE,h.renderer,h.world,[h.entity],offsets,.1);
  h.entity.x+=.2;
  syncMovementDust(h.THREE,h.renderer,h.world,[h.entity],offsets,.1);
  const points=positions(h);
  assert(points.length>0);
  for(let i=0;i<points.length;i+=3){assert(points[i]<6);assert(Math.abs(points[i+2]-5)<.7);}
});

test('wheel spray uses the color of paint on the road and expands in every direction',()=>{
  const h=harness({tile:8,vehicle:'bicicleta'}),color=0xf02090;
  const piece={entity:{x:5,y:5,destroyed:false},support:{kind:'street-graffiti',surface:'ground',position:{x:5,y:5},width:4,height:4},layers:[{color}],color};
  h.renderer.cityDevelopment={city:{world:h.world,justice:{art:[piece]},sanitation:{stains:new Map(),streetFeces:new Map()}}};
  h.step(0,.1);h.step(.4,.1);
  const field=h.field(),colors=field.geometry.getAttribute('aColor').array;
  assert(field.geometry.drawRange.count>0);
  assert(Math.abs(colors[0]-240/255)<1e-6);assert(Math.abs(colors[1]-32/255)<1e-6);assert(Math.abs(colors[2]-144/255)<1e-6);
  const before=positions(h);h.step(0,.1);const after=positions(h);
  let east=false,west=false,north=false,south=false;
  for(let i=0;i<before.length;i+=3){const dx=after[i]-before[i],dz=after[i+2]-before[i+2];east||=dx>0;west||=dx<0;north||=dz>0;south||=dz<0;}
  assert(east&&west&&north&&south,'spray spreads to all four sides of the wheels');
  assert.equal(piece.wearProgress,undefined,'rendering does not mutate the source or apply dirt');
});

test('heavy splashes fall back to the ground and disappear',async()=>{
  const {renderVehicleDust}=await import('../js/vehicle_dust_field.js');
  const grains=[{x:0,z:0,h:.05,vx:0,vz:0,vh:.1,gravity:4,floor:0,age:0,life:2,size:.04,color:[1,0,0],seed:0,opacity:1}];
  renderVehicleDust(grains,.5,{begin(){},end(){},add(){}});
  assert.equal(grains.length,0);
});

test('clouds expand, fade smoothly and expire without leftover particles',async()=>{
  const {renderVehicleDust}=await import('../js/vehicle_dust_field.js?v=soft-dust-1');
  const particle={x:0,z:0,h:0,vx:0,vz:0,vh:.1,age:0,life:1,size:.2,color:[1,1,1],seed:.5,opacity:.3};
  const particles=[particle],samples=[];
  const field={begin(){},end(){},add(x,y,z,size,color,seed,opacity){samples.push({size,opacity,y});}};
  renderVehicleDust(particles,0,field);
  assert.equal(samples.at(-1).opacity,0);
  renderVehicleDust(particles,.15,field);const young=samples.at(-1);
  renderVehicleDust(particles,.6,field);const old=samples.at(-1);
  assert(old.size>young.size);assert(old.opacity<young.opacity);assert(old.opacity>0);assert(old.y>young.y);
  renderVehicleDust(particles,.3,field);assert.equal(particles.length,0);
});

test('syncMovementDust keeps bicycle ground-pixo paint spray faint and stops carrying it shortly after exit',async()=>{
  const {syncMovementDust}=await import('../js/city_movement_dust.js');
  class Geo{constructor(){this.attributes={};this.draw={start:0,count:0};}setAttribute(n,v){this.attributes[n]=v;}getAttribute(n){return this.attributes[n];}setDrawRange(s,c){this.draw={start:s,count:c};}}
  class Attr{constructor(a,s){this.array=a;this.itemSize=s;}}
  class Group{constructor(){this.children=[];}add(c){c.parent=this;this.children.push(c);}}
  class Points{constructor(g,m){this.geometry=g;this.material=m;}}
  class Mat{constructor(o){Object.assign(this,o);}}
  class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}normalize(){return this;}}
  class Color{constructor(v=0){this.v=v;}setRGB(){}}
  const THREE={BufferGeometry:Geo,BufferAttribute:Attr,Group,Points,ShaderMaterial:Mat,Vector3:Vec3,Color};
  const city={world:{width:16,height:16,getTile:()=>8},justice:{art:[{id:1,entity:{x:4.5,y:4.5,destroyed:false},createdAt:0,renderedInkColor:0x22cc88,support:{kind:'street-graffiti',surface:'ground',position:{x:4.5,y:4.5,z:0},width:.86,height:.86}}]},sanitation:{stains:[],streetFeces:new Map()}};
  const renderer={entityGroup:new Group(),cityDevelopment:{city}};
  const bike={id:10,x:4.2,y:4.5,properties:{cityVehicle:{id:10,good:'bicycle',kind:'bicycle',riderId:1,driverId:1,angle:0,width:.45,length:.95,parked:false}}};
  const step=(x,dt=.1)=>{bike.x=x;syncMovementDust(THREE,renderer,city.world,[bike],null,dt,true);};
  step(4.2,.1);
  step(4.6,.1);
  step(4.9,.1);
  const pts=renderer.entityGroup.children[0].children[0];
  const n1=pts.geometry.draw.count;
  assert.ok(n1>0,'bicycle on ground pixo still emits subtle tire dust');
  const opacities=[...pts.geometry.getAttribute('aOpacity').array.slice(0,n1)];
  assert.ok(Math.max(...opacities)<=.26,`paint spray opacity must stay subtle (<=0.26), got ${Math.max(...opacities)}`);
  // Clear short-lived particles and continue well past the 0.12-cell paint carry range
  step(5.4,.1);
  for(let i=0;i<15;i++)step(5.4+i*.01,.1);
  assert.equal(pts.geometry.draw.count,0,'paint spray clears rapidly after leaving pixo beyond 0.15 cells');
});
