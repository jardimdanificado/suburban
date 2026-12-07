import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,putAtWorkCell,finishActivityRoute,totalMoney} from './helpers/city.mjs';
import {characterMinute,canControl} from '../js/character_game.js';
import {citizenHair,setCitizenHair} from '../js/city_hair.js';
import {interactionOptions,entryRoom} from '../js/character_interactions.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {drawPlayerActions} from '../js/character_player_ui.js';
import {BUILDING_TYPES} from '../js/city_simulation.js';

function fixture(){
  const city=setup(),shop=ensureBusiness(city,'barber');city.minute=9*60;
  for(const c of city.citizens){c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;}
  const worker=city.society.citizen(shop.workers[0]);putAtWorkCell(city,worker,shop);
  const c=city.citizens.find(person=>person!==worker&&canControl(city,person)&&!city.politics.officeHolder(person));
  if(c.balance<20000)assert(city.transfer('treasury',c.accountId,20000-c.balance,'Barber player fixture'));
  assert(city.gameAction('start',{citizenId:c.id}),city.lastError);Object.assign(c.entity,shop.door);
  return {city,c,shop};
}
function minute(city,c){city.minute++;characterMinute(city,c);}

test('current-version saves receive the missing barber catalog entry while preserving saved customization and hair',()=>{
  const city=setup(),c=city.citizens[0];assert(setCitizenHair(c,{style:'mullet',color:'azul'}));
  city.buildingTypes={...city.buildingTypes,market:{...city.buildingTypes.market,label:'Mercado preservado',price:98765},saved_custom:{label:'Oficina personalizada',price:12345}};
  delete city.buildingTypes.barber;
  Object.assign(city,{substanceSchemaVersion:6,goodsCatalogSchemaVersion:3,developmentCatalogVersion:1});
  const graph=new CityStateGraph(),mirror=new CityStateGraph().apply(graph.encode({city})).city;
  const catalog=mirror.buildingTypes,savedCatalog=structuredClone(catalog),originalBarber=structuredClone(BUILDING_TYPES.barber);
  bindCityState(mirror);
  assert.equal(mirror.buildingTypes,catalog,'restoring one new business must retain the saved catalog object');
  assert.deepEqual(mirror.buildingTypes,{...savedCatalog,barber:originalBarber});
  assert.deepEqual(citizenHair(mirror.society.citizen(c.id)),{style:'mullet',color:'#355cae'});
  assert.deepEqual([mirror.substanceSchemaVersion,mirror.goodsCatalogSchemaVersion,mirror.developmentCatalogVersion],[6,3,1]);
  assert.notEqual(catalog.barber,BUILDING_TYPES.barber);
  catalog.barber.label='Salão preservado';catalog.barber.inputs.savedCustomInput=1;
  const savedBarber=catalog.barber;bindCityState(mirror);
  assert.equal(mirror.buildingTypes.barber,savedBarber);assert.equal(savedBarber.label,'Salão preservado');assert.equal(savedBarber.inputs.savedCustomInput,1);
  assert.deepEqual(BUILDING_TYPES.barber,originalBarber,'restored catalog edits must not mutate the shared canonical business');
});

test('player selects cut and tint, reaches a chair, pays once, and retains the result after state restore',()=>{
  const {city,c,shop}=fixture(),before={...citizenHair(c)},cash=c.balance,money=totalMoney(city);
  c.entity.x+=4;
  assert(city.gameAction('barber',{buildingId:shop.id,style:'flat-top',color:'roxo'}),city.lastError);
  assert.equal(city.characterGame.intent.kind,'player-barber');assert.deepEqual(citizenHair(c),before);assert.equal(c.balance,cash);
  Object.assign(c.entity,shop.door);c.path=[];finishActivityRoute(city,c);city.furniture.syncCitizen(c);assert(c.seated||c.furnitureUse?.seated);
  characterMinute(city,c);assert(c.barberVisit);assert.equal(c.barberVisit.elapsed,0);
  for(let i=0;i<25;i++)minute(city,c);
  assert.equal(city.characterGame.intent,null);assert.deepEqual(citizenHair(c),{style:'flat-top',color:'#8d409d'});assert.equal(c.balance,cash-city.currency.price(3000));assert.equal(totalMoney(city),money);
  const state=new CityStateGraph().encode({city}),mirror=new CityStateGraph().apply(state).city;bindCityState(mirror);
  assert.deepEqual(citizenHair(mirror.society.citizen(c.id)),citizenHair(c));
  minute(city,c);assert.equal(c.balance,cash-city.currency.price(3000));
});

