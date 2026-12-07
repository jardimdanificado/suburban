import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {productionPlan,investProductionPlan} from '../js/city_production_planner.js';
import {officeFloors,collectOfficeRents} from '../js/city_offices.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';

function fixture(population=24){
 const city=setup({starter:true,population,privateBanks:false});
 city.substances.setLaw('canhamo','prohibited',null);
 city.economy.demands=[];
 return city;
}
function blockPrivateCapital(city){for(const person of city.citizens)person.creditAllowed=false;}
function fullQueue(city){
 for(let i=0;i<3;i++)city.development.projects.push({id:`housing:${i}`,type:'popular_housing',service:'building',kind:'building',status:'materials',accountId:'treasury',materialAccountId:`funded:housing:${i}`,stone:20,inventory:{pedra:0},incoming:{}});
}

test('small cities guarantee essential endpoints and lawful suppliers without prior market demand',()=>{
 const city=fixture(),plan=productionPlan(city.economy);
 for(const type of ['forestry','paper_mill','newsroom','publisher','fiber_farm','weaving','tailor','clothing_store','research_institute','herb_farm','pharmacy','soapworks','glassworks','office_tower']){
  const row=plan.find(r=>r.type===type);assert(row,type);assert.equal(row.essentialChain,true,type);
 }
 assert(plan.find(r=>r.type==='office_tower').missing);
 assert(plan.some(r=>r.type==='farm'&&r.crop==='girassol'));
 assert(!plan.some(r=>['casino','winery','shipyard','hemp_weaver'].includes(r.type)));
 assert.equal(new Set(plan.map(r=>`${r.type}:${r.crop||''}`)).size,plan.length);
});

test('the guaranteed baseline reuses installed stages and replaces inactive suppliers without forcing expansion',()=>{
 const city=fixture();productionPlan(city.economy);
 const supplier=ensureBusiness(city,'fiber_farm',{worker:false});city.minute++;
 let row=productionPlan(city.economy).find(r=>r.type==='fiber_farm');
 assert.equal(row.current,1);assert.equal(row.missing,false);assert.equal(supplier.essentialChain,true);
 city.minute++;assert.equal(productionPlan(city.economy).find(r=>r.type==='fiber_farm').missing,false);
 assert.equal(city.economy.demands.find(r=>r.type==='fiber_farm').score,0);
 supplier.active=false;city.minute++;
 row=productionPlan(city.economy).find(r=>r.type==='fiber_farm');assert.equal(row.current,0);assert.equal(row.missing,true);
});

for(const [type,supplierType,good]of [['paper_mill','forestry','madeira'],['weaving','fiber_farm','fibras']])test(`municipality funds ${type} with real capital when residents cannot invest`,()=>{
 const city=fixture(),supplier=ensureBusiness(city,supplierType,{worker:false});
 supplier.inventory[good]=30;city.economy.initialStock[good]+=30;
 ensureBusiness(city,'industrial_tower',{budget:0,worker:false,buildingOptions:{width:4,depth:4,floors:3}});
 blockPrivateCapital(city);city.minute=22*1440;
 city.fiscal.days.push({day:city.day,income:0,expenses:100000000,receipts:{},payments:{investment:100000000}});
 assert.equal(city.fiscal.allows(60000,'Capital de empresa municipal'),false);
 city.economy.demands=[{type,score:260,reason:'Cadeia básica sem investidor'}];
 const money=totalMoney(city);assert(investProductionPlan(city.economy));
 const firm=city.economy.businesses.find(b=>b.type===type);assert(firm);
 assert.equal(firm.municipal,true);assert.equal(firm.essentialChain,true);
 assert(firm.balance>=city.currency.price(60000));assert(city.treasury>=city.fiscal.reserve());
 assert.equal(totalMoney(city),money);
 city.minute++;investProductionPlan(city.economy);
 assert.equal(city.economy.businesses.filter(b=>b.type===type).length,1);
 const mirror=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(mirror);
 assert.equal(mirror.building(firm.id).essentialChain,true);
});

test('essential research can use the last public floor while masonry and party reservations are full',()=>{
 const city=fixture(),tower=city.economy.businesses.find(b=>b.type==='office_tower');
 const floors=officeFloors(city,tower),available=floors.find(f=>!f.tenantId&&f.units.every(u=>u.forRent));assert(available);
 for(const floor of floors.filter(f=>f!==available))for(const unit of floor.units)unit.occupantId='reserved:fixture';
 fullQueue(city);blockPrivateCapital(city);
 city.economy.demands=[{type:'research_institute',score:260,reason:'Institutos essenciais'}];
 const money=totalMoney(city);
 assert(investProductionPlan(city.economy));
 const institute=city.economy.businesses.find(b=>b.type==='research_institute');assert(institute);
 assert.equal(institute.officeTenantOf,tower.id);assert.equal(institute.essentialChain,true);
 assert(institute.balance>=city.currency.price(100000));
 assert.equal(totalMoney(city),money);
});

