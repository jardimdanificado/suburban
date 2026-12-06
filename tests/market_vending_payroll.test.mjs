import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {updateMarket} from '../js/city_markets.js';
import {career} from '../js/city_employment.js';

function fixture({owner=false}={}){
 const city=setup({starter:true,funded:true,population:64}),farm=ensureBusiness(city,'farm',{crop:'milho'}),tailor=ensureBusiness(city,'tailor'),seller=city.society.citizen(farm.workers[0]);
 farm.inventory.milho=10;tailor.inventory.roupas=6;
 if(owner){farm.ownerId=seller.id;farm.municipal=false;seller.businessIds.push(farm.id);}
 city.minute=9*60;
 seller.needs=Object.fromEntries(Object.keys(seller.needs).map(need=>[need,100]));
 seller.path=[];seller.indoorLocation=null;seller.task=null;
 updateMarket(city.economy);
 assert(seller.marketStall);
 seller.entity.x=seller.marketStall.position.x;seller.entity.y=seller.marketStall.position.y;
 seller.task='market-vending';
 return {city,farm,seller};
}

test('an employee present at the stall receives real wages with normal tax and work accounting',()=>{
 const {city,farm,seller}=fixture(),money=totalMoney(city),cash=seller.balance,employer=farm.balance,treasury=city.treasury,experience=career(seller).worked.agriculture||0;
 farm.wage=100;city.taxRate=.2;seller.taxRemainder=0;seller.skills.agriculture=0;
 city.performTask(seller);
 assert.equal(farm.balance,employer-100);
 assert.equal(seller.balance,cash+80);
 assert.equal(city.treasury,treasury+20);
 assert.equal(career(seller).worked.agriculture,experience+1);
 assert.equal(totalMoney(city),money);
 assert.equal(seller.task,'market-vending');
});

test('travel and absence from the stall grant neither wages nor commerce practice',()=>{
 const {city,farm,seller}=fixture(),cash=seller.balance,employer=farm.balance,skill=seller.skills.commerce;
 seller.path=[{...seller.marketStall.position}];
 city.performTask(seller);
 assert.equal(seller.balance,cash);assert.equal(farm.balance,employer);assert.equal(seller.skills.commerce,skill);
 seller.path=[];seller.entity.x+=4;
 city.performTask(seller);
 assert.equal(seller.balance,cash);assert.equal(farm.balance,employer);assert.equal(seller.skills.commerce,skill);
});

test('an owner sells at the stall without paying themself employee wages',()=>{
 const {city,farm,seller}=fixture({owner:true}),cash=seller.balance,employer=farm.balance,skill=seller.skills.commerce,money=totalMoney(city);
 city.performTask(seller);
 assert.equal(seller.balance,cash);assert.equal(farm.balance,employer);
 assert(seller.skills.commerce>skill);
 assert.equal(totalMoney(city),money);
});

test('an unfunded employer cannot obtain unpaid stall work or phantom experience',()=>{
 const {city,farm,seller}=fixture(),skill=seller.skills.commerce,experience=career(seller).worked.agriculture||0;
 farm.municipal=false;for(const unit of farm.units)unit.ownerId=farm.accountId;
 city.transfer(farm.accountId,'treasury',farm.balance,'Fixture payroll reserves');
 const cash=seller.balance,money=totalMoney(city);
 city.performTask(seller);
 assert.equal(farm.balance,0);assert.equal(seller.balance,cash);
 assert.equal(seller.skills.commerce,skill);
 assert.equal(career(seller).worked.agriculture||0,experience);
 assert.equal(seller.marketStall,null);assert.equal(seller.task,null);
 assert.equal(totalMoney(city),money);
});