test('stopping a player appointment releases the chair and pending change without charging',()=>{
  const {city,c,shop}=fixture(),before={...citizenHair(c)},cash=c.balance;
  assert(city.gameAction('barber',{buildingId:shop.id,style:'coque'}),city.lastError);finishActivityRoute(city,c);characterMinute(city,c);
  assert(c.barberVisit);const room=city.units.get(c.indoorLocation.unitId);
  assert(city.gameAction('stop'));assert.equal(c.barberVisit,null);assert.equal(c.barberRequest,null);assert.equal(c.seated,false);assert(!room.activityReservedIds.includes(c.id));
  for(let i=0;i<30;i++)minute(city,c);
  assert.deepEqual(citizenHair(c),before);assert.equal(c.balance,cash);
});

test('nearby barber choices target the chosen shop and leave cut or color unspecified as appropriate',()=>{
  const {city,c,shop}=fixture(),choices=interactionOptions(city,{kind:'building',id:shop.id},c);
  assert(entryRoom(city,shop,c));
  const cut=choices.find(choice=>choice.id==='haircut:mullet'),dye=choices.find(choice=>choice.id==='hair-color:azul');
  assert.deepEqual(cut.options,{buildingId:shop.id,style:'mullet'});assert.deepEqual(dye.options,{buildingId:shop.id,color:'azul'});
  assert(city.gameAction(cut.action,cut.options),city.lastError);assert.equal(c.barberRequest.dye,false);
  assert(city.gameAction('stop'));assert(city.gameAction(dye.action,dye.options),city.lastError);assert.equal(c.barberRequest.cut,false);
  assert(!city.gameAction('barber',{buildingId:shop.id,style:'missing'}));
});

test('stopping a queued haircut releases player control immediately',()=>{
  const {city,c,shop}=fixture();
  assert(city.gameAction('barber',{buildingId:shop.id,style:'social'}));
  c.serviceQueue={buildingId:shop.id,kind:'shopping',sequence:1};c.facingTarget={...shop.door};
  assert(city.gameAction('stop'));assert.equal(c.serviceQueue,null);assert.equal(c.facingTarget,null);
  assert(city.gameAction('autonomy',{enabled:false}));assert.equal(city.characterGame.manualPending,false);
});

test('hair panel previews the chosen style and submits only authoritative selection IDs',()=>{
  const {city,c,shop}=fixture(),calls=[],buttons=[],selections=[];
  const documentBefore=globalThis.document;
  const ctx=new Proxy({},{get:(o,key)=>key in o?o[key]:()=>{}});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try{
    const state={playerForm:{tab:'hair',hairService:'both',hairStyle:'mullet',hairColor:'#355cae',barber:shop.id},selectControl(p,id,rows,current){selections.push({id,rows,current});},resetScroll(){}};
    const page={w:320,x:0,y:0,ui:{ctx},visible:()=>true,space(){},heading(){},note(){},kv(){},links(){},button(label,click){buttons.push({label,click});}};
    drawPlayerActions({getCity:()=>city,act:(...args)=>calls.push(args)},page,state);
    assert.equal(selections.find(row=>row.id==='player:hairStyle').current,'mullet');
    assert.equal(selections.find(row=>row.id==='player:hairColor').current,'#355cae');
    buttons.find(button=>button.label==='Ir à barbearia').click();
    assert.deepEqual(calls,[['barber',{buildingId:shop.id,style:'mullet',color:'#355cae'}]]);
    buttons.length=0;calls.length=0;state.playerForm.hairService='dye';
    drawPlayerActions({getCity:()=>city,act:(...args)=>calls.push(args)},page,state);
    buttons.find(button=>button.label==='Ir à barbearia').click();
    assert.deepEqual(calls,[['barber',{buildingId:shop.id,color:'#355cae'}]]);
  }finally{globalThis.document=documentBefore;}
});
