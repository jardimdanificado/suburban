import test from 'node:test';
import assert from 'node:assert/strict';
import {CityNature,NATURE_RULES,NATURE_SPECIES_RULES,PLANT_SPECIES} from '../js/city_nature.js';

const DAY=1440;
function fixture({fastForward=false,seed=1337}={}){
 let id=0,state=seed;
 const city={minute:30*DAY,structureRevision:0,obstacleRevision:0,fastForward,citizens:[],buildings:[],occupied:new Set(),development:{plots:[],projects:[]},lighting:{sites:new Map()},
  world:{width:128,height:128,revision:0,getTile(x,y){return x>=0&&y>=0&&x<128&&y<128?0:5;}},
  createEntity(data){return {id:++id,destroyed:false,...data};},building(buildingId){return this.buildings.find(b=>b.id===buildingId);},log(){return {id:++id};},
  random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}};
 const nature=new CityNature(city);city.nature=nature;
 // This fixture measures reproduction, independently of the one-time flora migration.
 nature.tropicaliaVarietyIndex=Object.keys(PLANT_SPECIES).length;
 return {city,nature};
}
function parent(nature,species='berry',x=20,y=20){const plant=nature.spawn(x,y,species,{mature:true});assert(plant);plant.plantedAt=0;return plant;}
function forceDispersal(city,dx=.999){let index=0;const values=[0,0,dx,.5];city.random=()=>values[index++%values.length];}

test('natural plants do not retry dispersal every hour or on repeated hourly passes',()=>{
 const {city,nature}=fixture();parent(nature);forceDispersal(city);
 const sow=nature.sow.bind(nature);let attempts=0;nature.sow=(...args)=>{attempts++;return sow(...args);};
 for(let hour=0;hour<24;hour++){nature.hourly();nature.hourly();city.minute+=60;}
 assert.equal(attempts,1);assert.equal(nature.germinated,1);
});

test('fast-maturing mulberries cannot start reproducing immediately',()=>{
 const {city,nature}=fixture();assert(nature.spawn(20,20,'berry',{mature:true}));forceDispersal(city);
 nature.hourly();assert.equal(nature.seeds.length,0);
});

test('a successful parent has a multi-day cooldown before another natural seed',()=>{
 const {city,nature}=fixture(),tree=parent(nature);forceDispersal(city);nature.hourly();assert.equal(nature.seeds.length,1);
 // Clear the destination so occupancy cannot hide a repeated reproduction attempt.
 nature.seeds=[];city.minute+=DAY;forceDispersal(city,0);nature.hourly();assert.equal(nature.seeds.length,0);
 city.minute=tree.nextNaturalSeedAt;forceDispersal(city,0);nature.hourly();assert.equal(nature.seeds.length,1);
});

test('natural seedlings avoid nearby plants and queued planting sites',async t=>{
 for(const obstacle of ['parent','plant','seed'])await t.test(obstacle,()=>{
  const {city,nature}=fixture();parent(nature);
  if(obstacle==='plant')assert(nature.spawn(25,20,'oak'));
  if(obstacle==='seed')assert(nature.sow(25,20,'oak'));
  forceDispersal(city,obstacle==='parent'?.6:.999);const seeds=nature.seeds.length;nature.hourly();assert.equal(nature.seeds.length,seeds);
 });
});

test('mulberry and other tree populations grow slowly in normal and accelerated simulation',()=>{
 const normalCounts=new Map();
 for(const fastForward of [false,true])for(const species of ['berry','oak','mango']){
  const {city,nature}=fixture({fastForward});
  for(let y=10;y<=66;y+=8)for(let x=10;x<=66;x+=8)parent(nature,species,x,y);
  const initial=nature.plants.size;
  for(let hour=0;hour<30*24;hour++){nature.updateGrowthMinute();nature.hourly();city.minute+=60;}
  assert(nature.germinated<=30,`${species}, fastForward=${fastForward}: ${nature.germinated} natural offspring in 30 days`);
  assert.equal(nature.plants.size,initial+nature.germinated);assert(nature.germinated>0,'natural renewal should remain possible');
  if(fastForward)assert.equal(nature.germinated,normalCounts.get(species),'acceleration must not change natural reproduction');else normalCounts.set(species,nature.germinated);
 }
});

