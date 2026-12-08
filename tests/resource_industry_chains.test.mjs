import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,finishShipment,putAtWorkCell,totalMoney} from './helpers/city.mjs';
import {advanceCitizenInterior} from '../js/city_interiors.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {NATURAL_PLANTS} from '../js/plant_catalog.js';
import {productionPlan} from '../js/city_production_planner.js';
import {WorldNetCoordinator} from '../js/world_net.js';

function fixture(){
 const city=setup({starter:true,population:24,privateBanks:false});city.minute=600;
 // One known physical source makes the supplier choice observable.
 for(const plant of [...city.nature.plants.values()])city.nature.remove(plant,'Fixture de cadeia produtiva');
 return city;
}
function employ(city,b,except=[]){
 let c=city.society.citizen(b.workers[0]);
 if(!c){c=city.citizens.find(person=>!except.includes(person.id)&&!person.entity.destroyed&&city.society.isAdult(person)&&!city.politics.officeHolder(person)&&!person.businessIds.length);assert(c,`worker for ${b.type}`);city.economy.leaveJob(c);c.jobId=b.id;b.workers.push(c.id);}
 c.needs=Object.fromEntries(Object.keys(c.needs).map(key=>[key,100]));putAtWorkCell(city,c,b);return c;
}
function sourceNear(city,b,species='mango'){
 for(let radius=2;radius<=16;radius++)for(let dx=-radius;dx<=radius;dx++)for(const dy of [-radius,radius]){
  const x=Math.floor(b.door.x)+dx,y=Math.floor(b.door.y)+dy;
  if(x<1||y<1||x>=city.world.width-1||y>=city.world.height-1)continue;
  if(!city.nature.available(x,y,species)||city.findPath(b.door,{x:x+.5,y:y+.5})===null)continue;
  const plant=city.nature.spawn(x,y,species,{mature:true,buildingId:b.id});if(plant)return plant;
 }
 assert.fail('accessible source near extraction business');
}
function seed(city,b,good,quantity,source={}){
 b.inventory[good]=(b.inventory[good]||0)+quantity;city.economy.initialStock[good]=(city.economy.initialStock[good]||0)+quantity;
 return city.resources.addLot(b,good,quantity,{sourceKind:'test-fixture',...source});
}
function tickWork(city,b,c){
 city.minute++;if(city.hour<8||city.hour>=17)city.minute=(Math.floor(city.minute/1440)+1)*1440+480;
 city.performTask(c);
 if(c.path.length){const point=c.path.shift();c.entity.x=point.x;c.entity.y=point.y;}
 advanceCitizenInterior(city,c,1);
}
function produce(city,b,c,good,quantity){
 putAtWorkCell(city,c,b);const target=(b.inventory[good]||0)+quantity;
 for(let i=0;i<160&&(b.inventory[good]||0)<target;i++)tickWork(city,b,c);
 assert((b.inventory[good]||0)>=target,`${b.type} produced ${good}; action=${c.action}`);
}
function assertBalanced(city,goods){
 for(const good of goods)assert.equal(city.goodsStock(good),(city.economy.initialStock[good]||0)+(city.economy.produced[good]||0)+(city.economy.externalTrade?.importedGoods?.[good]||0)-(city.economy.consumed[good]||0)-(city.economy.lost[good]||0),good);
}

test('ordinary sawmill demand extracts real identified timber and carries its ancestry into furniture',()=>{
 const city=fixture(),forestry=ensureBusiness(city,'forestry',{worker:false}),sawmill=ensureBusiness(city,'sawmill',{worker:false}),furniture=ensureBusiness(city,'furniture',{worker:false});
 const cutter=employ(city,forestry),miller=employ(city,sawmill,[cutter.id]),maker=employ(city,furniture,[cutter.id,miller.id]),tree=sourceNear(city,forestry);
 const fabricLot=seed(city,furniture,'tecido',1);city.minute++;const money=totalMoney(city),salary=cutter.salaryToday;
 city.economy.updateDemand(true);
 const good=city.resources.material('plant',tree.species,'wood'),order=city.extraction.orders.find(row=>row.buildingId===sawmill.id&&row.good===good);
 assert(order,'industrial input demand creates extraction order without a medical project');assert.equal(city.economy.recipeInputs(sawmill)[good],3);assert(city.economy.accepts(sawmill,good));
 assert(productionPlan(city.economy).some(row=>row.type==='forestry'));
 city.minute=Math.ceil(city.minute/10)*10;city.extraction.minute();
 for(let i=0;i<180&&!(forestry.inventory[good]>0);i++)tickWork(city,forestry,cutter);
 assert(tree.entity.destroyed);assert.equal(forestry.inventory[good],NATURAL_PLANTS[tree.species].wood);assert.equal(forestry.inventory.madeira,0);assert(cutter.salaryToday>salary,'field labor receives actual wages');assert(city.nature.seeds.some(row=>row.species===tree.species));
 const timberLot=forestry.resourceLots[good][0].lotId;assert.equal(city.resources.lots[timberLot].sourceId,tree.id);
 city.minute=Math.ceil(city.minute/10)*10;city.extraction.minute();
 const shipment=city.logistics.shipments.find(row=>row.buyer.id===sawmill.id&&row.good===good&&!['delivered','cancelled'].includes(row.status));assert(shipment,'ordinary freight transports extracted timber');finishShipment(city,shipment);
 produce(city,sawmill,miller,'tabuas',5);assert.equal(city.economy.consumed[good],3);assert.equal(sawmill.inventory.madeira,0);
 const plankLot=sawmill.resourceLots.tabuas[0].lotId;assert.deepEqual(city.resources.lots[plankLot].parents,[{lotId:timberLot,quantity:3}]);assert.equal(sawmill.resourceLots[good].reduce((n,row)=>n+row.quantity,0),1);
 const planks=city.economy.transferGoods(sawmill,furniture,'tabuas',4,city.economy.goods.tabuas.price);assert(planks);finishShipment(city,planks);produce(city,furniture,maker,'moveis',1);
 const finished=city.resources.lots[furniture.resourceLots.moveis[0].lotId];assert.deepEqual(finished.parents,[{lotId:plankLot,quantity:4},{lotId:fabricLot.id,quantity:1}]);assert.equal(city.resources.lots[finished.parents[0].lotId].parents[0].lotId,timberLot);
 assert.equal(totalMoney(city),money);assertBalanced(city,[good,'madeira','tabuas','tecido','moveis','sementes']);
});

