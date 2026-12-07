import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,finishShipment} from './helpers/city.mjs';
import {manufactureClothes,clothingTradeStock} from '../js/city_clothing.js';
import {externalTradeHourly,municipalSurplusExportsHourly,tourismHourly} from '../js/city_external_trade.js';
import {updateCompanyUniforms} from '../js/city_company_uniforms.js';
import {canControl} from '../js/character_game.js';

function fixture(type){
 const city=setup(),firm=ensureBusiness(city,type);
 for(const b of city.buildings)if(b!==firm)b.active=false;
 city.minute=600;city.syncClock();city.economy.market.roupas={demand:0};
 return {city,firm,uniforms:[...firm.garments]};
}
function addClothes(city,firm,quantity){
 manufactureClothes(city,firm,quantity);firm.inventory.roupas+=quantity;city.economy.initialStock.roupas+=quantity;
}
function assertProtected(city,firm,uniforms){
 assert(uniforms.every(g=>firm.garments.includes(g)));assert.equal(firm.garments.length,firm.inventory.roupas);
 assert.equal(city.goodsStock('roupas')+city.economy.consumed.roupas+city.economy.lost.roupas,city.economy.initialStock.roupas+city.economy.produced.roupas);
}

test('foreign exports reserve company uniforms and remove only sold retail garments',()=>{
 const {city,firm,uniforms}=fixture('tailor');
 assert.equal(externalTradeHourly(city),0);assert.equal(clothingTradeStock(firm),0);
 addClothes(city,firm,10);
 assert(externalTradeHourly(city)>0);assert.equal(clothingTradeStock(firm),4);assertProtected(city,firm,uniforms);
});

test('tourists cannot buy a greengrocer uniform and consume only unreserved garments',()=>{
 const {city,firm,uniforms}=fixture('greengrocer');
 assert.equal(tourismHourly(city),0);assert.equal(firm.inventory.roupas,7);
 addClothes(city,firm,3);
 assert.equal(tourismHourly(city),1);assert.equal(clothingTradeStock(firm),1);assertProtected(city,firm,uniforms);
});

test('municipal exports exclude company loans and preserve garment records for remaining stock',()=>{
 const {city,firm,uniforms}=fixture('clothing_store');
 assert.equal(municipalSurplusExportsHourly(city),0);
 addClothes(city,firm,40);
 assert(municipalSurplusExportsHourly(city)>0);assert(clothingTradeStock(firm)<40);assertProtected(city,firm,uniforms);
});

test('world export selection and both loading paths reject company uniforms',()=>{
 const {city,firm,uniforms}=fixture('tailor');
 assert.equal(city.pickWorldExportBuilding('roupas',1),null);
 assert.equal(city.reserveWorldExport('reserved-uniform-direct',firm.id,'roupas',1,true),false);
 assert.equal(city.reserveWorldExport('reserved-uniform-freight',firm.id,'roupas',1),false);
 assert.equal(firm.inventory.roupas,7);assertProtected(city,firm,uniforms);
});

test('external trade and tourist visits cannot exhaust stock before employees collect their uniforms',()=>{
 const {city,firm}=fixture('greengrocer'),worker=city.citizens.find(c=>!c.fixtureInvestor&&!city.politics.officeHolder(c));
 city.economy.leaveJob(worker);worker.jobId=firm.id;firm.workers.push(worker.id);
 worker.entity.x=firm.door.x;worker.entity.y=firm.door.y;worker.indoorLocation=null;worker.task='work';
 const initial=city.goodsStock('roupas');
 for(let hour=9;hour<15;hour++){
  city.minute=hour*60;city.syncClock();externalTradeHourly(city);tourismHourly(city);updateCompanyUniforms(city);
  assert.equal(firm.inventory.roupas,firm.garments.length);assert(firm.inventory.roupas>=0);
 }
 assert(worker.wardrobe.some(g=>g.uniformCompanyId===firm.id));assert.equal(firm.inventory.roupas,6);
 assert.equal(city.goodsStock('roupas'),initial);
});

