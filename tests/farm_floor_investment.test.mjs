import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {ensureExternalAccount} from '../js/city_currency.js';
import {officeFloors} from '../js/city_offices.js';
import {farmFloorStartupCost,farmStartupCost,rentAvailableFarmFloor} from '../js/city_farm_towers.js';
import {investProductionPlan} from '../js/city_production_planner.js';
import {preferVerticalFarm} from '../js/city_urbanism.js';

function fixture({privateBanks=false}={}){
 const city=setup({starter:true,funded:true,population:24,privateBanks});
 ensureExternalAccount(city,'fixture-funding','Capital do teste');
 const founder=city.citizens.find(c=>!city.politics.officeHolder(c)&&city.society.isAdult(c)&&!c.businessIds.length);
 assert(founder);city.transfer('fixture-funding',founder.accountId,city.currency.price(20000000),'Capital do teste');
 return {city,founder};
}
function buildTower(city,owner=null){
 let tower;
 for(const lot of city.development.plots.filter(p=>!p.buildingId&&!p.projectId&&p.width>=8&&p.depth>=8)){
  tower=city.addBuilding('farm_tower',lot.x,lot.y,{width:8,depth:8,floors:3,free:true,plotId:lot.id,ownerAccountId:owner?.accountId});if(tower)break;
 }
 assert(tower,city.lastError);
 if(owner)city.economy.activateBusiness(tower,owner);else city.economy.activateMunicipalBusiness(tower,0);
 return tower;
}
function prepareInvestment(city,founder){
 for(const citizen of city.citizens)citizen.playerManaged=citizen!==founder;
 city.mayorCampaign={mode:'play'};
 for(const plot of city.development.plots)if(!plot.buildingId&&!plot.projectId)plot.ownerId='fixture:unavailable';
 city.development.ensurePlots=()=>{};
 city.economy.demands=[{type:'farm',crop:'trigo',score:300,required:30,supply:0,stock:0,reason:'Trigo local'}];
}

test('farm leases prefer the founder’s own tower before other available landlords',t=>{
 const {city,founder}=fixture(),publicTower=buildTower(city),ownedTower=buildTower(city,founder),before=totalMoney(city);
 t.mock.method(city.economy,'buySeeds',()=>false);
 assert.equal(farmStartupCost(city,founder,'trigo'),city.currency.price(20000));
 assert.equal(farmStartupCost(city,founder,'maca'),Infinity);
 const farm=rentAvailableFarmFloor(city,founder,'trigo');assert(farm,city.lastError);
 assert.equal(farm.officeTenantOf,ownedTower.id);assert.equal(farm.officeLease.rent,0);
 assert(officeFloors(city,publicTower).every(row=>!row.tenantId));assert.equal(totalMoney(city),before);
});

test('a dispersed government still leases existing agricultural floors with a full construction queue',()=>{
 const {city,founder}=fixture(),tower=buildTower(city);
 for(const party of city.politics.parties)party.urbanPlan={version:1,style:'dispersed'};
 city.politics.urbanPlan=null;assert.equal(preferVerticalFarm(city,'trigo'),false);
 prepareInvestment(city,founder);
 city.development.projects.push(...[1,2,3,4].map(id=>({id:`queued:${id}`,type:'charcoal',kind:'building',service:'building',status:'materials',inventory:{},incoming:{},materialAccountId:`funded:${id}`})));
 assert(investProductionPlan(city.economy));
 assert(officeFloors(city,tower).some(row=>row.tenant?.crop==='trigo'));
 assert.equal(city.development.projects.length,4);
});

test('agricultural investment borrows only the lease deficit and attaches debt to the operating farm',t=>{
 const {city,founder}=fixture({privateBanks:true}),tower=buildTower(city);
 prepareInvestment(city,founder);
 const budget=farmStartupCost(city,founder,'trigo'),balance=city.currency.price(5000);
 city.transfer(founder.accountId,'treasury',founder.balance-balance,'Capital limitado do teste');
 const lend=city.bank.lendForBusiness.bind(city.bank),proposals=[];
 t.mock.method(city.bank,'lendForBusiness',(...args)=>{proposals.push({amount:args[2],proposal:args[3]});return lend(...args);});
 assert(investProductionPlan(city.economy));
 const farm=city.economy.businesses.find(b=>b.type==='farm'&&b.crop==='trigo');assert(farm,city.bank.lastBusinessRefusal?.reason);
 const loan=city.bank.loans.find(l=>l.buildingId===farm.id);assert(loan);
 assert.equal(loan.principal,budget-balance);assert.equal(loan.crop,'trigo');assert.equal(loan.projectId,undefined);
 assert.equal(proposals[0].amount,budget-balance);assert.equal(proposals[0].proposal.budget,budget);
 assert.equal(farm.officeTenantOf,tower.id);assert.equal(city.development.projects.length,0);
});

test('a farm lease lost after credit approval cancels the loan and restores the founder’s balance',t=>{
 const {city,founder}=fixture({privateBanks:true}),tower=buildTower(city);
 prepareInvestment(city,founder);
 const budget=farmFloorStartupCost(city,tower,officeFloors(city,tower)[0],founder),balance=city.currency.price(5000);
 city.transfer(founder.accountId,'treasury',founder.balance-balance,'Capital limitado do teste');
 const lend=city.bank.lendForBusiness.bind(city.bank);let leaseLoan;
 t.mock.method(city.bank,'lendForBusiness',(...args)=>{const loan=lend(...args);if(loan&&args[3].type==='farm'){leaseLoan=loan;tower.active=false;}return loan;});
 investProductionPlan(city.economy);
 assert(leaseLoan);assert.equal(leaseLoan.principal,budget-balance);assert.equal(leaseLoan.cancelled,true);
 assert.equal(leaseLoan.remaining,0);assert.equal(leaseLoan.status,'paid');assert.equal(founder.balance,balance);
 assert.equal(city.economy.businesses.filter(b=>b.type==='farm').length,0);assert.equal(city.development.projects.length,0);
});