test('identified wool and botanical leaves feed textiles and soap without producing duplicate generic stock',()=>{
 const city=fixture(),weaving=ensureBusiness(city,'weaving',{worker:false}),soapworks=ensureBusiness(city,'soapworks',{worker:false}),weaver=employ(city,weaving),soapmaker=employ(city,soapworks,[weaver.id]);
 const wool=city.resources.material('animal','ovelha','wool'),leaf=city.resources.material('plant','mango','leaf'),woolLot=seed(city,weaving,wool,4,{sourceId:'sheep:physical'}),leafLot=seed(city,soapworks,leaf,1,{sourceId:'plant:physical'});seed(city,soapworks,'oleo',2);
 assert.deepEqual(city.economy.recipeInputs(weaving),{[wool]:4});assert.deepEqual(city.economy.recipeInputs(soapworks),{oleo:2,[leaf]:1});const money=totalMoney(city);
 produce(city,weaving,weaver,'tecido',3);produce(city,soapworks,soapmaker,'sabao',3);
 assert.equal(weaving.inventory[wool],0);assert.equal(weaving.inventory.fibras,0);assert.equal(soapworks.inventory[leaf],0);assert.equal(soapworks.inventory.ervas,0);
 assert.deepEqual(city.resources.lots[weaving.resourceLots.tecido[0].lotId].parents,[{lotId:woolLot.id,quantity:4}]);assert.deepEqual(city.resources.lots[soapworks.resourceLots.sabao[0].lotId].parents,[{lotId:leafLot.id,quantity:1}]);
 assert.equal(totalMoney(city),money);assertBalanced(city,[wool,leaf,'fibras','ervas','oleo','tecido','sabao']);
});

test('commodity substitutes preserve generic supply and never relax species-specific formula inputs',()=>{
 const city=fixture(),b=ensureBusiness(city,'sawmill',{worker:false}),good=city.resources.material('plant','mango','wood');seed(city,b,good,4,{sourceId:22});
 b.incoming.madeira=3;assert.deepEqual(city.economy.recipeInputs(b),{madeira:3});b.incoming.madeira=0;seed(city,b,'madeira',3);assert.deepEqual(city.economy.recipeInputs(b),{madeira:3});
 const exact=city.resources.material('plant','willow','wood'),formula={[exact]:2,vidro:1};assert.deepEqual(city.resources.industryInputs(b,formula),formula);assert.equal(b.inventory[exact],0);
 assert.deepEqual(city.resources.industryInputs(b,{resina:4}),{resina:4},'ordinary tree sap cannot substitute for latex');
});

test('save during raw-material freight preserves the selected input, escrow and ancestry through production',()=>{
 const city=fixture(),supplier=ensureBusiness(city,'forestry',{worker:false}),buyer=ensureBusiness(city,'charcoal',{worker:false}),worker=employ(city,buyer),good=city.resources.material('plant','mango','wood'),lot=seed(city,supplier,good,4,{sourceId:'standing-source:44'});
 supplier.resourceOutputs={[good]:1};assert.deepEqual(city.economy.recipeInputs(buyer),{[good]:3});city.economy.updateDemand(true);
 const order=city.extraction.orders.find(row=>row.buildingId===buyer.id&&row.good===good);assert(order);city.minute=Math.ceil(city.minute/10)*10;city.extraction.minute();
 const shipment=city.logistics.shipments.find(row=>row.buyer.id===buyer.id&&row.good===good);assert(shipment);assert.equal(buyer.inventory[good],0);const money=totalMoney(city);
 const restored=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;restored.world=city.world;bindCityState(restored);
 const destination=restored.building(buyer.id),restoredWorker=restored.society.citizen(worker.id),load=restored.logistics.shipments.find(row=>row.id===shipment.id);
 assert.deepEqual(restored.economy.recipeInputs(destination),{[good]:3});assert.deepEqual(load.resourceLots[good],[{lotId:lot.id,quantity:shipment.quantity}]);finishShipment(restored,load);produce(restored,destination,restoredWorker,'carvao',4);
 assert.deepEqual(restored.resources.lots[destination.resourceLots.carvao[0].lotId].parents,[{lotId:lot.id,quantity:3}]);assert.equal(restored.resources.lots[lot.id].sourceId,'standing-source:44');assert.equal(totalMoney(restored),money);assertBalanced(restored,[good,'madeira','carvao']);
});

