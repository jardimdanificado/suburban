import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,finishShipment,totalMoney} from './helpers/city.mjs';
import {orderImport,importDepotClaimUnitCost} from '../js/city_external_trade.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';

function fixture(){
 const city=setup(),shop=city.economy.businesses.find(b=>b.type==='market'),farm=city.economy.businesses.find(b=>b.type==='farm'&&b.crop==='maca');
 city.minute=9*60;
 for(const citizen of city.citizens){for(const need of Object.keys(citizen.needs))citizen.needs[need]=90;citizen.conversation=null;citizen.task=null;citizen.path=[];citizen.indoorLocation=null;}
 shop.inventory.maca=0;shop.balance=200000;farm.inventory.maca=48;
 return {city,shop,farm};
}
const acquiredCost=s=>s.cost+s.fee+(s.serviceFee||0);
function claimedDelivery(city,shop,quantity){
 const depot=city.economy.importDepot,shipment=city.logistics.order(depot,shop,'maca',quantity,0);
 assert(shipment);
 depot.claims[shop.id].maca-=quantity;
 shipment.importDepotClaim={buyerId:shop.id,good:'maca',quantity};
 return shipment;
}

test('delivered purchases include goods, actual freight and commercial fees in inventory cost',()=>{
 const {city,shop,farm}=fixture(),money=totalMoney(city),shipment=city.logistics.order(farm,shop,'maca',6,100,{serviceFees:[{accountId:'treasury',amount:37}]});
 assert(shipment);assert.equal(shop.inventoryUnitCost?.maca,undefined);
 finishShipment(city,shipment);
 assert.equal(shop.inventory.maca,6);
 assert.equal(shop.inventoryUnitCost.maca,acquiredCost(shipment)/6);
 assert.equal(totalMoney(city),money);
 const mirror=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(mirror);
 assert.equal(mirror.building(shop.id).inventoryUnitCost.maca,shop.inventoryUnitCost.maca);
});

test('received inventory blends costs using remaining stock and accepts legacy stock without a cost field',()=>{
 const {city,shop,farm}=fixture();
 shop.inventory.maca=4;
 const first=city.logistics.order(farm,shop,'maca',4,100);assert(first);finishShipment(city,first);
 assert.equal(shop.inventoryUnitCost.maca,acquiredCost(first)/8);
 shop.inventory.maca-=3;
 const previousCost=shop.inventoryUnitCost.maca,second=city.logistics.order(farm,shop,'maca',2,180);assert(second);finishShipment(city,second);
 assert.equal(shop.inventoryUnitCost.maca,(5*previousCost+acquiredCost(second))/7);
});

test('donated local goods carry only actual delivery charges, not the donor cost or market price',()=>{
 const {city,shop,farm}=fixture();
 farm.inventoryUnitCost={maca:5000};
 const shipment=city.logistics.order(farm,shop,'maca',6,0);assert(shipment);finishShipment(city,shipment);
 assert.equal(shop.inventoryUnitCost.maca,shipment.fee/6);
 assert.equal(shipment.cost,0);
});

test('import claims preserve prepaid costs across two delivery legs and overlapping purchases',()=>{
 const {city,shop}=fixture(),first=orderImport(city,shop,'maca',8);assert(first);
 city.logistics.updateMinute();assert.equal(first.status,'delivered');
 const firstCost=acquiredCost(first),firstDelivery=claimedDelivery(city,shop,8);
 assert.equal(firstDelivery.prepaidUnitCost,firstCost/8);
 city.economy.market.maca={multiplier:2};
 const second=orderImport(city,shop,'maca',8);assert(second);
 city.logistics.updateMinute();assert.equal(second.status,'delivered');
 assert.equal(importDepotClaimUnitCost(city.economy.importDepot,shop,'maca'),acquiredCost(second)/8);
 const secondDelivery=claimedDelivery(city,shop,8);
 assert.equal(firstDelivery.prepaidUnitCost,firstCost/8);
 finishShipment(city,firstDelivery);finishShipment(city,secondDelivery);
 assert.equal(shop.inventory.maca,16);
 assert.equal(shop.inventoryUnitCost.maca,(firstCost+acquiredCost(firstDelivery)+acquiredCost(second)+acquiredCost(secondDelivery))/16);
});

test('canceling purchases leaves received costs unchanged and restores split import claims once',()=>{
 const {city,shop,farm}=fixture();
 shop.inventory.maca=3;shop.inventoryUnitCost={maca:71};
 const balance=shop.balance,local=city.logistics.order(farm,shop,'maca',6,100);assert(local);
 city.logistics.cancel(local);
 assert.equal(shop.inventory.maca,3);assert.equal(shop.inventoryUnitCost.maca,71);assert.equal(shop.balance,balance);
 const imported=orderImport(city,shop,'maca',8);assert(imported);city.logistics.updateMinute();
 const depot=city.economy.importDepot,unitCost=importDepotClaimUnitCost(depot,shop,'maca'),delivery=claimedDelivery(city,shop,8);
 city.logistics.splitLoad(delivery,4);
 const parts=city.logistics.shipments.filter(s=>s.seller===depot&&s.buyer===shop&&!['delivered','cancelled'].includes(s.status));
 assert.equal(parts.length,2);assert.equal(parts.reduce((n,s)=>n+s.importDepotClaim.quantity,0),8);
 for(const part of parts){assert.equal(part.prepaidUnitCost,unitCost);city.logistics.cancel(part);}
 assert.equal(depot.claims[shop.id].maca,8);assert.equal(importDepotClaimUnitCost(depot,shop,'maca'),unitCost);
 assert.equal(shop.inventory.maca,3);assert.equal(shop.inventoryUnitCost.maca,71);
});

test('later carrier assignment preserves an operating reserve and still serves orders with no protected reserve',()=>{
 const {city,shop,farm}=fixture(),carrier=ensureBusiness(city,'carrier'),reserve=city.fiscal.businessReserve(shop),unitPrice=city.economy.goods.maca.price;
 assert(carrier.workers.length>0);
 const target=reserve+12*unitPrice;
 assert(city.transfer(shop.accountId,'treasury',shop.balance-target,'Test protected carrier budget'));
 const protectedOrder=city.economy.transferGoods(farm,shop,'maca',12,unitPrice,{reserveBalance:reserve});
 assert(protectedOrder);assert.equal(protectedOrder.fee,0);assert.equal(shop.balance,reserve);
 city.logistics.rebalanceWaiting();
 assert.equal(shop.balance,reserve);assert.equal(protectedOrder.fee,0);assert.equal(protectedOrder.carrierId,null);
 city.logistics.cancel(protectedOrder);
 assert(city.transfer(shop.accountId,'treasury',shop.balance-12*unitPrice,'Test unprotected carrier budget'));
 const ordinaryOrder=city.economy.transferGoods(farm,shop,'maca',12,unitPrice);
 assert(ordinaryOrder);assert.equal(ordinaryOrder.fee,0);assert.equal(ordinaryOrder.reserveBalance,0);
 assert(city.transfer('treasury',shop.accountId,2000,'Test carrier funds received later'));
 const before=shop.balance;
 city.logistics.rebalanceWaiting();
 assert(ordinaryOrder.fee>0);assert.equal(ordinaryOrder.carrierId,carrier.id);assert.equal(shop.balance,before-ordinaryOrder.fee);
});
