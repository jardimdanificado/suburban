import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Worker} from 'node:worker_threads';
import {clothingAction} from '../js/city_clothing_actions.js';
import {manufactureClothes} from '../js/city_clothing.js';
import {CityStateGraph} from '../js/city_state.js';
import {CitySimulationBridge} from '../js/city_sim_bridge.js';
import {setup} from './helpers/city.mjs';

const photo=()=>({kind:'city-scene',dataURL:'data:image/png;base64,aW1hZ2U=',width:256,height:192,capturedAt:345,cityName:'Cidade',title:'Praça',place:{x:10,y:20,label:'Praça central'}});
const store=()=>({id:7,type:'tailor',entity:{destroyed:false,properties:{name:'Confecção'}},clothingLines:[]});
const cityFor=building=>({world:{map:[],revision:0},minute:400,random:()=>.35,building:id=>id===building.id?building:null});
test('photo lines preserve independent snapshots and bound the city photo collection',()=>{
  const building=store(),city=cityFor(building),input=photo();
  const line=clothingAction(city,'photo-line',{buildingId:7,photo:input,layoutId:'foto-cartao-postal'});
  assert.equal(line.piece,'camiseta');assert.equal(line.artPrint.kind,'city-photo');assert.equal(line.artPrint.garmentUV,'panels-v1');
  const saved=line.artPrint.picture.photo;assert.equal(saved,city.clothingPhotos[0]);assert.notEqual(saved,input);assert.notEqual(saved.place,input.place);
  input.place.label='Alterado';input.dataURL='new';assert.equal(saved.place.label,'Praça central');assert.equal(saved.dataURL,photo().dataURL);
  city.politics={party:()=>null};manufactureClothes(city,building,2);
  assert.equal(building.garments[0].artPrint,line.artPrint);assert.equal(building.garments[1].artPrint,line.artPrint,'each edition shares its preserved photograph');
  for(let i=0;i<25;i++)assert(clothingAction(city,'photo-line',{buildingId:7,photo:photo(),layoutId:'foto-cartao-costas'}));
  assert.equal(city.clothingPhotos.length,24);assert.equal(city.clothingPhotoSerial,26);
  const restored=new CityStateGraph().apply(new CityStateGraph().encode({city,entities:[],nextId:1}));
  assert.equal(restored.city.clothingPhotos.at(-1).dataURL,photo().dataURL);
});
test('invalid photos and building targets cannot create souvenir stock',()=>{
  const building=store(),city=cityFor(building);
  for(const bad of [{...photo(),dataURL:'https://example.com/not-a-photo'}, {...photo(),dataURL:'data:image/png;base64,'+'a'.repeat(512*1024)}, {...photo(),place:{x:NaN,y:0}}, {...photo(),width:10000}])assert.equal(clothingAction(city,'photo-line',{buildingId:7,photo:bad,layoutId:'foto-cartao-postal'}),false);
  assert.equal(clothingAction(city,'photo-line',{buildingId:7,photo:photo(),layoutId:'unknown'}),false);
  assert.equal(clothingAction(city,'photo-line',{buildingId:8,photo:photo(),layoutId:'foto-cartao-postal'}),false);
  assert.equal(city.clothingPhotos,undefined);assert.equal(building.clothingLines.length,0);
});
test('clothing action bridge sends commands instead of mutating its city mirror',()=>{
  const originalWorker=globalThis.Worker,workers=[];class FakeWorker{constructor(){this.messages=[];workers.push(this);}postMessage(message){this.messages.push(message);}terminate(){}}
  globalThis.Worker=FakeWorker;let bridge;
  try{
    const city=setup({starter:true,population:12}),time={paused:true,speed:1,tick:0,elapsed:0};
    bridge=new CitySimulationBridge({city,cityId:'clothing-city',entities:[],nextId:10000,time,changed(){},notice(){}});
    assert.equal(city.clothingAction('photo-line',{buildingId:7,photo:photo(),layoutId:'foto-cartao-costas'}),true);
    const command=workers[0].messages.at(-1);assert.equal(command.type,'command');assert.equal(command.path,'clothingAction');assert.equal(command.args[0],'photo-line');assert.equal(command.args[1].photo.dataURL,photo().dataURL);assert.equal(city.clothingPhotos,undefined);
  }finally{if(bridge){bridge.active=false;for(const restore of bridge.restores)restore();}if(originalWorker===undefined)delete globalThis.Worker;else globalThis.Worker=originalWorker;}
});
test('worker clothing command saves the photograph in authoritative state',{timeout:20000},async t=>{
  const city=setup({starter:true,population:12}),building=city.buildings.find(b=>b.type==='townhall');building.type='tailor';
  const entities=[...city.buildings.map(b=>b.entity),...city.citizens.map(c=>c.entity)],worker=new Worker(new URL('./helpers/ff_worker.mjs',import.meta.url));t.after(()=>worker.terminate());
  await once(worker,'message');
  const messages=[];let resolveExport;const exported=new Promise(resolve=>{resolveExport=resolve;});
  worker.on('message',message=>{messages.push(message);if(message.type==='state')worker.postMessage({type:'ack'});if(message.type==='export-state')resolveExport(message.packet);});
  worker.postMessage({type:'control',paused:true,speed:1,observed:true});
  worker.postMessage({type:'init',packet:new CityStateGraph().encode({city,entities,nextId:10000})});
  worker.postMessage({type:'command',id:1,path:'clothingAction',args:['photo-line',{buildingId:building.id,photo:photo(),layoutId:'foto-cartao-costas'}]});
  worker.postMessage({type:'export-state',id:2});
  const state=new CityStateGraph().apply(await exported),result=messages.find(m=>m.type==='result'&&m.id===1);
  assert.equal(result?.ok,true,result?.message);assert.equal(messages.some(m=>m.type==='failure'),false);
  const line=state.city.buildings.find(b=>b.id===building.id).clothingLines.at(-1);
  assert.equal(line.artPrint.layoutId,'foto-cartao-costas');assert.equal(line.artPrint.picture.photo.dataURL,photo().dataURL);assert.equal(state.city.clothingPhotos.at(-1).photoId,line.artPrint.picture.photo.photoId);
});
