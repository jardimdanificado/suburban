import test from 'node:test';
import assert from 'node:assert/strict';
import {addGalleryStructuralDetails,galleryPlanFor,galleryPlanIdFor} from '../js/city_gallery_architecture.js';
import {buildingEntrance} from '../js/city_building_geometry.js';
import {CityHousing} from '../js/city_housing.js';
import {interiorLayout,interiorRoute} from '../js/city_interior_layout.js';

function makeBuilding(architecturePlan,{width=6,depth=5,floors=2,rotation=0}={}){
  const entity={x:10,y:20};
  const b={id:91,type:'residential',architecturePlan,width,depth,floors,rotation,entity,units:[],circulation:[]};
  b.door=buildingEntrance(entity.x,entity.y,width,depth,rotation);
  return b;
}
function populate(b){
  const city={buildingTypes:{residential:{rent:120,price:120000}},currency:{price:value=>value},units:new Map(),minute:0};
  const housing=new CityHousing(city);for(let z=0;z<b.floors;z++)housing.addFloor(b,z,'treasury');return housing;
}
function assertInside(b,cells){for(const c of cells)assert(c.x>=0&&c.x<b.width&&c.y>=0&&c.y<b.depth,`${c.x},${c.y} escaped`);}

test('gallery selectors preserve IDs while exposing only open-gallery families',()=>{
  for(const id of ['dutch_colonial_gallery_delft','dutch_colonial_shed_gallery_delft','colonial_veranda','veranda_duplex','caribe_colonial_laguna'])assert.equal(galleryPlanIdFor(id),'gallery',id);
  for(const id of ['wraparound_veranda'])assert.equal(galleryPlanIdFor(id),'wraparound_veranda');
  assert.equal(galleryPlanIdFor('breezeway_house'),'breezeway');
  assert.equal(galleryPlanIdFor('caribe_breeze_laguna'),null,'breeze blocks are a facade treatment, not a breezeway plan');
  assert.equal(galleryPlanIdFor('dutch_colonial_straight_delft'),null);
});

test('gallery plan leaves a real edge porch open and connects to rooms on every rotation',()=>{
  for(const rotation of [0,1,2,3]){
    const b=makeBuilding('gallery',{rotation,width:6,depth:5,floors:2}),p=galleryPlanFor(b);assert.equal(p.kind,'gallery');
    assert(p.porch.cells.length>=5);assert(p.cellsForFloor(0).length>0);assert(p.circulationForFloor(0).some(c=>c.kind==='gallery'));
    assertInside(b,[...p.cellsForFloor(0),...p.circulationForFloor(0),...p.walkCellsForFloor(0)]);
    populate(b);const layout=interiorLayout(b),route=interiorRoute(b,b.door,{x:b.entity.x+2.5,y:b.entity.y+1.5,z:0});
    assert(layout.nodes.size>0);assert(route,'entry should reach the open gallery and rooms');
  }
});

test('wraparound veranda is a perimeter circulation ring around a compact body',()=>{
  const b=makeBuilding('wraparound_veranda',{width:5,depth:5,floors:2}),p=galleryPlanFor(b);assert.equal(p.kind,'wraparound_veranda');
  assert.equal(p.porch.cells.length,16);assert(p.cellsForFloor(0).length>0);assert(p.roofSections.length>=5);
  assert(p.circulationForFloor(0).every(c=>c.kind==='gallery'||c.kind==='stair'));
  assertInside(b,[...p.cellsForFloor(0),...p.circulationForFloor(0),...p.walkCellsForFloor(0)]);populate(b);
  assert(interiorRoute(b,b.door,{x:b.entity.x+2.5,y:b.entity.y+2.5,z:0}));
});

