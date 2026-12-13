import test from 'node:test';
import assert from 'node:assert/strict';
import {terrainStoneSurface,terrainSurfaceElevation,terrainTileSurfaceVertices,terrainCornerHeight} from '../js/road_terrain_geometry.js';
import {TILE_FLOOR,TILE_STONE,TILE_MOUNTAIN,TILE_PEAK,TILE_ROAD_GRASS_STONE} from '../js/world_gen.js';
const fixture=()=>({width:8,height:8,seed:42,revision:1,map:new Uint8Array(64).fill(TILE_FLOOR)});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test('rock facets are deterministic, asymmetric and cached until terrain changes',()=>{
  const world=fixture();world.map[27]=TILE_STONE;
  const surface=terrainStoneSurface(world,3,3);
  assert.equal(surface.ring.length,8);
  assert.equal(terrainStoneSurface(world,3,3),surface);
  assert.deepEqual(terrainStoneSurface({...world},3,3),surface);
  assert.ok(surface.center.every(Number.isFinite));
  assert.notEqual(surface.center[0],3.5);
  assert.notDeepEqual(terrainStoneSurface({...world,seed:43},3,3),surface);
  world.map[28]=TILE_STONE;world.revision++;
  assert.notDeepEqual(terrainStoneSurface(world,3,3),surface);
  assert.equal(terrainStoneSurface(world,0,0),null);
});

test('neighboring rock facets share every edge vertex across tile and chunk boundaries',()=>{
  const world=fixture();for(const index of [27,28,35,36])world.map[index]=TILE_STONE;
  const a=terrainStoneSurface(world,3,3),east=terrainStoneSurface(world,4,3),south=terrainStoneSurface(world,3,4);
  for(const [i,j] of [[2,0],[3,7],[4,6]])assert.deepEqual(a.ring[i],east.ring[j]);
  for(const [i,j] of [[6,0],[5,1],[4,2]])assert.deepEqual(a.ring[i],south.ring[j]);
});

test('outer rock edges remain on existing wall panels and roads keep grid-aligned seams',()=>{
  const world=fixture();world.map[27]=TILE_STONE;world.map[19]=TILE_ROAD_GRASS_STONE;
  const {ring}=terrainStoneSurface(world,3,3),corners=terrainTileSurfaceVertices(world,3,3);
  for(let i=0;i<4;i++)for(let axis=0;axis<3;axis++)near(ring[i*2+1][axis],(corners[i][axis]+corners[(i+1)%4][axis])/2);
  assert.equal(ring[0][2],3);assert.equal(ring[2][2],3);
});

test('engineered lots keep the adjoining rocky edge on their retaining panel',()=>{
  const world=fixture();world.map.fill(TILE_STONE);world.buildingLotTiles=new Map([[28,4]]);
  const {ring}=terrainStoneSurface(world,3,3),neighbor=terrainStoneSurface(world,4,3);
  near(ring[3][1],(ring[2][1]+ring[4][1])/2);
  assert.deepEqual(ring[3],neighbor.ring[7]);
});

test('walking elevation follows the coarse triangles including curved shared edges',()=>{
  const world=fixture();world.map.fill(TILE_STONE);
  const {ring,center}=terrainStoneSurface(world,3,3);
  near(terrainSurfaceElevation(world,center[0],center[2]),center[1]);
  for(let i=0;i<8;i++){
    const points=[center,ring[i],ring[(i+1)%8]],mean=axis=>points.reduce((sum,p)=>sum+p[axis],0)/3;
    near(terrainSurfaceElevation(world,mean(0),mean(2)),mean(1));
  }
});


test('rock relief has no systematic raised summit at each tile center',()=>{
  const world=fixture();world.map.fill(TILE_STONE);
  let valleys=0;
  for(let y=1;y<7;y++)for(let x=1;x<7;x++){
    const {center,ring}=terrainStoneSurface(world,x,y),u=center[0]-x,v=center[2]-y;
    const plane=ring[0][1]*(1-u)*(1-v)+ring[2][1]*u*(1-v)+ring[4][1]*u*v+ring[6][1]*(1-u)*v;
    assert.ok(Math.abs(center[1]-plane)<.12,'no tile-sized pyramid');
    if(center[1]<plane)valleys++;
  }
  assert.ok(valleys>0,'centers can follow valleys instead of always rising');
});

test('natural ledges cross tile and chunk edges while retaining exact shared samples',()=>{
  const world={width:36,height:36,seed:42,revision:1,map:new Uint8Array(36*36).fill(TILE_STONE)};
  let raised=0,lowered=0,curved=0,meanDelta=0,count=0;
  for(let y=2;y<34;y++)for(let x=2;x<34;x++){
    const {ring,center}=terrainStoneSurface(world,x,y),east=terrainStoneSurface(world,x+1,y);
    for(const [a,b]of [[2,0],[3,7],[4,6]])assert.deepEqual(ring[a],east.ring[b]);
    const u=center[0]-x,v=center[2]-y;
    const plane=ring[0][1]*(1-u)*(1-v)+ring[2][1]*u*(1-v)+ring[4][1]*u*v+ring[6][1]*(1-u)*v;
    const delta=center[1]-plane;meanDelta+=delta;count++;
    assert.ok(Math.abs(delta)<=.2400001,'local curvature cannot form a tall tile-sized pyramid');
    if(delta>.02)raised++;if(delta<-.02)lowered++;
    for(let i=0;i<8;i+=2){
      const point=ring[i+1],linear=(ring[i][1]+ring[(i+2)%8][1])/2;
      assert.ok(Math.abs(point[1]-linear)<=.2200001);
      if(Math.abs(point[1]-linear)>.015)curved++;
      near(terrainSurfaceElevation(world,point[0],point[2]),point[1]);
      assert.ok(ring[i][1]>2.8&&ring[i][1]<4.9,'outcrops retain the original rock altitude range');
    }
  }
  assert.ok(curved>count,'continuous ledges change actual geometry between corners');
  assert.ok(raised>count*.25&&lowered>count*.25,'curvature includes outcrops and fissures');
  assert.ok(Math.abs(meanDelta/count)<.015,'tile centers have no systematic height bias');
});

