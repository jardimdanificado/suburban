import test from 'node:test';
import assert from 'node:assert/strict';
import {architecturePlanFor,architecturePlanIdFor} from '../js/city_architecture_plans.js';
import {floorCells,CityHousing} from '../js/city_housing.js';
import {interiorLayout,interiorRoute} from '../js/city_interior_layout.js';
import {buildingEntrance} from '../js/city_building_geometry.js';

function makeBuilding(architecturePlan,{width=5,depth=5,floors=3,rotation=0}={}){
 const entity={x:10,y:20},door=buildingEntrance(entity.x,entity.y,width,depth,rotation);
 return {id:17,type:'residential',architecturePlan,constructionKind:'building',width,depth,floors,rotation,entity,door,units:[],circulation:[],layoutRevision:0};
}
function housingFor(b){
 const city={buildingTypes:{residential:{rent:120,price:120000}},currency:{price:value=>value},units:new Map(),minute:0};
 const housing=new CityHousing(city);for(let z=0;z<b.floors;z++)housing.addFloor(b,z,'treasury');return housing;
}

test('new construction selects structural recipes while pre-existing saves stay opt-in',()=>{
 assert.equal(architecturePlanIdFor('caribe_courtyard_laguna','residential'),'courtyard');
 assert.equal(architecturePlanIdFor('caribe_shotgun_goiaba','residential'),'shotgun');
 assert.equal(architecturePlanIdFor('caribe_stilt_laguna','residential'),'stilt');
 assert.equal(architecturePlanIdFor('caribe_shotgun_goiaba','super_popular_housing'),'shotgun');
 assert.equal(architecturePlanIdFor('portuguese_colonial_meia_morada_cal','residential'),'meia_morada');
 assert.equal(architecturePlanIdFor('portuguese_colonial_meia_morada_cal','popular_housing'),'meia_morada');
 assert.equal(architecturePlanIdFor('caribe_courtyard_laguna','bank'),'bank','public uses receive their own program plan');
 assert.equal(architecturePlanIdFor('dutch_colonial_amsterdam_gabled'),null);
 assert.equal(architecturePlanFor({architecture:'caribe_courtyard_laguna',width:5,depth:5}),null,'old saves opt in only when a plan version was stored at construction');
});

test('courtyard dwellings build a perimeter ring, preserve an open court, and route into it',()=>{
 const b=makeBuilding('courtyard'),plan=architecturePlanFor(b),housing=housingFor(b);
 assert.equal(plan.kind,'courtyard');
 assert.equal(floorCells(b,0).length,22);
 assert.equal(b.units.some(unit=>unit.x===2&&unit.y===2),false);
 assert.equal(b.circulation.some(cell=>cell.x===2&&cell.y===2),false,'the courtyard is pathable but receives no interior floor slab');
 const layout=interiorLayout(b);
 assert.equal(layout.nodes.get('2,2,0')?.kind,'courtyard');
 assert.equal(layout.nodes.has('2,2,1'),false,'upper storeys leave the courtyard open');
 assert(b.circulation.some(cell=>cell.x===2&&cell.y===3&&cell.kind==='gallery'),'a covered circulation cell links the exterior entrance to the court');
 const route=interiorRoute(b,b.door,{x:12.5,y:22.5,z:0});
 assert(route,'the exterior door reaches the ground-floor court');
 assert.equal(route.at(-1).z,0);
 assert.equal(b.units.length,22*3);
});

test('shotgun dwellings use a one-room-wide sequence from the entrance and connect floors',()=>{
 const b=makeBuilding('shotgun'),plan=architecturePlanFor(b);housingFor(b);
 assert.equal(plan.rooms.length,5);
 assert(plan.rooms.every(room=>room.x===2));
 assert.equal(floorCells(b,0).length,4);
 assert.equal(new Set(b.units.filter(unit=>unit.z===0).map(unit=>unit.y)).size,4);
 const layout=interiorLayout(b);
 assert.equal(layout.nodes.size,5*3);
 const target={x:12.5,y:20.5,z:3.6},route=interiorRoute(b,b.door,target);
 assert(route,'the narrow room sequence connects to the stair and upper floor');
 assert(route.some(point=>point.z>0));
});

test('courtyard entrance-side mapping follows each quarter turn',()=>{
 for(let rotation=0;rotation<4;rotation++){
  const b=makeBuilding('courtyard',{rotation}),plan=architecturePlanFor(b);
  assert(plan);
  assert([0,4].includes(plan.stairCell.x)||[0,4].includes(plan.stairCell.y));
  assert(b.door);
 }
});

