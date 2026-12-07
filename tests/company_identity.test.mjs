import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,finishShipment} from './helpers/city.mjs';
import {companyLogo} from '../js/city_company_identity.js';
import {bindCompanyUniformCity,updateCompanyUniforms,companyUniform} from '../js/city_company_uniforms.js';
import {wornGarment,wornLowerGarment,selectClothes,wearGarment} from '../js/city_clothing.js';
import {paperMillInputs} from '../js/city_paper_inputs.js';
import {INDUSTRIES} from '../js/city_industries.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {CityCitizenModels} from '../js/city_citizen_models.js';

test('company marks are distinct, stable and independent of simulation randomness',()=>{
 const city={initialSeed:42,random(){throw Error('Simulation random stream changed');}},a={id:1,entity:{properties:{name:'Tecidos da Vila'}}},b={id:2,entity:{properties:{name:'Tecidos da Vila'}}};
 const logo=companyLogo(city,a);
 assert(logo.emblems.length);assert.equal(companyLogo(city,a),logo);
 assert.notDeepEqual(companyLogo(city,b),logo);
 assert.deepEqual(companyLogo(city,{id:1,entity:a.entity}),logo);
});

test('uniforms follow work hours regardless of the employee activity',()=>{
 const city={minute:8*60,get hour(){return Math.floor(this.minute%1440/60);}};
 const personal={piece:'camisa',color:'#abcdef',condition:100,quality:70,dirt:0},lower={piece:'calça',condition:100},uniform={piece:'macacão',uniformCompanyId:7,condition:100,garmentId:'uniform-1'},c={id:1,jobId:7,task:'work',wardrobe:[personal,lower,uniform],wearingIndex:0,lowerWearIndex:1};
 bindCompanyUniformCity(city,c);
 for(const minute of [7*60+59,8*60,16*60+59,17*60,24*60]){
  city.minute=minute;
  const working=minute>=8*60&&minute<17*60;
  assert.equal(wornGarment(c),working?uniform:personal,`minute ${minute}`);
  assert.equal(wornLowerGarment(c),working?null:lower,`lower garment at minute ${minute}`);
 }
 city.minute=8*60;
 for(const task of ['work','construction','transport','clean','research','food','energy','walk','social','police-patrol','funeral','caregiving',null]){
  c.task=task;assert.equal(companyUniform(c),uniform,`${task}`);
 }
 c.informalJobId=12;c.informalHaulId=13;assert.equal(companyUniform(c),uniform);
 c.task='work';c.jobId=8;assert.equal(companyUniform(c),null);assert.equal(wornGarment(c),personal);
 c.jobId=null;assert.equal(companyUniform(c),null);assert.equal(wornGarment(c),personal);
 c.jobId=7;uniform.condition=0;assert.equal(wornGarment(c),personal);
 uniform.condition=100;uniform.discarded=true;assert.equal(wornGarment(c),personal);delete uniform.discarded;
 assert.equal(wearGarment(c,2),false);
 selectClothes(c);assert.equal(c.wearingIndex,0);
});

test('owners keep the first active company uniform throughout work hours and pauses',()=>{
 const firms=[{id:7,active:false},{id:8,active:true},{id:9,active:true}],city={hour:9,building:id=>firms.find(b=>b.id===id)};
 const personal={piece:'camisa'},first={piece:'macacão',uniformCompanyId:8,condition:100},second={piece:'macacão',uniformCompanyId:9,condition:100};
 const c={businessIds:[7,8,9],jobId:null,task:'manage',targetId:9,wardrobe:[personal,first,second],wearingIndex:0};
 bindCompanyUniformCity(city,c);
 for(const task of ['manage','food','energy','walk',null]){c.task=task;c.targetId=9;assert.equal(wornGarment(c),first,`${task}`);}
 city.hour=17;assert.equal(wornGarment(c),personal);
});

test('citizen rendering changes at shift boundaries without changing the personal outfit',()=>{
 const city={hour:7};
 const personal={piece:'camisa',color:'#abcdef'},uniform={piece:'macacão',color:'#334455',uniformCompanyId:7,condition:100,artPrint:{companyLogo:{background:'#334455'}}};
 const c={jobId:7,task:'food',wardrobe:[personal,uniform],wearingIndex:0},model={appearanceCache:new WeakMap(),printedMaterial:(piece,color,print,art)=>art};
 bindCompanyUniformCity(city,c);
 const before=CityCitizenModels.prototype.appearanceFor.call(model,c,{id:1});assert.equal(before.garment,personal);
 city.hour=8;
 const working=CityCitizenModels.prototype.appearanceFor.call(model,c,{id:1});
 assert.equal(working.garment,uniform);assert.equal(working.garmentMaterial,uniform.artPrint);
 c.task='energy';assert.equal(CityCitizenModels.prototype.appearanceFor.call(model,c,{id:1}),working);
 city.hour=17;const resting=CityCitizenModels.prototype.appearanceFor.call(model,c,{id:1});
 assert.equal(resting.garment,personal);assert.equal(c.wearingIndex,0);
 city.hour=8;assert.equal(CityCitizenModels.prototype.appearanceFor.call(model,c,{id:1}).garment,uniform);
});