test('accelerated production notices an identified input arriving during a generic shortage wait',()=>{
 const city=fixture(),b=ensureBusiness(city,'weaving',{worker:false}),c=employ(city,b),good=city.resources.material('animal','ovelha','wool');city.fastForward2=true;
 city.performTask(c);assert.equal(b.productionLabor||0,0);
 seed(city,b,good,4,{sourceId:'sheep:delivered'});putAtWorkCell(city,c,b);city.minute++;
 city.performTask(c);assert((b.productionLabor||0)>0,'delivered wool invalidates the previous input shortage immediately');assertBalanced(city,[good,'tecido']);
});

test('imported identified timber supplies an ordinary sawmill without a local extraction workplace',()=>{
 const city=fixture(),merchant=ensureBusiness(city,'import_exporter',{worker:false}),buyer=ensureBusiness(city,'sawmill',{worker:false}),worker=employ(city,buyer),good=city.resources.material('plant','mango','wood'),lot=seed(city,merchant,good,4,{sourceId:'imported-tree:44'}),money=totalMoney(city);
 assert(!city.economy.businesses.some(b=>b.type==='forestry'));city.economy.updateDemand(true);city.minute=Math.ceil(city.minute/10)*10;city.extraction.minute();
 const shipment=city.logistics.shipments.find(row=>row.buyer.id===buyer.id&&row.good===good);assert(shipment,'identified stocks owned by merchants remain purchasable');assert.equal(shipment.seller.id,merchant.id);assert.equal(merchant.resourceOutputs?.[good],undefined,'merchant remains a merchant');
 finishShipment(city,shipment);produce(city,buyer,worker,'tabuas',5);assert.deepEqual(city.resources.lots[buyer.resourceLots.tabuas[0].lotId].parents,[{lotId:lot.id,quantity:3}]);assert(!city.economy.businesses.some(b=>b.type==='forestry'));assert.equal(totalMoney(city),money);assertBalanced(city,[good,'tabuas','madeira']);
});

test('world demand follows the selected biological input without also ordering generic timber',()=>{
 const city=fixture(),buyer=ensureBusiness(city,'sawmill',{worker:false}),good=city.resources.material('plant','mango','wood');seed(city,buyer,good,4,{sourceId:44});city.economy.updateDemand(true);
 const wanted=WorldNetCoordinator.prototype.computeDemand.call({ownCity:city}).filter(row=>row.destinationBuildingId===buyer.id);
 assert.deepEqual(wanted.map(row=>[row.good,row.quantity]),[[good,14]]);assert.deepEqual(city.economy.recipeInputs(buyer),{[good]:3});
});

test('production resource reservations are idempotent and shrink when independent freight supplies the input',()=>{
 const city=fixture(),merchant=ensureBusiness(city,'import_exporter',{worker:false}),buyer=ensureBusiness(city,'sawmill',{worker:false}),good=city.resources.material('plant','mango','wood');seed(city,merchant,good,18,{sourceId:77});const money=totalMoney(city);
 city.economy.requestProductionResources(buyer);const order=city.extraction.orders.find(row=>row.buildingId===buyer.id&&row.good===good);assert(order);assert.equal(order.quantity,18);
 city.economy.requestProductionResources(buyer);assert.equal(city.extraction.orders.filter(row=>row.buildingId===buyer.id&&row.good===good).length,1);assert.equal(order.quantity,18);
 const first=city.economy.transferGoods(merchant,buyer,good,12,city.economy.goods[good].price);assert(first);city.economy.requestProductionResources(buyer);assert.equal(order.quantity,6,'independent inbound shipment replaces the harvest reservation');finishShipment(city,first);city.economy.requestProductionResources(buyer);assert.equal(order.quantity,6);
 const rest=city.economy.transferGoods(merchant,buyer,good,6,city.economy.goods[good].price);assert(rest);city.economy.requestProductionResources(buyer);assert.equal(order.status,'cancelled');finishShipment(city,rest);city.economy.requestProductionResources(buyer);assert.equal(city.extraction.orders.filter(row=>row.buildingId===buyer.id&&row.good===good&&!['completed','cancelled'].includes(row.status)).length,0);
 city.resources.consume(buyer,good,3);city.economy.requestProductionResources(buyer);const replacement=city.extraction.orders.find(row=>row.buildingId===buyer.id&&row.good===good&&!['completed','cancelled'].includes(row.status));assert(replacement);assert.notEqual(replacement.id,order.id);assert.equal(replacement.quantity,3);assert.equal(totalMoney(city),money);assertBalanced(city,[good]);
});
