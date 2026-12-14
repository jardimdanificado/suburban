import test from 'node:test';
import assert from 'node:assert/strict';
import {syncCitizenInterior} from '../js/city_interiors.js';
import {CityFurniture} from '../js/city_furniture.js';

test('outdoor routes skip room searches but still cancel meetings with missing targets',()=>{
  const city={society:{citizen:()=>null}};
  const c={task:'energy',targetId:1,path:[{x:3,y:2}],entity:{}};
  assert.equal(syncCitizenInterior(city,c),true);
  assert.equal(c.path.length,1);
  c.task='party-meeting';c.partyMeeting={targetId:2};
  assert.equal(syncCitizenInterior(city,c),true);
  assert.equal(c.partyMeeting,null);assert.equal(c.task,null);assert.deepEqual(c.path,[]);
});

test('sleep checks a changed destination and releases a bedroom after loss of housing',()=>{
  const room={id:5,activityReservedIds:[3]},site={id:1,entity:{},layoutRevision:2};
  const city={units:new Map([[5,room]]),building:id=>id===1?site:null};
  const c={id:3,entity:{},path:[],task:'energy',targetId:1,homeUnitId:5,
    indoorLocation:{task:'energy',targetRoomType:'bedroom',targetUnitId:5,buildingId:1,layoutRevision:2,phase:'walking',path:[{x:1,y:2,z:0}]}};
  assert.equal(syncCitizenInterior(city,c),false);
  c.indoorLocation.path=[];c.indoorLocation.phase='using';
  assert.equal(syncCitizenInterior(city,c),true);
  c.homeUnitId=null;site.entity.destroyed=true;
  assert.equal(syncCitizenInterior(city,c),true);
  assert.equal(c.task,null);assert.equal(c.indoorLocation,null);assert.deepEqual(room.activityReservedIds,[]);
});

test('walking and leaving clear previous furniture without consulting a room',()=>{
  const furniture=new CityFurniture({});
  for(const indoorLocation of [{path:[{x:1,y:1}]},{exiting:true,path:[]}]){
    const c={indoorLocation,seated:true,furnitureUse:{id:'old'}};
    furniture.syncCitizen(c);
    assert.equal(c.seated,false);assert.equal(c.furnitureUse,null);
  }
});
