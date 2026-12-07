import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,finishShipment,totalMoney} from './helpers/city.mjs';
import {manufactureClothes} from '../js/city_clothing.js';
import {COLOR_PALETTE} from '../js/city_colors.js';
import {setEconomicPolicy} from '../js/city_economic_policies.js';

function fixture({purchased=true,type='clothing_store'}={}){
 const city=setup(),store=ensureBusiness(city,type,{worker:false}),tailor=ensureBusiness(city,'tailor',{worker:false});
 const buyer=city.citizens.find(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length);
 city.minute=9*60;
 for(const c of city.citizens){for(const need of Object.keys(c.needs))c.needs[need]=90;c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;}
 buyer.wardrobe=[];buyer.initialOutfitCompleted=true;buyer.visualWardrobePatternVersion=4;buyer.wearingIndex=-1;buyer.lastClothingPurchaseAt=-Infinity;
 buyer.colorPreferences=Object.fromEntries(COLOR_PALETTE.map(({hex})=>[hex,1]));buyer.dislikedColors=[];
 assert(city.transfer('treasury',buyer.accountId,50000,'Test clothing purchasing capital'));
 const producer=purchased?tailor:store;
 manufactureClothes(city,producer,2);producer.inventory.roupas+=2;city.economy.initialStock.roupas+=2;
 if(purchased){const shipment=city.logistics.order(tailor,store,'roupas',2,10000);assert(shipment);finishShipment(city,shipment);}
 buyer.entity.x=store.door.x;buyer.entity.y=store.door.y;
 return {city,store,buyer};
}

test('clothing resale recovers delivered garment costs after sales tax and preserves garment ownership',()=>{
 const {city,store,buyer}=fixture();
 setEconomicPolicy(city,'consumptionMultiplier',1);setEconomicPolicy(city,'luxuryConsumptionRate',0);city.politics.policy.salesTaxes.clothing=.5;
 const cost=store.inventoryUnitCost.roupas,offer=city.economy.consumerOffer(buyer,store);assert(offer);
 assert.equal(offer.price,city.economy.consumerUnitPrice(store,'roupas'));
 const balance=store.balance,money=totalMoney(city),garmentId=store.garments[offer.garmentIndex].garmentId;
 assert(city.economy.buyConsumerGood(buyer,store));
 assert(store.balance-balance>=cost*1.35);
 assert(buyer.wardrobe.some(g=>g.garmentId===garmentId));assert.equal(store.garments.filter(g=>g.uniformCompanyId==null).length,1);assert.equal(totalMoney(city),money);
});

test('clothing affordability uses the final acquisition price plus the existing household cash cushion',()=>{
 const {city,store,buyer}=fixture(),offer=city.economy.consumerOffer(buyer,store);assert(offer);
 const target=offer.price+city.currency.price(2500)-1;
 assert(city.transfer(buyer.accountId,'treasury',buyer.balance-target,'Test final clothing budget'));
 assert.equal(city.economy.consumerOffer(buyer,store),null);
});

test('uncosted donated garments retain the thrift store discount',()=>{
 const {city,store,buyer}=fixture({purchased:false,type:'thrift_store'}),offer=city.economy.consumerOffer(buyer,store);
 assert(offer);assert.equal(offer.price,Math.ceil(city.economy.goods.roupas.price*.58));
});