test('manual sowing and forestry replanting keep their existing germination delay',()=>{
 const {city,nature}=fixture();city.buildings.push({id:42,door:{x:90,y:90}});
 assert(nature.sow(20,20,'oak',42));city.minute+=NATURE_RULES.germinationMinutes-60;nature.hourly();assert.equal(nature.germinated,0);
 city.minute+=60;nature.hourly();assert.equal(nature.germinated,1);assert.equal([...nature.plants.values()][0].buildingId,42);
});

test('royal palms stop spreading after the wild population limit',()=>{
 const {city,nature}=fixture(),limit=NATURE_SPECIES_RULES.royal_palm.maxWildPopulation;
 for(let i=0;i<limit;i++)parent(nature,'royal_palm',4+(i%8)*10,4+Math.floor(i/8)*10);
 forceDispersal(city);nature.hourly();assert.equal(nature.seeds.filter(seed=>seed.species==='royal_palm').length,0);
 assert.equal(nature.spawn(100,100,'royal_palm'),null);
 city.buildings.push({id:42,door:{x:120,y:120}});
 assert(nature.spawn(100,100,'royal_palm',{buildingId:42}));
 assert.equal(nature.wildSpeciesPopulation('royal_palm'),limit);
 const citizen={entity:{x:100.5,y:100.5},inventory:{muda_royal_palm:1}};
 assert.equal(nature.plantCutting(citizen,'muda_royal_palm',100,100),false);
 assert.equal(citizen.inventory.muda_royal_palm,1);
});

test('royal palm cuttings keep clear of nearby wild palms and disperse slowly',()=>{
 const {city,nature}=fixture(),tree=parent(nature,'royal_palm');
 const nearby={entity:{x:23.5,y:20.5},inventory:{muda_royal_palm:1}};
 assert.equal(nature.plantCutting(nearby,'muda_royal_palm',22,20),false);
 assert.equal(nature.seeds.length,0);
 forceDispersal(city);nature.hourly();assert.equal(nature.seeds.length,1);
 assert.equal(tree.nextNaturalSeedAt,city.minute+NATURE_SPECIES_RULES.royal_palm.naturalSeedCooldown);
});

test('save and load preserve natural dispersal and parent cooldowns',async()=>{
 const {setup}=await import('./helpers/city.mjs'),{CityStateGraph,bindCityState}=await import('../js/city_state.js');
 const city=setup({starter:true,funded:true,population:12}),nature=city.nature;
 nature.plants.clear();nature.tiles.clear();nature.seeds=[];nature.growthEvents.clear();nature.tropicaliaVarietyIndex=Object.keys(PLANT_SPECIES).length;city.minute=30*DAY;
 let tree;
 for(let y=4;y<124&&!tree;y++)for(let x=6;x<122&&!tree;x++)if([x-4,x,x+4].every(px=>nature.available(px,y,'berry')))tree=parent(nature,'berry',x,y);
 assert(tree);forceDispersal(city);nature.hourly();assert.equal(nature.seeds.length,1);
 const saved=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;
 // Restore the fixture's host-provided terrain methods before resuming simulation.
 saved.world=city.world;bindCityState(saved);
 assert.equal(saved.nature.nextNaturalSeedAt,nature.nextNaturalSeedAt);assert.equal(saved.nature.plants.get(tree.id).nextNaturalSeedAt,tree.nextNaturalSeedAt);
 saved.nature.seeds=[];saved.minute+=DAY;forceDispersal(saved,0);saved.nature.hourly();assert.equal(saved.nature.seeds.length,0);
 saved.minute=tree.nextNaturalSeedAt;forceDispersal(saved,0);saved.nature.hourly();assert.equal(saved.nature.seeds.length,1);
});
