import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {advertisingPamphletDemand,advertisingBannerDemand,advertisingPaintDemand} from '../js/city_advertising.js';
import {INDUSTRIES} from '../js/city_industries.js';

function demandFixture(count=1){
  const companies=Array.from({length:count},(_,id)=>({id,accountId:`building:${id}`,ownerId:id+100,active:true,entity:{destroyed:false}}));
  return {economy:{businesses:companies,goods:{panfletos:{price:700}}},accounts:new Map(companies.map(company=>[company.accountId,{balance:100000}])),
    currency:{price:n=>n},politics:{policy:{minimumWage:5}},gigs:{jobs:[]},justice:{art:[]}};
}

test('pending paper orders count their reserved sheets once per advertiser',()=>{
  const city=demandFixture();
  city.gigs.jobs.push({status:'open',advertisement:{companyId:0},artworkMaterial:{good:'panfletos',quantity:5}});
  assert.equal(advertisingPamphletDemand(city),5,'the pending advertiser must not also add a new automatic sheet');
  city.gigs.jobs[0].status='working';assert.equal(advertisingPamphletDemand(city),5);
  city.gigs.jobs[0].artworkId=7;assert.equal(advertisingPamphletDemand(city),0,'an installed sheet must not remain a material reservation');
  city.gigs.jobs[0].status='completed';assert.equal(advertisingPamphletDemand(city),4,'a completed order releases its pending reservation');
});

test('each eligible company requests four printed sheets before a supplier exists',()=>{
  const city=demandFixture(3);assert.equal(advertisingPamphletDemand(city),12);
  assert(city.economy.businesses.every(company=>!company.inventory),'demand does not create ready stock');
  assert(advertisingBannerDemand(city)>0);
  assert.equal(advertisingPaintDemand(city),3);
});

test('commercial paper demand excludes bankrupt, municipal and saturated advertisers',()=>{
  const city=demandFixture(4),companies=city.economy.businesses;
  city.accounts.get(companies[0].accountId).balance=0;
  companies[1].municipal=true;
  city.justice.art=Array.from({length:12},()=>({companyId:2,commercial:true,entity:{destroyed:false}}));
  assert.equal(advertisingPamphletDemand(city),4);
  companies[3].entity.destroyed=true;assert.equal(advertisingPamphletDemand(city),0);
  city.justice.art[0].entity.destroyed=true;assert.equal(advertisingPamphletDemand(city),1,'removed advertisements release the company quota');
});

test('installed and pending advertisements bound commercial paper demand to the global capacity',()=>{
  const city=demandFixture(80);
  assert.equal(advertisingPamphletDemand(city),192);
  city.justice.art=Array.from({length:190},()=>({companyId:1000,commercial:true,entity:{destroyed:false}}));
  city.gigs.jobs=[{status:'open',advertisement:{companyId:0},artworkMaterial:{good:'faixas',quantity:1}}];
  assert.equal(advertisingPamphletDemand(city),1,'a pending cloth banner occupies capacity without requesting paper');
  city.gigs.jobs[0].artworkMaterial.good='panfletos';assert.equal(advertisingPamphletDemand(city),2);
  city.gigs.jobs=Array.from({length:220},(_,companyId)=>({status:'open',advertisement:{companyId},artworkMaterial:{good:'panfletos',quantity:1}}));
  assert.equal(advertisingPamphletDemand(city),192,'existing reservations cannot expand the stock target without bound');
});

test('a funded private advertiser creates publication demand before pamphlet suppliers exist',()=>{
  const city=setup({starter:true,funded:true}),company=city.buildings.find(b=>b.type==='builder'),owner=city.citizens.find(c=>c.fixtureInvestor);
  company.ownerId=owner.id;
  city.economy.updateDemand(true);
  const baseline=city.economy.demands.find(d=>d.type==='publisher').required,money=totalMoney(city);
  company.municipal=false;
  const target=advertisingPamphletDemand(city);
  assert(target>0,'a solvent advertiser must request paper before a supplier has stock');
  assert.equal(city.gigs.artworkSupplier('banner','panfletos'),null);
  assert.equal(city.politics.campaigns.getMaterials().demand('panfletos'),0);
  city.economy.updateDemand(true);
  assert.equal(city.economy.demands.find(d=>d.type==='publisher').required,baseline+target);
  assert(city.economy.productionPlan.some(row=>row.type==='paper_mill'),'publication demand must reach the upstream paper chain');
  assert.equal(totalMoney(city),money);
  assert(city.buildings.every(b=>b.inventory.panfletos===0));
  assert.equal(city.justice.art.length,0);
});

