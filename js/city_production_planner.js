import {rentAvailableFarmFloor,farmStartupCost,createPublicFarmFloor,investFarmTowerUpgrade,investFarmTowerExpansion,farmTowerCanExpand} from './city_farm_towers.js';
import {investFarmConsolidation} from './city_farm_consolidation.js';
import {automaticBuildingSize} from './city_building_geometry.js';
import {businessStartupCapital} from './city_business_startup.js';
import {canFarmVertically} from './city_farm_layout.js';
import {fishSupplyInputs} from './city_fishing.js';
import {businessFloors} from './city_business_heights.js';
import {preferVerticalFarm,urbanBusinessFloors} from './city_urbanism.js';
import {INDUSTRIES} from './city_industries.js';
import {resourceProvider} from './city_resource_extraction.js';
import {developmentIncentive} from './city_development_incentives.js';
import {DEVELOPMENT_RULES} from './city_development.js?v=road-network-cache-1';
import {chooseBuildingSite} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {OFFICE_ONLY_TYPES,officeSpaceDemand,officeFloors,createMunicipalOffice,INDUSTRIAL_BUSINESSES,industrialSpaceDemand,industrialStartupCost,rentAvailableIndustry,AGRICULTURAL_BUSINESSES} from './city_offices.js?v=office-demand-rollout-1';
const key=(type,crop)=>`${type}:${crop||''}`;
const pending=p=>!p.cancelled&&p.status!=='completed';
// Guarantee a small civic baseline; recipes discover only its required suppliers.
const essentialEndpoints=['bakery','market','greengrocer','clothing_store','newsroom','publisher','research_institute','soapworks','pharmacy'];
const inputs=(type,economy)=>{
  if(type==='botanical_processor'){const order=economy.city.extraction?.orders.find(o=>!['completed','cancelled'].includes(o.status)&&economy.city.resources?.definitions[o.good]?.processed),material=economy.city.resources?.definitions[order?.good];return material?{[material.inputGood]:1}:{};}
  if(type==='fishmonger')return fishSupplyInputs(economy);
  if(type==='fishery')return {};
  if(type==='shipyard'){
    const firm=economy.businesses.find(b=>b.type==='shipyard'&&b.active&&!b.entity.destroyed);
    return (firm&&economy.city.vehicles?.recipeFor(firm)?.inputs)||INDUSTRIES.shipyard.inputs;
  }
  if(type==='tobacco_workshop'){
    const cannabisAllowed=economy.city.substances?.law('cannabis')?.regime!=='prohibited',tobaccoAllowed=economy.city.substances?.law('tabaco')?.regime!=='prohibited';
    const flowerReady=economy.businesses.some(b=>(b.inventory.flor_cannabis||0)>=2),tobaccoReady=economy.businesses.some(b=>(b.inventory.folha_tabaco||0)>=6);
    return cannabisAllowed&&(!tobaccoAllowed||flowerReady&&!tobaccoReady)?{flor_cannabis:2,papel:1}:{folha_tabaco:6,papel:1};
  }
  return type==='bakery'?{trigo:2}:type==='mill'?{girassol:1}:INDUSTRIES[type]?.inputs||{};
};
const vehicleFactories=new Set(['bearing_factory','frame_factory','deck_factory','tire_factory','chain_factory','safety_equipment','saddle_factory','cycle_assembler','ropeworks','sailmaker','marine_fittings','marine_lumberyard','mast_factory','shipyard']);
function saleableSupply(economy){
  const stock=new Map();
  for(const b of economy.businesses){
    const outputs=b.type==='import_exporter'?Object.keys(b.inventory||{}):b.type==='farm'?[b.crop,...(b.crop==='flor_cannabis'?['canhamo']:[])]:b.type==='bakery'?['pao']:b.type==='mill'?['oleo']:Object.keys({...INDUSTRIES[b.type]?.outputs,...b.resourceOutputs});
    for(const good of outputs)stock.set(good,(stock.get(good)||0)+(b.inventory[good]||0));
  }
  return stock;
}
const processor=type=>Object.keys(INDUSTRIES[type]?.inputs||{}).length>0&&Object.keys(INDUSTRIES[type]?.outputs||{}).length>0;
const productionPlanCache=new WeakMap();
const startupCapital=(city,economy,type)=>['cycle_shop','boat_shop','bicycle_rental'].includes(type)
  ? businessStartupCapital(city,type)
  : city.currency.price(type==='bank'?2000000:type==='research_institute'?100000:['cycle_assembler','shipyard'].includes(type)?600000:vehicleFactories.has(type)?180000:({market:200000,greengrocer:75000,bakery:60000,restaurant:75000}[type]||60000));
