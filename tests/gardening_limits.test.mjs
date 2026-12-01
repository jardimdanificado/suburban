import test from 'node:test';
import assert from 'node:assert/strict';
import {CityGigs} from '../js/city_gigs.js';
import {CityNature} from '../js/city_nature.js';

function fixture(){
 let id=10;
 const tower={id:1,type:'office_tower',entity:{x:20,y:20,properties:{name:'Empresarial'}},width:6,depth:6,constructionKind:'building',door:{x:23,y:27},units:[]};
 const tenants=[2,3].map(id=>({...tower,id,officeTenantOf:1,type:'builder',entity:{...tower.entity,properties:{name:`Empresa ${id}`}}}));
 const city={minute:10000,structureRevision:0,obstacleRevision:0,citizens:[],buildings:[tower,...tenants],occupied:new Set(),development:{plots:[],projects:[]},lighting:{sites:new Map()},accounts:new Map([['owner',{balance:100000}]]),
  world:{width:64,height:64,revision:0,getTile(x,y){return x>=0&&y>=0&&x<64&&y<64?0:5;}},
  walkable:()=>true,building(buildingId){return this.buildings.find(b=>b.id===buildingId);},createEntity(data){return {id:++id,destroyed:false,...data};},
  transfer(from,to,amount){const a=this.accounts.get(from),b=this.accounts.get(to);if(!a||!b||a.balance<amount)return false;a.balance-=amount;b.balance+=amount;return true;},
  log(){return {id:++id};},history:{record(){}},currency:{price:n=>n}};
 city.nature=new CityNature(city);city.gigs=new CityGigs(city);
 return {city,tower,tenants};
}

test('building gardens use small varied ornamentals and stop after two plants',()=>{
 const {city,tower}=fixture(),species=new Set();
 for(let i=0;i<40;i++){
  const point=city.gigs.gardenPoint(tower);if(!point)break;
  assert.notEqual(point.species,'berry');assert(point.species,'garden orders must choose their actual plant');species.add(point.species);
  assert(city.nature.spawn(point.tileX,point.tileY,point.species,{buildingId:tower.id}));
 }
 assert.equal(city.nature.plants.size,2);assert.equal(species.size,2);assert.equal(city.gigs.gardenPoint(tower),null);
});

test('businesses on different floors share one gardening limit and one active job',()=>{
 const {city,tenants}=fixture();assert(city.gigs.createGardenOrder('owner',tenants[0].id));
 const before=city.accounts.get('owner').balance;assert.equal(city.gigs.createGardenOrder('owner',tenants[1].id),false);assert.equal(city.accounts.get('owner').balance,before);assert.equal(city.gigs.jobs.length,1);
});

test('outdoor farms do not acquire ornamental tree borders',()=>{
 const {city,tower}=fixture();tower.type='farm';tower.constructionKind='open-air';assert.equal(city.gigs.gardenPoint(tower),null);
});

test('old automated berry gardens are thinned and replaced without removing wild trees',()=>{
 const {city,tower,tenants}=fixture(),wild=city.nature.spawn(10,10,'berry',{mature:true});assert(wild);
 for(let x=19;x<=26;x++)assert(city.nature.spawn(x,19,'berry',{mature:true,buildingId:tenants[x%2].id}));
 city.gigs.postNeededWork();
 const gardens=[...city.nature.plants.values()].filter(p=>p.buildingId!=null);assert(gardens.length>0&&gardens.length<=2);assert(gardens.every(p=>p.species!=='berry'&&p.buildingId===tower.id));
 assert.equal(city.nature.plants.get(wild.id),wild);assert.equal(wild.species,'berry');assert(!wild.entity.destroyed);
 const remaining=city.nature.plants.size,lost=city.nature.lost;city.gigs.postNeededWork();assert.equal(city.nature.plants.size,remaining);assert.equal(city.nature.lost,lost);
});


test('queued legacy gardening jobs plant an ornamental, assign the landlord and pay their worker',()=>{
 const {city,tenants,tower}=fixture(),job=city.gigs.createGardenOrder('owner',tenants[0].id);assert(job);delete job.point.species;
 const worker={id:99,accountId:'worker',entity:{x:job.point.x,y:job.point.y,properties:{name:'Jardineiro'}},path:[],skills:{},informalJobId:job.id};
 city.citizens=[worker];city.society={citizen:id=>id===worker.id?worker:null};city.urgentNeed=()=>false;city.economy={practice(){}};city.accounts.set('worker',{balance:0});city.gigs.postSpontaneousArtwork=()=>null;
 job.workerId=worker.id;job.status='working';
 for(let minute=0;minute<25&&job.status!=='completed';minute++){city.gigs.updateMinute();city.minute++;}
 assert.equal(job.status,'completed');assert.equal(city.accounts.get('worker').balance,job.fee);
 const plant=[...city.nature.plants.values()][0];assert(plant);assert.notEqual(plant.species,'berry');assert.equal(plant.buildingId,tower.id);
});

test('crowded queued gardening work refunds its payer instead of adding another plant',()=>{
 const {city,tenants,tower}=fixture(),job=city.gigs.createGardenOrder('owner',tenants[0].id);assert(job);
 assert(city.nature.spawn(job.point.tileX+1,job.point.tileY,'hibiscus',{buildingId:tower.id}));
 const worker={id:99,accountId:'worker',entity:{x:job.point.x,y:job.point.y,properties:{name:'Jardineiro'}},path:[],skills:{},informalJobId:job.id};
 city.citizens=[worker];city.society={citizen:id=>id===worker.id?worker:null};city.urgentNeed=()=>false;city.economy={practice(){}};city.accounts.set('worker',{balance:0});city.gigs.postSpontaneousArtwork=()=>null;job.workerId=worker.id;job.status='working';
 const balance=city.accounts.get('owner').balance;
 for(let minute=0;minute<25&&job.status==='working';minute++){city.gigs.updateMinute();city.minute++;}
 assert.equal(job.status,'cancelled');assert.equal(city.accounts.get('owner').balance,balance+job.fee);assert.equal(city.accounts.get('worker').balance,0);assert.equal(city.nature.plants.size,1);
});
