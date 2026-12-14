import test from 'node:test';
import assert from 'node:assert/strict';
import {CityResourceCatalog} from '../js/city_resource_catalog.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {setup} from './helpers/city.mjs';

function fixture(){
 const citizens=Array.from({length:32},(_,id)=>({id:id+1,inventory:{papelao:1},incoming:{}})),building={inventory:{},incoming:{}};
 const city={minute:600,worldPort:{cityId:'sparse-test',inventory:{}},citizens,buildings:[building],economy:{goods:{},initialStock:{},produced:{},consumed:{},lost:{}},currency:{price:n=>n}};
 city.resources=new CityResourceCatalog(city);return {city,citizens,building};
}
test('catalog migration keeps inventory aliases, order and writable slots across deltas',()=>{
 const city=setup({starter:true,population:2,privateBanks:false});
 const holder=city.citizens[0],inventory=holder.inventory={papelao:3,sabao:null};
 city.goodsCatalogSchemaVersion=0;
 const root={city,inventory},source=new CityStateGraph(),mirror=new CityStateGraph();
 const view=mirror.apply(structuredClone(source.encode(root)));
 bindCityState(city);
 assert.equal(holder.inventory,inventory);assert.equal(inventory.papelao,3);assert.equal(inventory.sabao,0);
 assert.ok(Object.keys(inventory).length>100);
 const sync=()=>mirror.apply(structuredClone(source.encode(root,{fieldTailPatches:true})));
 sync();assert.equal(view.city.citizens[0].inventory,view.inventory);
 assert.deepEqual(Object.keys(view.inventory),Object.keys(inventory));
 const key=Object.keys(inventory).at(-1);inventory[key]=9;sync();assert.equal(view.inventory[key],9);
 delete inventory[key];sync();assert.deepEqual(view.inventory,inventory);
});
test('new biological goods do not create inventory slots in every citizen',()=>{
 const {city,citizens,building}=fixture(),inventories=citizens.map(c=>c.inventory);
 const good=city.resources.material('plant','mango','leaf');
 assert(citizens.every(c=>!Object.hasOwn(c.inventory,good)));
 assert.equal(building.inventory[good],0);assert.equal(city.worldPort.inventory[good],0);
 city.resources.registerGood('sabao',{label:'Sabão',basePrice:300,resource:false,derived:true});
 assert(citizens.every(c=>c.inventory.sabao===0),'base and derived goods retain their existing initialization');
 assert.deepEqual(citizens.map(c=>c.inventory),inventories);
});

test('authoritative adoption removes only zero biological quantities and keeps holder identities',()=>{
 const {city,citizens}=fixture(),good=city.resources.material('plant','mango','leaf');
 const empty=citizens[0].inventory,full=citizens[1].inventory;
 Object.assign(empty,{[good]:0,sabao:0,'bio:unknown:unknown:unknown':0});full[good]=3;
 citizens.push({id:99});
 city.resources.compactCitizenInventories();city.resources.compactCitizenInventories();
 assert.equal(citizens[0].inventory,empty);assert.equal(citizens[1].inventory,full);
 assert.equal(Object.hasOwn(empty,good),false);assert.equal(full[good],3);
 assert.equal(empty.papelao,1);assert.equal(empty.sabao,0);assert.equal(empty['bio:unknown:unknown:unknown'],0);
 assert.equal(Object.hasOwn(citizens.at(-1),'inventory'),false);
});

test('birth, import and migration preserve real stock without seeding unrelated biological goods',()=>{
 const city=setup({starter:true,population:12,privateBanks:false});
 const good=city.resources.material('plant','mango','leaf'),unrelated=city.resources.material('plant','mango','bark');
 const child=city.addCitizen(city.spawn.x,city.spawn.y,city.citizens.length,{age:0,grant:false});
 assert.equal(Object.hasOwn(child.inventory,good),false);assert.equal(Object.hasOwn(child.inventory,unrelated),false);
 const person=city.citizens[1];person.inventory[good]=3;
 const lot=city.resources.addLot(person,good,3,{sourceId:'one-plant'}),manifest=city.resources.exportHolder(person);
 const destination=setup({starter:true,population:12,privateBanks:false});destination.worldPort.cityId='destination';
 const parcel=city.worldCitizenMigrationPackage('resource-citizen',person.id);
 assert(destination.receiveWorldCitizenMigration('resource-citizen',parcel));
 const arrived=destination.citizens.at(-1);
 assert.equal(arrived.inventory[good],3);assert.equal(Object.hasOwn(arrived.inventory,unrelated),false);
 assert(destination.resources.importHolder(arrived,manifest,'resource-citizen-lots'));
 assert.equal(arrived.inventory[good],3);assert.equal(destination.resources.lots[lot.id].sourceId,'one-plant');
 assert.equal(arrived.resourceLots[good][0].quantity,3);
 const saved=new CityStateGraph().apply(new CityStateGraph().encode({city:destination})).city;bindCityState(saved);
 const restored=saved.society.citizen(arrived.id);
 assert.equal(restored.inventory[good],3);assert.equal(Object.hasOwn(restored.inventory,unrelated),false);
 assert.equal(saved.resources.lots[lot.id].sourceId,'one-plant');
});
