import test from 'node:test';
import assert from 'node:assert/strict';
import {programPlanFor, programPlanIdFor} from '../js/city_program_architecture.js';
import {addProgramStructuralDetails} from '../js/city_program_architecture.js';

class MockBoxGeometry { constructor(width,height,depth){this.width=width;this.height=height;this.depth=depth;} }
class MockMaterial { constructor(options){this.options=options;} }
class MockMesh { constructor(geometry,material){this.geometry=geometry;this.material=material;this.position={set:(x,y,z)=>{this.x=x;this.y=y;this.z=z;}};} }
class MockGroup { constructor(){this.children=[];} add(...objects){this.children.push(...objects.filter(Boolean));} }
const MOCK_THREE={BoxGeometry:MockBoxGeometry,MeshLambertMaterial:MockMaterial,Mesh:MockMesh};

function building(type, width=6, depth=5, floors=2, architecture='') {
  return {id:1,type,width,depth,floors,architecture,entity:{x:0,y:0},door:{x:width/2+.5,y:depth+.5},rotation:0};
}
function allCells(plan,z=0){return [...plan.cellsForFloor(z),...plan.circulationForFloor(z)];}
function assertPartition(plan,b){
  const cells=allCells(plan);const keys=cells.map(c=>`${c.x},${c.y}`);
  assert.equal(new Set(keys).size,keys.length,'room/circulation overlap');
  assert(cells.every(c=>c.x>=0&&c.x<b.width&&c.y>=0&&c.y<b.depth));
  assert(plan.roofSections.length>0);
  assert(plan.circulationForFloor(0).length>0);
}
for(const [type,id] of [['courthouse','courthouse'],['townhall','townhall'],['council_chamber','council_chamber'],['bank','bank'],['market','market_hall'],['bearing_factory','industrial_shed'],['cycle_workshop','workshop'],['farm_tower','vertical_farm']]){
  test(`${type} resolves to a structural program`,()=>{
    assert.equal(programPlanIdFor('',type),id);
    const b=building(type);const plan=programPlanFor(b);assert(plan);assert.equal(plan.kind,id);assertPartition(plan,b);
  });
}
test('courthouse separates public waiting/plenary from offices',()=>{
  const p=programPlanFor(building('courthouse',8,6,2,'courthouse_neoclassical'));
  const zones=[...p.zones.values()];assert(zones.includes('waiting'));assert(zones.includes('plenary'));assert(zones.includes('office'));
});
test('rotated entries preserve a bounded partition',()=>{
  for(const rotation of [0,1,2,3]){const b=building('market',5,7,1);b.rotation=rotation;b.door=rotation%2?{x:7.5,y:2.5}:{x:2.5,y:7.5};const p=programPlanFor(b);assert(p);assertPartition(p,b);}
});
test('narrow footprints still have no duplicate cells',()=>{
  for(const type of ['market','cycle_workshop','warehouse']){const b=building(type,2,2,1);const p=programPlanFor(b);assert(p);assertPartition(p,b);}
});

test('program details create finite meshes inside the requested shell',()=>{
  for(const type of ['courthouse','townhall','bank','market','warehouse','cycle_workshop','bearing_factory','farm_tower']){
    const b=building(type,6,5,2,type==='courthouse'?'courthouse_neoclassical':'');
    const plan=programPlanFor(b),group=new MockGroup();
    const details=addProgramStructuralDetails(MOCK_THREE,group,b,{trim:0x806b59,accent:0x9b775a,roof:0x51443c},plan);
    assert(details.length>0,type);
    for(const mesh of details){
      assert([mesh.x,mesh.y,mesh.z].every(Number.isFinite),`${type} finite position`);
      assert(mesh.x>=-.1&&mesh.x<=b.width+.1,`${type} x within shell`);
      assert(mesh.z>=-.1&&mesh.z<=b.depth+.1,`${type} z within shell`);
      assert(mesh.y>=0&&mesh.y<=b.floors*1.8+.1,`${type} y below roofline`);
    }
  }
});
