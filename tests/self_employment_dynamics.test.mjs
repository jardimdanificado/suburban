import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {updateMarket,streetMarketFor,streetVendorReady,settleStreetVendorSale,bootstrapEnterprise} from '../js/city_markets.js';

function streetFixture(quantity=9){
 const city=setup({starter:true,funded:true,population:24}),shop=ensureBusiness(city,'market',{worker:false});
 for(const b of city.buildings)for(const good of Object.keys(b.inventory||{}))b.inventory[good]=0;
 shop.inventory.pao=quantity;
 const seller=city.citizens.find(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c));
 for(const c of city.citizens)if(c!==seller)c.jobId=-1;
 city.economy.leaveJob(seller);seller.businessIds=[];seller.jobId=null;seller.task=null;seller.path=[];seller.indoorLocation=null;seller.custody=null;seller.deliveryId=null;seller.informalJobId=null;seller.cleaningJobId=null;seller.workMeal=null;seller.mobilityTrip=null;seller.ridingVehicleId=null;seller.conversation=null;
 for(const need of Object.keys(seller.needs))seller.needs[need]=100;
 shop.ownerId=null;shop.workers=[];city.minute=9*60;
 updateMarket(city.economy);
 const site=city.economy.streetMarkets?.find(s=>s.vendors.some(v=>v.businessId===shop.id)),vendor=site?.vendors.find(v=>v.businessId===shop.id);
 return {city,shop,seller,site,vendor};
}

test('one stocked business offers a real consignment stall to an unemployed resident',()=>{
 const {city,shop,seller,vendor}=streetFixture();
 assert(vendor?.consignment);assert.equal(vendor.ownerId,seller.id);assert(streetMarketFor(city.economy,seller));
 assert.equal(seller.jobId,null);assert.equal(seller.businessIds.length,0);assert.equal(shop.inventory.pao,9);
 assert.equal(streetVendorReady(city.economy,vendor),false,'walking to a stall is not attending it');
 city.chooseTask(seller);assert.equal(seller.task,'market-vending');assert(seller.path.length>0);
});

test('a consignment sale consumes real stock and divides existing customer cash',()=>{
 const {city,shop,seller,site,vendor}=streetFixture(),buyer=city.citizens.find(c=>c!==seller&&!city.politics.officeHolder(c));
 assert(vendor);city.transfer('treasury',buyer.accountId,10000,'Fixture customer cash');
 seller.task='market-vending';seller.entity.x=vendor.position.x;seller.entity.y=vendor.position.y;seller.path=[];
 buyer.entity.x=vendor.position.x;buyer.entity.y=vendor.position.y;
 const offer=city.economy.streetMarketMealOffer(buyer,vendor);assert(offer);const total=totalMoney(city),sellerCash=seller.balance,shopCash=shop.balance,stock=shop.inventory.pao,taxes=shop.salesTaxPaid||0;
 assert(city.economy.consumeStreetMarketMeal(buyer,{site,vendor}));
 assert.equal(seller.balance,sellerCash+Math.floor(offer.price*.2));
 assert.equal(shop.balance,shopCash+offer.price-Math.floor(offer.price*.2)-((shop.salesTaxPaid||0)-taxes));
 assert.equal(shop.inventory.pao,stock-offer.inputs.pao);assert.equal(vendor.stock.pao,6-offer.inputs.pao);
 assert.equal(totalMoney(city),total);
});

test('an absent or newly employed consignment seller cannot earn phantom commissions',()=>{
 const {city,seller,vendor}=streetFixture();assert(vendor);
 const cash=seller.balance;assert.equal(settleStreetVendorSale(city.economy,vendor,1000),0);
 seller.task='market-vending';seller.entity.x=vendor.position.x;seller.entity.y=vendor.position.y;seller.jobId=-1;
 assert.equal(streetMarketFor(city.economy,seller),null);assert.equal(streetVendorReady(city.economy,vendor),false);
 assert.equal(settleStreetVendorSale(city.economy,vendor,1000),0);assert.equal(seller.balance,cash);
});

test('consumer-goods reselling pays commission and records a real business expense',()=>{
 const {city,seller}=streetFixture(0),pharmacy=ensureBusiness(city,'pharmacy',{worker:false});
 pharmacy.inventory.remedio=2;city.economy.streetMarketsDay=null;updateMarket(city.economy);
 const vendor=city.economy.streetMarkets.flatMap(s=>s.vendors).find(v=>v.businessId===pharmacy.id),buyer=city.citizens.find(c=>c!==seller&&!city.politics.officeHolder(c));
 assert(vendor?.consignment);seller.task='market-vending';seller.entity.x=vendor.position.x;seller.entity.y=vendor.position.y;seller.path=[];
 buyer.needs.health=40;buyer.entity.x=vendor.position.x;buyer.entity.y=vendor.position.y;city.transfer('treasury',buyer.accountId,10000,'Fixture customer cash');
 const offer=city.economy.streetMarketConsumerOffer(buyer,vendor);assert(offer);const total=totalMoney(city),cash=seller.balance,expenses=pharmacy.totalExpenses||0,taxes=pharmacy.salesTaxPaid||0;
 assert(city.economy.buyConsumerGood(buyer,pharmacy,vendor));assert.equal(pharmacy.inventory.remedio,1);assert.equal(seller.balance,cash+Math.floor(offer.price*.2));
 assert.equal(pharmacy.totalExpenses,expenses+Math.floor(offer.price*.2)+((pharmacy.salesTaxPaid||0)-taxes));assert.equal(totalMoney(city),total);
});

test('a market that starts empty opens when stock arrives later the same day',()=>{
 const {city,shop,seller}=streetFixture(0);assert.equal(seller.marketStall,undefined);
 shop.inventory.pao=9;city.minute+=60;updateMarket(city.economy);
 assert(streetMarketFor(city.economy,seller));assert.equal(seller.marketStall.businessId,shop.id);
});

function bootstrapFixture(){
 const founder={id:1,accountId:'citizen:1',balance:600,entity:{destroyed:false},businessIds:[]},lot={id:1,ownerId:'citizen:1',width:2,depth:2},calls=[];
 const city={minute:540,day:1,citizens:[founder],currency:{price:n=>n},society:{isAdult:()=>true},politics:{officeHolder:()=>false},welfare:{subsistenceFloor:()=>5000},bank:{available:()=>[]},building:()=>null,buildings:[],log(){},development:{plots:[lot],beginProject:(...args)=>(calls.push(args),{id:'project:1',plotId:1})}};
 const economy={city,businesses:[],goods:{pedra:{price:10000}},demands:[{type:'market',score:100}]};city.economy=economy;
 return {city,economy,founder,calls};
}

test('an unaffordable startup retries within the day when savings become sufficient',()=>{
 const {city,economy,founder,calls}=bootstrapFixture();assert.equal(bootstrapEnterprise(economy),false);assert.equal(economy.lastBootstrapDay,undefined);
 founder.balance=500000;city.minute+=60;assert.equal(bootstrapEnterprise(economy),false);assert.equal(calls.length,0);
 city.minute+=60;assert.equal(bootstrapEnterprise(economy),true);assert.equal(calls.length,1);assert.equal(founder.startupProjectId,'project:1');
});

test('essential household cash cannot be pooled into an otherwise unaffordable business',()=>{
 const {city,economy,founder,calls}=bootstrapFixture();founder.balance=345000;city.welfare.subsistenceFloor=()=>100000;
 assert.equal(bootstrapEnterprise(economy),false);assert.equal(calls.length,0);assert.equal(founder.balance,345000);
});
