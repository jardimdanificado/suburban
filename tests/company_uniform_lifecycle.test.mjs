import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {INITIAL_COMPANY_UNIFORMS,updateCompanyUniforms,companyUniformDemand} from '../js/city_company_uniforms.js';
import {manufactureClothes,buyClothes} from '../js/city_clothing.js';
import {endOfficeLease} from '../js/city_offices.js';
import {directAppoint} from '../js/city_employment.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';

function employee(city,firm){
 const c=city.citizens.find(c=>!c.entity.destroyed&&!c.fixtureInvestor&&!city.politics.officeHolder(c));
 city.economy.leaveJob(c);c.businessIds=[];c.jobId=firm.id;firm.workers.push(c.id);
 c.entity.x=firm.door.x;c.entity.y=firm.door.y;c.indoorLocation=null;c.task='work';
 updateCompanyUniforms(city);
 const uniform=c.wardrobe.find(g=>g.uniformCompanyId===firm.id);assert(uniform);
 return {c,uniform};
}

test('new private and municipal firms receive seven physical uniforms with their company mark',()=>{
 const city=setup();
 for(const b of city.economy.businesses){
  assert.equal(b.initialUniformsGranted,true,b.type);
  assert.equal(b.garments.filter(g=>g.uniformCompanyId===b.id).length,INITIAL_COMPANY_UNIFORMS,b.type);
  for(const g of b.garments.filter(g=>g.uniformCompanyId===b.id)){
   assert.equal(g.artPrint.companyLogo,b.logo);assert(g.manufacturedAt!=null);assert.equal(g.ownerHistory.at(-1).ownerId,b.accountId);
  }
 }
 const initial=city.economy.initialStock.roupas,late=ensureBusiness(city,'tailor');
 assert.equal(late.garments.filter(g=>g.uniformCompanyId===late.id).length,7);
 assert.equal(city.economy.initialStock.roupas,initial+7);
 assert.equal(city.goodsStock('roupas')+city.economy.consumed.roupas+city.economy.lost.roupas,city.economy.initialStock.roupas+city.economy.produced.roupas);
 assert.equal(companyUniformDemand(city),0);
});

test('issuing uniforms, reactivating a company and restoring a save never repeat the founding grant',()=>{
 const city=setup(),firm=ensureBusiness(city,'cleaner'),{c,uniform}=employee(city,firm),stock=city.goodsStock('roupas'),initial=city.economy.initialStock.roupas;
 assert.equal(firm.garments.filter(g=>g.uniformCompanyId===firm.id).length,6);
 assert.equal(uniform.issuedTo,c.id);
 city.economy.activateMunicipalBusiness(firm,0);updateCompanyUniforms(city);
 assert.equal(city.economy.initialStock.roupas,initial);assert.equal(city.goodsStock('roupas'),stock);
 const restored=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(restored);
 updateCompanyUniforms(restored);
 assert.equal(restored.economy.initialStock.roupas,initial);assert.equal(restored.goodsStock('roupas'),stock);
 assert.equal(restored.society.citizen(c.id).wardrobe.find(g=>g.garmentId===uniform.garmentId).uniformCompanyId,firm.id);
});

for(const reason of ['Dispensa pelo proprietário','Pedido de demissão do jogador'])test(`${reason}: the same uniform returns without creating goods or changing personal clothes`,()=>{
 const city=setup(),firm=ensureBusiness(city,'cleaner'),{c,uniform}=employee(city,firm),personal=c.wardrobe[c.wearingIndex];
 uniform.condition=71;uniform.dirt=37;
 const stock=city.goodsStock('roupas'),money=totalMoney(city),count=firm.inventory.roupas;
 city.economy.leaveJob(c,reason);
 assert.equal(c.jobId,null);assert(!c.wardrobe.includes(uniform));assert(firm.garments.includes(uniform));
 assert.equal(firm.inventory.roupas,count+1);assert.equal(uniform.issuedTo,null);assert.equal(uniform.condition,71);assert.equal(uniform.dirt,37);
 assert.equal(c.wardrobe[c.wearingIndex],personal);assert.equal(city.goodsStock('roupas'),stock);assert.equal(totalMoney(city),money);
 city.economy.leaveJob(c,reason);updateCompanyUniforms(city);
 assert.equal(firm.garments.filter(g=>g===uniform).length,1);
});