test('stilt dwellings preserve an open undercroft while routing across the raised deck',()=>{
 const b=makeBuilding('stilt',{width:5,depth:4,floors:2}),plan=architecturePlanFor(b);housingFor(b);
 assert.equal(plan.kind,'stilt');
 assert.equal(plan.elevation,1.25);
 assert.equal(floorCells(b,0).length,19);
 assert.equal(b.circulation.filter(cell=>cell.z===0).length,1);
 assert.deepEqual(plan.walkCellsForFloor(0).find(cell=>cell.x===plan.stairCell.x&&cell.y===plan.stairCell.y),plan.stairCell);
 const route=interiorRoute(b,b.door,{x:b.entity.x+4.5,y:b.entity.y+3.5,z:0});
 assert(route,'the exterior stair reaches the elevated deck plan');
 assert.equal(route.at(-1).z,0);
});

test('rural plan separates a covered alpendre from the house body',()=>{
 const b=makeBuilding('rural',{width:8,depth:6,floors:1}),p=architecturePlanFor(b);
 assert.equal(p.kind,'rural');
 assert(p.porch.cells.length>=8,'rural porch spans the entrance edge');
 assert(p.roofSections.some(section=>section.kind==='shed'),'porch gets its own low cover');
 assert(p.cellsForFloor(0).length < b.width*b.depth);
 assert(p.circulationForFloor(0).some(c=>c.kind==='alpendre'));
});

test('quinta plan has an open working court and perimeter wings',()=>{
 const b=makeBuilding('quinta',{width:7,depth:7,floors:2}),p=architecturePlanFor(b);
 assert.equal(p.kind,'quinta');
 assert(p.courtyard.width>=1);
 assert(p.walkCellsForFloor(0).some(c=>c.x>=p.courtyard.x&&c.x<p.courtyard.x+p.courtyard.width&&c.y>=p.courtyard.y&&c.y<p.courtyard.y+p.courtyard.depth));
 assert(p.cellsForFloor(0).every(c=>!(c.x>=p.courtyard.x&&c.x<p.courtyard.x+p.courtyard.width&&c.y>=p.courtyard.y&&c.y<p.courtyard.y+p.courtyard.depth)));
});

test('terrea plan keeps only one habitable level even when an old shell has more floors',()=>{
 const b=makeBuilding('terrea',{width:5,depth:4,floors:3}),p=architecturePlanFor(b);
 assert.equal(p.singleStorey,true);assert.equal(p.floorCount,1);assert(p.cellsForFloor(0).length>0);assert.deepEqual(p.cellsForFloor(1),[]);assert.deepEqual(p.circulationForFloor(2),[]);
});

test('acores plan has a lower rear or side annex with a separate roof section',()=>{
 const b=makeBuilding('acores',{width:6,depth:6,floors:1}),p=architecturePlanFor(b);
 assert.equal(p.kind,'acores');assert(p.annex.cells.length>0);assert.equal(p.roofSections.length,2);assert(p.roofSections[1].pitch<p.roofSections[0].pitch);
});

test('new Portuguese family IDs opt into structural plans for social and ordinary dwellings',()=>{
 for(const form of ['rural','quinta','terrea','acores','pombalino','barroco','azulejo']){
  assert.equal(architecturePlanIdFor(`portuguese_colonial_${form}_cal`,'residential'),form);
  assert.equal(architecturePlanIdFor(`portuguese_colonial_${form}_cal`,'popular_housing'),form);
 }
});

test('estate recipes remain inside rectangular footprints under quarter turns',()=>{
 for(const id of ['rural','quinta','terrea','acores'])for(const rotation of [0,1,2,3]){
  const b=makeBuilding(id,{width:8,depth:5,floors:2,rotation}),p=architecturePlanFor(b);
  for(const level of [0,1])for(const c of [...p.cellsForFloor(level),...p.circulationForFloor(level),...p.walkCellsForFloor(level)]){
   assert(c.x>=0&&c.x<b.width&&c.y>=0&&c.y<b.depth,`${id}/${rotation} escaped ${c.x},${c.y}`);
  }
  const keys=new Set(p.cellsForFloor(0).map(c=>`${c.x},${c.y}`));
  assert.equal(keys.size,p.cellsForFloor(0).length);
 }
});