test('replacement uniforms require manufactured stock, payment and delivery without duplicate orders',()=>{
 const city=setup(),tailor=ensureBusiness(city,'tailor'),firm=city.economy.businesses.find(b=>b.type==='bakery');
 // Exhaust the founding endowment before testing paid replacement production.
 const founding=firm.garments.filter(g=>g.uniformCompanyId===firm.id);
 firm.garments=firm.garments.filter(g=>!founding.includes(g));firm.inventory.roupas-=founding.length;city.economy.consumed.roupas+=founding.length;
 const worker=city.citizens.find(c=>c.jobId==null&&!c.businessIds?.length&&!city.politics.officeHolder(c));assert(worker);
 worker.jobId=firm.id;firm.workers.push(worker.id);
 worker.entity.x=firm.door.x;worker.entity.y=firm.door.y;worker.task='work';
 updateCompanyUniforms(city);
 const ordered=tailor.companyUniformOrders.filter(o=>o.companyId===firm.id).reduce((n,o)=>n+o.remaining,0);assert(ordered>0);
 updateCompanyUniforms(city);assert.equal(tailor.companyUniformOrders.filter(o=>o.companyId===firm.id).reduce((n,o)=>n+o.remaining,0),ordered);
 assert.equal(companyUniform(worker),null);
 // Isolate this employer's production from other companies queued in the city.
 tailor.companyUniformOrders=tailor.companyUniformOrders.filter(o=>o.companyId===firm.id);
 const batches=Math.ceil(ordered/2);tailor.inventory.tecido+=batches*3;city.economy.initialStock.tecido+=batches*3;
 for(let i=0;i<batches;i++){tailor.productionLabor=100;assert(city.economy.industrialWork(tailor,worker,INDUSTRIES.tailor));}
 assert.equal(tailor.inventory.tecido,0);assert.equal(city.economy.consumed.tecido,batches*3);
 const garment=tailor.garments.find(g=>g.uniformCompanyId===firm.id);assert(garment);assert.equal(garment.artPrint.companyLogo,firm.logo);
 city.transfer('treasury',firm.accountId,city.currency.price(100000),'Fixture uniform budget');
 const old=firm.balance;
 const stock=city.goodsStock('roupas');
 updateCompanyUniforms(city);
 const shipment=city.logistics.shipments.find(s=>s.purpose==='company-uniforms'&&s.buyer===firm);assert(shipment);
 assert(firm.balance<old);assert.equal(companyUniform(worker),null);
 finishShipment(city,shipment);updateCompanyUniforms(city);
 assert(companyUniform(worker));assert.equal(companyUniform(worker).brandId,tailor.id);
 assert.equal(city.goodsStock('roupas'),stock);
 const graph=new CityStateGraph(),reader=new CityStateGraph(),restored=reader.apply(graph.encode({city})).city;bindCityState(restored);
 assert.deepEqual(restored.building(firm.id).logo,firm.logo);
 const restoredWorker=restored.society.citizen(worker.id),uniformId=companyUniform(worker).garmentId;
 assert.equal(companyUniform(restoredWorker).garmentId,uniformId);
 restored.minute=17*60;assert.equal(companyUniform(restoredWorker),null);assert.equal(companyUniform(worker).garmentId,uniformId);
 city.minute=7*60+59;reader.apply(graph.encode({city}));assert.equal(companyUniform(restoredWorker),null);
 city.minute=8*60;worker.task='food';reader.apply(graph.encode({city}));assert.equal(companyUniform(restoredWorker).garmentId,uniformId);
 city.minute=17*60;reader.apply(graph.encode({city}));assert.equal(companyUniform(restoredWorker),null);
});

test('business advertisements preserve their company mark through worker snapshots',()=>{
 const city=setup(),author=city.citizens.find(c=>c.businessIds.length),firm=city.building(author.businessIds[0]);
 const doc=city.publications.stock(firm,'panfletos',1);city.publications.move(doc,author.accountId);
 assert(city.publications.write(doc.id,author.id,{type:'advertisement',buildingId:firm.id,text:'Conheça nossa empresa.'}));
 assert.equal(doc.entries[0].companyLogo,companyLogo(city,firm));
 const reader=new CityStateGraph(),restored=reader.apply(new CityStateGraph().encode({city})).city;bindCityState(restored);
 assert.deepEqual(restored.publications.documents.get(doc.id).entries[0].companyLogo,firm.logo);
});

test('hemp makes cloth for clothes and replaces wood in paper production, respecting prohibition',()=>{
 const city=setup(),worker=city.citizens.find(c=>c.fixtureInvestor),b=city.economy.businesses.find(b=>b.type==='farm');
 b.type='hemp_weaver';b.inventory.canhamo=12;city.economy.initialStock.canhamo+=12;b.productionLabor=100;
 assert(city.economy.industrialWork(b,worker,INDUSTRIES.hemp_weaver));assert.equal(b.inventory.tecido,1);
 b.type='paper_mill';b.productionLabor=100;b.inventory.madeira=0;
 assert.deepEqual(paperMillInputs(city,b),{canhamo:4});assert(city.economy.accepts(b,'canhamo'));
 const consumed=city.economy.consumed.canhamo;
 assert(city.economy.industrialWork(b,worker,INDUSTRIES.paper_mill));assert.equal(b.inventory.papel,12);assert.equal(city.economy.consumed.canhamo,consumed+4);
 city.economy.updateDemand(true);assert('canhamo' in b.inputDemand);
 assert(city.substances.setLaw('canhamo','prohibited',null));assert.equal(city.economy.accepts(b,'canhamo'),false);
 assert.equal(city.economy.industrialWork(b,worker,INDUSTRIES.paper_mill),false);
 b.inventory.madeira=3;b.productionLabor=100;assert(city.economy.industrialWork(b,worker,INDUSTRIES.paper_mill));assert.equal(b.inventory.madeira,0);assert.equal(b.inventory.papel,24);
});