test('municipality leases private office vacancy for essential research and pays the landlord',()=>{
 const city=fixture(),tower=city.economy.businesses.find(b=>b.type==='office_tower');
 const landlord=city.citizens.find(c=>city.politics.canOwnBusiness(c));
 tower.municipal=false;city.economy.activateBusiness(tower,landlord,null,false);blockPrivateCapital(city);fullQueue(city);
 city.economy.demands=[{type:'research_institute',score:260,reason:'Pesquisa sem capital privado'}];
 const money=totalMoney(city),before=tower.balance;
 assert(investProductionPlan(city.economy));
 const institute=city.economy.businesses.find(b=>b.type==='research_institute');assert(institute);
 assert.equal(institute.municipal,true);assert.equal(institute.officeTenantOf,tower.id);
 assert.equal(institute.officeLease.ownerOccupied,false);assert(institute.officeLease.rent>0);
 assert(tower.balance>before);
 const balance=tower.balance;city.minute+=1440;collectOfficeRents(city);
 assert.equal(tower.balance,balance+institute.officeLease.rent);
 assert.equal(totalMoney(city),money);
});

test('essential budgets bypass discretionary investment caps but preserve the municipal reserve',()=>{
 const city=fixture(),paper=ensureBusiness(city,'paper_mill',{budget:0,worker:false});
 productionPlan(city.economy);city.minute=22*1440;
 city.fiscal.days.push({day:city.day,income:0,expenses:100000000,receipts:{},payments:{investment:100000000}});
 const money=totalMoney(city),reserve=city.fiscal.reserve();
 assert.equal(city.fiscal.allows(60000,'Capital de empresa municipal'),false);
 assert.equal(city.fiscal.allows(60000,'Capital de empresa municipal',{buildingId:paper.id}),true);
 assert.equal(city.fiscal.allows(city.treasury-reserve+1,'Capital de empresa municipal',{buildingId:paper.id}),false);
 city.fiscal.fundServices();assert(paper.balance>=city.currency.price(20000));
 assert(city.treasury>=reserve);assert.equal(totalMoney(city),money);
});

test('essential firms receive scarce working capital before ordinary municipal activities',()=>{
 const city=fixture(),ordinary=ensureBusiness(city,'gym',{budget:0}),paper=ensureBusiness(city,'paper_mill',{budget:0,worker:false});
 paper.essentialChain=true;delete ordinary.essentialChain;
 city.fiscal.municipal=b=>b===ordinary||b===paper;
 city.buildings=city.buildings.filter(b=>b!==ordinary&&b!==paper).concat(ordinary,paper);
 for(const firm of [ordinary,paper])if(firm.balance)city.transfer(firm.accountId,'treasury',firm.balance,'Fixture operating balance');
 const reserve=city.fiscal.reserve(),holder=city.citizens.find(c=>!city.politics.officeHolder(c));
 assert(city.transfer('treasury',holder.accountId,city.treasury-reserve-20000,'Fixture liquidity'));
 city.fiscal.fundServices();
 assert.equal(paper.balance,20000);assert.equal(ordinary.balance,0);assert.equal(city.treasury,reserve);
});

test('a delayed essential supplier gets one extra non-agricultural slot beside unrelated construction',()=>{
 const city=fixture(64);blockPrivateCapital(city);fullQueue(city);
 city.economy.demands=[{type:'forestry',score:260,reason:'Madeira para papel'}];
 productionPlan(city.economy);city.economy.productionWaitSince['forestry:']=city.minute-1441;city.minute++;
 const before=city.development.projects.length;
 assert(investProductionPlan(city.economy));
 const projects=city.development.projects.slice(before).filter(p=>p.essentialChain&&p.kind!=='open-air'&&p.type!=='farm_tower');
 assert.equal(projects.length,1);assert.equal(projects[0].type,'forestry');assert(projects[0].materialAccountId);
 const count=city.development.projects.filter(p=>p.type==='forestry').length;
 city.minute++;investProductionPlan(city.economy);
 assert.equal(city.development.projects.filter(p=>p.type==='forestry').length,count);
});

test('essential construction preserves its guarantee through funding and completion',()=>{
 const city=fixture();blockPrivateCapital(city);
 city.economy.demands=[{type:'forestry',score:260,reason:'Madeira para papel'}];
 city.minute=22*1440;const money=totalMoney(city),seeds=city.economy.initialStock.sementes;
 assert(investProductionPlan(city.economy));
 const project=city.development.projects.find(p=>p.type==='forestry');assert(project);
 assert.equal(project.accountId,'treasury');assert.equal(project.essentialChain,true);assert(project.materialAccountId);
 // Supply already-accounted construction material and finish the real project lifecycle.
 project.inventory.pedra=project.stone;city.economy.initialStock.pedra+=project.stone;project.labor=project.requiredLabor;
 const building=city.development.complete(project);assert(building);
 assert.equal(building.essentialChain,true);assert.equal(building.municipal,true);
 assert(building.balance>=city.currency.price(60000));
 assert.equal(totalMoney(city)+(city.economy.initialStock.sementes-seeds)*city.economy.goods.sementes.price,money);
});
