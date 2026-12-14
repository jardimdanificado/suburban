import test from 'node:test';
import assert from 'node:assert/strict';
import {CityDevelopment} from '../js/city_development.js';
import {WorldClock} from '../js/world.js';

function fixture(){
 const world={width:128,height:128,spawnCenter:{x:64,y:64},clock:new WorldClock(),revision:0,getTile(x,y){return x>=0&&y>=0&&x<128&&y<128?0:5;}};
 const city={world,minute:0,day:1,occupied:new Set(),buildings:[],currency:{price:n=>n}};
 const dev=new CityDevelopment(city);city.development=dev;return {city,dev};
}
function gap(a,b){return Math.max(a.x-b.x-b.width,b.x-a.x-a.width,a.y-b.y-b.depth,b.y-a.y-a.depth);}

test('batch access retains registered plots and obstacles but releases rejected sites',()=>{
 const {city,dev}=fixture(),search={};
 city.buildings.push({door:{x:12.5,y:12.5}});
 for(let y=0;y<128;y++)city.occupied.add(`112,${y}`);
 assert(dev.createPlot(24,24));
 assert(dev.createPlot(48,48,4,4,{search}));
 const grid=search.grid;
 assert.equal(dev.createPlot(117,24,4,4,{search}),null);
 assert.equal(search.grid,grid);
 for(let y=24;y<28;y++)for(let x=117;x<121;x++)assert.equal(grid[y*128+x],0);
 for(const [x,y] of [[112,24],[24,24],[51,51]])assert.equal(grid[y*128+x],1);
 city.occupied.delete('112,24');
 assert(dev.createPlot(117,24),'a separate search sees the new opening');
});

test('catalogue access matches independent path checks with existing lots and obstacles',()=>{
 const catalogue=shared=>{
   const {city,dev}=fixture();city.initialSeed=1337;
   city.buildings.push({door:{x:63.5,y:63.5}});
   for(let y=40;y<90;y++)city.occupied.add(`55,${y}`);
   assert(dev.createPlot(64,64));
   if(!shared)dev.createPlot=(x,y,w,d,{type}={})=>CityDevelopment.prototype.createPlot.call(dev,x,y,w,d,{type});
   dev.ensurePlots(12);
   assert(dev.plots.length>=12);return dev.plots;
 };
 assert.deepEqual(catalogue(true),catalogue(false));
});

test('compact catalogue leaves room for opposing balconies and pedestrian passage',()=>{
 const {dev}=fixture();dev.ensurePlots(18);
 const urban=dev.plots.filter(p=>p.type!=='farm'&&p.type!=='quarry');
 assert.equal(urban.length,18,'ample flat land must supply the full catalogue');
 for(let i=0;i<urban.length;i++)for(let j=0;j<i;j++)assert(gap(urban[i],urban[j])>=3,`parcels ${urban[i].id} and ${urban[j].id} leave only ${gap(urban[i],urban[j])} cells`);
});

test('spacing detects nearby plots across spatial index bucket boundaries',()=>{
 const {dev}=fixture();const first=dev.createPlot(6,16,3,3);assert(first);
 assert.equal(dev.createPlot(10,16,3,3),null);
 assert.equal(dev.createPlot(11,16,3,3),null);
 assert(dev.createPlot(12,16,3,3));
 assert.equal(dev.removePlot(first),true);
 assert(dev.createPlot(6,16,3,3));
});

test('legacy registered parcels remain valid without moving existing property',()=>{
 const {dev}=fixture();dev.plots.push({id:1,x:6,y:16,width:3,depth:3},{id:2,x:10,y:16,width:3,depth:3});
 assert.equal(dev.overlaps(6,16,3,3,1),false);
 assert.equal(dev.overlaps(10,16,3,3,2),false);
 assert.equal(dev.overlaps(14,16,3,3),true);
});

test('public works register a spaced frontier parcel when the catalogue is occupied',()=>{
 const {city,dev}=fixture();city.buildingTypes={clinic:{label:'Clínica'}};city.log=()=>{};
 const occupied=dev.createPlot(64,64,3,3);occupied.buildingId=1;
 const site=dev.publicBuildingSite('clinic');assert(site,dev.publicLandReport?.reason);
 assert(dev.publicLandReport.created);assert(gap(occupied,site.lot)>=3);
});

test('urban catalogue mixes modest and broad parcels and counts existing supply',()=>{
 const {city,dev}=fixture();dev.ensurePlots(18);
 const urban=dev.plots.filter(p=>!['farm','quarry'].includes(p.type));
 assert(urban.some(p=>p.width===4&&p.depth===4));
 assert(urban.some(p=>p.width*p.depth>=144));
 assert(urban.every(p=>Math.min(p.width,p.depth)>=4));
 assert(new Set(urban.map(p=>`${p.width}x${p.depth}`)).size>=6);
 const count=dev.plots.length;city.minute=120;dev.ensurePlots(18);
 assert.equal(dev.plots.length,count,'existing parcels must count toward the available supply');
});
