import test from 'node:test';
import assert from 'node:assert/strict';
import {CityResourceExtraction} from '../js/city_resource_extraction.js';
import {CityEconomy} from '../js/city_economy.js';
import {CityStateGraph} from '../js/city_state.js';

const good='bio:plant:mango:bark';
function fixture(){
 const buyer={id:1,type:'sawmill',active:true,entity:{destroyed:false},door:{x:10,y:10},inventory:{[good]:0},incoming:{},inventoryCapacity:100},first={id:2,type:'herb_farm',active:true,entity:{destroyed:false},door:{x:9,y:10},inventory:{[good]:0}},second={id:3,type:'herb_farm',active:true,entity:{destroyed:false},door:{x:12,y:10},inventory:{[good]:0}},buildings=[buyer,first,second];
 const city={minute:600,world:{map:new Uint8Array(4),revision:0},citizens:[],buildings,resources:{definitions:{[good]:{id:good,kind:'plant',part:'bark',species:'mango',label:'Casca',resource:true}}},logistics:{shipments:[],transportLimit:()=>24},building:id=>buildings.find(b=>b.id===id),economy:{businesses:buildings,demands:[]}};
 const extraction=city.extraction=new CityResourceExtraction(city);return {city,extraction,buyer,first,second};
}
function order(id,providerId,status='extracting'){return {id,buildingId:1,providerId,status,good,purpose:'production',quantity:4,delivered:0,harvested:0,shipmentIds:[],sourceIds:[]};}

test('repeated worker queries do not inspect terminal extraction history',()=>{
 const {city,extraction}=fixture();let reads=0;
 extraction.orders=Array.from({length:2048},(_,i)=>({...order(`past:${i}`,2),get status(){reads++;return i%2?'completed':'cancelled';}}));
 extraction.orders.push(order('first',2),order('other',3),order('second',2));
 assert.deepEqual(extraction.pendingFor(2).map(o=>o.id),['first','second']);reads=0;
 for(let i=0;i<64;i++)assert.deepEqual(extraction.pendingFor(i%2?2:3).map(o=>o.id),i%2?['first','second']:['other']);
 assert.equal(reads,0,'worker queries must reuse the active provider index');
 city.minute++;assert.equal(extraction.pendingFor(2).length,2);assert.equal(reads,2048,'the next minute audits restored or out-of-band state once');
 assert.equal(extraction.pendingFor(3).length,1);assert.equal(reads,2048);
});

test('provider buckets preserve order, return independent arrays and follow replacement and append',()=>{
 const {city,extraction}=fixture(),a=order('a',2),b=order('b',3),c=order('c',2);extraction.orders=[a,b,c];
 const pending=extraction.pendingFor(2);assert.deepEqual(pending,[a,c]);pending.reverse();pending.pop();assert.deepEqual(extraction.pendingFor(2),[a,c]);
 extraction.orders=[c,b,a];assert.deepEqual(extraction.pendingFor(2),[c,a]);
 const d=order('d',2);extraction.orders.push(d);assert.deepEqual(extraction.pendingFor(2),[c,a,d]);
 // Direct fixture assignments are reconciled at the minute boundary; callers
 // needing a same-minute out-of-band change can invalidate explicitly.
 c.status='completed';a.providerId=3;city.minute++;assert.deepEqual(extraction.pendingFor(2),[d]);assert.deepEqual(extraction.pendingFor(3),[b,a]);
});

test('real dispatch moves providers and removes completed or cancelled orders immediately',()=>{
 const {city,extraction,buyer,first,second}=fixture(),a=order('a',first.id),b=order('b',first.id);extraction.orders=[a,b];
 assert.deepEqual(extraction.pendingFor(first.id),[a,b]);first.active=false;
 extraction.minute();assert.equal(a.providerId,second.id);assert.equal(b.providerId,second.id);assert.deepEqual(extraction.pendingFor(first.id),[]);assert.deepEqual(extraction.pendingFor(second.id),[a,b]);
 a.directDelivered=a.quantity;buyer.active=false;extraction.minute();assert.equal(a.status,'cancelled');assert.equal(b.status,'cancelled');assert.deepEqual(extraction.pendingFor(second.id),[]);
 buyer.active=true;a.status='extracting';b.status='extracting';a.directDelivered=a.quantity;b.directDelivered=0;
 city.minute+=10;assert.deepEqual(extraction.pendingFor(second.id),[a,b]);extraction.minute();assert.equal(a.status,'completed');assert.deepEqual(extraction.pendingFor(second.id),[b]);
});