test('accepting another job returns the former company uniform and issues the new company uniform',()=>{
 const city=setup(),firm=ensureBusiness(city,'cleaner'),next=ensureBusiness(city,'tailor'),{c,uniform}=employee(city,firm),stock=city.goodsStock('roupas');
 next.jobs=Math.max(next.jobs,next.workers.length+1);
 assert(directAppoint(city,null,c,next,{player:true}));
 assert.equal(c.jobId,next.id);assert(firm.garments.includes(uniform));assert(!c.wardrobe.includes(uniform));
 c.entity.x=next.door.x;c.entity.y=next.door.y;updateCompanyUniforms(city);
 assert(c.wardrobe.some(g=>g.uniformCompanyId===next.id));assert.equal(city.goodsStock('roupas'),stock);
});

test('death never returns the uniform and the estate removal records its physical loss',()=>{
 const city=setup(),firm=ensureBusiness(city,'cleaner'),{c,uniform}=employee(city,firm),count=firm.inventory.roupas,stock=city.goodsStock('roupas'),lost=city.economy.lost.roupas;
 assert(city.life.die(c,'causa natural'));
 city.economy.leaveJob(c,'Óbito');updateCompanyUniforms(city);
 assert(c.wardrobe.includes(uniform));assert(!firm.garments.includes(uniform));assert.equal(firm.inventory.roupas,count);
 assert.equal(city.goodsStock('roupas'),stock);
 city.reconcile();
 assert(!firm.garments.includes(uniform));assert.equal(city.economy.lost.roupas,lost+1);assert.equal(city.goodsStock('roupas'),stock-1);
});

test('generic clothing freight cannot sell the employer uniforms held in a retail store',()=>{
 const city=setup(),store=ensureBusiness(city,'clothing_store'),buyer=ensureBusiness(city,'thrift_store');
 const citizen=city.citizens.find(c=>!c.fixtureInvestor),balance=citizen.balance;
 assert.equal(buyClothes(city,citizen,store,store.garments.findIndex(g=>g.uniformCompanyId===store.id)),false);
 assert.equal(citizen.balance,balance);
 assert.equal(city.logistics.order(store,buyer,'roupas',1,100),false);
 manufactureClothes(city,store,1);store.inventory.roupas++;city.economy.initialStock.roupas++;
 const retail=store.garments.find(g=>g.uniformCompanyId==null);assert(retail);
 const shipment=city.logistics.order(store,buyer,'roupas',1,100);assert(shipment);
 assert.deepEqual(shipment.garments.map(g=>g.garmentId),[retail.garmentId]);
 assert.equal(store.garments.filter(g=>g.uniformCompanyId===store.id).length,7);
});

test('closing a tenant company collects uniforms before writing off the remaining stock',()=>{
 const city=setup(),firm=city.economy.businesses.find(b=>b.officeTenantOf&&b.type==='cleaner')||city.economy.businesses.find(b=>b.officeTenantOf),tower=city.building(firm.officeTenantOf);
 const {c,uniform}=employee(city,firm),stock=city.goodsStock('roupas'),lost=city.economy.lost.roupas;
 const remaining=firm.inventory.roupas;
 endOfficeLease(city,tower,firm.officeLease,'Encerramento da empresa');
 assert.equal(c.jobId,null);assert(!c.wardrobe.includes(uniform));assert.equal(firm.inventory.roupas,0);
 assert.equal(city.economy.lost.roupas,lost+remaining+1);assert.equal(city.goodsStock('roupas'),stock-remaining-1);
});

test('migration returns the employer uniform at departure and never exports a duplicate',()=>{
 const city=setup(),destination=setup(),firm=ensureBusiness(city,'cleaner'),{c,uniform}=employee(city,firm);
 c.partnerId=null;c.childIds=[];c.expectingId=null;
 const stock=city.goodsStock('roupas')+destination.goodsStock('roupas'),inventory=firm.inventory.roupas;
 const parcel=city.reserveWorldCitizenMigration('uniform-migration',c.id);assert(parcel);
 assert(parcel.wardrobe.every(g=>g.uniformCompanyId==null));
 assert(c.wardrobe.includes(uniform));assert.equal(firm.inventory.roupas,inventory);
 assert(city.departWorldCitizenMigration(parcel.transferId));assert.equal(firm.inventory.roupas,inventory+1);
 assert(firm.garments.includes(uniform));assert(!city.citizens.includes(c));
 assert(city.departWorldCitizenMigration(parcel.transferId));assert.equal(firm.garments.filter(g=>g.garmentId===uniform.garmentId).length,1);
 assert(destination.receiveWorldCitizenMigration(parcel.transferId,parcel));
 const arrived=destination.citizens.find(person=>person.globalId===parcel.globalId);assert(arrived);
 assert(arrived.wardrobe.every(g=>g.uniformCompanyId==null));
 assert.equal(city.goodsStock('roupas')+destination.goodsStock('roupas'),stock);
});

