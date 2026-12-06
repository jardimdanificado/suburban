import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {updateMarket,streetMarketFor} from '../js/city_markets.js';

function fixture(quantity=10){
 const city=setup({starter:true,funded:true,population:64}),farm=ensureBusiness(city,'farm',{crop:'milho'}),tailor=ensureBusiness(city,'tailor'),farmer=city.society.citizen(farm.workers[0]);
 farm.inventory.milho=quantity;city.economy.initialStock.milho+=quantity;
 tailor.inventory.roupas=6;city.economy.initialStock.roupas+=6;
 city.minute=9*60;
 farmer.needs=Object.fromEntries(Object.keys(farmer.needs).map(need=>[need,100]));
 farmer.task=null;farmer.path=[];farmer.indoorLocation=null;
 updateMarket(city.economy);
 const site=city.economy.streetMarkets.find(site=>site.vendors.some(vendor=>vendor.businessId===farm.id)),vendor=site?.vendors.find(vendor=>vendor.businessId===farm.id);
 return {city,farm,tailor,farmer,site,vendor};
}

test('an empty farm keeps its worker for sowing instead of staffing an empty stall',()=>{
 const {city,farm,farmer,vendor}=fixture(0);
 assert.equal(vendor,undefined);
 assert.equal(streetMarketFor(city.economy,farmer),null);
 city.chooseTask(farmer);
 assert.equal(farmer.task,'work');
 assert.equal(farmer.targetId,farm.id);
});

test('stocked farms and workshops can still sell at the same street market',()=>{
 const {city,farm,tailor,farmer,vendor}=fixture();
 assert(vendor?.stock.milho>=3);
 assert(streetMarketFor(city.economy,farmer));
 assert(city.economy.streetMarkets.some(site=>site.vendors.some(vendor=>vendor.businessId===tailor.id&&vendor.stock.roupas>0)));
 assert.equal(farmer.jobId,farm.id);
});

test('a farm worker resumes production when the remaining stall quota cannot supply a meal',()=>{
 const {city,farm,farmer,site,vendor}=fixture(),buyer=city.citizens.find(person=>person.id!==farmer.id&&!city.politics.officeHolder(person));
 buyer.entity.x=vendor.position.x;buyer.entity.y=vendor.position.y;
 const before=totalMoney(city);
 assert(city.economy.consumeStreetMarketMeal(buyer,{site,vendor}));
 assert.equal(vendor.stock.milho,1);
 assert(farm.inventory.milho>=3);
 assert.equal(streetMarketFor(city.economy,farmer),null);
 farmer.task='market-vending';farmer.path=[];
 city.performTask(farmer);
 assert.equal(farmer.marketStall,null);
 city.chooseTask(farmer);
 assert.equal(farmer.task,'work');
 assert.equal(farmer.targetId,farm.id);
 assert.equal(totalMoney(city),before);
});

test('wholesale reservation invalidates a stall before the same stock can be offered again',()=>{
 const {city,farm,farmer,vendor}=fixture(),buyer=ensureBusiness(city,'market',{worker:false});
 const shipment=city.logistics.order(farm,buyer,'milho',farm.inventory.milho,0);
 assert(shipment);
 assert(vendor.stock.milho>0);
 assert.equal(farm.inventory.milho,0);
 assert.equal(streetMarketFor(city.economy,farmer),null);
 farmer.task='market-vending';farmer.path=[];
 city.performTask(farmer);
 assert.equal(farmer.task,null);
 assert.equal(farmer.marketStall,null);
});
