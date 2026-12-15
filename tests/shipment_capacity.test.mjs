import test from 'node:test';
import assert from 'node:assert/strict';
import {CityLogistics,BASE_SHIPMENT_LIMIT} from '../js/city_logistics.js?v=ff2-speed-1';

test('only oversized orders need a fleet survey before route selection',()=>{
  const calls=[];
  const city={findPath(){calls.push('route');return null;}};
  const logistics=new CityLogistics(city);
  logistics.transportLimit=()=>{calls.push('fleet');return BASE_SHIPMENT_LIMIT;};
  const seller={active:true,inventory:{arroz:100}},buyer={active:true,municipal:true,inventory:{arroz:0},inventoryCapacity:100};
  logistics.order(seller,buyer,'arroz',BASE_SHIPMENT_LIMIT,10);
  assert.deepEqual(calls,['route']);
  assert.equal(logistics.order(seller,buyer,'arroz',BASE_SHIPMENT_LIMIT+1,10),false);
  assert.deepEqual(calls,['route','fleet']);
});