test('high massifs share relief across mountain and peak tiers without tile lids',()=>{
  const world={width:20,height:20,seed:42,revision:1,map:new Uint8Array(400).fill(TILE_MOUNTAIN)};
  let curved=0,raised=0,lowered=0;
  for(let y=2;y<18;y++)for(let x=2;x<18;x++)if((x+y)%3===0)world.map[y*world.width+x]=TILE_PEAK;
  for(let y=2;y<17;y++)for(let x=2;x<17;x++){
    const surface=terrainStoneSurface(world,x,y),east=terrainStoneSurface(world,x+1,y),south=terrainStoneSurface(world,x,y+1);
    assert.equal(surface.ring.length,8);
    assert.equal(terrainStoneSurface(world,x,y),surface);
    for(const [a,b]of [[2,0],[3,7],[4,6]])assert.deepEqual(surface.ring[a],east.ring[b]);
    for(const [a,b]of [[6,0],[5,1],[4,2]])assert.deepEqual(surface.ring[a],south.ring[b]);
    const {center,ring}=surface,u=center[0]-x,v=center[2]-y;
    const plane=ring[0][1]*(1-u)*(1-v)+ring[2][1]*u*(1-v)+ring[4][1]*u*v+ring[6][1]*(1-u)*v;
    const delta=center[1]-plane;
    assert.ok(Math.abs(delta)<=.3600001,'high relief cannot form a tall spike in each tile');
    if(delta>.02)raised++;if(delta<-.02)lowered++;
    for(let i=0;i<8;i++){
      const triangle=[center,ring[i],ring[(i+1)%8]],mean=axis=>triangle.reduce((sum,p)=>sum+p[axis],0)/3;
      near(terrainSurfaceElevation(world,mean(0),mean(2)),mean(1));
      if(i%2===0&&Math.abs(ring[i+1][1]-(ring[i][1]+ring[(i+2)%8][1])/2)>.015)curved++;
    }
  }
  assert.ok(curved>225&&raised>45&&lowered>45,'the continuous field has ledges, outcrops and recesses');
});

test('high relief preserves the existing foothill geometry and shared boundary heights exactly',()=>{
  const world=fixture();world.map.fill(TILE_STONE);
  for(const [index,tile]of [[28,TILE_MOUNTAIN],[29,TILE_PEAK],[36,TILE_MOUNTAIN],[37,TILE_PEAK]])world.map[index]=tile;
  // Captured before high tiers received facets, including a low/high contact.
  assert.deepEqual(terrainStoneSurface(world,3,3),{ring:[
    [3,3.5498759402612365,3],[3.5,3.6595176024643035,3],[4,3.84895367347705,3],
    [4,4.130445186433443,3.5],[4,4.411936699389836,4],[3.5,4.099663791223055,4],
    [3,3.7364222423093096,4],[3,3.6217503382240186,3.5],
  ],center:[3.6139703488242745,3.9358986986251194,3.5074460422637515]});
  assert.deepEqual([terrainCornerHeight(world,4,3),terrainCornerHeight(world,4,4),terrainCornerHeight(world,4,5)],
    [3.84895367347705,4.411936699389836,4.138068831564967]);
  const low=terrainStoneSurface(world,3,3),high=terrainStoneSurface(world,4,3);
  for(const [a,b]of [[2,0],[3,7],[4,6]])assert.deepEqual(low.ring[a],high.ring[b]);
  const first=terrainStoneSurface(world,4,3);world.revision++;
  assert.notEqual(terrainStoneSurface(world,4,3),first);
});

test('engineered and outer high rock edges remain on their existing boundary panels',()=>{
  const world=fixture();world.map.fill(TILE_MOUNTAIN);world.buildingLotTiles=new Map([[28,6]]);
  const {ring}=terrainStoneSurface(world,3,3),east=terrainStoneSurface(world,4,3);
  near(ring[3][1],(ring[2][1]+ring[4][1])/2);
  assert.deepEqual(ring[3],east.ring[7]);
  assert.equal(terrainCornerHeight(world,4,3),5.5,'lot-contact corner keeps the old altitude');
  const edge=terrainStoneSurface(world,0,0);
  near(edge.ring[1][1],(edge.ring[0][1]+edge.ring[2][1])/2);
  near(edge.ring[7][1],(edge.ring[6][1]+edge.ring[0][1])/2);
});
