import test from 'node:test';
import assert from 'node:assert/strict';
import {streetSurfacePixels} from '../js/street_surface_textures.js';
import {groundGrassSurface} from '../js/ground_grass_geometry.js';
import {mobilityModelSurface,wickerBasketSurface,CARGO_BIKE_CRATE,MOBILITY_GROUND_CONTACTS} from '../js/city_mobility_models.js';
import {handlebarBags,shoppingBagSurface} from '../js/city_shopping_bags.js';
import {syncCityMobility} from '../js/city_mobility_renderer.js';
import {surfaceElevation} from '../js/city_terrain.js';

const wheelbarrowStyles=[0,1,2];
const transportModels=[['bicicleta'],['bicicleta_carga'],['patinete'],['skate'],...wheelbarrowStyles.map(style=>['carrinho',style])];

test('granite uses mostly cool natural stone with sparse warm mineral seams and reproducible relief',()=>{
  const a=streetSurfacePixels('pavedRoad',2),b=streetSurfacePixels('pavedRoad',2);
  assert.deepEqual(a,b);assert.notDeepEqual(a.data,streetSurfacePixels('pavedRoad',1).data);
  let cool=0,warm=0,relief=0;
  for(let i=0;i<a.data.length;i+=4){const r=a.data[i],g=a.data[i+1],blue=a.data[i+2];if(blue>r+5)cool++;if(r>blue+14&&r>g+8)warm++;if(Math.abs(a.normals[i]-128)>8)relief++;assert.equal(a.data[i+3],255);}
  const pixels=a.size*a.size;
  assert(cool>pixels*.55);assert(warm>pixels*.002&&warm<pixels*.06);assert(relief>pixels*.04);
});
test('Portuguese sidewalk uses irregular natural white and gray stones with an earth ring for trees',()=>{
  const walk=streetSurfacePixels('sidewalk'),tree=streetSurfacePixels('sidewalkTree');
  let gray=0,pale=0,min=255;
  for(let i=0;i<walk.data.length;i+=4){const value=(walk.data[i]+walk.data[i+1]+walk.data[i+2])/3;min=Math.min(min,value);if(value>=120&&value<160)gray++;if(value>=160)pale++;}
  const pixels=walk.size*walk.size;assert(gray>pixels*.2);assert(pale>pixels*.2);assert(min>75,'natural stone and joints stay out of near-black tones');
  const center=(Math.floor(tree.size/2)*tree.size+Math.floor(tree.size/2))*4;assert(tree.data[center]>tree.data[center+1]+15&&tree.data[center+1]>tree.data[center+2]+10);
});
test('grass is a small patch of narrow, rooted blades with finite non-degenerate triangles',()=>{
  const {positions,colors}=groundGrassSurface();assert.equal(positions.length,colors.length);assert(positions.every(Number.isFinite));
  const heights=positions.filter((_,i)=>i%3===1);assert(Math.max(...heights)<.24);assert.equal(Math.min(...heights),0);
  assert(positions.length/9<30,'keep the instanced patch inexpensive');
  for(let i=0;i<positions.length;i+=9){
    const ux=positions[i+3]-positions[i],uy=positions[i+4]-positions[i+1],uz=positions[i+5]-positions[i+2],vx=positions[i+6]-positions[i],vy=positions[i+7]-positions[i+1],vz=positions[i+8]-positions[i+2];
    assert(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)>1e-7);
  }
});
test('all transport models have grounded wheels, independent paint and bounded geometry',()=>{
  for(const [kind,style] of transportModels){
    const model=mobilityModelSurface(kind,style);let triangles=0,minY=Infinity;
    for(const surface of Object.values(model)){
      assert(surface.positions.length>0);assert.equal(surface.normals.length,surface.positions.length);assert.equal(surface.colors.length,surface.positions.length);
      assert(surface.positions.every(Number.isFinite));assert(surface.normals.every(Number.isFinite));
      triangles+=surface.positions.length/9;
      for(let i=1;i<surface.positions.length;i+=3)minY=Math.min(minY,surface.positions[i]);
    }
    assert(minY>=-.01&&minY<.01,`${kind} touches the ground`);assert(triangles<4500,`${kind}: ${triangles} triangles`);
    assert(model.paint.colors.every(v=>v===1),'the body paint must not recolor tires or bags');
  }
});
test('the skateboard has raised kicks, concave grip and four grounded wheel treads',()=>{
  const {fixed,paint}=mobilityModelSurface('skate'),vertices=[];
  for(const {positions:p} of [fixed,paint])for(let i=0;i<p.length;i+=3)vertices.push(p.subarray(i,i+3));
  const top=(where)=>Math.max(...vertices.filter(where).map(([,y])=>y));
  const center=top(([x,,z])=>Math.abs(x)<.01&&Math.abs(z)<.16);
  assert(Math.abs(center-.136)<1e-5,'the deck meets the rider at the authored foot height');
  for(const side of [-1,1]){
    assert(top(([,,z])=>z*side>.35)>center+.03,'nose and tail are elevated');
    assert(top(([x,,z])=>x*side>.11&&Math.abs(z)<.16)>center+.005,'each grip edge rises');
  }
  for(const [x,z,width] of MOBILITY_GROUND_CONTACTS.skate){
    const tread=vertices.filter(([a,b,c])=>Math.abs(a-x)<width/2&&Math.abs(c-z)<.005&&Math.abs(b)<.001);
    assert(tread.some(([a])=>a<x)&&tread.some(([a])=>a>x),'the tread straddles the tire track');
  }
});
function highestAtCenter(p){
  let highestCenter=-Infinity;
  for(let i=0;i<p.length;i+=9){
    const [ax,ay,az,bx,by,bz,cx,cy,cz]=p.slice(i,i+9),den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
    if(Math.abs(den)<1e-10)continue;
    const a=((bz-cz)*(-cx)+(cx-bx)*(-cz))/den,b=((cz-az)*(-cx)+(ax-cx)*(-cz))/den,c=1-a-b;
    if(a>=0&&b>=0&&c>=0)highestCenter=Math.max(highestCenter,a*ay+b*by+c*cy);
  }
  return highestCenter;
}
test('the woven head basket has an open mouth and a physical bottom instead of a solid lid',()=>{
  const highestCenter=highestAtCenter(wickerBasketSurface().positions);
  assert(Number.isFinite(highestCenter));assert(highestCenter<.025,'a ray through the open mouth reaches the woven floor');
});
test('each wheelbarrow has a flared open tray, two resting feet and one grounded front tire',()=>{
  const widths=new Set(),[[x,z,width]]=MOBILITY_GROUND_CONTACTS.carrinho;
  for(const style of wheelbarrowStyles){
    const {fixed,paint}=mobilityModelSurface('carrinho',style);
    const floor=highestAtCenter(paint.positions),ground=[],lip=[];
    assert(floor>.3&&floor<.33,'a ray through the open tray reaches its floor');
    for(const {positions:p} of [fixed,paint])for(let i=0;i<p.length;i+=3){
      const [a,b,c]=p.subarray(i,i+3);
      if(Math.abs(b)<.0005)ground.push([a,c]);
      if(b>floor+.14&&Math.abs(a)>.24)lip.push(a);
    }
    for(const side of [-1,1]){
      assert(lip.some(a=>a*side>.24),'both sides rise and flare outward');
      assert(ground.some(([a,c])=>a*side>.12&&c<0),'a rear foot rests on each side');
    }
    widths.add(Math.max(...lip)-Math.min(...lip));
    const tread=ground.filter(([,c])=>c>0);
    assert(tread.some(([a])=>a<x)&&tread.some(([a])=>a>x));
    assert(tread.every(([a,c])=>Math.abs(a-x)<=width/2&&Math.abs(c-z)<.001),'only the centered tire touches the front track');
  }
  assert.equal(widths.size,wheelbarrowStyles.length,'the three trays have distinct widths');
});
test('vehicle textures have nondegenerate coordinates and fixed parts never cross atlas cells',()=>{
  for(const [kind,style] of transportModels){
    const {fixed,paint}=mobilityModelSurface(kind,style);
    for(const surface of [fixed,paint]){
      const uv=surface.uvs;
      assert.equal(uv.length,2*surface.positions.length/3);
      assert(uv.every(Number.isFinite));
      for(let i=0;i<uv.length;i+=6){
        const [u,v,u1,v1,u2,v2]=uv.subarray(i,i+6);
        assert(Math.abs((u1-u)*(v2-v)-(u2-u)*(v1-v))>1e-10,kind);
        if(surface===fixed){
          for(const x of [u,u1,u2])assert(x>=0&&x<1&&Math.floor(x*8)===Math.floor(u*8));
          for(const y of [v,v1,v2])assert(y>=0&&y<1&&Math.floor(y*4)===Math.floor(v*4));
        }
      }
    }
  }
});
test('the imported cargo crate rests on a deck that supports every lower corner',()=>{
  const model=mobilityModelSurface('bicicleta_carga'),crate=model.cargo,p=crate.positions;
  assert.equal(p.length/9,50);assert.equal(crate.uvs.length,p.length/3*2);
  assert(crate.uvs.every(value=>Number.isFinite(value)&&value>=0&&value<=1));
  const minY=Math.min(...p.filter((_,i)=>i%3===1)),deck=[];
  for(let i=0;i<model.fixed.positions.length;i+=9){
    const triangle=model.fixed.positions.subarray(i,i+9);
    if([1,4,7].every(offset=>Math.abs(triangle[offset]-CARGO_BIKE_CRATE.y)<1e-6))deck.push(...triangle);
  }
  assert.equal(deck.length,18,'a solid deck supports the crate');
  const xs=deck.filter((_,i)=>i%3===0),zs=deck.filter((_,i)=>i%3===2);
  assert(Math.abs(minY-CARGO_BIKE_CRATE.y)<1e-6,'the crate base touches the top of the deck without a gap');
  let contacts=0;
  for(let i=0;i<p.length;i+=3)if(Math.abs(p[i+1]-minY)<1e-6){
    assert(p[i]>=Math.min(...xs)&&p[i]<=Math.max(...xs),'the lower corner stays over the rack width');
    assert(p[i+2]>=Math.min(...zs)&&p[i+2]<=Math.max(...zs),'the lower corner stays over the rack depth');
    contacts++;
  }
  assert(contacts>=12,'contact includes all sides of the lower perimeter');
  const maxY=Math.max(...p.filter((_,i)=>i%3===1)),width=Math.max(...p.filter((_,i)=>i%3===0))-Math.min(...p.filter((_,i)=>i%3===0));
  assert(Math.abs((maxY-minY)/width-.3205/.612)<1e-6,'the imported shape keeps its proportions');
  for(const kind of ['bicicleta','carrinho','patinete','skate'])assert.equal(mobilityModelSurface(kind).cargo,undefined,`${kind} keeps its own accessories`);
});