test('breezeway divides the body into two wings and keeps passage walkable',()=>{
  for(const [width,depth] of [[3,3],[7,5],[5,7]]){
    const b=makeBuilding('breezeway',{width,depth,floors:2}),p=galleryPlanFor(b);assert.equal(p.kind,'breezeway');
    assert(p.breezeway.cells.length===(p.alongX?width:depth));assert(p.cellsForFloor(0).length>0);
    assert(p.circulationForFloor(0).some(c=>c.kind==='gallery'));assertInside(b,[...p.cellsForFloor(0),...p.circulationForFloor(0)]);
    populate(b);assert(interiorLayout(b).nodes.size>0);
  }
});

test('gallery plans have one-to-one room cells and no upper-level courtyard-like void',()=>{
  for(const kind of ['gallery','wraparound_veranda','breezeway']){
    const b=makeBuilding(kind,{width:8,depth:6,floors:3}),p=galleryPlanFor(b);
    for(const z of [0,1,2]){
      const rooms=p.cellsForFloor(z),keys=new Set(rooms.map(c=>`${c.x},${c.y}`));assert.equal(keys.size,rooms.length,kind);
      assertInside(b,[...rooms,...p.circulationForFloor(z)]);
    }
    assert(p.cellsForFloor(0).length>0);
  }
});

test('rectangular lots keep the entrance gallery on its actual edge for every facing',()=>{
  const worldSides=['front','right','back','left'];
  for(const architecturePlan of ['gallery','wraparound_veranda','breezeway'])for(let rotation=0;rotation<4;rotation++)for(const worldSide of worldSides){
    const b=makeBuilding(architecturePlan,{width:7,depth:5,rotation,floors:2}),worldWidth=rotation%2?b.depth:b.width,worldDepth=rotation%2?b.width:b.depth;
    b.door=worldSide==='front'?{x:b.entity.x+worldWidth/2,y:b.entity.y+worldDepth+.5}:
      worldSide==='back'?{x:b.entity.x+worldWidth/2,y:b.entity.y-.5}:
      worldSide==='left'?{x:b.entity.x-.5,y:b.entity.y+worldDepth/2}:
        {x:b.entity.x+worldWidth+.5,y:b.entity.y+worldDepth/2};
    const p=galleryPlanFor(b);assert(p,`${architecturePlan}/${rotation}/${worldSide}`);populate(b);
    const all=[...p.cellsForFloor(0),...p.circulationForFloor(0),...p.walkCellsForFloor(0)];assertInside(b,all);
    assert(p.cellsForFloor(0).length>0,`${architecturePlan}/${rotation}/${worldSide} must contain a room`);
    assert(interiorRoute(b,b.door,{x:b.entity.x+b.width/2,y:b.entity.y+b.depth/2,z:0}),`${architecturePlan}/${rotation}/${worldSide} should route from entry`);
  }
});

test('gallery and breezeway structural meshes stay finite and below the roof',()=>{
  const made=[];
  class MeshLambertMaterial{constructor(options){this.options=options;}}
  class BoxGeometry{constructor(...dimensions){this.dimensions=dimensions;}}
  class Mesh{constructor(geometry,material){this.geometry=geometry;this.material=material;this.position={set:(x,y,z)=>{this.xyz=[x,y,z];}};} }
  const THREE={MeshLambertMaterial,BoxGeometry,Mesh};
  for(const architecturePlan of ['gallery','wraparound_veranda','breezeway']){
    const b=makeBuilding(architecturePlan,{width:7,depth:5,floors:2}),plan=galleryPlanFor(b),parent={children:[],add(mesh){this.children.push(mesh);made.push(mesh);}};
    const start=made.length;
    addGalleryStructuralDetails(THREE,parent,b,{trim:0xffffff,accent:0x885533,wall:0xddccaa},plan);
    const current=made.slice(start);assert(current.length>0,architecturePlan);
    for(const mesh of current){assert(mesh.xyz.every(Number.isFinite),`${architecturePlan} mesh position must be finite`);assert(mesh.geometry.dimensions.every(Number.isFinite),`${architecturePlan} geometry must be finite`);}
    assert(Math.max(...current.map(mesh=>mesh.xyz[1]+mesh.geometry.dimensions[1]/2))<=b.floors*1.8+.1,`${architecturePlan} detail should remain under the roofline`);
  }
});

