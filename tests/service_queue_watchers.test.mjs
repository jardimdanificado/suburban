import test from 'node:test';
import assert from 'node:assert/strict';
import {queueService} from '../js/city_service_queue.js';

function fixture(){
 const b={id:1,constructionKind:'open-air',entity:{x:0,y:0},door:{x:0,y:0},units:[]};
 const people=Array.from({length:4},(_,i)=>({id:i+1,entity:{x:0,y:0,destroyed:false},task:'food',targetId:1,toiletTargetId:null,path:[{x:1,y:1}],needs:{food:50}}));
 const city={minute:0,furniture:{release(){}},society:{citizen:id=>people[id-1]},building:()=>b,findPath:(_from,to)=>[{...to}]};
 return {city,b,people};
}
const watched=c=>!!Object.getOwnPropertyDescriptor(c,'task').get;

test('immediate admissions reserve arrival sequence and rooms without installing temporary watchers',()=>{
 const {city,b,people:[c]}=fixture(),define=Object.defineProperty,room={id:8};let installs=0,releases=0;
 city.furniture.release=()=>{releases++;assert.equal(watched(c),false);};
 Object.defineProperty=(object,key,descriptor)=>{if((object===c||object===c.entity)&&descriptor.get)installs++;return define(object,key,descriptor);};
 try{for(let i=0;i<10;i++)assert.equal(queueService(city,c,b,'food','dining',true,room,'service'),true);}finally{Object.defineProperty=define;}
 assert.equal(installs,0);assert.equal(releases,10);assert.equal(b.nextServiceTicket,10);assert.deepEqual(room.activityReservedIds,[c.id]);assert.deepEqual(b.serviceQueue,[]);assert.equal(c.serviceQueue,null);
});

test('waiting tickets keep ordering and watchers until admission or invalidation',()=>{
 const {city,b,people:[first,second]}=fixture();
 assert.equal(queueService(city,first,b,'food','dining',false),false);assert(watched(first));
 assert.equal(queueService(city,second,b,'food','dining',true),false);assert(watched(second));
 assert.equal(b.serviceQueue.length,2);assert.equal(queueService(city,first,b,'food','dining',false),false);assert.equal(b.nextServiceTicket,2);
 first.task=null;
 assert.equal(queueService(city,second,b,'food','dining',true),true);assert.deepEqual(b.serviceQueue,[]);assert.equal(watched(first),false);assert.equal(watched(second),false);assert.equal(first.serviceQueue,null);
});

test('admitted customers approaching the room retain watchers and one reservation',()=>{
 const {city,b,people:[c,next]}=fixture(),room={id:8};b.constructionKind='building';c.entity.x=5;
 assert.equal(queueService(city,c,b,'food','dining',true,room,'service'),false);assert(watched(c));assert.equal(c.serviceQueue.unitId,room.id);assert.deepEqual(room.activityReservedIds,[c.id]);
 assert.equal(queueService(city,c,b,'food','dining',true,room,'service'),false);assert.equal(b.nextServiceTicket,1);assert.deepEqual(room.activityReservedIds,[c.id]);
 c.targetId=2;b.constructionKind='open-air';
 assert.equal(queueService(city,next,b,'food','dining',true),true);assert.deepEqual(b.serviceQueue,[]);assert.equal(c.serviceQueue,null);assert.equal(watched(c),false);
});

test('destroyed entities and changed toilet resources invalidate waiting tickets immediately',()=>{
 for(const field of ['destroyed','resource']){
  const {city,b,people:[c,next]}=fixture();c.task='toilet';c.toiletTargetId=7;
  assert.equal(queueService(city,c,b,'toilet',7,false),false);assert(watched(c));
  if(field==='destroyed')c.entity.destroyed=true;else c.toiletTargetId=9;
  assert.equal(queueService(city,next,b,'food','dining',true),true);assert.deepEqual(b.serviceQueue,[]);assert.equal(c.serviceQueue,null);assert.equal(watched(c),false);
 }
});