/** Demand follows recipes before factories exist, preventing empty chains from remaining invisible. */
export function productionPlan(economy){
  const city=economy.city,firms=economy.businesses,projects=city.development.projects.filter(pending),rows=new Map(),since=economy.productionWaitSince??={},responses=economy.productionResponses??={};
  const resourceInputs=firms.map(b=>`${b.id}:${JSON.stringify(economy.recipeInputs(b))}`).join('|'),resourceRevision=city.resources?.revision||0;
  const firmSignature=firms.map(b=>`${b.id}:${b.type}:${b.crop||''}`).join('|'),projectSignature=projects.map(p=>`${p.id}:${p.type}:${p.crop||''}:${p.status}:${p.cancelled?1:0}:${p.productionChain?1:0}:${p.materialAccountId||''}:${p.inventory?.pedra||0}:${p.incoming?.pedra||0}`).join('|'),demandSignature=economy.demands.map(d=>`${d.type}:${d.crop||''}:${d.score}:${d.required||0}:${d.supply||0}:${d.reason||''}`).join('|'),cached=productionPlanCache.get(economy);
  if(cached&&cached.demands===economy.demands&&cached.minute===city.minute&&cached.structureRevision===city.structureRevision&&cached.firmSignature===firmSignature&&cached.projectSignature===projectSignature&&cached.demandSignature===demandSignature&&cached.resourceInputs===resourceInputs&&cached.resourceRevision===resourceRevision){if(city.profileDiagnostics&&economy.lastInvestmentSearchProfile)economy.lastInvestmentSearchProfile.productionPlanCacheHits=(economy.lastInvestmentSearchProfile.productionPlanCacheHits||0)+1;return cached.plan;}
  const producers=new Map();
  const hempAllowed=city.substances?.law('canhamo')?.regime!=='prohibited';
  for(const [type,spec]of Object.entries(INDUSTRIES))if(type!=='hemp_weaver'||hempAllowed)for(const good of Object.keys(spec.outputs))if(!producers.has(good))producers.set(good,{type,crop:null});
  for(const material of city.resources?.materials||[])producers.set(material.id,{type:resourceProvider(material),crop:null});
  for(const good of Object.keys(economy.crops))producers.set(good,{type:'farm',crop:good});
  producers.set('canhamo',{type:'farm',crop:'flor_cannabis'});
  // Prefer an installed supplier over the first recipe listed in the catalog.
  for(const b of firms)if(b.type!=='hemp_weaver'||hempAllowed)for(const good of Object.keys(INDUSTRIES[b.type]?.outputs||{}))producers.set(good,{type:b.type,crop:null});
  producers.set('pao',{type:'bakery',crop:null});producers.set('oleo',{type:'mill',crop:null});producers.set('pedra',{type:'quarry',crop:null});
  const existingByType=new Map(),plannedByType=new Map();
  for(const b of firms){const id=key(b.type,b.type==='farm'?b.crop:null);let sites=existingByType.get(id);if(!sites)existingByType.set(id,sites=[]);sites.push(b);}
  for(const p of projects){const id=key(p.type,p.type==='farm'?p.crop:null);let sites=plannedByType.get(id);if(!sites)plannedByType.set(id,sites=[]);sites.push(p);}
  const exists=(type,crop)=>existingByType.get(key(type,type==='farm'?crop:null))?.length||0;
  const planned=(type,crop)=>plannedByType.get(key(type,type==='farm'?crop:null))||[];
  // The recipe graph is normally acyclic. Keep the original trail-sensitive
  // traversal for cyclic recipes; score dominance is safe only in a DAG.
  const states=new Map();let acyclic=true;
  function inspect(type){if(states.get(type)===1){acyclic=false;return;}if(states.get(type)===2)return;states.set(type,1);for(const good of Object.keys(inputs(type,economy))){const provider=producers.get(good);if(provider)inspect(provider.type);}states.set(type,2);}
  for(const type of [...Object.keys(INDUSTRIES),'bakery','mill'])inspect(type);
  const expandedScores=new Map(),expandedEssentials=new Set();let officeMissing,industrialMissing;
  function visit(type,crop,score,origin,trail=new Set(),essentialChain=false){
    if(type==='coca_laboratory'&&city.substances?.law('coca')?.regime==='prohibited'||type==='hemp_weaver'&&city.substances?.law('canhamo')?.regime==='prohibited')return;
    const substance=type==='farm'?economy.crops[crop]?.substance:['distillery','brewery','winery','tequila_distillery'].includes(type)?'alcool':type==='coffee_roaster'?'cafe':null;if(substance&&city.substances?.law(substance)?.regime==='prohibited'&&!(crop==='flor_cannabis'&&city.substances?.law('canhamo')?.regime!=='prohibited'))return;
    const id=key(type,crop);if(!acyclic&&trail.has(id))return;
    const current=exists(type,crop),building=planned(type,crop),demandRow=economy.demands?.find(d=>key(d.type,d.type==='farm'?d.crop:null)===id);
    const scaleTarget=demandRow&&!demandRow.baselineOnly&&demandRow.score>=70&&current<3&&(demandRow.required||0)>(demandRow.supply||0)+(demandRow.stock||0)?current+1:1;
    const target=type==='research_institute'?city.politics.getResearch().demand().required:scaleTarget;
    const absent=type==='office_tower'?(officeMissing??=officeSpaceDemand(city).missing>0):type==='industrial_tower'?(industrialMissing??=industrialSpaceDemand(city).missing>0):current+building.length<target;
    const row=rows.get(id)||{type,crop,origins:[],missing:absent,current,planned:building.length,projectId:building[0]?.id,score:0};
    row.essentialChain ||= essentialChain;
    if(!row.origins.includes(origin))row.origins.push(origin);row.score=Math.max(row.score,score);rows.set(id,row);
    if(acyclic&&(expandedScores.get(id)??-Infinity)>=score&&(!essentialChain||expandedEssentials.has(id)))return;
    expandedScores.set(id,score);
    if(essentialChain)expandedEssentials.add(id);
    const path=acyclic?trail:new Set(trail);if(!acyclic)path.add(id);
    // Both established and planned consumers create demand for the earlier stages.
    for(const good of Object.keys(inputs(type,economy))){const provider=producers.get(good);if(provider)visit(provider.type,provider.crop,score+12,`${city.buildingTypes[type]?.label||type} precisa de ${economy.goods[good]?.label||good}`,path,essentialChain);}
  }
  // Retail food distribution is a production-chain endpoint even though it
  // does not have an INDUSTRIES recipe. Keep its demand visible to the same
  // investment queue so food shops can be financed before optional industry.
  for(const d of economy.demands)if((d.score>=30||d.type==='tobacco_workshop'&&d.score>0&&city.substances?.law('cannabis')?.regime!=='prohibited')&&(INDUSTRIES[d.type]||['bakery','mill','market','greengrocer','restaurant'].includes(d.type)||d.type==='farm'))visit(d.type,d.crop,d.type==='farm'&&d.crop==='trigo'?240:Math.min(190,Math.max(d.score,d.type==='tobacco_workshop'?30:0)),d.reason);
  // Seed production only where the measured demand above needs another firm.
  // Opening every industry and crop at once created unsupported companies,
  // stranded inventory, and a construction queue sized for a much larger city.
  // The municipal guarantee adds only the essential endpoints and their inputs.
  if(city.citizens.length)for(const type of essentialEndpoints)visit(type,null,100,'Garantia municipal da cadeia essencial.',new Set(),true);
  // Saved cities may already have every crop in a separate field. Their lack
  // of new crop demand must not prevent the first shared agricultural shell.
  if(!firms.some(b=>b.type==='farm_tower')&&firms.filter(b=>b.type==='farm'&&!b.officeTenantOf&&b.constructionKind==='open-air'&&canFarmVertically(b.crop)).length>1)visit('farm_tower',null,200,'Concentrar fazendas existentes em andares agrícolas.',new Set(),true);
  for(const order of city.extraction?.orders||[])if(!['completed','cancelled'].includes(order.status)){const material=city.resources?.definitions[order.good];if(material)visit(resourceProvider(material),null,175,`Matéria-prima: ${material.label}`,new Set(),true);}
  const essentialOffices=[...rows.values()].some(r=>r.essentialChain&&OFFICE_ONLY_TYPES.has(r.type)&&r.missing);
  if(city.citizens.length>=64||essentialOffices)visit('office_tower',null,Math.max(185,economy.demands.find(d=>d.type==='office_tower')?.score||0),'Andares para sedes partidárias e atividades que precisam de empresarial.',new Set(),essentialOffices);
  // Expand suppliers only when a live firm is actually short on an input.
  // Looking at every recipe entry also opened factories for stocked or idle
  // businesses, creating debt and inventory with no near-term use.
  for(const b of firms)for(const [good,amount] of Object.entries(b.inputDemand||{}))if(amount>0){const provider=producers.get(good);if(provider)visit(provider.type,provider.crop,150,`Abastecer ${city.buildingTypes[b.type]?.label||b.type}`);}
  // Shared-floor demand reads the same queue, including the guaranteed baseline.
  for(const row of rows.values())if(row.essentialChain){
    const demand=economy.demands.find(d=>key(d.type,d.crop)===key(row.type,row.crop));
    if(!demand)economy.demands.push({type:row.type,crop:row.crop,score:row.missing?row.score:0,required:1,supply:row.current+row.planned,stock:0,reason:row.origins.join(' · '),baselineOnly:true});
    else if(demand.baselineOnly){demand.score=row.missing?row.score:0;demand.supply=row.current+row.planned;}
    else if(row.missing)demand.score=Math.max(demand.score,row.score);
  }
  const industrial=industrialSpaceDemand(city),essentialIndustry=[...rows.values()].some(r=>r.essentialChain&&INDUSTRIAL_BUSINESSES.has(r.type)&&r.missing);
  if((city.citizens.length>=64||essentialIndustry)&&(industrial.missing>0||industrial.planned>0))visit('industrial_tower',null,Math.max(185,economy.demands.find(d=>d.type==='industrial_tower')?.score||0),'Andares industriais compartilhados para empresas produtivas com fornecedores disponíveis.',new Set(),essentialIndustry);
  const result=[];
  for(const [id,row]of rows){
    if(row.essentialChain){for(const b of existingByType.get(id)||[])b.essentialChain=true;for(const p of planned(row.type,row.crop))p.essentialChain=true;}
    if(row.missing){since[id]??=city.minute;row.waitMinutes=city.minute-since[id];row.priority=row.score+Math.min(180,row.waitMinutes/60*3);}
    else{delete since[id];row.waitMinutes=0;row.priority=0;}
    row.blockedInputs=Object.keys(inputs(row.type,economy)).filter(g=>{const p=producers.get(g);return p&&!exists(p.type,p.crop);});
    row.reason=row.origins.join(' · ');row.state=row.planned?'Materiais e construção em andamento':!row.missing?'Etapa já instalada':responses[id]?.state||'Aguardando investimento';
    if(row.planned){const project=projects.find(p=>p.id===row.projectId);row.response={state:responses[id]?.projectId===row.projectId?responses[id].state:row.state,projectId:row.projectId};if(project?.materialAccountId)row.response.state=project.inventory.pedra>=project.stone?'Materiais entregues; aguardando trabalho na obra.':'Materiais financiados; aguardando compra e transporte.';}
    else if(!row.missing){
      const sites=existingByType.get(key(row.type,row.type==='farm'?row.crop:null))||[];
      const hasCrew=sites.some(b=>b.workers.length||city.society.citizen(b.ownerId));
      const hasCapital=sites.some(b=>b.balance>=b.wage*60);
      const shortages=Object.keys(inputs(row.type,economy)).filter(g=>!sites.some(b=>(b.inventory[g]||0)>=(inputs(row.type,economy)[g]||1)));
      row.state=!hasCrew?'Etapa instalada; aguardando trabalhadores.':!hasCapital?'Etapa instalada; caixa insuficiente para salários e insumos.':shortages.length?`Etapa instalada; aguardando ${shortages.map(g=>economy.goods[g]?.label||g).join(', ')}.`:'Etapa instalada e com recursos para operar.';row.response={state:row.state};
    }else row.response=responses[id]||{state:row.state};result.push(row);
    const d=economy.demands.find(d=>key(d.type,d.crop)===id);
    if(d){d.chainReason=row.reason;d.response=row.response;if(row.missing){d.score=Math.max(d.score,Math.min(260,row.priority));d.reason=row.reason;}}
  }
  economy.productionPlan=result.sort((a,b)=>b.priority-a.priority||key(a.type,a.crop).localeCompare(key(b.type,b.crop)));
  economy.demands.sort((a,b)=>b.score-a.score);
  productionPlanCache.set(economy,{demands:economy.demands,minute:city.minute,structureRevision:city.structureRevision,resourceInputs,resourceRevision,firmSignature,projectSignature,demandSignature:resultDemandSignature(economy.demands),plan:economy.productionPlan});
  return economy.productionPlan;
}
function resultDemandSignature(demands){return demands.map(d=>`${d.type}:${d.crop||''}:${d.score}:${d.required||0}:${d.supply||0}:${d.reason||''}`).join('|');}
function recordResponse(economy,row,state,extra={}){economy.productionResponses[key(row.type,row.crop)]={state,minute:economy.city.minute,...extra};row.response=economy.productionResponses[key(row.type,row.crop)];row.state=state;}
function fundProject(economy,project,capital,freight){
  const city=economy.city,id=`startup:${project.id}`,amount=Math.max(0,project.stone-(project.inventory.pedra||0)-(project.incoming.pedra||0))*economy.goods.pedra.price+capital+freight;
  city.accounts.set(id,{name:`Materiais e operação: ${city.buildingTypes[project.type].label}`,balance:0});
  if(!city.transfer(project.accountId,id,amount,'Reserva da cadeia produtiva',{projectId:project.id,essentialChain:!!project.essentialChain})){city.accounts.delete(id);return false;}
  project.materialAccountId=id;project.startupCapital=capital;project.productionChain=true;return true;
}
export function investProductionPlan(economy){
  const city=economy.city,detail=city.profileDiagnostics?{}:null;let stage='productionPlan',stageAt=detail?performance.now():0;
  const markStage=name=>{if(!detail)return;const now=performance.now();detail[`${stage}Ms`]=now-stageAt;stage=name;stageAt=now;};
  if(detail&&economy.lastInvestmentSearchProfile)economy.lastInvestmentSearchProfile.productionDetail=detail;
  let consolidation=investFarmConsolidation(city,DEVELOPMENT_RULES);
  if(!consolidation&&economy.businesses.some(b=>b.type==='farm'&&!b.officeTenantOf&&!b.farmRelocationProjectId&&b.constructionKind==='open-air'&&canFarmVertically(b.crop)))consolidation=investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true});
  const plan=productionPlan(economy);markStage('needsAndProjects');
  const needs=city.welfare.conditions(),active=city.development.projects.filter(pending),productionProjects=active.filter(p=>(p.service==='building'&&p.kind!=='open-air')||p.farmTowerUpgrade);
  // Keep construction exposure proportional to the available workforce. A
  // six-project minimum let a 48-person town borrow and fund more new firms
  // than it could staff or supply at once.
  const builderStaff=city.economy.businesses.filter(b=>b.type==='builder').reduce((n,b)=>n+Math.max(1,b.workers.length),0);
  const pipelineLimit=Math.max(1,Math.min(city.day<=7?Math.max(4,Math.floor(builderStaff/6)):Math.max(6,Math.floor(builderStaff/5)),Math.max(2,Math.ceil(builderStaff/2))));
  city.bank.developmentBanks();
  const pipelineFull=productionProjects.length>=pipelineLimit;
  // Other planners can already exceed the ordinary queue cap. Reserve the
  // agricultural slot by its own occupancy, not the total number of works.
  const agriculturalSlotAvailable=!active.some(p=>p.type==='farm_tower'||p.farmTowerUpgrade||p.type==='farm'&&p.kind==='building');
  // Reserve one extra slot for the first shared office building when a backed-up
  // production queue would otherwise prevent the service from ever starting.
  const officeException=pipelineFull&&!active.some(p=>p.type==='office_tower')&&plan.some(r=>r.type==='office_tower'&&r.missing&&!r.planned&&r.waitMinutes>=720);
  const availableSupply=saleableSupply(economy),readyBatches=row=>{
    const recipe=Object.entries(inputs(row.type,economy));
    return processor(row.type)&&recipe.length?Math.min(...recipe.map(([good,quantity])=>(availableSupply.get(good)||0)/quantity)):0;
  };
  const availableWorkers=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)&&!c.custody&&!c.jobId&&!c.businessIds.length&&!city.politics.officeHolder(c)).length;
  // One shared industrial shell can replace several independent factories.
  // Do not let housing occupy its slot indefinitely, or finance a second shell
  // before the first one can provide its leased production floors.
  const industrialException=pipelineFull&&availableWorkers>=2&&industrialSpaceDemand(city).missing>=2&&!active.some(p=>p.type==='industrial_tower')&&plan.some(r=>r.type==='industrial_tower'&&r.missing&&!r.planned&&r.waitMinutes>=720);
  // Housing and civic works must not indefinitely prevent a demanded factory
  // from processing stock already waiting locally. Finance at most one such
  // first processor beyond the shared queue, with its ordinary full budget.
  const processingSlotAvailable=availableWorkers>=2&&!active.some(p=>p.productionChain&&processor(p.type));
  const processingException=pipelineFull&&processingSlotAvailable&&plan.some(r=>r.missing&&!r.planned&&!r.current&&r.waitMinutes>=720&&readyBatches(r)>=3);
  // One delayed essential stage may progress beside unrelated housing and works.
  const essentialException=pipelineFull&&availableWorkers>=2&&!active.some(p=>p.essentialChain&&!['farm_tower','office_tower'].includes(p.type)&&!p.farmTowerUpgrade)&&plan.some(r=>r.essentialChain&&!['farm_tower','office_tower'].includes(r.type)&&r.missing&&!r.planned&&r.waitMinutes>=1440);
  markStage('pendingProjects');
  // Existing unfunded sites must progress before commissioning replacement factories.
  for(const row of plan.filter(r=>r.planned)){
    const project=active.find(p=>p.id===row.projectId);if(!project||project.materialAccountId||!['building'].includes(project.service))continue;
    const capital=startupCapital(city,economy,project.type),freight=city.currency.price(24000),amount=Math.max(0,project.stone-(project.inventory.pedra||0)-(project.incoming.pedra||0))*economy.goods.pedra.price+capital+freight,payer=city.accounts.get(project.accountId),reserve=project.accountId==='treasury'?needs.reserve:city.currency.price(15000);
    if(!payer)continue;
    let loan=null;if(payer.balance<amount+reserve&&payer.entity?.properties.citizen&&payer.creditAllowed!==false)for(const bank of city.bank.available()){loan=city.bank.lendForBusiness(bank,payer,amount+reserve-payer.balance,{type:project.type,crop:project.crop,initialChain:true,projectId:project.id,score:Math.max(60,row.score),budget:amount+reserve});if(loan)break;}
    if(payer.balance>=amount+reserve&&fundProject(economy,project,capital,freight)){project.priority=Math.max(project.priority||0,110);if(loan){loan.projectId=project.id;project.loanId=loan.id;}recordResponse(economy,row,'Obra pendente recuperada: materiais e operação financiados.',{projectId:project.id});return true;}
    if(loan)city.bank.cancelBusinessLoan(loan);recordResponse(economy,row,'Obra pendente aguardando crédito ou capital para materiais.',{projectId:project.id});
  }


  markStage('chainPriority');
  const rows=plan.filter(r=>r.missing&&!r.planned&&r.type!=='quarry'&&(!officeException||r.essentialChain||r.type==='office_tower'||r.type==='industrial_tower'||r.type==='farm'||INDUSTRIAL_BUSINESSES.has(r.type)||processingException&&readyBatches(r)>=3));
  const missingUpstreamGoods=new Set();
  for(const candidate of plan)if(candidate.missing&&candidate.planned===0){if(candidate.type==='farm'){missingUpstreamGoods.add(candidate.crop);if(candidate.crop==='flor_cannabis')missingUpstreamGoods.add('canhamo');}else if(candidate.type==='bakery')missingUpstreamGoods.add('pao');else if(candidate.type==='mill')missingUpstreamGoods.add('oleo');else for(const good of Object.keys(INDUSTRIES[candidate.type]?.outputs||{}))missingUpstreamGoods.add(good);}
  // Finish chains with crops already harvested before opening unrelated
  // upstream industries. Carry this priority through their missing suppliers.
  const suppliers=new Map(),harvestChains=new Set();
  for(const row of plan){const outputs=row.type==='farm'?[row.crop,...(row.crop==='flor_cannabis'?['canhamo']:[])]:Object.keys(INDUSTRIES[row.type]?.outputs||{});for(const good of outputs)if(!suppliers.has(good))suppliers.set(good,row);}
  const markHarvestChain=row=>{if(!row||harvestChains.has(row))return;harvestChains.add(row);for(const good of row.blockedInputs)markHarvestChain(suppliers.get(good));};
  const harvested=new Map();for(const farm of economy.businesses.filter(b=>b.type==='farm'))harvested.set(farm.crop,(harvested.get(farm.crop)||0)+(farm.inventory[farm.crop]||0));
  for(const row of plan)if(row.missing&&Object.entries(inputs(row.type,economy)).some(([good,q])=>(harvested.get(good)||0)>=q))markHarvestChain(row);
  const investmentPriority=row=>row.priority*(1+developmentIncentive(city,row.type).rate);
  rows.sort((a,b)=>Number(b.type==='industrial_tower')-Number(a.type==='industrial_tower')||Number(officeException&&b.type==='office_tower')-Number(officeException&&a.type==='office_tower')||(Number(a.current===0)-Number(b.current===0)?Number(b.current===0)-Number(a.current===0):Number(readyBatches(b)>=1)-Number(readyBatches(a)>=1)||Number(harvestChains.has(b))-Number(harvestChains.has(a))||investmentPriority(b)-investmentPriority(a)));
  city.development.ensurePlots();
  markStage('founderPool');
  const adults=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c));
  // The government assigns initial ventures to capable residents, spreading ownership and keeping managers within a small portfolio.
  const projectsByOwner=new Map(),businessLoanCounts=new Map(),delinquentClients=new Set();
  for(const project of active)if(project.ownerId!=null){projectsByOwner.set(project.ownerId,(projectsByOwner.get(project.ownerId)||0)+1);}
  for(const loan of city.bank.loans)if(loan.purpose==='business'&&!['paid','written-off'].includes(loan.status)){businessLoanCounts.set(loan.clientId,(businessLoanCounts.get(loan.clientId)||0)+1);if(loan.missed>0||['arrears','foreclosed'].includes(loan.status))delinquentClients.add(loan.clientId);}
  const managerLoad=c=>c.businessIds.length+(projectsByOwner.get(c.id)||0);
  const founderPool=adults.filter(c=>!c.playerManaged&&!city.politics.officeHolder(c)&&managerLoad(c)<8&&c.creditAllowed!==false&&!delinquentClients.has(c.accountId)&&(businessLoanCounts.get(c.accountId)||0)<3&&(projectsByOwner.get(c.id)||0)<2).map(c=>({citizen:c,load:managerLoad(c)}));
  markStage('siteAndFounders');
  const batchLimit=city.citizens.length>=128?4:2,assignedManagers=new Set(),planStart=performance.now(),siteChecks=new Map(),banks=city.bank.available();
  let treasuryChainCount=active.filter(p=>p.accountId==='treasury'&&p.productionChain).length;
  const managementSkills={farm:'agriculture'};
  for(const [type,spec]of Object.entries(INDUSTRIES))managementSkills[type]=spec.skill;
  let opened=0,processingExceptionUsed=false,essentialExceptionUsed=false,officeOpened=false;
  const lotPools=new Map(),lotsFor=(row,sharedFarm)=>{
    const kind=sharedFarm?'vertical-farm':row.type==='farm'?'farm':['iron_mine','bauxite_mine'].includes(row.type)?'quarry':'urban';
    let lots=lotPools.get(kind);if(lots)return lots;
    lots=city.development.plots.filter(p=>p.ownerId==='treasury'&&!p.buildingId&&!p.projectId&&(kind==='farm'?city.development.isFarmPlot(p):!!automaticBuildingSize(sharedFarm?'farm_tower':row.type,p)&&(kind==='quarry'?p.type==='quarry':kind==='vertical-farm'?p.type!=='quarry':!['farm','quarry'].includes(p.type)))).sort((a,b)=>a.price-b.price||a.id-b.id).slice(0,4);
    lotPools.set(kind,lots);return lots;
  };
  // Commission several distinct initial firms each investment cycle; later expansion remains demand driven.
  for(const row of rows){
    const canTryOfficeSlot=officeException&&row.type==='office_tower'&&!officeOpened;
    if(opened>=batchLimit&&!canTryOfficeSlot||performance.now()-planStart>40)break;
    const sharedAgriculture=row.type==='farm'&&canFarmVertically(row.crop)||AGRICULTURAL_BUSINESSES.has(row.type);
    // Leasing an existing floor needs no masonry slot. Pay entry rent and
    // reserve the sector's operating capital before commissioning more land.
    if(INDUSTRIAL_BUSINESSES.has(row.type)){
      const recipe=inputs(row.type,economy),blocked=row.blockedInputs.some(g=>missingUpstreamGoods.has(g)&&(availableSupply.get(g)||0)<(recipe[g]||1));
      if(!blocked){
        const capital=startupCapital(city,economy,row.type);
        let rented=null;
        for(const candidate of founderPool)if(!assignedManagers.has(candidate.citizen.id)){
          const founder=candidate.citizen,budget=industrialStartupCost(city,founder,row.type,{capital});if(!Number.isFinite(budget))break;
          let loan=null;
          if(founder.balance<budget&&founder.creditAllowed!==false)for(const bank of banks){loan=city.bank.lendForBusiness(bank,founder,budget-founder.balance,{type:row.type,initialChain:!row.current,score:Math.max(60,row.priority),budget});if(loan)break;}
          rented=rentAvailableIndustry(city,row.type,founder,{capital});
          if(rented){if(loan)loan.buildingId=rented.id;assignedManagers.add(founder.id);break;}
          if(loan)city.bank.cancelBusinessLoan(loan);
        }
        if(!rented&&city.mayorCampaign?.mode!=='play'&&city.treasury>=needs.reserve+capital){
          for(const tower of economy.businesses.filter(b=>b.type==='industrial_tower'&&(b.municipal||row.essentialChain))){
            const floor=officeFloors(city,tower).find(f=>!f.tenantId&&f.units.length&&f.units.every(u=>u.forRent));
            if(floor){rented=createMunicipalOffice(city,tower,floor.floor,row.type,capital,null,{essentialChain:row.essentialChain});if(rented)break;}
          }
        }
        if(rented){rented.essentialChain ||= row.essentialChain;recordResponse(economy,row,'Indústria instalada em um andar compartilhado, com capital operacional reservado.',{buildingId:rented.id});opened++;continue;}
        if(city.development.projects.some(p=>p.type==='industrial_tower'&&pending(p)&&p.materialAccountId&&(city.accounts.get(p.materialAccountId)?.balance||0)+(p.inventory?.pedra||0)*economy.goods.pedra.price+(p.incoming?.pedra||0)*economy.goods.pedra.price>=(p.startupCapital||0)+p.stone*economy.goods.pedra.price)){recordResponse(economy,row,'Aguardando conclusão dos andares industriais financiados.');continue;}
      }
    }
    // Open-air fields finish immediately and use no masonry construction slot.
    const useOfficeSlot=officeException&&row.type==='office_tower';
    const useProcessingSlot=processingException&&!processingExceptionUsed&&!row.current&&row.waitMinutes>=720&&readyBatches(row)>=3;
    const useIndustrialSlot=industrialException&&row.type==='industrial_tower';
    const useEssentialSlot=essentialException&&!essentialExceptionUsed&&row.essentialChain&&!['farm_tower','office_tower'].includes(row.type)&&!row.current&&row.waitMinutes>=1440;
    if(row.type!=='farm'&&row.type!=='farm_tower'&&!sharedAgriculture&&!OFFICE_ONLY_TYPES.has(row.type)&&productionProjects.length>=pipelineLimit&&!useOfficeSlot&&!useProcessingSlot&&!useIndustrialSlot&&!useEssentialSlot){recordResponse(economy,row,`Aguardando execução das ${pipelineLimit} obras de cadeias já financiadas.`);continue;}
    const sharedFarm=row.type==='farm_tower'||(row.type==='farm'?preferVerticalFarm(city,row.crop):AGRICULTURAL_BUSINESSES.has(row.type));
    if(sharedAgriculture){
      let rented=null;
      for(const candidate of founderPool)if(!assignedManagers.has(candidate.citizen.id)){
        const founder=candidate.citizen,budget=farmStartupCost(city,founder,row.crop,row.type);if(!Number.isFinite(budget))break;
        let loan=null;
        if(founder.balance<budget&&founder.creditAllowed!==false)for(const bank of banks){loan=city.bank.lendForBusiness(bank,founder,budget-founder.balance,{type:row.type,crop:row.crop,initialChain:!row.current,score:Math.max(60,row.priority),budget});if(loan)break;}
        rented=rentAvailableFarmFloor(city,founder,row.crop,row.type);
        if(rented){if(loan)loan.buildingId=rented.id;assignedManagers.add(founder.id);break;}
        if(loan)city.bank.cancelBusinessLoan(loan);
      }
      if(!rented&&city.mayorCampaign?.mode!=='play')rented=createPublicFarmFloor(city,row.crop,undefined,{essentialChain:row.essentialChain,type:row.type});
      if(rented){rented.essentialChain ||= row.essentialChain;recordResponse(economy,row,'Produtor instalado em um andar agrícola alugado.',{buildingId:rented.id});opened++;continue;}
    }
    if(sharedFarm){
      // Reserve one agricultural slot so ordinary construction cannot force outdoor sprawl.
      if(agriculturalSlotAvailable){
        const expansion=investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true});
        if(expansion){expansion.priority=Math.max(105,Math.min(250,row.priority));expansion.chainReason=row.reason;productionProjects.push(expansion);recordResponse(economy,row,'Ampliação do empresarial agrícola existente financiada.',{projectId:expansion.id});opened++;continue;}
        if(economy.businesses.some(tower=>farmTowerCanExpand(city,tower))){recordResponse(economy,row,'Aguardando recursos para ampliar o empresarial agrícola existente.');continue;}
        const upgrade=investFarmTowerUpgrade(city,DEVELOPMENT_RULES,{essentialChain:true});
        if(upgrade){upgrade.essentialChain ||= row.essentialChain;upgrade.priority=Math.max(105,Math.min(250,row.priority));upgrade.chainReason=row.reason;productionProjects.push(upgrade);assignedManagers.add(upgrade.ownerId);recordResponse(economy,row,'Conversão de fazenda existente em empresarial agrícola financiada.',{projectId:upgrade.id});opened++;continue;}
      }
      // A food shortage must not turn each waiting crop into another outdoor
      // parcel. Existing food reserves and supply orders cover construction.
      if(city.development.projects.some(p=>p.type==='farm_tower'&&!p.cancelled&&p.status!=='completed')){recordResponse(economy,row,'Aguardando conclusão do empresarial agrícola em construção.');continue;}
    }
    const constructionType=sharedFarm?'farm_tower':row.type;
    if(OFFICE_ONLY_TYPES.has(row.type)){
      if(city.mayorCampaign?.mode==='play'){recordResponse(economy,row,'Aguardando decisão do prefeito para abrir atividade municipal.');continue;}
      const towers=city.economy.businesses.filter(b=>b.type==='office_tower'&&(b.municipal||row.essentialChain)),vacant=towers.flatMap(tower=>officeFloors(city,tower).filter(f=>!f.tenantId&&f.units.length&&f.units.every(u=>u.forRent)).map(f=>({tower,floor:f})));
      const partyReserve=city.politics.parties.filter(p=>p.active&&p.headquarters?.kind!=='office').length,slot=vacant.length>(row.essentialChain?0:partyReserve)?vacant[0]:null,budget=city.currency.price(row.type==='bank'?2000000:100000),reserve=city.welfare.conditions().reserve;
      if(slot&&city.treasury>=reserve+budget){
        const office=createMunicipalOffice(city,slot.tower,slot.floor.floor,row.type,budget,null,{essentialChain:row.essentialChain});
        if(office){recordResponse(economy,row,row.essentialChain?'Prefeitura instalou atividade essencial em um andar público disponível.':'Prefeitura instalou a atividade em um andar público disponível, preservando espaço para sedes partidárias.',{buildingId:office.id});city.log(`A prefeitura abriu ${city.buildingTypes[row.type].label} em um andar do empresarial municipal.`,'business',[],{kind:'municipal-office-opened',buildingId:office.id,towerId:slot.tower.id,floor:slot.floor.floor,type:row.type});opened++;continue;}
      }
      recordResponse(economy,row,'Aguardando andar municipal disponível e verba para capital inicial.');continue;
    }
    const recipe=inputs(row.type,economy),upstreamMissing=row.blockedInputs.filter(g=>missingUpstreamGoods.has(g)&&(availableSupply.get(g)||0)<(recipe[g]||1));
    if(upstreamMissing.length){recordResponse(economy,row,`Primeiro instalar fornecedores: ${upstreamMissing.map(g=>economy.goods[g].label).join(', ')}.`);continue;}
    if(['iron_mine','bauxite_mine'].includes(row.type))city.development.ensureQuarryPlot();
    const lots=lotsFor(row,sharedFarm);
    if(!lots.length){recordResponse(economy,row,row.type==='farm'?'Aguardando terreno fértil.':'Aguardando terreno urbano.');continue;}
    let selected,accessPending=false;
    for(const lot of lots){
      if(lot.ownerId!=='treasury'||lot.buildingId||lot.projectId)continue;
      const verticalSite=sharedFarm||row.type==='farm'&&!city.development.isFarmPlot(lot),{width,depth}=automaticBuildingSize(constructionType,lot),siteType=verticalSite?'building':row.type;
      const checkKey=`${lot.id}:${siteType}:${width}:${depth}`;
      let check=siteChecks.get(checkKey);
      if(!check){
        const site=chooseBuildingSite(city,lot.x,lot.y,width,depth,{plotId:lot.id,type:siteType});
        const vertical=sharedFarm||row.type==='farm'&&!city.development.isFarmPlot(lot);
        const builder=site.error?null:(row.type==='farm'&&!vertical?null:city.development.selectBuilder('treasury',site.door));
        check={site,vertical,builder};siteChecks.set(checkKey,check);
      }
      const {site,vertical,builder}=check;
      if(site.error){accessPending ||= !!site.pending;continue;}
      if((row.type!=='farm'||vertical)&&!builder)continue;
      if(vertical&&(sharedFarm?!agriculturalSlotAvailable:productionProjects.length>=pipelineLimit))continue;
      selected={lot,width,depth,site,builder,vertical};break;
    }
    if(!selected){recordResponse(economy,row,accessPending?'Planejando acesso ao terreno.':'Aguardando terreno e construtora com acesso ao canteiro.');continue;}
    const {lot,width,depth,site,builder,vertical}=selected,floors=urbanBusinessFloors(city,constructionType,lot.id,vertical?3:row.type==='office_tower'?Math.max(4,Math.min(6,officeSpaceDemand(city).missing)):row.type==='industrial_tower'?4:businessFloors(row.type,lot.id)),stone=row.type==='farm'&&!vertical?0:width*depth*floors*DEVELOPMENT_RULES.stonePerCell,fee=builder?width*depth*floors*city.currency.price(DEVELOPMENT_RULES.constructionFeePerCell):0,capital=startupCapital(city,economy,row.type),freight=city.currency.price(24000),privateBudget=lot.price+stone*economy.goods.pedra.price+fee+capital+freight+city.currency.price(20000);
    const managementSkill=managementSkills[row.type]||'management';
    const founders=founderPool.filter(row=>!assignedManagers.has(row.citizen.id)).map(row=>({...row,aptitude:(row.citizen.skills.management||0)*.45+(row.citizen.skills[managementSkill]||0)*.55+(row.citizen.skills.governance||0)*.15})).sort((a,b)=>a.load-b.load||b.aptitude-a.aptitude||Number(!!a.citizen.jobId)-Number(!!b.citizen.jobId)||b.citizen.balance-a.citizen.balance||a.citizen.id-b.citizen.id).slice(0,16).map(row=>row.citizen);
    let project=null;
    for(const founder of founders){
      for(const bank of banks){const dep=city.bank.deposits.get(`deposit:${bank.id}:${founder.accountId}`)?.balance||0;if(dep>0&&founder.balance<privateBudget)city.bank.withdraw(bank,founder.accountId,Math.min(privateBudget-founder.balance,dep));}
      let loan=null;const deficit=Math.max(0,privateBudget-founder.balance);
      if(deficit&&founder.creditAllowed!==false)for(const bank of banks){loan=city.bank.lendForBusiness(bank,founder,deficit,{type:row.type,crop:row.crop,initialChain:true,score:Math.max(60,row.priority),budget:privateBudget});if(loan)break;}
      if(founder.balance<privateBudget){if(loan)city.bank.cancelBusinessLoan(loan);continue;}
      if(city.development.buyPlot(founder.accountId,lot.id))project=city.development.beginProject(founder.accountId,lot.id,constructionType,{width,depth,crop:sharedFarm?null:row.crop,floors,...(vertical?{kind:'building'}:{}),rotation:site.rotation,builderId:builder?.id,priority:Math.max(105,Math.min(250,row.priority)),essentialChain:row.essentialChain||sharedFarm});
      if(project){if(project.status==='completed'){const b=city.buildings.find(b=>b.plotId===lot.id);if(b)city.transfer(founder.accountId,b.accountId,capital,'Capital da lavoura prioritária',{buildingId:b.id,projectId:project.id});}else{fundProject(economy,project,capital,freight);founder.startupProjectId=project.id;}if(loan){loan.projectId=project.id;project.loanId=loan.id;}break;}
      if(lot.ownerId===founder.accountId&&!lot.projectId&&city.transfer('treasury',founder.accountId,lot.price,'Estorno de terreno: cadeia não iniciada')){lot.ownerId='treasury';lot.forSale=true;}
      if(loan)city.bank.cancelBusinessLoan(loan);
    }
    if(!project){
      if(city.mayorCampaign?.mode==='play'){recordResponse(economy,row,'Sem investimento privado; aguardando ordem do prefeito.');continue;}
      const cost=stone*economy.goods.pedra.price+Math.ceil(fee*DEVELOPMENT_RULES.municipalMultiplier)+capital+freight+city.currency.price(70000);
      const foodSafe=sharedFarm||row.type==='farm'||row.type==='bakery'||needs.foodDays>=2||needs.hungry<Math.max(3,needs.population*.15);
      if(!foodSafe){recordResponse(economy,row,city.bank.lastBusinessRefusal?.reason||'Sem crédito privado; município preservando alimentação emergencial.');continue;}
      if(city.treasury<needs.reserve+cost){recordResponse(economy,row,city.bank.lastBusinessRefusal?.reason||'Aguardando banco com atendimento ou caixa municipal após reserva social.',{requiredBudget:cost});continue;}
      // Public productive works share the same workforce limit as private ones.
      // A separate two-company ceiling stranded rich towns after any two public
      // chains, including when the dedicated agricultural slot was still empty.
      const publicLimit=row.essentialChain?pipelineLimit:2,agriculturalException=sharedFarm&&agriculturalSlotAvailable;
      if(treasuryChainCount>=publicLimit&&!useEssentialSlot&&!agriculturalException){recordResponse(economy,row,'Aguardando conclusão das etapas públicas já financiadas.');continue;}
      project=city.development.beginProject('treasury',lot.id,constructionType,{width,depth,crop:sharedFarm?null:row.crop,floors,...(vertical?{kind:'building'}:{}),rotation:site.rotation,builderId:builder?.id,priority:Math.max(105,Math.min(250,row.priority)),essentialChain:row.essentialChain||sharedFarm});
      if(project&&project.status!=='completed'){fundProject(economy,project,capital,freight);treasuryChainCount++;}
    }
    if(project){if(useOfficeSlot)officeOpened=true;if(useProcessingSlot)processingExceptionUsed=true;if(useEssentialSlot)essentialExceptionUsed=true;if(project.service==='building'&&project.kind!=='open-air'&&project.status!=='completed')productionProjects.push(project);if(sharedAgriculture&&project.accountId!=='treasury'){project.requestedFarmCrop=row.crop;project.requestedAgriculturalType=row.type;}project.productionChain=true;project.chainReason=row.reason;project.priority=Math.max(105,Math.min(250,row.priority));if(project.accountId!=='treasury')assignedManagers.add(project.ownerId);recordResponse(economy,row,project.accountId==='treasury'?'Prefeitura financiou materiais, construção e capital operacional da cadeia.':'Governo destinou a abertura a um gestor com afinidade e capacidade: materiais, construção e capital financiados.',{projectId:project.id});city.log(`Demanda iniciou ${city.buildingTypes[row.type].label}${row.crop?' de '+economy.crops[row.crop].label:''}: ${row.reason}`,'business',[],{kind:'production-chain-funded',projectId:project.id,type:row.type,crop:row.crop,essentialChain:row.essentialChain,accounts:[project.accountId]});if(!useOfficeSlot)opened++;continue;}
    recordResponse(economy,row,'A contratação ainda não encontrou condições de execução.');
  }
  markStage('complete');
  return opened>0||!!consolidation;
}