test('demolition recovers employee and manager uniforms before salvaging the building stock',()=>{
 const city=setup(),firm=city.economy.businesses.find(b=>b.type==='bakery'),{c,uniform}=employee(city,firm),owner=city.society.citizen(firm.ownerId),hall=city.buildings.find(b=>b.type==='townhall');
 city.economy.leaveJob(owner);owner.entity.x=firm.door.x;owner.entity.y=firm.door.y;owner.indoorLocation=null;owner.task='manage';owner.targetId=firm.id;
 updateCompanyUniforms(city);
 const managerUniform=owner.wardrobe.find(g=>g.uniformCompanyId===firm.id);assert(managerUniform);assert.equal(owner.jobId,null);
 const stock=city.goodsStock('roupas'),lost=city.economy.lost.roupas;
 firm.entity.destroyed=true;city.reconcile();
 assert.equal(city.building(firm.id),undefined);assert.equal(c.jobId,null);assert(!owner.businessIds.includes(firm.id));
 for(const [person,garment]of [[c,uniform],[owner,managerUniform]]){
  assert(!person.wardrobe.includes(garment));assert(hall.garments.includes(garment));
 }
 assert.equal(city.goodsStock('roupas'),stock);assert.equal(city.economy.lost.roupas,lost);
});

test('a legacy save receives the initial uniforms once and keeps the grant after another save round trip',()=>{
 const city=setup(),firm=ensureBusiness(city,'cleaner'),old=firm.garments.filter(g=>g.uniformCompanyId===firm.id);
 firm.garments=firm.garments.filter(g=>!old.includes(g));firm.inventory.roupas-=old.length;city.economy.initialStock.roupas-=old.length;delete firm.initialUniformsGranted;
 const initial=city.economy.initialStock.roupas,stock=city.goodsStock('roupas');
 const restored=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(restored);updateCompanyUniforms(restored);
 assert.equal(restored.building(firm.id).initialUniformsGranted,true);
 assert.equal(restored.economy.initialStock.roupas,initial+7);assert.equal(restored.goodsStock('roupas'),stock+7);
 const again=new CityStateGraph().apply(new CityStateGraph().encode({city:restored})).city;bindCityState(again);updateCompanyUniforms(again);
 assert.equal(again.economy.initialStock.roupas,initial+7);assert.equal(again.goodsStock('roupas'),stock+7);
 const ids=again.building(firm.id).garments.filter(g=>g.uniformCompanyId===firm.id).map(g=>g.garmentId);
 assert.equal(new Set(ids).size,7);
});

test('demolishing a tenant company recovers issued uniforms before the lease write-off',()=>{
 const city=setup(),firm=city.economy.businesses.find(b=>b.officeTenantOf),{c,uniform}=employee(city,firm);
 const stock=city.goodsStock('roupas'),lost=city.economy.lost.roupas,remaining=firm.inventory.roupas;
 firm.entity.destroyed=true;city.reconcile();
 assert.equal(c.jobId,null);assert(!c.wardrobe.includes(uniform));assert.equal(city.building(firm.id),undefined);
 assert.equal(firm.officeLease.status,'ended');assert.equal(city.economy.lost.roupas,lost+remaining+1);
 assert.equal(city.goodsStock('roupas'),stock-remaining-1);
});

test('a migration parcel reserved by an older version cannot duplicate the returned uniform on arrival',()=>{
 const city=setup(),destination=setup(),firm=ensureBusiness(city,'cleaner'),{c,uniform}=employee(city,firm);
 c.partnerId=null;c.childIds=[];c.expectingId=null;
 const parcel=city.reserveWorldCitizenMigration('legacy-uniform-migration',c.id);assert(parcel);
 // Old saves included borrowed company uniforms in the reserved wardrobe snapshot.
 parcel.wardrobe.push(structuredClone(uniform));
 assert(city.departWorldCitizenMigration(parcel.transferId));assert(firm.garments.includes(uniform));
 const stock=destination.goodsStock('roupas');
 assert(destination.receiveWorldCitizenMigration(parcel.transferId,parcel));
 const arrived=destination.citizens.find(person=>person.globalId===parcel.globalId);assert(arrived);
 assert(arrived.wardrobe.every(g=>g.uniformCompanyId==null));assert.equal(destination.goodsStock('roupas'),stock);
});