test('direct port reservations remove the exported garments from retail and return each exact piece once',()=>{
 const {city,firm,uniforms}=fixture('clothing_store');addClothes(city,firm,2);
 const [first,second]=firm.garments.filter(g=>g.uniformCompanyId==null),stock=city.goodsStock('roupas');
 assert(city.reserveWorldExport('first-shirt',firm.id,'roupas',1,true));
 assert(city.reserveWorldExport('second-shirt',firm.id,'roupas',1,true));
 assert(!firm.garments.includes(first));assert(!firm.garments.includes(second));
 assert(city.worldPort.garments.includes(first));assert(city.worldPort.garments.includes(second));
 const buyer=city.citizens.find(c=>canControl(city,c)&&!city.politics.officeHolder(c));
 assert(city.gameAction('start',{citizenId:buyer.id}));buyer.entity.x=firm.door.x;buyer.entity.y=firm.door.y;buyer.path=[];buyer.indoorLocation=null;
 assert(!city.gameAction('buy-clothes',{buildingId:firm.id,garmentId:first.garmentId}));
 assert(city.returnWorldExport('second-shirt'));assert(firm.garments.includes(second));assert(!firm.garments.includes(first));
 assert(city.returnWorldExport('second-shirt'));assert.equal(firm.garments.filter(g=>g===second).length,1);
 assert(city.returnWorldExport('first-shirt'));assert(firm.garments.includes(first));
 assert.equal(city.worldPort.inventory.roupas,0);assert.equal(city.worldPort.garments.length,0);
 assert.equal(city.goodsStock('roupas'),stock);assertProtected(city,firm,uniforms);
});

test('cancelling port freight restores its garment reservation and protects the company uniform stock',()=>{
 const {city,firm,uniforms}=fixture('clothing_store');addClothes(city,firm,1);
 const garment=firm.garments.find(g=>g.uniformCompanyId==null),stock=city.goodsStock('roupas');
 assert(city.reserveWorldExport('cancel-shirt-freight',firm.id,'roupas',1));
 const reservation=city.worldPort.reservations['cancel-shirt-freight'],shipment=city.logistics.shipments.find(s=>s.id===reservation.localShipmentId);assert(shipment);
 assert(shipment.garments.includes(garment));assert(!firm.garments.includes(garment));
 assert(city.returnWorldExport(reservation.transferId));assert.equal(shipment.status,'cancelled');
 assert(firm.garments.includes(garment));assert.equal(city.worldPort.incoming.roupas,0);
 assert(city.returnWorldExport(reservation.transferId));assert.equal(firm.garments.filter(g=>g===garment).length,1);
 assert.equal(city.goodsStock('roupas'),stock);assertProtected(city,firm,uniforms);
});

test('a delivered port freight returns the exact garment and a departed shipment removes its port copy once',()=>{
 const city=setup(),firm=ensureBusiness(city,'clothing_store'),uniforms=[...firm.garments];addClothes(city,firm,1);
 const garment=firm.garments.find(g=>g.uniformCompanyId==null),stock=city.goodsStock('roupas');
 assert(city.reserveWorldExport('delivered-shirt-freight',firm.id,'roupas',1));
 const reservation=city.worldPort.reservations['delivered-shirt-freight'],shipment=city.logistics.shipments.find(s=>s.id===reservation.localShipmentId);assert(shipment);
 finishShipment(city,shipment);assert(city.worldPort.garments.includes(garment));
 assert(city.returnWorldExport(reservation.transferId));assert(firm.garments.includes(garment));assert(!city.worldPort.garments.includes(garment));
 assert(city.reserveWorldExport('departing-shirt',firm.id,'roupas',1,true));assert(city.departWorldExport('departing-shirt'));
 assert(!firm.garments.includes(garment));assert(!city.worldPort.garments.includes(garment));
 assert(city.worldPort.reservations['departing-shirt'].garments.includes(garment));
 assert(city.departWorldExport('departing-shirt'));assert.equal(city.worldPort.reservations['departing-shirt'].garments.length,1);
 assert.equal(city.goodsStock('roupas'),stock-1);assert(uniforms.every(g=>firm.garments.includes(g)));
});

test('a legacy port reservation without garment identifiers returns its ordinary garment once',()=>{
 const {city,firm,uniforms}=fixture('clothing_store');addClothes(city,firm,1);
 const garment=firm.garments.find(g=>g.uniformCompanyId==null),stock=city.goodsStock('roupas');
 assert(city.reserveWorldExport('legacy-shirt-port',firm.id,'roupas',1,true));
 delete city.worldPort.reservations['legacy-shirt-port'].garmentIds;
 assert(city.returnWorldExport('legacy-shirt-port'));assert(firm.garments.includes(garment));assert(!city.worldPort.garments.includes(garment));
 assert(city.returnWorldExport('legacy-shirt-port'));assert.equal(firm.garments.filter(g=>g===garment).length,1);
 assert.equal(city.goodsStock('roupas'),stock);assertProtected(city,firm,uniforms);
});