test('publishers replenish commercial flyers beyond the two-sheet minimum using real paper',()=>{
  const city=setup(),publisher=ensureBusiness(city,'publisher'),worker=city.society.citizen(publisher.workers[0]);
  for(const company of city.economy.businesses.filter(b=>!b.municipal&&b.ownerId!=null)){
    if(company.balance<100000)assert(city.transfer('treasury',company.accountId,100000-company.balance,'Fixture advertising capital'));
  }
  assert(advertisingPamphletDemand(city)>2);
  assert.equal(city.politics.campaigns.getMaterials().demand('panfletos'),0);
  Object.assign(publisher.inventory,{panfletos:2,livros:2,papel:0});publisher.productionLabor=100;
  const money=totalMoney(city),consumed=city.economy.consumed.papel,produced=city.economy.produced.panfletos;
  assert.equal(city.economy.industrialWork(publisher,worker,INDUSTRIES.publisher),false);
  assert.equal(publisher.inventory.panfletos,2,'demand cannot create a sheet without physical paper');
  publisher.inventory.papel=1;
  assert(city.economy.industrialWork(publisher,worker,INDUSTRIES.publisher));
  assert.equal(publisher.inventory.papel,0);
  assert.equal(publisher.inventory.panfletos,3);
  assert.equal(publisher.inventory.livros,2);
  assert.equal(city.economy.consumed.papel,consumed+1);
  assert.equal(city.economy.produced.panfletos,produced+1);
  assert.equal(city.publications.owned(publisher.accountId).filter(d=>d.good==='panfletos').length,1);
  assert.equal(totalMoney(city),money);
});

test('a publisher at the pamphlet stock ceiling still prints books when commercial demand exceeds that ceiling',()=>{
  const city=setup(),publisher=ensureBusiness(city,'publisher'),worker=city.society.citizen(publisher.workers[0]);
  const advertisers=Array.from({length:32},(_,id)=>({id:`advertiser:${id}`,accountId:`advertiser:${id}`,ownerId:worker.id,active:true,entity:{destroyed:false}}));
  for(const company of advertisers){
    city.accounts.set(company.accountId,{balance:0});
    assert(city.transfer('treasury',company.accountId,10000,'Fixture advertising capital'));
  }
  Object.defineProperty(city.economy,'businesses',{value:advertisers});
  assert.equal(advertisingPamphletDemand(city),128);
  assert.equal(city.politics.campaigns.getMaterials().demand('panfletos'),0);
  Object.assign(publisher.inventory,{panfletos:96,livros:0,papel:5});publisher.productionLabor=100;publisher.bookPages=5;
  const money=totalMoney(city),consumed=city.economy.consumed.papel,produced=city.economy.produced.livros;
  assert(city.economy.industrialWork(publisher,worker,INDUSTRIES.publisher));
  assert.equal(publisher.inventory.panfletos,96);
  assert.equal(publisher.inventory.papel,0);assert.equal(publisher.inventory.livros,1);
  assert.equal(city.economy.consumed.papel,consumed+5);assert.equal(city.economy.produced.livros,produced+1);
  assert.equal(city.publications.owned(publisher.accountId).filter(doc=>doc.good==='livros').length,1);
  assert.equal(totalMoney(city),money);

  const flagmaker=ensureBusiness(city,'flagmaker'),flagWorker=city.society.citizen(flagmaker.workers[0]);
  Object.assign(flagmaker.inventory,{faixas:0,bandeiras:0,tecido:2,madeira:1});flagmaker.productionLabor=100;
  assert(city.economy.industrialWork(flagmaker,flagWorker,INDUSTRIES.flagmaker));
  assert.equal(flagmaker.inventory.faixas,2,'commercial banner demand accelerates faixas output');
});