class Vector3{constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){Object.assign(this,{x,y,z});return this;}}
class Quaternion{setFromAxisAngle(axis,angle){this.rotations=[{axis:{...axis},angle}];return this;}multiply(other){this.rotations.push(...structuredClone(other.rotations));return this;}}
class Matrix4{
  compose(position,quaternion,scale){this.position={...position};this.rotations=structuredClone(quaternion.rotations);this.scale={...scale};return this;}
  makeTranslation(x,y,z){this.offset={x,y,z};return this;}
  // Keep the parent transform and its local offset separate for inspection.
  premultiply(parent){this.position={...parent.position,offset:this.offset};this.rotations=parent.rotations;this.scale=parent.scale;return this;}
}
class Color{setHex(value){this.value=value;return this;}}
class BufferGeometry{constructor(){this.attributes={};}setAttribute(name,value){this.attributes[name]=value;}computeBoundingSphere(){}}
class Attribute{constructor(array,itemSize){Object.assign(this,{array,itemSize});}}
class InstancedMesh{constructor(geometry,material,capacity){Object.assign(this,{geometry,material,capacity,instanceMatrix:{setUsage(){}},matrices:[],colors:[]});}setMatrixAt(i,m){this.matrices[i]={...m.position,rotations:structuredClone(m.rotations),scale:{...m.scale}};}setColorAt(i,c){this.colors[i]=c.value;this.instanceColor??={};}dispose(){this.disposed=true;}}
const THREE={Vector3,Quaternion,Matrix4,Color,BufferGeometry,Float32BufferAttribute:Attribute,InstancedMesh,MeshLambertMaterial:class{},DoubleSide:2,DynamicDrawUsage:1};
test('vehicle finishes and shopping bags share maps and keep dirt and individual paint',t=>{
  const requests=[];
  const runtime={...THREE,InstancedBufferAttribute:Attribute,
    Vector2:class{setScalar(v){this.x=this.y=v;}},
    MeshStandardMaterial:class{constructor(options){Object.assign(this,options);this.color={setScalar(){}};}},
    TextureLoader:class{load(url,ready){requests.push(url);const tex={url};ready?.(tex);return tex;}},
    BufferGeometry:class extends BufferGeometry{clone(){const result=new BufferGeometry();result.attributes={...this.attributes};return result;}},
  };
  const previous=globalThis.document;
  globalThis.document={};
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  const finishes={bicicleta:'metal',bicicleta_carga:'metal',carrinho:'metal',patinete:'metal',skate:'wood'};
  const renderer={scene:{add(){},remove(){}}},world={width:64,height:64,map:new Uint8Array(4096),revision:1,getTile:()=>0};
  const vehicles=Object.keys(finishes).map((good,i)=>({x:2+i,y:5,properties:{cityVehicle:{id:i+1,good,color:0xa83c47}}}));
  syncCityMobility(renderer,runtime,vehicles,world);
  const styles=new Set(vehicles.flatMap(e=>handlebarBags(e.properties.cityVehicle).map(b=>b.style)));
  assert.equal(renderer.mobilityBatches.size,2*vehicles.length+1+styles.size);
  for(const style of styles){
    const {material,geometry}=renderer.mobilityBatches.get('cycle-bag-'+style);
    assert(material.map.url.includes('/plastic_color.webp'));
    assert(material.normalMap.url.includes('/plastic_normal.webp'));
    assert(material.vertexColors&&geometry.attributes.instanceEntityDirt);
  }
  for(const [kind,finish] of Object.entries(finishes)){
    const fixed=renderer.mobilityBatches.get('cycle-detail-'+kind),paint=renderer.mobilityBatches.get('cycle-paint-'+kind);
    for(const b of [paint,fixed]){
      assert.equal(b.geometry.attributes.uv.itemSize,2);
      assert(b.geometry.attributes.instanceEntityDirt);
      assert(b.material.customProgramCacheKey().includes('entity-dirt-instance'));
      assert(b.material.vertexColors);
    }
    assert(fixed.material.map.url.includes('/outdoor-props/color.png'));
    assert(fixed.material.normalMap.url.includes('/outdoor-props/normal.png'));
    assert(paint.material.map.url.includes('/'+finish+'_color.webp'));
    assert(paint.material.normalMap.url.includes('/'+finish+'_normal.webp'));
    assert.equal(paint.mesh.colors[0],0xa83c47);
  }
  const cargo=renderer.mobilityBatches.get('cycle-cargo-bicicleta_carga');
  assert(cargo.material.map.url.includes('caixa_minima50_albedo.png'));
  assert.equal(new Set(requests).size,requests.length);
});
test('wheelbarrows share geometry by vehicle ID and retain individual paint when reordered',()=>{
  const renderer={scene:{add(){},remove(){}}},world={width:64,height:64,map:new Uint8Array(4096),revision:1,getTile:()=>0};
  const vehicles=Array.from({length:6},(_,i)=>({id:100+i,x:2+i,y:5,properties:{cityVehicle:{id:i+1,good:'carrinho',color:0x234563+i}}}));
  syncCityMobility(renderer,THREE,vehicles,world);
  assert.equal(renderer.mobilityBatches.size,6);
  const batches=wheelbarrowStyles.map(style=>{
    const key=style?'carrinho-'+style:'carrinho';
    const detail=renderer.mobilityBatches.get('cycle-detail-'+key),paint=renderer.mobilityBatches.get('cycle-paint-'+key);
    const model=mobilityModelSurface('carrinho',style);
    assert.deepEqual(paint.source.attributes.position.array,model.paint.positions);
    assert.deepEqual(detail.source.attributes.position.array,model.fixed.positions);
    return {detail,paint};
  });
  function checkInstances(){
    for(const [style,{detail,paint}] of batches.entries()){
      const group=vehicles.filter(e=>e.properties.cityVehicle.id%3===style);
      assert.equal(paint.mesh.count,group.length);assert.equal(detail.mesh.count,group.length);
      for(const [i,e] of group.entries()){
        assert.equal(paint.mesh.matrices[i].x,e.x);
        assert.deepEqual(paint.mesh.matrices[i],detail.mesh.matrices[i]);
        assert.equal(paint.mesh.colors[i],e.properties.cityVehicle.color);
      }
    }
  }
  checkInstances();
  vehicles.reverse();vehicles[0].properties.cityVehicle.color=0x981032;
  syncCityMobility(renderer,THREE,vehicles,world);
  checkInstances();
});
test('pushing raises the handles to the rider’s palms without moving the wheel axle',()=>{
  const renderer={scene:{add(){},remove(){}}},world={width:16,height:16,map:new Uint8Array(256),revision:1,getTile:()=>0};
  const vehicle={id:3,x:7,y:7,properties:{cityVehicle:{id:3,good:'carrinho',driverId:4,angle:0}}};
  const citizen={id:4,bodyHeightCm:170,ridingVehicleId:null};
  const rider={id:4,x:7,y:7,properties:{citizen,render:{size:1}}};
  citizen.entity=rider;
  const draw=()=>{
    syncCityMobility(renderer,THREE,[vehicle,rider],world);
    return renderer.mobilityBatches.get('cycle-detail-carrinho').mesh.matrices[0];
  };
  const parked=draw();
  assert.equal(parked.rotations[1].angle,0,'reserving a vehicle leaves it resting on its feet');
  citizen.ridingVehicleId=3;
  for(const height of [170,196]){
    citizen.bodyHeightCm=height;
    const {y,z,rotations}=draw(),tilt=rotations[1].angle,sin=Math.sin(tilt),cos=Math.cos(tilt);
    assert(Math.abs(y+.165*cos-.45*sin-(parked.y+.165))<1e-6);
    assert(Math.abs(z+.165*sin+.45*cos-(parked.z+.45))<1e-6);
    assert(Math.abs(y+.552*cos+.608*sin-(parked.y+.638*height/170))<1e-6);
    assert(Math.abs(z+.552*sin-.608*cos-(parked.z-renderer._wheelbarrowBehind.get(citizen.id)+.306))<1e-6);
    assert(y+.13*sin>parked.y,'both rear feet clear the ground');
  }
  citizen.ridingVehicleId=null;
  assert.deepEqual(draw(),parked);
  assert.equal(renderer._wheelbarrowBehind.size,0);

  // The wheel has reached the flat road while the person is still descending.
  world.getTile=(x,y)=>y<7?9:0;
  world.map.fill(9,0,7*world.width);world.revision++;
  rider.y=vehicle.y=8.62;
  citizen.bodyHeightCm=190;citizen.ridingVehicleId=3;
  const {y,z,rotations}=draw(),tilt=rotations[1].angle,sin=Math.sin(tilt),cos=Math.cos(tilt);
  const personZ=rider.y-renderer._wheelbarrowBehind.get(citizen.id);
  const palms=surfaceElevation(world,rider.x,personZ)+.638*190/170;
  assert(Math.abs(y+.552*cos+.608*sin-palms)<.015);
  assert(Math.abs(z+.552*sin-.608*cos-(personZ+.306))<1e-6);
});
test('a thousand bicycles share two frame batches and three shopping bag batches',()=>{
  const added=[],renderer={scene:{add:m=>added.push(m),remove(){}}},world={width:64,height:64,map:new Uint8Array(4096),revision:1,getTile:()=>0};
  const entities=Array.from({length:1024},(_,i)=>({x:i%32+1.5,y:Math.floor(i/32)+1.5,properties:{cityVehicle:{id:i,good:'bicicleta',color:'#a83c47'}}}));
  syncCityMobility(renderer,THREE,entities,world);assert.equal(added.length,5);
  const paint=renderer.mobilityBatches.get('cycle-paint-bicicleta').mesh;assert.equal(paint.count,1024);assert.equal(paint.colors[0],0xa83c47);assert.equal(paint.matrices[0].y,1.1);
  syncCityMobility(renderer,THREE,entities.slice(0,12),world);assert.equal(paint.count,12);assert.equal(added.length,5);
  syncCityMobility(renderer,THREE,[],world);assert([...renderer.mobilityBatches.values()].every(b=>b.mesh.count===0));
});
test('cargo bikes share a crate batch that follows their terrain tilt and grows with the fleet',()=>{
  const added=[],removed=[],renderer={scene:{add:m=>added.push(m),remove:m=>removed.push(m)}},world={width:64,height:64,map:new Uint8Array(4096),revision:1,getTile:(x,y)=>y>=12?9:0};
  world.map.fill(9,12*world.width);
  const entities=Array.from({length:70},(_,i)=>({x:i%10+10.5,y:11.7,properties:{cityVehicle:{id:i,good:'bicicleta_carga',angle:i%2?.35:0,color:'#a83c47'}}}));
  const keys=['cycle-detail-bicicleta_carga','cycle-paint-bicicleta_carga','cycle-cargo-bicicleta_carga'];
  syncCityMobility(renderer,THREE,entities.slice(0,2),world);assert.equal(added.length,3);
  const original=keys.map(key=>renderer.mobilityBatches.get(key)),crate=original[2];
  assert.equal(crate.mesh.geometry.attributes.position.array.length/9,50);
  assert.equal(crate.mesh.geometry.attributes.uv.itemSize,2);
  assert.notEqual(crate.material,original[0].material,'the atlas does not change tires or frame paint');
  assert.equal(original[1].mesh.colors[0],0xa83c47);
  assert(Math.abs(crate.mesh.matrices[0].rotations[1].angle)>.01,'the fixture exercises a visible slope');
  for(let i=0;i<2;i++){
    assert.deepEqual(crate.mesh.matrices[i],original[0].mesh.matrices[i]);
    assert.deepEqual(crate.mesh.matrices[i],original[1].mesh.matrices[i]);
  }
  syncCityMobility(renderer,THREE,entities.slice(0,12),world);assert.equal(added.length,3);
  assert.equal(renderer.mobilityBatches.get(keys[2]),crate,'a growing visible subset reuses the batch while it fits');
  syncCityMobility(renderer,THREE,entities,world);assert.equal(added.length,6);assert.equal(removed.length,3);
  for(const [i,key]of keys.entries()){
    const next=renderer.mobilityBatches.get(key);assert.equal(next.mesh.count,70);assert(next.capacity>=70);
    assert.equal(next.source,original[i].source);assert.equal(next.material,original[i].material);assert(original[i].mesh.disposed);
  }
  const grown=renderer.mobilityBatches.get(keys[2]);
  assert.deepEqual(grown.mesh.matrices[69],renderer.mobilityBatches.get(keys[0]).mesh.matrices[69]);
  syncCityMobility(renderer,THREE,entities.slice(0,1),world);assert(keys.every(key=>renderer.mobilityBatches.get(key).mesh.count===1));
  syncCityMobility(renderer,THREE,[],world);assert(keys.every(key=>renderer.mobilityBatches.get(key).mesh.count===0));
});
test('cargo-bike crates vary independently of frame paint and retain colors by vehicle ID',()=>{
  const scene=()=>({add(){},remove(){}}),renderer={scene:scene()},world={width:64,height:64,map:new Uint8Array(4096),revision:1,getTile:()=>0};
  const entities=Array.from({length:70},(_,id)=>({id:1000+id,x:id%10+10.5,y:10.5,properties:{cityVehicle:{id,good:'bicicleta_carga',color:'#a83c47',angle:.35}}}));
  const cargoKey='cycle-cargo-bicicleta_carga',paintKey='cycle-paint-bicicleta_carga',fixedKey='cycle-detail-bicicleta_carga';
  syncCityMobility(renderer,THREE,entities.slice(0,16),world);
  const first=renderer.mobilityBatches.get(cargoKey),firstColors=first.mesh.colors.slice(0,16);
  assert(firstColors.every(Number.isInteger),'crate instances receive their own color');
  assert(new Set(firstColors).size>=4,'identically painted bikes can carry different colored crates');
  syncCityMobility(renderer,THREE,entities,world);
  const grown=renderer.mobilityBatches.get(cargoKey);assert.notEqual(grown.mesh,first.mesh);assert.deepEqual(grown.mesh.colors.slice(0,16),firstColors);
  assert.equal(renderer.mobilityBatches.size,3,'color variants share the existing crate batch');
  const expected=new Map(entities.map((entity,index)=>[entity.properties.cityVehicle.id,grown.mesh.colors[index]]));
  const reversed=[...entities].reverse();for(const entity of reversed)entity.properties.cityVehicle.color='#32865b';
  syncCityMobility(renderer,THREE,reversed,world);
  for(const [index,entity]of reversed.entries()){
    assert.equal(grown.mesh.colors[index],expected.get(entity.properties.cityVehicle.id),'crate color follows vehicle ID rather than batch position or frame paint');
    assert.equal(renderer.mobilityBatches.get(paintKey).mesh.colors[index],0x32865b,'frame paint remains independent');
    assert.deepEqual(grown.mesh.matrices[index],renderer.mobilityBatches.get(fixedKey).mesh.matrices[index],'recoloring retains rack contact');
  }
  const rebuilt={scene:scene()},recreated=reversed.map((entity,index)=>({...entity,id:3000+index,properties:{cityVehicle:{...entity.properties.cityVehicle}}}));
  syncCityMobility(rebuilt,THREE,recreated,world);
  for(const [index,entity]of recreated.entries())assert.equal(rebuilt.mobilityBatches.get(cargoKey).mesh.colors[index],expected.get(entity.properties.cityVehicle.id),'rebuilding retains crate colors from vehicle IDs');
});
