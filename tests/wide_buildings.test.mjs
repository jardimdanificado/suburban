import test from 'node:test';
import assert from 'node:assert/strict';
import {ensureExternalAccount} from '../js/city_currency.js';
import {setup} from './helpers/city.mjs';
import {floorCells} from '../js/city_housing.js';
import {buildingInteriorColumns,CITY_FLOOR_HEIGHT} from '../js/city_building_geometry.js';
import {interiorRoute,interiorUsePoint} from '../js/city_interior_layout.js';
import {applyInteriorCutaway} from '../js/city_interior_view.js';
import {plannedFarmArea,farmCells} from '../js/city_farm_layout.js';

test('wide floors keep supported interior rooms and a clear central stair corridor',()=>{
 for(const [width,depth]of [[3,3],[10,10],[16,12],[20,20]]){
  const b={width,depth,type:'residential',constructionKind:'building'},cells=floorCells(b,0),columns=buildingInteriorColumns(b);
  assert.equal(cells.length,width*depth-(depth-2));assert.ok(columns.length);
  for(const column of columns){
   assert.ok(Number.isInteger(column.x)&&column.x>0&&column.x<width);
   assert.ok(Number.isInteger(column.y)&&column.y>0&&column.y<depth);
  }
  if(width>3)assert.ok(cells.some(c=>c.x>0&&c.x<width-1&&c.y>0&&c.y<depth-1));
  assert.ok(!cells.some(c=>c.x===Math.floor(width/2)&&c.y===Math.floor(depth/2)));
 }
 assert.deepEqual(buildingInteriorColumns({width:20,depth:20,constructionKind:'open-air'}),[]);
});

test('32 by 32 buildings and full-size stacked farms construct with reachable interior rooms',()=>{
 const city=setup({starter:true,funded:true,population:16}),dev=city.development;
 ensureExternalAccount(city,'fixture-funding','Capital do teste');city.transfer('fixture-funding','treasury',city.currency.price(100000000),'Capital do teste');
 for(const p of [...dev.plots])if(!p.buildingId&&!p.projectId)dev.removePlot(p);
 const lot=dev.createPlot(5,5,32,32);assert.ok(lot);
 const project=dev.beginProject('treasury',lot.id,'super_popular_housing',{width:32,depth:32,floors:2});assert.ok(project,city.lastError);
 assert.equal(project.stone,32*32*2*2);project.inventory.pedra=project.stone;project.labor=project.requiredLabor;
 const b=dev.complete(project);assert.ok(b,city.lastError);assert.ok(buildingInteriorColumns(b).length);
 const room=b.units.find(u=>u.x===8&&u.y===9&&u.z===1);assert.ok(room);
 const target=interiorUsePoint(b,room,room.roomType),route=interiorRoute(b,{...b.door,z:0},target);assert.ok(route?.length);assert.deepEqual(route.at(-1),target);assert.ok(route.some(p=>p.z>=CITY_FLOOR_HEIGHT));
 const farmLot=dev.createPlot(5,95,16,12);assert.ok(farmLot);
 const site=dev.publicBuildingSite('farm',{kind:'building',plotId:farmLot.id});assert.ok(site);assert.equal(site.width,16);assert.equal(site.depth,12);
 const farmProject=dev.beginProject('treasury',farmLot.id,'farm',{kind:'building',crop:'alface',width:16,depth:12,floors:2});assert.ok(farmProject,city.lastError);
 farmProject.inventory.pedra=farmProject.stone;farmProject.labor=farmProject.requiredLabor;
 const farm=dev.complete(farmProject);assert.ok(farm,city.lastError);assert.equal(farmCells(farm).length,plannedFarmArea(16,12,2,'building'));
 assert.ok(!city.addBuilding('residential',30,5,{width:33,depth:20,floors:2,free:true}));
});

test('interior inspection keeps only the selected floor columns visible',()=>{
 class Matrix4{}class Vector3{}
 const columns={userData:{columnsPerFloor:4},position:{y:0},count:12},group={userData:{floorCount:3,interiorColumns:columns}};
 applyInteriorCutaway({Matrix4,Vector3},group,2,true);assert.equal(columns.count,4);assert.equal(columns.position.y,2*CITY_FLOOR_HEIGHT);
 applyInteriorCutaway({Matrix4,Vector3},group);assert.equal(columns.count,12);assert.equal(columns.position.y,0);
});