test('increasing an explicit completed request reopens it in original order within the minute',()=>{
 const {extraction,buyer,first}=fixture();const a=extraction.request({buildingId:buyer.id,good,quantity:4,requestId:'explicit'}),b=extraction.request({buildingId:buyer.id,good,quantity:2,purpose:'second'});
 a.providerId=first.id;a.status='completed';a.delivered=4;b.providerId=first.id;
 assert.deepEqual(extraction.pendingFor(first.id),[b]);
 assert.equal(extraction.request({buildingId:buyer.id,good,quantity:7,requestId:'explicit'}),a);assert.equal(a.status,'waiting-provider');assert.deepEqual(extraction.pendingFor(first.id),[a,b]);assert.equal(extraction.orders.length,2);
});

test('production resources cancel an obsolete order before another worker can take it',()=>{
 const {city,extraction,buyer,first}=fixture(),a=order('production',first.id);extraction.orders=[a];buyer.inventory[good]=6;
 assert.deepEqual(extraction.pendingFor(first.id),[a]);
 CityEconomy.prototype.requestProductionResources.call({city},buyer,{[good]:1});
 assert.equal(a.status,'cancelled');assert.deepEqual(extraction.pendingFor(first.id),[]);
});

test('returning cargo reactivates a completed order without leaving a stale provider bucket',()=>{
 const {city,extraction,first}=fixture(),a=order('return',first.id,'completed');extraction.orders=[a];
 city.resources.moveLots=()=>{};city.economy.recordGoods=()=>{};first.inventoryCapacity=100;
 const worker={id:5,entity:{...first.door,destroyed:false},inventory:{[good]:1},resourceJob:{buildingId:first.id,orderId:a.id,good,stage:'return',quantity:1}};
 assert.deepEqual(extraction.pendingFor(first.id),[]);assert.equal(extraction.work(first,worker),true);assert.equal(a.status,'awaiting-freight');assert.deepEqual(extraction.pendingFor(first.id),[a]);assert.equal(first.inventory[good],1);assert.equal(worker.inventory[good],0);
});

test('same-minute state deltas invalidate changed records and a rewritten array without rebinding',()=>{
 const {city,extraction}=fixture();extraction.orders=[order('a',2),order('b',3)];
 // This deliberately omits bindCityState, as live delta application does.
 const root={city},writer=new CityStateGraph(),reader=new CityStateGraph();const mirrored=reader.apply(structuredClone(writer.encode(root)));
 assert.deepEqual(mirrored.city.extraction.pendingFor(2).map(o=>o.id),['a']);
 extraction.orders[0].status='completed';reader.apply(structuredClone(writer.encode(root)));assert.equal(mirrored.city.minute,600);assert.deepEqual(mirrored.city.extraction.pendingFor(2),[]);
 extraction.orders[1].providerId=2;reader.apply(structuredClone(writer.encode(root)));assert.deepEqual(mirrored.city.extraction.pendingFor(2).map(o=>o.id),['b']);assert.deepEqual(mirrored.city.extraction.pendingFor(3),[]);
 extraction.orders.splice(0,2,order('c',3),order('d',2));reader.apply(structuredClone(writer.encode(root)));
 assert.deepEqual(mirrored.city.extraction.pendingFor(2).map(o=>o.id),['d']);assert.deepEqual(mirrored.city.extraction.pendingFor(3).map(o=>o.id),['c']);
 const quiet=writer.encode(root);assert.equal(quiet.nodes.length,0,'provider lookup cache must remain outside the saved graph');
});
