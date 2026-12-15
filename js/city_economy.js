import {rentFarmFloor,rentAvailableFarmFloor,investFarmTowerExpansion,farmTowerCanExpand} from './city_farm_towers.js';
import {fundDevelopmentStartup} from './city_development_incentives.js';
import {DEVELOPMENT_RULES} from './city_development.js?v=road-network-cache-1';
import {businessStartupCapital as startupCash} from './city_business_startup.js';
import {urbanBusinessFloors} from './city_urbanism.js';
import {automaticBuildingSize} from './city_building_geometry.js';
import {canFarmVertically,isVerticalFarm,farmCells,plannedFarmArea} from './city_farm_layout.js';
import {companyLogo} from './city_company_identity.js';
import {advertisingPamphletDemand,advertisingBannerDemand,advertisingPaintDemand} from './city_advertising.js';
import {advertisementPreferenceBonus,advertisementImpressionStrength} from './city_advertisement_effects.js';
import {initializeCompanyUniforms,updateCompanyUniforms,returnCompanyUniforms,companyUniformDemand} from './city_company_uniforms.js';
import {paperMillInputs} from './city_paper_inputs.js';
import {fishingWork,fishSupplyInputs,fishingSiteNearby} from './city_fishing.js';
import {FISH_SPECIES} from './fishing_catalog.js';
import {economicPolicy} from './city_economic_policies.js';
import {reducedCadence} from './city_fast_forward.js';
import {SUBSTANCE_CROPS,SUBSTANCES,SUBSTANCE_CONTROLLED_GOODS,ALCOHOL_DRINKS} from './city_substance_catalog.js';
import {justiceServiceSpec} from './city_justice_services.js';
import {barberOffer,advanceBarberVisit} from './city_barber.js';
import {JUSTICE_SKILLS,ensureJusticeSkills} from './city_justice_skills.js';
import {businessFloors,businessJobCapacity} from './city_business_heights.js';
import {rentOffice,rentAvailableOffice,rentAvailableIndustry,officeStartupCost,industrialStartupCost,prepareOfficeSearch,officeSpaceDemand,industrialSpaceDemand,setupOfficeTower,officeFloors,OFFICE_BUSINESSES,OFFICE_ONLY_TYPES,INDUSTRIAL_BUSINESSES,createMunicipalOffice,AGRICULTURAL_BUSINESSES,isWholesaleDepot,WHOLESALE_DEPOT_TYPES} from './city_offices.js?v=office-demand-rollout-1';
import {taxCategory,taxRate} from './city_sales_tax.js';
import {equityShares,offerShares,buyShares,cancelShareOffer,tradeSharesHourly,distributeShareDividends,distributeWorkerProfitShare} from './city_equity.js?v=daily-mayor-privatization-2';
import {TILE_FLOOR,TILE_SAND,TILE_HILL} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';
import {EXTERNAL_TRADE_RULES,externalTradeHourly,tourismHourly,orderImport,ensureImportDepot,importDepotClaim} from './city_external_trade.js';
import {outdoorCellReady,workCellReady,activityRoomReady} from './city_interiors.js?v=citizen-access-1';
import {fundInitialCycleChain,INITIAL_CYCLE_STAGES} from './city_cycle_startup.js';
import {CIVIC_SERVICES,civicSpec,planCivicServices} from './city_public_services.js';
import {career,requirements,qualification,reviewMarket,advanceRecruitment,appointTrustedCandidates,workEfficiency,reviewWages,wageFor} from './city_employment.js?v=econ-fix-7';
import {productionPlan,investProductionPlan} from './city_production_planner.js?v=econ-fix-7';
import {manufactureClothes,clothingOffer,buyClothes,updateClothes,initializeClothes,washWardrobe,washGarment} from './city_clothing.js?v=party-apparel-1';
import {newspaperOffer,printNewspaper} from './city_newspapers.js';
import {oilSupply,investOilChain} from './city_oil_supply.js';
import { updateMarket, planSupplyChains, bootstrapEnterprise, carryCapacity, kitchenWork, preparedOffer, streetVendorReady, settleStreetVendorSale, vendorMealSelection, vendorConsumerSelection, consumeBorrowedLotSale } from './city_markets.js?v=market-one-pass-1';
import { CityServiceInvestment, ESSENTIAL_SERVICES } from './city_service_investment.js?v=econ-fix-7';
import { INDUSTRIES, INDUSTRIAL_GOODS, INDUSTRIAL_FOODS, MEAL_COMPONENTS, KITCHEN_RECIPES } from './city_industries.js';
import { beginBuildingSiteSearch, quarryDeposits } from './city_terrain.js?v=entrance-retaining-clearance-1';
import { inventoryFree, inventoryUsed, initializeInventory } from './city_inventory.js';
import {BASE_SHIPMENT_LIMIT} from './city_logistics.js?v=ff2-speed-1';
import { ensureExternalAccount } from './city_currency.js';
import { inspectBuildingSite, tileAt, tileHeight, settlementConnected } from './city_terrain.js?v=entrance-retaining-clearance-1';

export const SKILLS = { teaching:'Ensino', fishing:'Pesca', agriculture: 'Agricultura', baking: 'Panificação', commerce: 'Comércio', management: 'Gestão', governance: 'Administração pública', medicine: 'Saúde', maintenance: 'Manutenção', social: 'Comunicação', care: 'Cuidados',artistic:'Arte',combat:'Combate',investigation:'Investigação',forensics:'Perícia',law:'Direito',construction: 'Construção', mining: 'Mineração', logistics: 'Logística', cleaning: 'Faxina', recycling: 'Reciclagem', minting: 'Cunhagem' };
export {FARM_CROPS as CROPS} from './farm_crop_catalog.js';
import {FARM_CROPS as CROPS} from './farm_crop_catalog.js';
export const GOODS = { ...INDUSTRIAL_GOODS, ...CROPS, oleo: { label: 'Óleo de girassol', price: 10 }, pao: { label: 'Pão', price: 180 }, pedra: { label: 'Pedra', price: 10000 }, sementes: { label: 'Sementes', price: 10 }, lixo: { label: 'Lixo', price: 20 } };
export const PRIVATE_TYPES = new Set([...Object.keys(INDUSTRIES), 'farm', 'bakery', 'greengrocer', 'market', 'restaurant', 'school', 'builder', 'quarry', 'carrier', 'lamp_service', 'office_tower', 'farm_tower', 'industrial_tower', 'cleaner', 'waste_collector', 'recycler', 'paid_toilet', 'mill','clinic','library']);
export const PUBLIC_TYPES = new Set(['school',...Object.keys(CIVIC_SERVICES),'iml','crematorium','police_station','council_oversight_office','jail','courthouse','townhall','council_chamber','bike_rack', 'clinic', 'utility', 'leisure', 'public_toilet', 'mint', 'super_popular_housing', 'popular_housing', 'popular_luxury_housing', 'luxury_housing', 'popular_refectory']);
const retailTypes = new Set(['bakery', 'greengrocer', 'market', 'restaurant']);
const edible = [...Object.keys(CROPS).filter(g => !['trigo', 'girassol'].includes(g)&&!CROPS[g].nonFood), ...INDUSTRIAL_FOODS];
export const JOB_SKILL = { school:'teaching', ...Object.fromEntries(Object.entries(CIVIC_SERVICES).map(([type,s])=>[type,s.skill])), ...Object.fromEntries(Object.entries(INDUSTRIES).map(([id,s])=>[id,s.skill])), mill: 'maintenance', farm: 'agriculture', bakery: 'baking', restaurant:'baking', market: 'commerce', greengrocer: 'commerce', popular_refectory: 'care', townhall: 'governance', council_chamber:'governance', iml:'forensics', crematorium:'care',police_station:'investigation',council_oversight_office:'law',jail:'care',courthouse:'law',legal_office:'law', clinic: 'medicine', utility: 'maintenance', leisure: 'social', builder: 'construction', quarry: 'mining', carrier: 'logistics', lamp_service: 'logistics', office_tower:'management', cleaner: 'cleaning', waste_collector: 'logistics', recycler: 'recycling', paid_toilet: 'cleaning', public_toilet: 'maintenance', mint: 'minting' };
// Keep only two days of meals in the initial public reserve so replenishment
// problems appear quickly and the city does not hide them behind a huge stock.
export const ECONOMY_RULES = { workingCapital: 20000, mealUnits: 3, initialMealsPerCitizen: 6, farmBatch: 12, farmLabor: 120 };
export const MEAL_RECIPES = {
  peixe_grelhado:{label:'Peixe grelhado',inputs:{file_peixe:1,oleo:1,coentro:1},quality:4},
  pao: { label: 'Pão simples', inputs: { pao: 3 }, quality: 1 },
  refogado: { label: 'Refeição de feijão e cebola', inputs: { feijao: 2, cebola: 1 }, quality: 2 },
  prato_completo: { label: 'Prato completo', inputs: { feijao: 1, milho: 1, mandioca: 1 }, quality: 3 },
  refeicao_especial: { label: 'Refeição especial', inputs: { pao: 1, feijao: 1, maca: 1, coentro: 1 }, quality: 4 },
};
const mealRecipeCache=new WeakMap();
function mealOptions(recipes){
  let options=mealRecipeCache.get(recipes);if(options)return options;
  const definitions={...Object.fromEntries([...edible,'pao'].map(g=>[`single_${g}`,{label:`Porção de ${GOODS[g]?.label?.toLowerCase()||g}`,inputs:{[g]:MEAL_COMPONENTS[g]?1:ECONOMY_RULES.mealUnits},quality:1}])),...recipes,macarronada:{label:'Macarronada',inputs:{massa:2,cebola:1,oleo:1},quality:4},salada_conserva:{label:'Salada com conserva',inputs:{conserva:1,coentro:1},quality:3}};
  options=Object.entries(definitions).map(([good,details])=>({good,...details,entries:Object.entries(details.inputs)}));mealRecipeCache.set(recipes,options);return options;
}
const restaurantGoods=[...new Set(mealOptions(MEAL_RECIPES).filter(option=>!option.good.startsWith('single_')).flatMap(option=>Object.keys(option.inputs)))];
// Derived locally, outside saved/synchronized state. Membership, order and
// profile replacement invalidate totals; mutable legacy profiles are rescanned.
const foodPreferenceTotalsCache=new WeakMap();
const immutableFoodPreferences=new WeakMap();
function foodPreferenceTotals(city,people){
  const cached=foodPreferenceTotalsCache.get(city);
  if(cached&&cached.people.length===people.length){
    let unchanged=true;
    for(let i=0;i<people.length;i++)if(cached.people[i]!==people[i]||cached.preferences[i]!==people[i].foodPreferences){unchanged=false;break;}
    if(unchanged)return cached.totals;
  }
  const totals=new Map(),preferences=[];let cacheable=true;
  for(const c of people){
    const profile=c.foodPreferences;preferences.push(profile);if(!profile)continue;
    const frozen=typeof profile==='object'&&Object.isFrozen(profile),known=frozen?immutableFoodPreferences.get(profile):false;
    let immutable=known??true;
    if(!frozen||known===false)cacheable=false;
    for(const good of Object.keys(profile)){
      // A frozen accessor can still return changing values. Cache only data
      // profiles; legacy mutable preferences retain the complete scan.
      const preference=profile[good];
      if(frozen&&known===undefined&&(!Object.hasOwn(Object.getOwnPropertyDescriptor(profile,good),'value')||preference!==null&&(typeof preference==='object'||typeof preference==='function')))immutable=false;
      if(preference>0)totals.set(good,(totals.get(good)||0)+preference);
    }
    if(frozen&&known===undefined)immutableFoodPreferences.set(profile,immutable);
    if(!immutable)cacheable=false;
  }
  if(cacheable)foodPreferenceTotalsCache.set(city,{people,preferences,totals});
  else foodPreferenceTotalsCache.delete(city);
  return totals;
}

export class CityEconomy {
  constructor(city) {
    this.city = city; this.goods = Object.fromEntries(Object.entries(GOODS).map(([id, spec]) => [id, { label: spec.label, get price() { return city.currency.price(spec.price*(city.economy?.market?.[id]?.multiplier||1)*(1+taxRate(city,taxCategory(id)))); } }])); this.crops = CROPS; this.recipes = MEAL_RECIPES;
    this.market={};this.supplyAgreements=[];this.lastBootstrapDay=null;
    this.mayorId = null;
    this.demands = [];
    this.goodsLedger = [];
    this.produced = Object.fromEntries(Object.keys(GOODS).map(g => [g, 0]));
    this.consumed = Object.fromEntries(Object.keys(GOODS).map(g => [g, 0]));
    this.consumed.trigo = 0;
    this.initialStock = Object.fromEntries(Object.keys(GOODS).map(g => [g, 0]));
    this.lost = Object.fromEntries(Object.keys(GOODS).map(g => [g, 0]));
    this.failedMeals = 0;
    this.routeCache = new Map();
    this.serviceInvestment = new CityServiceInvestment(city);
  }
  offerShares(buildingId,sellerId,points,options={}){return offerShares(this.city,this.city.building(buildingId),sellerId,points,options);}
  buyShares(buildingId,offerId,buyerId,points){return buyShares(this.city,this.city.building(buildingId),offerId,buyerId,points);}
  cancelShareOffer(buildingId,offerId,sellerId){return cancelShareOffer(this.city,this.city.building(buildingId),offerId,sellerId);}
  rentFarmFloor(towerId,floor,founderId,crop){return rentFarmFloor(this.city,towerId,floor,founderId,crop);}
  upgradeFarm(buildingId,floors=3){const b=this.city.building(buildingId),owner=this.citizen(b?.ownerId);return this.city.development.beginFarmTowerUpgrade(owner?.accountId||'treasury',buildingId,{floors});}
  rentOffice(towerId,floor,type,founderId){return rentOffice(this.city,towerId,floor,type,founderId);}
  configureEmployment(buildingId,changes){
    const b=this.city.building(buildingId);if(!b||b.entity.destroyed)return false;
    const policy=requirements(this.city,b);
    if(Number.isFinite(changes.baseWage))b.baseWage=Math.max(1,Math.min(1000,changes.baseWage));
    for(const key of ['minSkill','minRating'])if(Number.isFinite(changes[key]))policy[key]=Math.max(0,Math.min(100,changes[key]));
    if(Number.isFinite(changes.minExperienceMinutes))policy.minExperienceMinutes=Math.max(0,Math.min(144000,Math.round(changes.minExperienceMinutes)));
    if(typeof changes.allowTraining==='boolean')policy.allowTraining=changes.allowTraining;
    if(['auto','agency','employer'].includes(changes.interviewLocation))policy.interviewLocation=b.constructionKind==='open-air'?'agency':changes.interviewLocation;
    return true;
  }
  jobSkill(b) { return JOB_SKILL[b.type] || 'management'; }
  citizen(id) { return this.city.society.citizen(id); }
  initializeCitizen(c, index, options) {
    // Keep established seeded identities stable when adding new skill domains.
    const coreSkills=Object.keys(SKILLS).filter(skill=>skill!=='fishing'&&skill!=='teaching'&&!JUSTICE_SKILLS.includes(skill));
    c.skills = Object.fromEntries(coreSkills.map(skill => [skill, options.age === 0 ? 0 : 2 + this.city.random() * 16]));
    if (options.age !== 0) c.skills[coreSkills[index % coreSkills.length]] += 15;
    ensureJusticeSkills(c,index,this.city.initialSeed,{newborn:options.age===0});
    c.skills.teaching=options.age===0?0:2+((Math.imul(c.id+23,2654435761)>>>0)%1600)/100;
    c.skills.fishing=options.age===0?0:2+((Math.imul(c.id+9,2654435761)>>>0)%1600)/100;
    c.foodPreferences = Object.freeze(Object.fromEntries([...edible, ...Object.keys(CROPS), 'pao', 'oleo', ...Object.keys(MEAL_RECIPES)].map(g => [g, (((Math.imul(c.id + 17, 2654435761) ^ Math.imul(g.split('').reduce((n, ch) => n * 31 + ch.charCodeAt(0), 0), 1597334677)) >>> 0) % 201 - 100) / 100])));
    initializeClothes(this.city,c);
    c.businessIds = []; c.provisions = options.grant === false ? 0 : 3;
    c.rentalPreference = .65 + this.city.random() * .3;
    c.lastPaidAt = this.city.minute; c.mealAllowanceToday = 0; c.foodVoucher = null; c.workMeal = null;
  }
  practice(c, skill, minutes = 1) {
    if (!c || !(skill in SKILLS) || minutes <= 0 || !Number.isFinite(minutes)) return;
    c.skills[skill]??=0;
    c.skills[skill] = Math.min(100, c.skills[skill] + minutes * (c.jobId?(.8+career(c).motivation/250):1) * .025 * (.8 + (c.traits?.diligence ?? .5) * .4) / (1 + c.skills[skill] / 25));
  }
  setupBuilding(b) {
    const startingFood = Math.max(this.city.initialPopulation, this.city.citizens.length) * ECONOMY_RULES.mealUnits * ECONOMY_RULES.initialMealsPerCitizen;
    initializeInventory(b, GOODS, ['townhall','popular_refectory'].includes(b.type) ? Math.max(6000, startingFood + 256) : Math.max(160, b.width * b.depth * (b.officeTenantOf?1:b.floors) * (b.type === 'quarry' ? 40 : 16)));
    Object.defineProperty(b, 'seedStock', { get() { return this.inventory.sementes; }, set(value) { this.inventory.sementes = value; }, configurable: true });
    b.ownerId = null; b.active = PUBLIC_TYPES.has(b.type);
    b.crop = null; b.fields = []; b.seedStock = 0; b.bakingLabor = 0;
    b.mealsServed = 0; b.mealPurchaseCost = 0; b.foodVoucherCost = 0; b.vouchersIssued = 0;
    b.mealQuality = b.type === 'popular_refectory' ? 2 : b.type === 'restaurant' ? 3 : 1;
    b.totalRevenue = 0; b.totalExpenses = 0; b.dividends = 0;
    b.foundedAt = null; b.lastSaleAt = this.city.minute; b.stockouts = 0;
    b.jobs = ({ school:3, industrial_tower:0, mill: 2, mint: 1, residential: 0, super_popular_housing: 0, popular_housing: 0, popular_luxury_housing: 0, luxury_housing: 0, popular_refectory: 4, restaurant: 6, townhall: 2, iml:3, crematorium:2,police_station:6,council_oversight_office:3,jail:5,courthouse:5, clinic: 2, utility: 2, leisure: 1, farm: 1, bakery: 2, market: 2, greengrocer: 2, builder: 3, quarry: 2, carrier: 2, lamp_service: 2, cleaner: 3, waste_collector: 2, recycler: 2, paid_toilet: 1, public_toilet: 0 })[b.type] ?? CIVIC_SERVICES[b.type]?.jobs ?? INDUSTRIES[b.type]?.jobs ?? 0;
    b.jobs=businessJobCapacity(b.type,b.jobs,b.officeTenantOf?1:b.floors);
    b.baseWage = b.type === 'builder' ? 9 : b.type === 'school' || b.type === 'farm' || b.type === 'quarry' || b.type === 'carrier' || b.type === 'iml' || b.type === 'crematorium' ? 8 : b.type === 'bakery' ? 6 : 5;
    if (b.type === 'townhall') b.baseWage = 7;
    b.baseWage *= 0.85 + ((Math.imul(b.id+71,2654435761)>>>0)%31)/100;
    requirements(this.city,b);
    Object.defineProperty(b, 'wage', { get: () => this.city.currency.price(Math.max(b.baseWage,this.city.politics?.policy?.minimumWage||0)), set: value => { b.baseWage = value / this.city.currency.priceIndex; }, configurable: true });
  }
  isBusiness(b) { return !!b && PRIVATE_TYPES.has(b.type) && b.active && !b.entity.destroyed; }
  initializeCompanyUniforms(b) { return this.isBusiness(b) ? initializeCompanyUniforms(this.city,b) : 0; }
  get businesses() { return this.city.buildings.filter(b => PRIVATE_TYPES.has(b.type) && b.active && !b.entity.destroyed); }
  initialize() {
    this.appointMayor();
    const hall = this.city.buildings.find(b => b.type === 'townhall');
    ensureImportDepot(this.city);
    const publicKitchen=this.city.buildings.find(b=>b.type==='popular_refectory');
    const initialBread=this.city.citizens.length*ECONOMY_RULES.mealUnits*ECONOMY_RULES.initialMealsPerCitizen;
    if(publicKitchen){publicKitchen.inventory.pao=initialBread;this.initialStock.pao+=initialBread;}else{hall.inventory.pao=initialBread;this.initialStock.pao+=hall.inventory.pao;}
    // Initial compatible public services share a municipal office tower.
    const tower=this.city.buildings.find(b=>b.type==='office_tower'&&b.initialOfficeTypes);if(tower){this.activateMunicipalBusiness(tower,0);for(const [floor,type] of tower.initialOfficeTypes.entries()){const budget=({builder:2000000,bank:2000000,carrier:300000})[type]??100000;const b=createMunicipalOffice(this.city,tower,floor,type,budget);if(!b)throw Error(`Não foi possível instalar ${this.city.buildingTypes[type].label} no empresarial inicial.`);if(INITIAL_CYCLE_STAGES.includes(type))b.initialCycleChain=true;}}
    // Public starter firms keep construction and extraction available without privileged founders.
    for (const [type, budget] of [['builder', 2000000], ['quarry', 500000], ['bank', 2000000], ['carrier', 300000], ['cleaner',500000]]) {
      const b = this.city.buildings.find(b => b.type === type);
      if (b&&!b.active) this.activateMunicipalBusiness(b, budget);
    }
    this.city.bank.initializePrivateBanks();
    fundInitialCycleChain(this.city);
    this.city.vehicles?.initializeStarterStock();
    this.city.development.ensurePlots();
    this.staffInitialPublicOperations();
    this.hire();
    this.updateDemand();
    if(this.city.startFoundingWorks)this.city.development.startFoundingEssentialWorks();
  }
  staffInitialPublicOperations(){
    const city=this.city,priorities=['popular_refectory','bank','builder','quarry','carrier','cleaner','mint','cycle_assembler'],available=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.jobId&&!c.businessIds.length).sort((a,b)=>this.hiringScore(b,city.buildings.find(x=>x.type==='builder'))-this.hiringScore(a,city.buildings.find(x=>x.type==='builder'))||a.id-b.id);
    for(const type of priorities){const b=city.buildings.find(x=>x.type===type&&x.active&&!x.entity.destroyed&&city.fiscal.municipal(x)&&x.jobs>0);if(!b||b.balance<b.wage*60||b.workers.length>=b.jobs)continue;const citizen=available.shift();if(!citizen)break;citizen.jobId=b.id;citizen.profession=this.jobSkill(b);b.workers.push(citizen.id);city.history.employment(citizen,b,'contratação','Equipe operacional inicial da cidade');city.log(`${citizen.entity.properties.name} foi contratado para iniciar a operação municipal em ${b.entity.properties.name}.`,'work',[citizen.id],{kind:'starter-public-employment',buildingId:b.id});}
  }
  appointMayor() { return this.city.politics.ensureMayor(); }
  leaveJob(c, reason = 'Troca de ocupação') {
    const employer = this.city.building(c.jobId)||this.city.buildings.find(b=>b.id===c.jobId);
    if (employer) returnCompanyUniforms(this.city,c,employer.id);
    if (employer) this.city.history.employment(c,employer,'desligamento',reason);
    if (employer) employer.workers = employer.workers.filter(id => id !== c.id);
    c.jobId = null; c.task = null; c.path = [];
  }
  municipalPolicy() {
    for (const u of this.city.units.values()) if (u.ownerId === 'treasury' && !['residential', 'super_popular_housing', 'popular_housing', 'popular_luxury_housing', 'luxury_housing','office_tower','farm_tower','industrial_tower'].includes(this.city.building(u.buildingId)?.type)) {
      const occupant = this.city.accounts.get(u.tenantId);
      if (occupant?.homeUnitId === u.id) this.city.releaseHome(occupant);
      u.tenantId = null; u.forSale = !this.city.building(u.buildingId)?.municipal; u.forRent = false; u.arrears = 0; u.missedDays = 0;
    }
  }
  investInHousing(initial = false) { if(!initial&&!reducedCadence(this.city,this,'housing-investment',240,360,`${this.city.buildings.length}:${this.city.housing.homes.size}:${this.city.citizens.length}`))return false;return this.city.housing.invest(initial); }
  assignHomes() { this.city.housing.assign(); }
  hiringScore(c, b) {
    const skill = c.skills[JOB_SKILL[b.type]] || 0, owner = this.city.relationships.businessPerson(b);
    const relation = owner ? this.city.relationships.view(owner, c) : null;
    const q=qualification(this.city,c,b);
    return Math.min(12,q.experience/480)*.8+(q.rating-50)*.2+skill * .75 + (this.city.reputation.score(c, 'reliability') - 50) * .15 + ((c.traits?.diligence ?? .5) - .5) * 8 + (relation ? relation.trust * .15 + relation.affection * .1 : 0);
  }
  quarryStatus(b){
    if(this.city.world.map){const revision=this.city.world.revision||0;if(b.depositRevision!==revision||!b.deposits){b.deposits=quarryDeposits(this.city.world,b.entity.x,b.entity.y,b.width,b.depth);b.depositRevision=revision;}}
    const hasDeposit=!this.city.world.map||(b.deposits||[]).length>0||(b.units?.length>0);
    const remaining=hasDeposit?Infinity:0,staff=b.workers.length+(this.workingOwner(b)?1:0);
    return {remaining,staff,daily:hasDeposit?staff*80:0,potential:hasDeposit?Math.max(staff,b.jobs||0)*80:0};
  }
  workingOwner(b){const c=this.citizen(b?.ownerId);return c&&c.role!=='councilor'&&!(b.workers||[]).includes(c.id)?c:null;}
  staffEssentials() {
    const city=this.city,needs=city.welfare.conditions(),projects=city.development.projects.filter(p=>!p.cancelled&&p.status!=='completed'),stone=projects.reduce((n,p)=>n+Math.max(0,p.stone-p.inventory.pedra-(p.incoming.pedra||0)),0),freight=city.logistics.demandMetrics(),firms=this.businesses;
    const builderLoad=new Map(),quarryRemaining=new Map();let usableQuarries=0,carriers=0;
    for(const p of projects){let load=builderLoad.get(p.builderId);if(!load)builderLoad.set(p.builderId,load={sites:0,labor:0});load.sites++;load.labor+=Math.max(0,p.requiredLabor-p.labor);}
    for(const b of firms){if(b.type==='carrier')carriers++;else if(b.type==='quarry'){const remaining=this.quarryStatus(b).remaining;quarryRemaining.set(b,remaining);if(remaining>0)usableQuarries++;}}
    const cropNeeds=new Map((this.demands||[]).filter(d=>d.type==='farm').map(d=>[d.crop,d.required])),farmCounts=new Map();for(const b of firms)if(b.type==='farm')farmCounts.set(b.crop,(farmCounts.get(b.crop)||0)+1);
    const keepFloor=(b,next)=>{b.peakJobs=Math.max(b.peakJobs||0,b.jobs||0,next);const floor=b.workers?.length?Math.max(b.workers.length,Math.ceil(b.peakJobs*.75)):Math.ceil((b.peakJobs||0)*.5);return Math.max(next,floor);};
    const waitingBodies=(city.justice?.bodies||[]).filter(body=>body.status!=='cremated').length;
    for(const b of city.buildings)if(b.active&&!b.entity.destroyed&&(b.type==='iml'||b.type==='crematorium'))b.jobs=Math.min(12,Math.max(b.jobs||3,4,Math.ceil(waitingBodies/2)));
    for(const b of firms){
      if(b.type==='farm'&&Number.isFinite(cropNeeds.get(b.crop))){
        const required=cropNeeds.get(b.crop)/farmCounts.get(b.crop),area=b.fields.reduce((n,f)=>n+(f.area||12),0)||(b.units?.length||0)*4,farmFloor=city.citizens.length>=48?4:1,limit=Math.min(32,Math.max(farmFloor,Math.ceil(area/12)));let crew=farmFloor;
        while(crew<limit&&this.farmCapacity(b,false,crew).daily<required)crew++;
        b.jobs=keepFloor(b,crew);
      }
      if(b.type==='builder'){const load=builderLoad.get(b.id);b.jobs=keepFloor(b,Math.min(48,Math.max(3,(load?.sites||0)*2+Math.ceil((load?.labor||0)/180))));}
      if(b.type==='quarry')b.jobs=quarryRemaining.get(b)>0?keepFloor(b,Math.min(32,Math.max(2,Math.ceil(stone/60/Math.max(1,usableQuarries))))):0;
      if(b.type==='carrier')b.jobs=keepFloor(b,Math.min(32,Math.max(2,Math.ceil(freight.work/120/Math.max(1,carriers)))));
    }
  }
  reconcileStaff() {
    const city=this.city,assigned=new Map();
    for(const c of city.citizens)if(!c.entity.destroyed&&c.jobId){let staff=assigned.get(c.jobId);if(!staff)assigned.set(c.jobId,staff=[]);staff.push(c.id);}
    for(const b of city.buildings){
      const seen=new Set();
      b.workers=b.workers.filter(id=>{const c=this.citizen(id);if(!c||c.jobId!==b.id||seen.has(id))return false;seen.add(id);return true;});
      for(const id of assigned.get(b.id)||[])if(!seen.has(id)){b.workers.push(id);seen.add(id);}
      b.jobs=Math.max(b.type==='townhall'&&seen.has(this.mayorId)?1:0,Number.isFinite(b.jobs)?Math.max(0,Math.floor(b.jobs)):0);
      const excess=b.workers.length+Number(b.jobs>0&&!!this.workingOwner(b))-b.jobs;if(excess<=0)continue;
      const candidates=b.workers.map(id=>this.citizen(id)).filter(c=>c&&c.id!==this.mayorId).sort((a,c)=>Number(!!(a.deliveryId||a.cleaningJobId))-Number(!!(c.deliveryId||c.cleaningJobId))||this.hiringScore(a,b)-this.hiringScore(c,b)||a.id-c.id);
      for(const c of candidates.slice(0,excess)){
        if(c.deliveryId){const shipment=city.logistics.shipments.find(s=>s.id===c.deliveryId);if(shipment){if(shipment.pickedUp)shipment.position={x:c.entity.x,y:c.entity.y};city.logistics.releaseDriver(shipment);shipment.status='waiting';}else c.deliveryId=null;}
        if(c.cleaningJobId)city.sanitation.releaseCitizen(c);
        this.leaveJob(c,'Adequação da equipe ao número de postos de trabalho');c.action='Procurando trabalho';
      }
    }
    city._statsCache=null;
  }
  hire() {
    const city=this.city,profile=city.profileDiagnostics?{}:null,measure=(name,work)=>{if(!profile){work();return;}const started=performance.now();work();profile[name]=performance.now()-started;};
    measure('mayorAndStations',()=>{
      this.appointMayor();
      const stations=city.buildings.filter(b=>b.type==='police_station'&&b.active&&!b.entity.destroyed).sort((a,b)=>a.id-b.id),securitySkill=city.politics?.secretaries?.find(row=>row.officeId==='security')?.skill||50,target=Math.max(0,Math.min(1000,Math.floor((city.politics?.policy?.policeStaffing??6)*(.8+securitySkill/250)))),base=stations.length?Math.floor(target/stations.length):0,remainder=stations.length?target%stations.length:0;
      stations.forEach((station,index)=>{station.jobs=base+(index<remainder?1:0);});
    });
    measure('essentialStaffing',()=>{
      this.staffEssentials();
      const funeralSites=city.buildings.filter(b=>b.active&&!b.entity.destroyed&&['iml','crematorium'].includes(b.type)&&b.jobs>0&&b.workers.length<2&&b.balance>=b.wage*60);
      if(funeralSites.length){
        const free=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.jobId&&!c.businessIds.length&&!c.custody);
        for(const site of funeralSites)while(site.workers.length<2&&site.workers.length<site.jobs&&free.length){
          const candidate=free.shift();candidate.jobId=site.id;candidate.profession=this.jobSkill(site);site.workers.push(candidate.id);
          city.history.employment(candidate,site,'contratação','Reforço emergencial para coleta e perícia funerária');
        }
      }
    });
    measure('workforceValidation',()=>{
      for(const c of city.citizens)if(c.jobId&&c.id!==this.mayorId){
        const b=city.building(c.jobId);
        if(!b||!b.active||(b.balance<b.wage&&city.minute-c.lastPaidAt>1440))this.leaveJob(c);
        else if(!c.deliveryId&&!c.cleaningJobId&&!city.relationships.willingToWork(c,b))this.leaveJob(c,'Conflito pessoal com o gestor');
      }
    });
    measure('staffReconciliation',()=>this.reconcileStaff());
    let offers;
    measure('activeOfferCollection',()=>{offers=city.buildings.filter(b=>b.active&&b.jobs>0&&!b.entity.destroyed);});
    measure('wageReview',()=>{for(const b of offers)reviewWages(city,b);});
    measure('directAppointments',()=>appointTrustedCandidates(city,offers));
    measure('marketReview',()=>reviewMarket(city,offers));
    if(profile)profile.marketReviewDetail=city.lastReviewMarketProfile;
    measure('recruitment',()=>advanceRecruitment(city));
    if(profile)this.lastHiringProfile=profile;
  }

  connected(a, b) {
    const revision=`${this.city.world.topologyRevision??this.city.world.revision??0}:${this.city.obstacleRevision||0}:${this.city.occupied.size}`;
    if(this.routeRevision!==revision){this.routeCache.clear();this.routeRevision=revision;}
    const endpoints = [`${a.id}@${Math.floor(a.door.x)},${Math.floor(a.door.y)}`, `${b.id}@${Math.floor(b.door.x)},${Math.floor(b.door.y)}`].sort();
    const key = endpoints.join(':');
    if (!this.routeCache.has(key)) {
      if (this.routeCache.size >= 8192) this.routeCache.delete(this.routeCache.keys().next().value);
      const connected=settlementConnected(this.city,a.door,b.door);
      this.routeCache.set(key,connected??(this.city.findPath(a.door,b.door,{copy:false})!==null));
    }
    return this.routeCache.get(key);
  }
  retailAssortment(b) {
    if(!['market','greengrocer'].includes(b?.type))return [];
    if(Array.isArray(b.retailAssortment)&&b.retailAssortment.length){
      b.retailAssortmentDay??=this.city.day;
      if(b.retailAssortmentDay===this.city.day){if(b.type==='market'&&!b.retailAssortment.includes('oleo'))b.retailAssortment.push('oleo');return b.retailAssortment;}
    }
    const candidates=edible.filter(g=>this.accepts(b,g));
    if(b.type==='market')candidates.push('pao');
    const preference=new Map();
    for(const c of this.city.citizens)for(const [good,value]of Object.entries(c.foodPreferences||{}))if(value>0)preference.set(good,(preference.get(good)||0)+value);
    const score=good=>this.businesses.reduce((n,seller)=>{
      let amount=seller.inventory[good]||0;
      if(seller.type==='farm'&&seller.crop===good)amount+=this.farmCapacity(seller,true).daily/24;
      else if(INDUSTRIES[seller.type]?.outputs?.[good])amount+=seller.workers.length*INDUSTRIES[seller.type].outputs[good]*12/Math.max(1,INDUSTRIES[seller.type].labor);
      else if(seller.type==='bakery'&&good==='pao')amount+=seller.workers.length*12;
      return n+amount;
    },0)*6+(preference.get(good)||0)*2;
    const rank=(a,d)=>score(d)-score(a)||a.localeCompare(d);
    // Keep staple portions affordable to households with modest cash. Premium
    // foods can round out the basket, but must not crowd every low-cost option
    // off a new shop's shelves.
    const depot=isWholesaleDepot(this.city,b),limit=depot?(b.type==='market'?8:6):4;
    const staples=candidates.filter(g=>['pao','feijao','milho','mandioca','arroz','alface','tomate','cebola'].includes(g)).sort(rank).slice(0,depot?4:2);
    b.retailAssortment=[...staples,...candidates.filter(g=>!staples.includes(g)).sort(rank)].slice(0,limit);
    if(b.type==='market')b.retailAssortment=[...new Set([...b.retailAssortment,'oleo'])];
    b.retailAssortmentDay=this.city.day;
    return b.retailAssortment;
  }
  depotStockTarget(b,assortmentLength=4){
    return isWholesaleDepot(this.city,b)?Math.min(48,Math.max(24,Math.floor((b.inventoryCapacity||320)/Math.max(4,assortmentLength+1)))):12;
  }
  updateDemand(force=false) {
    if(!force&&!reducedCadence(this.city,this,'economic-demand',120,180,`${this.city.buildings.length}:${this.businesses.length}:${this.city.citizens.length}:${this.city.development.projects.length}`))return false;
    const activeCitizens = this.city.citizens.filter(c => !c.entity.destroyed);
    const population = activeCitizens.length;
    const businesses = this.businesses;
    const commercialPamphlets=advertisingPamphletDemand(this.city);
    for(const b of businesses)if(b.type==='cleaner')b.jobs=Math.max(b.jobs||0,businessJobCapacity('cleaner',3,b.officeTenantOf?1:b.floors));
    const buyers = businesses.filter(b => retailTypes.has(b.type));
    const businessCounts=new Map(),businessesByType=new Map(),farmsByCrop=new Map(),buyersByCrop=new Map(),activeBuildingCounts=new Map();
    for(const b of businesses){businessCounts.set(b.type,(businessCounts.get(b.type)||0)+1);let group=businessesByType.get(b.type);if(!group)businessesByType.set(b.type,group=[]);group.push(b);if(b.type==='farm'){let cropGroup=farmsByCrop.get(b.crop);if(!cropGroup)farmsByCrop.set(b.crop,cropGroup=[]);cropGroup.push(b);}}
    for(const b of buyers)for(const crop of Object.keys(CROPS))if(this.accepts(b,crop))buyersByCrop.set(crop,(buyersByCrop.get(crop)||0)+1);
    for(const b of this.city.buildings)if(b.active&&!b.entity.destroyed)activeBuildingCounts.set(b.type,(activeBuildingCounts.get(b.type)||0)+1);
    let wealthy=0,activeAdults=0;for(const c of activeCitizens){if((c.balance||0)>=this.city.currency.price(12000))wealthy++;if(this.city.society.isAdult(c))activeAdults++;}
    const grainConsumers=businesses.filter(b=>b.type==='bakery'||INDUSTRIES[b.type]?.inputs.trigo).length;
    const pendingFarmCapacityByCrop=new Map();
    for(const p of this.city.development.projects)if(p.type==='farm'&&CROPS[p.crop]&&!p.cancelled&&p.status!=='completed'){
      const area=Math.max(1,plannedFarmArea(p.width||10,p.depth||10,p.floors||1,p.kind)),staff=Math.ceil(area/18)+(p.accountId==='treasury'?0:1),labor=Math.ceil(area*ECONOMY_RULES.farmLabor/12),cycle=Math.max(CROPS[p.crop].grow,labor/staff),capacity=Math.floor(area*540/(cycle+CROPS[p.crop].grow));
      pendingFarmCapacityByCrop.set(p.crop,(pendingFarmCapacityByCrop.get(p.crop)||0)+capacity);
    }
    for (const b of businesses) b.inputDemand = b.type==='kitchen'?Object.fromEntries([...new Set(KITCHEN_RECIPES.flatMap(r=>Object.keys(r.inputs)))].map(g=>[g,Math.max(0,18-(b.inventory[g]||0)-(b.incoming[g]||0)-(b.worldIncoming?.[g]||0)-(b.importIncoming?.[g]||0))])):b.type==='mill'?{girassol:Math.max(0,36-b.inventory.girassol-(b.incoming.girassol||0)-(b.worldIncoming?.girassol||0)-(b.importIncoming?.girassol||0))}:INDUSTRIES[b.type] ? Object.fromEntries(Object.entries(this.recipeInputs(b)).map(([g,n])=>[g,Math.max(0,(b.type==='boat_shop'?1:b.type==='cycle_assembler'?n*Math.max(6,b.vehicleBatchSize||3):b.type==='publisher'&&g==='papel'?Math.max(12,(b.bookPages||5)*3):n*6)-(b.inventory[g]||0)-(b.incoming[g]||0)-(b.worldIncoming?.[g]||0)-(b.importIncoming?.[g]||0))])) : b.type === 'bakery' ? { trigo: Math.max(0, 24 - b.inventory.trigo-(b.incoming?.trigo||0)-(b.worldIncoming?.trigo||0)-(b.importIncoming?.trigo||0)) } : b.type==='restaurant' ? Object.fromEntries(restaurantGoods.map(g=>[g,Math.max(0,6-b.inventory[g]-(b.incoming[g]||0)-(b.worldIncoming?.[g]||0)-(b.importIncoming?.[g]||0))])) : ['market','greengrocer'].includes(b.type) ? (()=>{const assort=this.retailAssortment(b),goal=this.depotStockTarget(b,assort.length);return Object.fromEntries(assort.map(g=>[g,Math.max(0,goal-(b.inventory[g]||0)-(b.incoming[g]||0)-(b.worldIncoming?.[g]||0)-(b.importIncoming?.[g]||0))]));})() : !retailTypes.has(b.type) ? {} : Object.fromEntries(edible.filter(g => this.accepts(b, g)).map(g => [g, Math.max(0, 12 - b.inventory[g]-(b.incoming[g]||0)-(b.worldIncoming?.[g]||0)-(b.importIncoming?.[g]||0))]));
    for(const b of businesses)this.requestProductionResources(b);
    for(const order of this.city.extraction?.orders||[])if(!['completed','cancelled'].includes(order.status)){const buyer=this.city.building(order.buildingId);if(buyer){buyer.inputDemand??={};buyer.inputDemand[order.good]=Math.max(buyer.inputDemand[order.good]||0,order.quantity-order.delivered-(buyer.inventory[order.good]||0)-(buyer.incoming?.[order.good]||0));}}
    for(const b of businesses)if(b.type==='fishmonger')b.inputDemand=Object.fromEntries(Object.keys(fishSupplyInputs(this)).map(g=>[g,Math.max(0,6-(b.inventory[g]||0)-(b.incoming[g]||0)-(b.worldIncoming?.[g]||0)-(b.importIncoming?.[g]||0))]));
    const barMenu=this.city.substances?.barMenuGoods?.()||ALCOHOL_DRINKS;
    for(const b of businesses)if(b.type==='bar')b.inputDemand=Object.fromEntries(barMenu.map(g=>[g,Math.max(0,6-(b.inventory[g]||0)-(b.incoming[g]||0)-(b.worldIncoming?.[g]||0)-(b.importIncoming?.[g]||0))]));
    for(const b of this.city.buildings)if(b.active&&!b.entity.destroyed&&(civicSpec(b)||justiceServiceSpec(b)))b.inputDemand=Object.fromEntries(Object.entries(b.type==='library'?{livros:1}:(civicSpec(b)||justiceServiceSpec(b)).inputs).map(([g,n])=>[g,Math.max(0,n*6-(b.inventory[g]||0)-(b.incoming[g]||0)-(b.worldIncoming?.[g]||0)-(b.importIncoming?.[g]||0))]));
    const stockByGood = new Map(), inputDemandByGood = new Map(), totalInputDemandByGood = new Map();
    totalInputDemandByGood.set('roupas',companyUniformDemand(this.city));
    for (const b of businesses) {
      for (const [good, amount] of Object.entries(b.inventory)) stockByGood.set(good, (stockByGood.get(good) || 0) + Math.max(0,amount-(good==='roupas'?(b.garments||[]).filter(g=>g.uniformCompanyId!=null).length:0)));
      for (const [good, amount] of Object.entries(b.inputDemand || {})) {
        totalInputDemandByGood.set(good, (totalInputDemandByGood.get(good) || 0) + amount);
        if (INDUSTRIES[b.type]) inputDemandByGood.set(good, (inputDemandByGood.get(good) || 0) + amount);
      }
    }
    for(const b of this.city.buildings)if(b.active&&!b.entity.destroyed&&(civicSpec(b)||justiceServiceSpec(b)))for(const [g,n]of Object.entries(b.inputDemand||{})){totalInputDemandByGood.set(g,(totalInputDemandByGood.get(g)||0)+n);inputDemandByGood.set(g,(inputDemandByGood.get(g)||0)+n);}
    const foodPreferenceByGood=foodPreferenceTotals(this.city,activeCitizens);
    const oil=this.lightingSupplyReport=oilSupply(this),oilGap=Math.max(0,oil.oilRequired-oil.millPotential-oil.millPlanned);
    let publisherAudienceByGood;
    const publisherNeed=good=>{
      if(!publisherAudienceByGood){
        publisherAudienceByGood=new Map();let adults=0;
        for(const c of activeCitizens)if(this.city.society.isAdult(c)){
          adults++;const available=new Set();
          for(const doc of this.city.publications.owned(c.accountId))if(doc.entries.length<this.city.publications.capacity(doc))available.add(doc.good);
          for(const availableGood of available)publisherAudienceByGood.set(availableGood,(publisherAudienceByGood.get(availableGood)||0)+1);
        }
        publisherAudienceByGood.adults=adults;
      }
      return Math.max(0,publisherAudienceByGood.adults-(publisherAudienceByGood.get(good)||0))*.3;
    };
    const items=[{type:'mill',crop:null,score:oilGap?Math.min(300,200+oilGap*2):0,required:oil.oilRequired,supply:oil.millDaily,stock:oil.oilStock,reason:`Postes precisam de ${oil.daily} óleos/dia; ${oil.empty} vazios. ${oil.bottleneck}`}];
    const facilities = [...this.city.sanitation.facilities.values()], waste = this.city.buildings.reduce((n, b) => n + (b.inventory.lixo || 0) + (b.litter || 0), 0);
    for (const [type, needed, reason] of [ ['paid_toilet', facilities.length >= 3, 'Demanda por banheiros limpos e acessíveis']]) items.push({ type, crop: null, score: !needed ? 0 : !(businessCounts.get(type)||0)?95:Math.max(0,(type==='cleaner'?facilities.filter(f=>f.cleanliness<65).length:type==='paid_toilet'?facilities.length:waste/4)*18-(businessesByType.get(type)||[]).reduce((n,b)=>n+Math.max(1,b.workers.length)*40,0)), reason });
    const lampDemand=this.serviceInvestment.demand('lamp_service');items.push({type:'lamp_service',crop:null,score:lampDemand.score,required:lampDemand.work,supply:lampDemand.capacity,stock:0,reason:`${lampDemand.count} postes aguardam óleo; ${lampDemand.staff} abastecedores`});
    const offices=officeSpaceDemand(this.city),officeDemand=this.city.citizens.length>=64&&offices.missing>0;items.push({type:'office_tower',crop:null,score:officeDemand?Math.min(300,100+offices.missing*35):0,required:offices.needed,supply:offices.vacant,stock:offices.planned,reason:`${offices.needed} andares necessários (${offices.missingFirms} empresas e ${offices.headquarters} sedes), ${offices.vacant} livres e ${offices.planned} em obras.`});
    const industrial=industrialSpaceDemand(this.city);items.push({type:'industrial_tower',crop:null,score:industrial.missing>0?Math.min(300,130+industrial.missing*30):0,required:industrial.needed,supply:industrial.vacant,stock:industrial.planned,reason:`${industrial.needed} atividades produtivas precisam de andares; ${industrial.vacant} livres e ${industrial.planned} em obras.`});
    const transport = this.city.logistics.demandMetrics();
    items.push({ type:'carrier',crop:null,score:transport.score,required:transport.work,supply:transport.capacity,stock:0,reason:`${transport.waiting} cargas aguardando; ${transport.ownHauls} transportes próprios; ${transport.drivers} transportadores; espera máxima ${Math.round(transport.oldest)} min; ${transport.lampRequests} lamparinas pendentes` });
    const extraction=this.serviceInvestment.demand('quarry');items.push({type:'quarry',crop:null,...extraction,required:extraction.work,supply:extraction.capacity,reason:`Obras: ${extraction.work} pedras pendentes; ${extraction.remaining} em depósitos ainda disponíveis; ${extraction.staff} trabalhadores na extração.`});
    const wasteServiceDemand=this.city.sanitation.wasteMetrics();
    for (const type of ['cleaner','builder','waste_collector','recycler','composting']) {
      const service = this.serviceInvestment.demand(type,wasteServiceDemand);
      items.push({type,crop:null,score:service.score,required:service.work,supply:service.capacity,stock:0,reason:`${service.count} ${type==='cleaner'?'banheiros sujos ou focos de fezes':type==='builder'?'obras pendentes':'unidades de lixo para atender'}; ${service.staff} profissionais; ${service.work} minutos de trabalho pendente`});
    }
    const unemployedAdults=activeCitizens.filter(c=>this.city.society.isAdult(c)&&!c.custody&&!c.jobId&&!c.businessIds.length&&!this.city.politics.officeHolder(c)).length;
    for (const type of ['market', 'greengrocer', 'bakery', 'restaurant']) {
      const count = businessCounts.get(type)||0;
      const target = type==='restaurant'?Math.floor(wealthy/64):Math.floor(population / ({market:100,greengrocer:90,bakery:140}[type]||100));
      const shortage = Math.max(0, target - count);
      items.push({ type, crop: null, score: shortage ? ({ market: 90, greengrocer: 85, bakery: 80, restaurant: 74 })[type] + shortage * 10 : 0, reason: type==='restaurant'?`${wealthy} moradores têm renda para refeições preparadas`:count ? 'População e capacidade de atendimento' : 'Este tipo de comércio ainda não existe' });
    }
    const stapleCrops=Object.keys(CROPS).filter(g=>!['trigo','girassol'].includes(g)&&!CROPS[g].nonFood);
    // Default dietary variety must not commission one broad orchard per fruit.
    // Existing orchards and real processing orders retain their demand.
    const orchardCrops=stapleCrops.filter(crop=>!canFarmVertically(crop)),selectedOrchards=new Set(orchardCrops.filter(crop=>farmsByCrop.has(crop)||pendingFarmCapacityByCrop.has(crop)));
    const orchardTarget=Math.max(1,Math.ceil(population/256));
    for(const crop of [...orchardCrops].sort((a,b)=>(foodPreferenceByGood.get(b)||0)-(foodPreferenceByGood.get(a)||0)||a.localeCompare(b))){if(selectedOrchards.size>=orchardTarget)break;selectedOrchards.add(crop);}
    const foodWeights=Object.fromEntries(stapleCrops.filter(crop=>canFarmVertically(crop)||selectedOrchards.has(crop)).map(g=>[g,population*.35+(foodPreferenceByGood.get(g)||0)]));
    const totalFoodWeight=Object.values(foodWeights).reduce((n,v)=>n+v,0)||1;
    for (const [crop, spec] of Object.entries(CROPS)) {
      const producers = farmsByCrop.get(crop)||[];
      const stock = stockByGood.get(crop) || 0;
      const bakeries = crop === 'trigo' ? businessCounts.get('bakery')||0 : 0;
      const processingNeed=inputDemandByGood.get(crop)||0;
      const downstream = crop === 'trigo' ? grainConsumers : buyersByCrop.get(crop)||0;
      const substanceNeed=spec.nonFood&&spec.substance?(this.city.substances?.law(spec.substance)?.regime==='prohibited'&&!(crop==='flor_cannabis'&&this.city.substances?.law('canhamo')?.regime!=='prohibited')?0:Math.ceil(population*(SUBSTANCES[spec.substance]?.popularity||.2)*.8)+processingNeed):null;
      const dailyNeed = substanceNeed??(crop === 'trigo' ? Math.ceil(Math.max(population*(bakeries?2:.5),processingNeed)) : crop==='girassol'?Math.max(oil.sunflowerRequired,processingNeed):Math.ceil(population*6*(foodWeights[crop]||0)/totalFoodWeight)+processingNeed);
      const capacity = producers.reduce((n,b)=>n+this.farmCapacity(b,true).daily,0);
      // A shop's refill target is not population consumption: treating every
      // empty shelf as new demand made one small town open farms for every crop.
      // Count active fields and projects against the crop's per-capita need.
      const pendingCropCapacity = pendingFarmCapacityByCrop.get(crop)||0;
      const effectiveSupply = capacity + pendingCropCapacity;
      const coverage=dailyNeed>0?(effectiveSupply+stock)/dailyNeed:1;
      const score = crop==='girassol'&&dailyNeed>effectiveSupply+stock?Math.min(310,210+(dailyNeed-effectiveSupply-stock)*.5):dailyNeed === 0 ? 0 : effectiveSupply >= dailyNeed ? 0
        : crop === 'trigo' && grainConsumers > 0 && !producers.length && !pendingCropCapacity ? 120
        : coverage<.9 ? Math.min(125,100+Math.max(0,1-coverage)*20) : 0;
      items.push({ type: 'farm', crop, score, required: dailyNeed, supply: capacity, stock, reason: crop === 'trigo' && downstream ? 'Padarias precisam de trigo' : downstream ? `Lojas precisam de ${spec.label.toLowerCase()}` : 'Diversidade da alimentação local' });
    }
    for(const [type,spec]of Object.entries(CIVIC_SERVICES)){const count=activeBuildingCounts.get(type)||0,target=Math.max(1,Math.ceil(population/spec.population));items.push({type,crop:null,score:Math.max(0,target-count)*120,required:target,supply:count,stock:0,reason:spec.need==='health'?'Capacidade hospitalar e cuidados com recursos reais':'Acesso a lazer, esporte e cultura'});}
    for(const [type,needed,reason]of [['iml',this.city.justice?.bodies.some(b=>b.status==='waiting'||b.status==='transporting'||b.status==='autopsy'),'Remoção e autópsia de corpos pendentes'],['crematorium',this.city.justice?.bodies.some(b=>b.status==='cremation-wait'||b.status==='cremation-transporting'||b.status==='cremating'),'Cremação de corpos após a autópsia']])if(needed){const count=activeBuildingCounts.get(type)||0;items.push({type,crop:null,score:count?0:220,required:1,supply:count,stock:0,reason});}
    for(const [type,needed,reason]of [['police_station',this.city.justice?.cases.some(c=>['unreported','reporting','reported','investigating','arrest-requested'].includes(c.status)),'Atendimento e investigação de ocorrências'],['jail',this.city.justice?.cases.some(c=>(['arrested','arrest-requested'].includes(c.status)||c.status==='convicted'&&c.sentence?.completedAt==null&&c.sentence?.suspendedAt==null)&&!c.rule.fineOnly),'Custódia de pessoas presas'],['courthouse',this.city.justice?.cases.some(c=>['charged','trial'].includes(c.status)),'Julgamento de processos criminais']])if(needed){const count=activeBuildingCounts.get(type)||0;items.push({type,crop:null,score:count?0:240,required:1,supply:count,stock:0,reason});}
    for (const [type,spec] of Object.entries(INDUSTRIES)) {
      if(type==='composting')continue;
      if(type==='barber'){const count=businessCounts.get(type)||0,target=activeAdults>=12?Math.max(1,Math.ceil(population/180)):0;items.push({type,crop:null,score:Math.max(0,target-count)*70,required:target,supply:count,stock:0,reason:spec.impact});continue;}
      if(type==='bar'){const count=businessCounts.get(type)||0,target=activeAdults>=24?Math.max(1,Math.floor(activeAdults/120)):0;items.push({type,crop:null,score:count<target?Math.min(150,90+activeAdults*.2):0,required:target,supply:count,stock:stockByGood.get('cerveja')||0,reason:'Ponto de encontro para conversar, relaxar e consumir bebidas de marcas locais.'});continue;}
      if(['cycle_shop','sports_shop','cycle_workshop','vehicle_wash','bicycle_rental'].includes(type)){const count=businessCounts.get(type)||0,target=['bicycle_rental','vehicle_wash'].includes(type)?Math.max(1,Math.ceil(population/220)):Math.max(1,Math.ceil(population/180));items.push({type,crop:null,score:count<target?110:0,required:target,supply:count,stock:0,reason:'Lojas, aluguel, reparos e lavagem de equipamentos de mobilidade.'});continue;}
      if(type==='boat_workshop'){const damaged=[...this.city.vehicles.units.values()].filter(v=>v.boatClass&&v.active&&!v.scrapped&&v.condition<85).length,count=businessCounts.get(type)||0;items.push({type,crop:null,score:damaged&&!count?120:0,required:damaged?1:0,supply:count,stock:0,reason:'Manutenção das embarcações avariadas da cidade.'});continue;}
      if(type==='boat_shop'){const count=businessCounts.get(type)||0,target=Math.max(1,Math.floor(population/300));items.push({type,crop:null,score:count<target?125:0,required:target,supply:count,stock:['canoe','launch','ferry','cargo'].reduce((n,g)=>n+(stockByGood.get(g)||0),0),reason:'Venda de embarcações produzidas nos estaleiros locais.'});continue;}
      if(type==='domestic_trader'||type==='import_exporter'){const firms=businessesByType.get(type)||[],target=type==='domestic_trader'?Math.max(1,Math.floor(businesses.length/25)):Math.max(1,Math.floor(population/300)),activeTrade=type==='domestic_trader'?businesses.length>=5:(this.externalTrade?.imports||0)+(this.externalTrade?.sales||0)>0||Object.values(this.market||{}).some(row=>row.demand>0);items.push({type,crop:null,score:firms.length<target&&activeTrade?115:0,required:activeTrade?target:0,supply:firms.length,stock:0,reason:spec.impact});continue;}
      if(type==='research_institute'){const demand=this.city.politics.getResearch().demand();items.push({type,crop:null,...demand,stock:0,reason:spec.impact});continue;}
      const firms=businessesByType.get(type)||[];
      const alcoholShares={alcool:.36,cerveja:.36,vinho:.18,tequila:.10};
      const substanceNeed=Object.keys(spec.outputs).reduce((n,g)=>{const id=SUBSTANCE_CONTROLLED_GOODS[g]||g,substance=SUBSTANCES[id];return n+(substance&&this.city.substances?.law(id)?.regime!=='prohibited'?population*substance.popularity*.65*(id==='alcool'?(alcoholShares[g]||0):1):0);},0);
      const needed=substanceNeed+(type==='clothing_store'?population*.15:0)+Object.keys(spec.outputs).reduce((n,g)=>n+(this.city.politics.campaigns.getMaterials().demand(g)||0)+(g==='panfletos'?commercialPamphlets:g==='faixas'?advertisingBannerDemand(this.city):g==='tinta'?advertisingPaintDemand(this.city):0)+(totalInputDemandByGood.get(g)||0)+(spec.use?(type==='publisher'?publisherNeed(g):population*.3):INDUSTRIAL_FOODS.includes(g)?population*.7+(foodPreferenceByGood.get(g)||0)*.8:0),0);
      const stock=Object.keys(spec.outputs).reduce((n,g)=>n+(stockByGood.get(g)||0),0);
      const supply=firms.reduce((n,b)=>n+Math.max(1,b.workers.length)*240/spec.labor*Object.values(spec.outputs).reduce((a,v)=>a+v,0),0);
      const inputAvailability=Object.entries(spec.inputs).length?Object.entries(spec.inputs).reduce((n,[g,q])=>n+Math.min(2,(stockByGood.get(g)||0)/Math.max(1,q*6)),0)/Object.keys(spec.inputs).length:1;
      const chainBonus=!firms.length&&(needed>0||Object.keys(spec.inputs).length&&inputAvailability>.8)?Math.min(70,needed*.3+inputAvailability*25):0;
      const exportGrowth=unemployedAdults>12&&firms.length<2&&firms.every(b=>b.balance>=b.wage*60&&b.workers.length>=(b.jobs||0))&&!['bank','office_tower'].includes(type)?55:0;
      const bankTarget=Math.max(3,Math.ceil(population/150));
      const score=type==='clothing_store'?(firms.length>=Math.max(1,Math.ceil(population/180))?0:75):type==='laundromat'?Math.max(0,Math.ceil(population/180)-firms.length)*70:type==='thrift_store'?Math.max(0,Math.ceil(population/180)-firms.length)*65:type==='bank' ? (firms.length<bankTarget?75:0) : Math.max(exportGrowth,Math.min(160,Math.max(0,needed-stock-supply*.5)+(firms.length?0:25)+chainBonus));
      items.push({type,crop:null,score,required:Math.ceil(needed),supply:Math.floor(supply),stock,reason:spec.impact});
    }
    for(const item of items) if(ESSENTIAL_SERVICES.has(item.type)) item.response=this.serviceInvestment.decisions.get(item.type);
    const parking=this.city.vehicles.parkingReport();items.push({type:'bike_rack',crop:null,score:parking.missing*130,required:parking.required,supply:parking.sites.length,stock:0,reason:'Vagas para bicicletas e patinetes junto às ruas e destinos.'});
    this.demands = items.sort((a, b) => b.score - a.score);
    productionPlan(this);
    return this.demands;
  }
  recipeInputs(b) {
    const inputs=this.city.vehicles.recipeFor(b)?.inputs
      ||(b.type==='library'?{livros:1}:(civicSpec(b)||justiceServiceSpec(b))?.inputs)
      ||(b.type==='paper_mill'?paperMillInputs(this.city,b):INDUSTRIES[b.type]?.inputs)||{};
    return this.city.resources?.industryInputs(b,inputs)||inputs;
  }
  requestProductionResources(b,inputs=this.recipeInputs(b)) {
    if(!INDUSTRIES[b.type]||b.type==='botanical_processor')return;
    for(const [good,batch]of Object.entries(inputs)){
      if(!this.city.resources?.definitions[good]?.resource)continue;
      const missing=Math.max(0,batch*6-(b.inventory[good]||0)-(b.incoming?.[good]||0)-(b.worldIncoming?.[good]||0)-(b.importIncoming?.[good]||0));
      const order=this.city.extraction?.orders.find(o=>o.buildingId===b.id&&o.good===good&&o.purpose==='production'&&!['completed','cancelled'].includes(o.status));
      const inTransit=order?this.city.logistics.shipments.filter(s=>order.shipmentIds.includes(s.id)&&!['delivered','cancelled'].includes(s.status)).reduce((n,s)=>n+s.quantity,0):0;
      const quantity=(order?.delivered||0)+inTransit+missing;
      if(order){if(quantity>0)order.quantity=quantity;if(!missing&&!inTransit){order.status=quantity?'completed':'cancelled';order.completedAt=this.city.minute;if(!quantity)order.blockedReason='Estoque abastecido por outra entrega';this.city.extraction.invalidateOrderIndex?.();}continue;}
      if(missing)this.city.extraction?.request({buildingId:b.id,good,quantity,purpose:'production'});
    }
  }
  accepts(b, good) {
    if(this.city.resources?.definitions?.[good]?.resource)return !!this.recipeInputs(b)[good]||!!b.inputDemand?.[good]||this.city.extraction?.orders.some(o=>o.buildingId===b.id&&o.good===good&&!['completed','cancelled'].includes(o.status));
    if(b.type==='paper_mill')return good in this.recipeInputs(b);
    if(b.type==='composting'&&['fezes','lixo'].includes(good))return true;
    if(b.type==='bar')return (this.city.substances?.barMenuGoods?.()||ALCOHOL_DRINKS).includes(good);
    if(b.type==='townhall')return edible.includes(good)||INDUSTRIAL_FOODS.includes(good)||good==='pao';
    if(b.type==='popular_refectory')return edible.includes(good)||INDUSTRIAL_FOODS.includes(good)||good==='pao';
    if(civicSpec(b)||justiceServiceSpec(b))return good in (b.type==='library'?{livros:1}:(civicSpec(b)||justiceServiceSpec(b)).inputs);
    if(b.type==='kitchen')return KITCHEN_RECIPES.some(r=>good in r.inputs);
    if (INDUSTRIES[b.type]) return good in this.recipeInputs(b);
    if (b.type === 'mill') return good === 'girassol';
    if (b.type === 'bakery') return good === 'trigo';
    if (b.type === 'greengrocer') return edible.includes(good) && good !== 'feijao' && good !== 'milho';
    if (b.type === 'restaurant') return restaurantGoods.includes(good);
    return b.type === 'market' && (edible.includes(good) || good === 'pao' || good==='oleo');
  }
  locateBuilding(type) {
    const city = this.city, center = city.world.spawnCenter;
    const width = type === 'farm' ? 10 : 3, depth = type === 'farm' ? 10 : 3, floors = type === 'farm' ? 1 : 2;
    const candidates = [];
    for (let radius = 8; radius <= 48; radius += 3) {
      for (let i = 0; i < 24; i++) {
        const angle = i * Math.PI / 12 + (city.initialSeed % 7) * .1;
        const x = Math.floor(center.x + Math.cos(angle) * radius), y = Math.floor(center.y + Math.sin(angle) * radius);
        if (inspectBuildingSite(city, x, y, width, depth, { type }).error) continue;
        if (['quarry','iron_mine','bauxite_mine'].includes(type) && city.world.map && !quarryDeposits(city.world, x, y, width, depth).length) continue;
        if (city.citizens.some(c => c.entity.x >= x && c.entity.x < x + width && c.entity.y >= y && c.entity.y < y + depth)) continue;
        if (type === 'farm') {
          let fertile = 0;
          for (let yy = y; yy < y + depth; yy++) for (let xx = x; xx < x + width; xx++) if ([0, 9].includes(tileAt(city.world, xx, yy))) fertile++;
          if (fertile < width * depth * .75) continue;
        }
        if(type==='fishery'&&!fishingSiteNearby(city,{x:x+width/2,y:y+depth/2}))continue;
        candidates.push({ x, y, width, depth, floors });
      }
      if (candidates.length >= 120) break;
    }
    return candidates;
  }
  premisesPrice(b) {
    const property = b.units.reduce((n, u) => n + u.price, 0) + (this.city.development.plots.find(p => p.id === b.plotId)?.price || 0);
    // Buying an operating public company also pays for its cash and saleable inventories.
    return b.type === 'farm' ? Math.min(property, 1000) : property + (b.municipal ? b.balance + Object.entries(b.inventory).reduce((n, [good, qty]) => n + qty * this.goods[good].price, 0) : 0);
  }
  quote(type, building = null) {
    if (building) return this.premisesPrice(building) + startupCash(this.city,type);
    if (type === 'farm') return startupCash(this.city,type);
    const cells = 18;
    return cells * (2 * this.goods.pedra.price + this.city.currency.price(10000)) + startupCash(this.city,type);
  }

  setupFarm(b,{preserve=false}={}) {
    const cells=isVerticalFarm(b)?farmCells(b):farmCells(b).slice(0,Math.max(1,b.width*b.depth-2)),groups=new Map(),old=preserve?new Map((b.fields||[]).filter(f=>f.unitIds).map(f=>[f.unitIds.join('|'),f])):new Map();
    for(const cell of cells){const floor=cell.z||0;if(!groups.has(floor))groups.set(floor,[]);groups.get(floor).push(cell);}
    b.fields=[];
    for(const floorCells of groups.values())for(let i=0;i<floorCells.length;i+=12){
      const units=floorCells.slice(i,i+12),area=units.length,unitIds=units.map(u=>u.id),previous=old.get(unitIds.join('|'));
      b.fields.push(previous||{area,unitIds,yield:Math.max(1,Math.floor(area*(CROPS[b.crop]?.yieldFactor||1))),requiredLabor:Math.ceil(ECONOMY_RULES.farmLabor*area/12*(CROPS[b.crop]?.laborFactor||1)),labor:0,plantedAt:null,...(b.crop==='girassol'?{sunflowerBoostVersion:1}:{})});
    }
    const farmFloor=this.city.citizens.length>=48?4:1;
    b.jobs=Math.min(32,Math.max(b.peakJobs||0,farmFloor,Math.ceil(cells.length/12)));
  }
  farmCapacity(b,planned=false,crew=null) {
    if(b.crop==='girassol')for(const field of b.fields)if(field.sunflowerBoostVersion!==1){field.yield=Math.max(1,Math.floor((field.yield||field.area||12)*4));field.requiredLabor=Math.max(1,Math.ceil((field.requiredLabor||ECONOMY_RULES.farmLabor)*.65));field.sunflowerBoostVersion=1;}
    const area=b.fields.reduce((n,f)=>n+(f.area||12),0);
    const employed=b.workers.length+(this.workingOwner(b)?1:0),staff=crew??(planned?Math.max(b.jobs,employed):employed);
    const labor=b.fields.reduce((n,f)=>n+(f.requiredLabor||ECONOMY_RULES.farmLabor),0);
    const cycle=Math.max(CROPS[b.crop]?.grow||120,labor/Math.max(1,staff));
    const harvest=b.fields.reduce((n,f)=>n+(f.yield||12),0);
    // Labor is measured in worker-minutes. Divide it by the real crew size,
    // then include crop growth and a conservative 9-hour productive day.
    const cycleMinutes=cycle+(CROPS[b.crop]?.grow||120);
    const daily=staff?Math.floor(harvest*540/cycleMinutes):0;
    return {area,fields:b.fields.length,staff,jobs:b.jobs,harvest,daily};
  }
  activateMunicipalBusiness(b, budget = 50000, crop = null) {
    if(isVerticalFarm(b)&&!canFarmVertically(crop))return this.city.fail('Esta cultura precisa de uma fazenda ao ar livre.');
    companyLogo(this.city,b); b.municipal = true; b.ownerId = null; b.active = true; b.crop = crop; b.foundedAt = this.city.minute;
    initializeCompanyUniforms(this.city,b);
    if(b.type==='farm') this.setupFarm(b); else b.fields=[];
    if (b.type === 'quarry') b.stoneReserve ??= 12000;
    for (const u of b.units) { u.forSale = false; u.forRent = false; u.occupantId = b.accountId; }
    this.city.transfer('treasury', b.accountId, Math.min(budget, this.city.treasury), 'Capital de empresa municipal', {buildingId:b.id});
    if(['office_tower','farm_tower','industrial_tower'].includes(b.type))setupOfficeTower(this.city,b);
    this.buySeeds(b);return b;
  }
  activateBusiness(b, founder, crop = null, capitalize = true, {capital} = {}) {
    if (!founder) return null;
    if(isVerticalFarm(b)&&!canFarmVertically(crop))return this.city.fail('Esta cultura precisa de uma fazenda ao ar livre.');
    b.politicalTaxRevenue=b.totalRevenue;b.politicalTaxExpenses=Math.max(0,b.totalExpenses-(b.businessTaxPaid||0));
    founder.startupProjectId=null;
    companyLogo(this.city,b); b.ownerId = founder.id; b.crop = crop; b.active = true; b.foundedAt = this.city.minute;
    initializeCompanyUniforms(this.city,b);
    if(b.type==='farm') this.setupFarm(b); else b.fields=[];
    if (b.type === 'quarry') b.stoneReserve ??= 12000;
    for (const u of b.units) { u.forSale = u.forRent = false; u.occupantId = b.accountId; }
    if (!founder.businessIds.includes(b.id)) founder.businessIds.push(b.id);
    const requestedCapital=Number.isSafeInteger(capital)&&capital>=0?capital:startupCash(this.city,b.type);
    const amount = Math.min(requestedCapital, founder.balance);
    let invested=capitalize?0:b.balance;
    if (capitalize && amount && this.city.transfer(founder.accountId, b.accountId, amount, 'Capital de empresa')) invested=amount;
    if (!capitalize && b.balance === 0){const contribution=Math.min(requestedCapital,founder.balance);if(this.city.transfer(founder.accountId,b.accountId,contribution,'Capital de empresa'))invested=contribution;}
    if (founder.jobId) this.leaveJob(founder,'Passou a trabalhar na própria empresa');
    // A small firm starts with its founder doing one real job. This preserves
    // production and household income instead of leaving the founder outside
    // the labor market while the new company waits for its first hire.
    if(b.jobs>0&&b.workers.length<b.jobs){founder.jobId=b.id;founder.profession=this.jobSkill(b);b.workers.push(founder.id);this.city.history.employment(founder,b,'contratação','Empreendedor assumiu um posto operacional na própria empresa');}
    b.developmentInitialCapital??=invested;b.developmentLastExpenses??=b.totalExpenses||0;
    fundDevelopmentStartup(this.city,b,{invested:b.developmentInitialCapital});
    this.city.log(`${founder.entity.properties.name} fundou ${b.entity.properties.name}${crop ? ` para cultivar ${CROPS[crop].label.toLowerCase()}` : ''}.`, 'business', [founder.id], { kind: 'business-founded', buildingId: b.id, type: b.type, crop });
    if(['office_tower','farm_tower','industrial_tower'].includes(b.type))setupOfficeTower(this.city,b);
    this.buySeeds(b); return b;
  }
  purchasePremises(b, founder, crop, authorization = null) {
    if(isVerticalFarm(b)&&!canFarmVertically(crop))return null;
    if(b?.municipal && !authorization?.billId)return null;
    if(b&&OFFICE_ONLY_TYPES.has(b.type)&&!b.officeTenantOf)return null;
    if (!b || (b.active && !b.municipal) || b.entity.destroyed || !founder || !this.city.society.isAdult(founder) || this.city.politics.officeHolder(founder) || !PRIVATE_TYPES.has(b.type) || !b.units.every(u => u.ownerId === 'treasury' && u.forSale)) return null;
    const price = this.premisesPrice(b);
    if (founder.balance < price + startupCash(this.city,b.type) || !this.city.transfer(founder.accountId, 'treasury', price, 'Compra de instalações para empresa')) return null;
    for (const u of b.units) u.ownerId = founder.accountId;
    const plot = this.city.development.plots.find(p => p.id === b.plotId); if (plot) { plot.ownerId = founder.accountId; plot.forSale = false; }
    this.city.history.ownership(b,'treasury',founder.accountId,{action:'purchase',amount:price});
    b.municipal = false; this.activateBusiness(b, founder, crop); return b;
  }
  useOwnedPremises(founder,type,crop=null){
    if(!OFFICE_BUSINESSES.has(type))return null;const city=this.city;
    const b=city.buildings.find(b=>!['office_tower','farm_tower','industrial_tower','residential','super_popular_housing','popular_housing','popular_luxury_housing','luxury_housing','townhall','council_chamber','mint'].includes(b.type)&&!b.municipal&&!b.active&&!b.entity.destroyed&&!b.officeTenantOf&&b.constructionKind==='building'&&b.units.length&&b.units.every(u=>u.ownerId===founder.accountId&&!u.tenantId&&!u.occupantId)&&!b.workers.length&&!Object.values(b.inventory||{}).some(n=>n>0)&&!Object.values(b.incoming||{}).some(n=>n>0));
    if(!b)return null;
    if(b.type!==type){const oldType=b.type,totals={totalRevenue:b.totalRevenue,totalExpenses:b.totalExpenses,dividends:b.dividends};b.type=type;b.entity.properties.name=city.life.buildingName(city.buildingTypes[type].label);b.entity.properties.render.style=type;b.entity.properties.render.color=city.buildingTypes[type].color;b.color=city.buildingTypes[type].color;this.setupBuilding(b);Object.assign(b,totals);b.layoutRevision=(b.layoutRevision||0)+1;city.history.record('business',`Imóvel próprio adaptado de ${city.buildingTypes[oldType].label} para ${city.buildingTypes[type].label}.`,[founder.accountId,b.accountId],{buildingId:b.id,oldType,type});}
    this.activateBusiness(b,founder,crop);city.sanitation.setupBuilding(b);return b;
  }
  foundBusiness(founderId, type, crop = null, {vertical = null} = {}) {
    const city = this.city, founder = this.citizen(founderId);
    if (!founder || !city.society.isAdult(founder) || !PRIVATE_TYPES.has(type) || this.city.politics.officeHolder(founder) || (type === 'farm' && !CROPS[crop])) return null;
    if (city.development.projects.some(p => p.ownerId === founder.id && p.type === type && p.crop === crop && !p.cancelled && p.status !== 'completed')) return null;
    const requestedFarmCrop=type==='farm'&&canFarmVertically(crop)&&vertical!==false?crop:null;
    const requestedAgriculturalType=requestedFarmCrop?'farm':AGRICULTURAL_BUSINESSES.has(type)?type:null;
    if(requestedAgriculturalType||type==='farm_tower'){
      const rented=requestedAgriculturalType&&rentAvailableFarmFloor(city,founder,crop,type);if(rented){this.hire();this.updateDemand();return rented;}
      if(city.development.projects.some(p=>p.type==='farm_tower'&&!p.cancelled&&p.status!=='completed'))return city.fail('Aguardando conclusão de andares agrícolas para aluguel.');
      if(!requestedAgriculturalType&&this.businesses.some(tower=>tower.type==='farm_tower'&&officeFloors(city,tower).some(row=>!row.tenantId&&row.units.length&&row.units.every(u=>u.forRent))))return city.fail('O empresarial agrícola existente ainda tem andares disponíveis.');
      const expansion=investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true});
      if(expansion)return expansion;
      if(this.businesses.some(tower=>farmTowerCanExpand(city,tower)))return city.fail('Aguardando recursos para ampliar o empresarial agrícola existente.');
      type='farm_tower';crop=null;
    }
    const ownOffice=rentAvailableOffice(city,type,founder,{ownOnly:true});if(ownOffice){this.hire();this.updateDemand();return ownOffice;}
    if(OFFICE_ONLY_TYPES.has(type)){const office=rentAvailableOffice(city,type,founder);if(office){this.hire();this.updateDemand();return office;}return city.fail('Esta atividade precisa de um andar disponível em um empresarial.');}
    const industrial=rentAvailableIndustry(city,type,founder);if(industrial){this.hire();this.updateDemand();return industrial;}
    const owned=this.useOwnedPremises(founder,type,crop);if(owned){this.hire();this.updateDemand();return owned;}
    const rented=rentAvailableOffice(city,type,founder);if(rented){this.hire();this.updateDemand();return rented;}
    const existing = city.buildings.find(b => b.type === type && (!isVerticalFarm(b)||canFarmVertically(crop)) && (!b.active || b.municipal) && !b.entity.destroyed && b.units.every(u => u.ownerId === 'treasury' && u.forSale));
    if (existing) return this.purchasePremises(existing, founder, crop);
    city.development.ensurePlots();
    const fertile = p => !!automaticBuildingSize(type,p)&&(type==='farm_tower'?p.type!=='quarry':type === 'farm' ? city.development.isFarmPlot(p)||canFarmVertically(crop)&&p.width>=2&&p.depth>=2&&p.width<=32&&p.depth<=32&&!['farm','quarry'].includes(p.type) : p.width <= 32 && p.depth <= 32 && (['quarry', 'iron_mine', 'bauxite_mine'].includes(type) ? (!city.world.map || p.type === 'quarry') : !['quarry', 'farm'].includes(p.type)));
    let boughtLot=false;
    let lot = city.development.plots.find(p => p.ownerId === founder.accountId && !p.buildingId && !p.projectId && fertile(p));
    if (!lot) {
      const available = city.development.plots.filter(p => p.ownerId === 'treasury' && p.forSale && !p.buildingId && !p.projectId && fertile(p)).sort((a,b)=>{const pref=type==='farm'?(vertical!==false&&canFarmVertically(crop)?-1:1)*(Number(city.development.isFarmPlot(b))-Number(city.development.isFarmPlot(a))):0;return pref||(type==='farm'&&canFarmVertically(crop)?a.price-b.price:0);})[0];
      if (!available || founder.balance < available.price + this.quote(type) + this.city.currency.price(15000)) return null;
      lot = city.development.buyPlot(founder.accountId, available.id);boughtLot=!!lot;
    }
    if (!lot) return null;
    const stacked=type==='farm'&&(vertical??!city.development.isFarmPlot(lot)),options={crop,...(stacked?{kind:'building'}:{}),...automaticBuildingSize(type,lot)},floors=urbanBusinessFloors(city,type,lot.id,stacked||type==='farm_tower'?3:businessFloors(type,lot.id));
    let project=null;for(let f=floors;f>=(['farm_tower','industrial_tower'].includes(type)?2:1)&&!project;f--)project=city.development.beginProject(founder.accountId,lot.id,type,{...options,floors:f});
    if(project&&requestedFarmCrop)project.requestedFarmCrop=requestedFarmCrop;
    if(project&&requestedAgriculturalType)project.requestedAgriculturalType=requestedAgriculturalType;
    if(!project){
      if(boughtLot&&!lot.projectId&&city.transfer('treasury',founder.accountId,lot.price,'Estorno de terreno: empresa não iniciada')){lot.ownerId='treasury';lot.forSale=true;}
      return null;
    }
    if(project.status!=='completed')founder.startupProjectId=project.id;
    this.hire(); this.updateDemand(); return project;
  }
  investInIndustrialDepot({types=['market','greengrocer']}={}) {
    if(industrialSpaceDemand(this.city).vacant<1)return false;
    const missingFood=type=>WHOLESALE_DEPOT_TYPES.has(type)&&!this.businesses.some(b=>b.type===type);
    const banks=this.city.bank.available();
    for(const demand of this.demands.filter(d=>types.includes(d.type)&&PRIVATE_TYPES.has(d.type)&&INDUSTRIAL_BUSINESSES.has(d.type)&&d.score>=30).sort((a,b)=>Number(missingFood(b.type))-Number(missingFood(a.type))||b.score-a.score)){
      const founders=this.city.citizens.filter(c=>!c.playerManaged&&!c.entity.destroyed&&this.city.politics.canOwnBusiness(c)&&c.businessIds.length<3&&!c.startupProjectId).sort((a,b)=>Number(b.businessIds.some(id=>this.city.building(id)?.type==='industrial_tower'))-Number(a.businessIds.some(id=>this.city.building(id)?.type==='industrial_tower'))||b.balance-a.balance).slice(0,24);
      for(const founder of founders){
        const budget=industrialStartupCost(this.city,founder,demand.type),deficit=budget-founder.balance;
        let loan=null;
        if(Number.isFinite(budget)&&deficit>0&&demand.score>=60&&founder.creditAllowed!==false)for(const bank of banks){loan=this.city.bank.lendForBusiness(bank,founder,deficit,{type:demand.type,score:demand.score,budget});if(loan)break;}
        const depot=rentAvailableIndustry(this.city,demand.type,founder,{capital:startupCash(this.city,demand.type)});
        if(depot){if(loan)loan.buildingId=depot.id;this.hire();this.updateDemand();return true;}
        if(loan)this.city.bank.cancelBusinessLoan(loan);
      }
    }
    return false;
  }
  investInOfficeBusiness({types=null}={}) {
    const search=prepareOfficeSearch(this.city);if(!search.towers.length)return false;
    const available=search.vacant>search.reserved;
    // With no leasable floor, only reusing an inactive private building can
    // open a firm. Avoid ranking every resident for each impossible demand.
    if(!available&&!this.city.buildings.some(b=>!b.active&&!b.municipal&&!b.entity.destroyed&&!b.officeTenantOf&&b.constructionKind==='building'))return false;
    const missingFood=type=>['market','greengrocer'].includes(type)&&!this.businesses.some(b=>b.type===type);
    for(const demand of this.demands.filter(d=>(!types||types.includes(d.type))&&PRIVATE_TYPES.has(d.type)&&OFFICE_BUSINESSES.has(d.type)&&d.score>=30).sort((a,b)=>Number(missingFood(b.type))-Number(missingFood(a.type))||b.score-a.score)){
      if(!available&&OFFICE_ONLY_TYPES.has(demand.type))continue;
      const founders=this.city.citizens.filter(c=>!c.playerManaged&&!c.entity.destroyed&&this.city.politics.canOwnBusiness(c)&&c.businessIds.length<3&&!c.startupProjectId).sort((a,b)=>Number(b.businessIds.some(id=>this.city.building(id)?.type==='office_tower'))-Number(a.businessIds.some(id=>this.city.building(id)?.type==='office_tower'))||b.balance-a.balance).slice(0,24);
      for(const founder of founders){
        if(available&&rentAvailableOffice(this.city,demand.type,founder,{ownOnly:true,search})){this.hire();this.updateDemand();return true;}
        if(!OFFICE_ONLY_TYPES.has(demand.type)&&this.useOwnedPremises(founder,demand.type)){this.hire();this.updateDemand();return true;}
        // Reserved or occupied floors cannot support a new firm. Avoid issuing
        // and canceling loans for a lease that cannot be made this round.
        if(!available)continue;
        let loan=null;const budget=officeStartupCost(this.city,founder,search,demand.type),deficit=budget-founder.balance;
        if(Number.isFinite(budget)&&deficit>0&&demand.score>=60&&founder.creditAllowed!==false)for(const bank of this.city.bank.available()){loan=this.city.bank.lendForBusiness(bank,founder,deficit,{type:demand.type,score:demand.score,budget});if(loan)break;}
        const office=rentAvailableOffice(this.city,demand.type,founder,{search});if(office){if(loan)loan.buildingId=office.id;this.hire();this.updateDemand();return true;}if(loan)this.city.bank.cancelBusinessLoan(loan);
      }
    }
    return false;
  }
  expandBusinesses() {
    const city=this.city;
    const activeExpansions=new Set(city.development.projects.filter(p=>!p.cancelled&&p.status!=='completed'&&p.service==='expansion').map(p=>p.buildingId));
    const demandsByType=new Map(this.demands.map(d=>[`${d.type}:${d.crop||''}`,d.score]));
    let expanded=0;
    for(const b of this.businesses){
      if(expanded>=2)break;
      if(b.constructionKind!=='building'||b.floors>=6||activeExpansions.has(b.id)||b.officeTenantOf)continue;
      if(b.jobs<=0||(b.workers?.length||0)<b.jobs)continue;
      const owner=this.citizen(b.ownerId);if(!owner||!b.units?.length||!b.units.every(u=>u.ownerId===owner.accountId))continue;
      const score=demandsByType.get(`${b.type}:${b.type==='farm'?b.crop:''}`)||0;
      if(score<45&&b.totalRevenue<=b.totalExpenses)continue;
      const cells=b.width*b.depth,cost=cells*(2*this.goods.pedra.price+city.currency.price(12000)),reserve=this.city.fiscal?.businessReserve(b)??city.currency.price(20000);
      if(b.balance<cost+reserve){
        const transfer=Math.min(cost+reserve-b.balance,Math.max(0,owner.balance-city.welfare.subsistenceFloor(owner)-city.currency.price(5000)));
        if(transfer>0)city.transfer(owner.accountId,b.accountId,transfer,'Aporte para ampliação da empresa',{buildingId:b.id});
      }
      if(b.balance>=cost+reserve&&city.transfer(b.accountId,owner.accountId,cost,'Reserva para ampliação da empresa',{buildingId:b.id})){
        const project=city.development.beginExpansion(owner.accountId,b.id,{floors:1});
        if(project){expanded++;continue;}
        city.transfer(owner.accountId,b.accountId,cost,'Estorno de ampliação não iniciada',{buildingId:b.id});
      }
    }
    return expanded>0;
  }
  invest() {
    if(this.city.minute<(this.nextEnterpriseInvestmentAt??-Infinity))return false;
    this.nextEnterpriseInvestmentAt=this.city.minute+(this.city.day<=7?240:180);
    if(!reducedCadence(this.city,this,'business-investment',240,180,`${this.city.buildings.length}:${this.businesses.length}:${this.city.citizens.length}:${this.city.development.projects.length}`))return false;
    const profile=this.city.profileDiagnostics?{}:null;this.lastInvestmentSearchProfile=profile;
    let stage='demandMs',mark=profile?performance.now():0,anyStarted=false;
    const nextStage=name=>{if(profile){const now=performance.now();if(stage)profile[stage]=(profile[stage]||0)+now-mark;stage=name;mark=now;}};
    const finishSiteSearch=beginBuildingSiteSearch(this.city,profile?(profile.siteSearch={}):null);
    try {
      this.updateDemand();nextStage('officeSearchMs');
      // Give the first viable food depot/retailer access to industrial floors
      // or office space before unrelated office and production projects compete.
      if(this.demands.some(d=>['market','greengrocer'].includes(d.type)&&d.score>=30)&&(this.investInIndustrialDepot({types:['market','greengrocer']})||this.investInOfficeBusiness({types:['market','greengrocer']})))anyStarted=true;
      if(this.demands.some(d=>['market','greengrocer'].includes(d.type)&&d.score>=30)&&bootstrapEnterprise(this))anyStarted=true;
      if(this.investInOfficeBusiness())anyStarted=true;
      // Construction and transport must be staffed before the first factories can receive their materials.
      nextStage('developmentBanksMs');this.city.bank.developmentBanks();
      nextStage('extractionInvestmentMs');const extractionStarted=!this.city.fastForward||reducedCadence(this.city,this,'quarry-expansion',120,180,`${this.city.buildings.length}:${this.city.development.projects.length}:${this.city.quarryRevision||0}`)?this.serviceInvestment.invest({types:['quarry']}):false;
      nextStage('initialServicesMs');const firstServices=this.serviceInvestment.invest({initialOnly:true})||extractionStarted;
      if(firstServices)anyStarted=true;
      // Initial chains have their own funded rollout before expanding established sectors.
      nextStage('civicInvestmentMs');if(planCivicServices(this.city))anyStarted=true;
      nextStage('oilInvestmentMs');if(investOilChain(this))anyStarted=true;
      nextStage('productionInvestmentMs');if(investProductionPlan(this))anyStarted=true;
      nextStage('bootstrapMs');if(bootstrapEnterprise(this))anyStarted=true;
      nextStage('essentialServicesMs');const essentialStarted=this.serviceInvestment.invest();
      if(essentialStarted)anyStarted=true;
      nextStage('refreshDemandMs');this.updateDemand();nextStage('privateFoundingMs');
      const privateStart=performance.now();
      const investors = this.city.citizens.filter(c => !c.playerManaged && this.city.society.isAdult(c) && !this.city.politics.officeHolder(c) && c.businessIds.length < 10).sort((a, b) => b.balance * (.8 + (b.traits?.riskTolerance ?? .5) * .4) - a.balance * (.8 + (a.traits?.riskTolerance ?? .5) * .4) || a.id - b.id);
      const businesses = this.businesses;
      const activeProjects = this.city.development.projects.filter(p => p.status !== 'completed' && !p.cancelled);
      const existingByKey=new Map(),pendingByKey=new Map();
      for(const b of businesses){const k=`${b.type}:${b.type==='farm'?b.crop:''}`;existingByKey.set(k,(existingByKey.get(k)||0)+1);}
      for(const p of activeProjects){const k=`${p.type}:${p.type==='farm'?p.crop:''}`;pendingByKey.set(k,(pendingByKey.get(k)||0)+1);}
      const unemployedAdults=this.city.citizens.filter(c=>!c.entity.destroyed&&this.city.society.isAdult(c)&&!c.custody&&!c.jobId&&!c.businessIds.length&&!this.city.politics.officeHolder(c)).length;
      const openVacancies=businesses.reduce((n,b)=>n+Math.max(0,(b.jobs||0)-(b.workers?.length||0)-(this.workingOwner(b)?1:0)),0);
      const allOpportunities = this.demands.filter(d => d.score >= 30).map(d => {const k=`${d.type}:${d.type==='farm'?d.crop:''}`;const count=(existingByKey.get(k)||0)+(pendingByKey.get(k)||0);return { ...d, priority: (d.score/(1+count*1.5)) * (.9 + this.city.random() * .2) };}).sort((a, b) => b.priority - a.priority);
      const opportunities = openVacancies>Math.max(24,unemployedAdults)?[]:allOpportunities;
      const banks=this.city.bank.available();
      const withdrawSavings=(c,target)=>{if(!banks.length||c.balance>=target)return;for(const bank of banks){const dep=this.city.bank.deposits.get(`deposit:${bank.id}:${c.accountId}`)?.balance||0;if(dep>0)this.city.bank.withdraw(bank,c.accountId,Math.min(target-c.balance,dep));if(c.balance>=target)break;}};
      const pendingBuildings=activeProjects.filter(p=>p.service==='building'&&p.type!=='farm').length;
      const builderStaff=businesses.filter(b=>b.type==='builder').reduce((n,b)=>n+Math.max(1,b.workers.length),0);
      const masonryCap=Math.min(this.city.day<=7?5:8,Math.max(3,Math.ceil(builderStaff/5)));
      const hasSupply=(good,qty=1)=>businesses.some(b=>(b.inventory?.[good]||0)>=qty||(b.type==='farm'&&b.crop===good)||Object.hasOwn(INDUSTRIES[b.type]?.outputs||{},good)||(b.type==='mill'&&good==='oleo')||(b.type==='bakery'&&good==='pao'));
      const hasInputsFor=type=>{
        if(type==='fishmonger')return businesses.some(b=>b.type==='fishery'||Object.keys(FISH_SPECIES).some(g=>(b.inventory?.[g]||0)>=1));
        if(type==='kitchen')return KITCHEN_RECIPES.some(r=>Object.entries(r.inputs).every(([g,q])=>hasSupply(g,q)));
        if(type==='boat_shop')return hasSupply('canoe',1)||hasSupply('launch',1)||hasSupply('ferry',1)||hasSupply('cargo',1);
        if(type==='cycle_shop')return Object.keys(INDUSTRIES.cycle_shop.inputs).some(g=>hasSupply(g,1));
        const req=type==='bakery'?{trigo:2}:type==='mill'?{girassol:1}:INDUSTRIES[type]?.inputs;
        return !req||!Object.keys(req).length||Object.entries(req).every(([g,q])=>hasSupply(g,q));
      };
      let officeFloorReady=prepareOfficeSearch(this.city),hasVacantOffice=officeFloorReady.vacant>officeFloorReady.reserved;
      let hasVacantIndustry=industrialSpaceDemand(this.city).vacant>0;
      const leaseBudgetFor=(person,type)=>canLeaseIndustryFor(type)?industrialStartupCost(this.city,person,type):canLeaseOfficeFor(type)?officeStartupCost(this.city,person,officeFloorReady,type):Infinity;
      const canLeaseIndustryFor=type=>INDUSTRIAL_BUSINESSES.has(type)&&hasVacantIndustry;
      const canLeaseOfficeFor=type=>OFFICE_BUSINESSES.has(type)&&hasVacantOffice;
      let privateOpened=0;
      for (const opportunity of opportunities) {
        if(privateOpened>=3||performance.now()-privateStart>30)break;
        if(ESSENTIAL_SERVICES.has(opportunity.type))continue;
        if(!hasInputsFor(opportunity.type))continue;
        if(OFFICE_ONLY_TYPES.has(opportunity.type)&&!hasVacantOffice)continue;
        const canLeaseIndustry=canLeaseIndustryFor(opportunity.type),canLeaseOffice=canLeaseOfficeFor(opportunity.type);
        if(opportunity.type!=='farm'&&!canLeaseIndustry&&!canLeaseOffice&&pendingBuildings+privateOpened>=masonryCap)continue;
        const k=`${opportunity.type}:${opportunity.type==='farm'?opportunity.crop:''}`;
        const sameCount=existingByKey.get(k)||0,pendingCount=pendingByKey.get(k)||0;
        if (pendingCount >= 1 || (sameCount && opportunity.score < 60)) continue;
        const refreshTowerVacancy=()=>{if(canLeaseIndustry)hasVacantIndustry=industrialSpaceDemand(this.city).vacant>0;if(canLeaseOffice){officeFloorReady=prepareOfficeSearch(this.city);hasVacantOffice=officeFloorReady.vacant>officeFloorReady.reserved;}};
        const considerLoan=opportunity.score>=60&&banks.length>0;
        const rawLot=considerLoan&&!canLeaseIndustry&&!canLeaseOffice&&this.city.development.plots.find(p=>
          p.ownerId==='treasury'&&p.forSale&&!p.buildingId&&!p.projectId&&automaticBuildingSize(opportunity.type,p)&&
          (opportunity.type==='farm'?this.city.development.isFarmPlot(p):p.width<=32&&p.depth<=32&&(['quarry','iron_mine','bauxite_mine'].includes(opportunity.type)?p.type==='quarry':!['farm','quarry'].includes(p.type))));
        if(considerLoan&&(canLeaseIndustry||canLeaseOffice||rawLot)){
          const candidates=investors.filter(c=>!c.startupProjectId&&c.creditAllowed!==false).sort((a,b)=>Number(!!a.jobId)-Number(!!b.jobId)||a.businessIds.length-b.businessIds.length||b.balance-a.balance).slice(0,6);
          let openedWithLoan=false;
          for(const starter of candidates){
            if(performance.now()-privateStart>25)break;
            const targetBudget=(canLeaseIndustry||canLeaseOffice)?leaseBudgetFor(starter,opportunity.type):(rawLot.price+this.quote(opportunity.type)+this.city.currency.price(39000));
            if(!Number.isFinite(targetBudget))continue;
            withdrawSavings(starter,targetBudget);
            let loan=null;const need=Math.max(0,targetBudget-starter.balance);
            if(need)for(const bank of banks){loan=this.city.bank.lendForBusiness(bank,starter,need,{type:opportunity.type,score:opportunity.score,budget:targetBudget});if(loan)break;}
            if(starter.balance>=targetBudget){const project=this.foundBusiness(starter.id,opportunity.type,opportunity.crop);if(project){if(loan)loan.projectId=project.id;anyStarted=true;privateOpened++;openedWithLoan=true;refreshTowerVacancy();break;}}
            if(loan)this.city.bank.cancelBusinessLoan(loan);
          }
          if(openedWithLoan)continue;
        }
        const standaloneThreshold=this.quote(opportunity.type)+this.city.currency.price(15000);
        let tried=0;
        for (const investor of investors) {
          if(++tried>8||performance.now()-privateStart>25)break;
          const targetThreshold=(canLeaseIndustry||canLeaseOffice)?leaseBudgetFor(investor,opportunity.type):standaloneThreshold;
          if(!Number.isFinite(targetThreshold))continue;
          withdrawSavings(investor,targetThreshold);
          if(investor.balance<targetThreshold)continue;
          if (this.foundBusiness(investor.id, opportunity.type, opportunity.crop)) {anyStarted=true;privateOpened++;refreshTowerVacancy();break;}
          if(OFFICE_ONLY_TYPES.has(opportunity.type))break;
        }
      }
      if(this.expandBusinesses())anyStarted=true;
      nextStage('municipalFoundingMs');
      // The municipality can establish essential services when households cannot finance premises.
      const pending = this.city.development.projects.filter(p => p.accountId === 'treasury' && !p.cancelled && p.status !== 'completed');
      const adultCount=this.city.citizens.filter(c=>!c.entity.destroyed&&this.city.society.isAdult(c)).length;
      const buildingSlotsFull = pending.filter(p => !p.service || p.service === 'building').length >= Math.max(4,Math.ceil(adultCount/40));
      const needs=this.city.welfare.conditions();
      const stapleFarms=businesses.filter(b=>b.type==='farm'&&!['girassol','trigo'].includes(b.crop)&&!CROPS[b.crop]?.nonFood);
      const pendingStaples=this.city.development.projects.filter(p=>p.type==='farm'&&!['girassol','trigo'].includes(p.crop)&&!p.cancelled&&p.status!=='completed');
      const stapleCapacity=stapleFarms.reduce((n,b)=>n+this.farmCapacity(b).daily,0)+pendingStaples.reduce((n,p)=>n+Math.max(0,(p.width||10)*(p.depth||10)-2)*240/Math.max(120,CROPS[p.crop]?.grow||120),0);
      const foodFarmMissing=stapleCapacity<needs.population*1.5;
      const foodPriority=o=>foodFarmMissing&&o.type==='farm'&&!['girassol','trigo'].includes(o.crop)&&!CROPS[o.crop]?.nonFood;
      const publicOpportunities = [...allOpportunities].sort((a, b) => Number(foodPriority(b))-Number(foodPriority(a)) || b.priority - a.priority);
      this.city.development.ensurePlots();
      const municipalStart=performance.now();
      const pendingIndustrialShell=activeProjects.some(p=>p.type==='industrial_tower');
      for (const opportunity of publicOpportunities) {
        if(performance.now()-municipalStart>10)break;
        // Shared agricultural premises use one planner, including fiber and
        // medicinal crops, so this fallback cannot bypass existing floors.
        if(opportunity.type==='farm'||opportunity.type==='farm_tower'||AGRICULTURAL_BUSINESSES.has(opportunity.type))continue;
        if(ESSENTIAL_SERVICES.has(opportunity.type)||OFFICE_ONLY_TYPES.has(opportunity.type))continue;
        if(!hasInputsFor(opportunity.type))continue;
        if(INDUSTRIAL_BUSINESSES.has(opportunity.type)&&!['bakery','mill'].includes(opportunity.type)&&(hasVacantIndustry||pendingIndustrialShell))continue;
        if(needs.crisis && !foodPriority(opportunity) && !['farm','bakery','kitchen','market','greengrocer','mill'].includes(opportunity.type))continue;
        // Open-air farming does not consume a masonry construction slot.
        if (buildingSlotsFull && opportunity.type !== 'farm') continue;
        if (activeProjects.some(p => p.type === opportunity.type && p.crop === opportunity.crop)) continue;
        if (opportunity.score < 100 && businesses.some(b => b.type === opportunity.type && (b.type !== 'farm' || b.crop === opportunity.crop))) continue;
        if (this.city.treasury < this.quote(opportunity.type) + this.city.currency.price(100000)) continue;
        const lots = this.city.development.plots.filter(p => automaticBuildingSize(opportunity.type,p) && p.ownerId === 'treasury' && !p.buildingId && !p.projectId && (opportunity.type === 'farm' ? this.city.development.isFarmPlot(p) : p.width <= 32 && p.depth <= 32 && (['quarry', 'iron_mine', 'bauxite_mine'].includes(opportunity.type) ? p.type === 'quarry' : !['quarry', 'farm'].includes(p.type))));
        const maxLots=Math.min(lots.length,6);
        for (let li=0;li<maxLots;li++) {
          const lot=lots[li];
          const project = this.city.development.beginProject('treasury', lot.id, opportunity.type, { crop: opportunity.crop, ...automaticBuildingSize(opportunity.type,lot), floors: urbanBusinessFloors(this.city,opportunity.type,lot.id,businessFloors(opportunity.type,lot.id)) });
          if (project) return true;
        }
      }
      return anyStarted;
    } finally {finishSiteSearch();nextStage(null);}
  }
  buySeeds(b) {
    if (!['farm','forestry','herb_farm','rubber_grove'].includes(b.type) || !b.active) return;
    b.seedStock??=0;if(b.seedStock>=8)return;
    if(b.type==='farm'&&b.crop?.startsWith('muda_')&&(b.inventory[b.crop]||0)>0){const n=Math.min(8-b.seedStock,b.inventory[b.crop]);b.inventory[b.crop]-=n;b.seedStock+=n;this.consumed[b.crop]+=n;this.produced.sementes+=n;this.recordGoods('cuttings-to-seedstock',b.crop,n,b.id,null);return;}
    const qty = Math.min(24 - b.seedStock, Math.floor(b.balance / this.goods.sementes.price), inventoryFree(b), Math.max(0, 12 - b.seedStock));
    const cost = qty * this.goods.sementes.price;
    if (qty > 0 && this.city.transfer(b.accountId, 'supplier', cost, 'Compra de sementes',{good:'sementes',quantity:qty})) { b.seedStock += qty; this.initialStock.sementes += qty; b.totalExpenses += cost; }
  }
  recordGoods(kind, good, quantity, from, to, details = {}) {
    const city=this.city,source=city.building(from),destination=city.building(to);
    const sourceLots=source?city.resources?.reconcileLots(source,good):null;
    if(sourceLots?.length&&!Object.hasOwn(details,'sourceLots'))details={...details,sourceLots};
    this.goodsLedger.push({ minute: this.city.minute, kind, good, quantity, from, to, ...details });
    if (this.goodsLedger.length > 2000) this.goodsLedger.shift();
    const project=typeof to==='string' && to.startsWith('project:')?city.development.projects.find(p=>p.id===to):null;
    const previous=city.history.lastGoodsEvent.get(`${from}:${good}`);
    const inputEvents=kind==='production' && destination ? destination.lastInputEventIds||[] : [];
    const entry=city.history.record('production',`${this.goods[good]?.label||good}: ${quantity} unidades / ${kind}${source?' / '+source.entity.properties.name:''}${destination?' → '+destination.entity.properties.name:''}.`,[source?.accountId,destination?.accountId,project?.accountId],
      {action:kind,good,quantity,fromBuildingId:source?.id,toBuildingId:destination?.id,buildingIds:[source?.id,destination?.id].filter(id=>id!=null),projectId:project?.id,relatedEventIds:[previous,...inputEvents].filter(id=>id!=null),...details});
    if(from!=null)city.history.lastGoodsEvent.set(`${from}:${good}`,entry.id);
    if(to!=null)city.history.lastGoodsEvent.set(`${to}:${good}`,entry.id);
    if(kind==='recipe-input' && source){source.lastInputEventIds??=[];source.lastInputEventIds.push(entry.id);if(source.lastInputEventIds.length>8)source.lastInputEventIds.shift();}
    return entry;
  }
  transferGoods(seller, buyer, good, quantity, unitPrice, {reserveBalance=0,partial=false} = {}) {
    if (!this.goods[good]) return false;
    const pendingBodies=this.city.justice?.bodies||[],funeralPriority=buyer?.type==='iml'&&pendingBodies.some(body=>['waiting','transporting','autopsy'].includes(body.status))||buyer?.type==='crematorium'&&pendingBodies.some(body=>['cremation-wait','cremation-transporting','cremating'].includes(body.status));
    const options=['townhall','popular_refectory'].includes(buyer.type)?{purpose:'public-meals'}:good==='girassol'&&buyer.type==='mill'?{purpose:'lighting-input'}:funeralPriority?{purpose:'funeral-procedure'}:{};
    const broker=this.businesses.find(b=>b.type==='domestic_trader'&&b.active&&!b.entity.destroyed&&b.accountId!==seller.accountId&&b.accountId!==buyer.accountId);
    options.reserveBalance=reserveBalance;
    // An unaffordable replenishment can use a smaller physical shipment. Every
    // attempt still passes through logistics, including freight and escrow.
    for(let amount=quantity;amount>=1;amount=partial&&amount>1?Math.floor(amount/2):0){
      if(broker&&PRIVATE_TYPES.has(seller.type)&&PRIVATE_TYPES.has(buyer.type)){const fee=Math.ceil(amount*unitPrice*.01);options.serviceFees=fee>0?[{amount:fee,accountId:broker.accountId}]:[];}
      const shipment=this.city.logistics.order(seller,buyer,good,amount,unitPrice,options);
      if(shipment)return shipment;
    }
    return false;
  }

  trade() {
    const businesses = this.businesses,importDepot=ensureImportDepot(this.city);
    for(const b of businesses)this.requestProductionResources(b);
    const goodKeys=Object.keys(this.goods);
    const composting=[];
    for(const b of businesses)if(b.type==='composting'&&b.inventory.adubo>0)composting.push(b);
    if(composting.length){
      for(const farm of businesses){
        if(farm.type!=='farm'||farm.inventory.adubo+(farm.incoming.adubo||0)>=4)continue;
        const seller=composting.find(b=>b.inventory.adubo>0);
        if(seller)this.transferGoods(seller,farm,'adubo',Math.min(4,seller.inventory.adubo),this.goods.adubo.price);
      }
    }
    const buyers=[],available={},batchDemand={},sellersByGood=new Map(),localMakers=new Set();
    const addSeller=(good,b)=>{let list=sellersByGood.get(good);if(!list)sellersByGood.set(good,list=[]);list.push(b);};
    const businessSet=new Set(businesses);
    for(const b of businesses){
      if(retailTypes.has(b.type)||b.type==='mill'||INDUSTRIES[b.type])buyers.push(b);
      const outputs=b.type==='farm'?[b.crop]:b.type==='mill'?['oleo']:b.type==='bakery'?['pao']:Object.keys({...INDUSTRIES[b.type]?.outputs,...b.resourceOutputs});
      for(const good of outputs){
        available[good]=(available[good]||0)+(b.inventory[good]||0);
        if(b.active&&!b.entity.destroyed)localMakers.add(good);
      }
      if(b.type==='farm'){if(b.inventory[b.crop]>0)addSeller(b.crop,b);}
      else if(b.type==='bakery'){if(b.inventory.pao>0)addSeller('pao',b);}
      else if(b.type==='mill'){if(b.inventory.oleo>0)addSeller('oleo',b);}
      else if(b.type==='kitchen'){for(const g of goodKeys)if(MEAL_COMPONENTS[g]&&b.inventory[g]>0)addSeller(g,b);}
      else if(b.type==='import_exporter'){for(const g of goodKeys)if(b.inventory[g]>0)addSeller(g,b);}
      else if(['market','greengrocer'].includes(b.type)){for(const g of goodKeys)if((b.inventory[g]||0)>0&&(this.accepts(b,g)||g==='oleo'||g==='pao'||edible.includes(g)))addSeller(g,b);}
      else{const out={...INDUSTRIES[b.type]?.outputs,...b.resourceOutputs};for(const g of Object.keys(out))if(b.inventory[g]>0)addSeller(g,b);}
    }
    for(const b of this.city.buildings){
      if(b.active&&!b.entity.destroyed&&(civicSpec(b)||justiceServiceSpec(b))&&!businessSet.has(b))buyers.push(b);
    }
    for(const b of buyers)for(const [good,n]of Object.entries(this.recipeInputs(b)))batchDemand[good]=(batchDemand[good]||0)+Math.max(0,(b.type==='boat_shop'?1:n*6)-(b.inventory[good]||0)-(b.incoming[good]||0)-(b.worldIncoming?.[good]||0)-(b.importIncoming?.[good]||0));
    let activeAgreements=null;
    if(this.supplyAgreements.length){
      activeAgreements=new Map();
      for(const r of this.supplyAgreements)if(r.until>this.city.minute)activeAgreements.set(`${r.sellerId}:${r.buyerId}:${r.good}`,r);
    }
    // Rotate equal bids. A scarce upstream stock serves one batch per factory
    // before any factory can reserve six batches and starve the other chains.
    const offset=(this.tradeCursor||0)%Math.max(1,buyers.length);this.tradeCursor=offset+1;
    const totalBuyers=buyers.length,tradeStart=performance.now();
    let tradeTimedOut=false;
    for (let bi=0;bi<totalBuyers&&!tradeTimedOut;bi++) {
      if(totalBuyers>30&&bi>0&&performance.now()-tradeStart>16){this.tradeCursor=(bi+offset)%totalBuyers;break;}
      const buyer=buyers[(bi+offset)%totalBuyers];
      const buyerPerson=this.city.relationships.businessPerson(buyer);
      const buyerInputs=this.recipeInputs(buyer);
      const isRetail=['market','greengrocer','bakery','restaurant'].includes(buyer.type);
      const retailAssort=(buyer.type==='market'||buyer.type==='greengrocer')?this.retailAssortment(buyer):null;
      for (const good of goodKeys) {
        if(totalBuyers>30&&performance.now()-tradeStart>16){this.tradeCursor=(bi+offset)%totalBuyers;tradeTimedOut=true;break;}
        if(!this.accepts(buyer, good))continue;
        if(this.city.resources?.definitions[good]?.resource)continue;
        if(good==='lixo' && buyer.type==='composting')continue;
        const batch=buyerInputs?.[good];
        const scarce=batch&&(available[good]||0)<(batchDemand[good]||0);
        const target = scarce?batch:buyer.type==='boat_shop'?1:buyer.type==='publisher'&&good==='papel'?Math.max(12,(buyer.bookPages||5)*3):buyer.type==='kitchen'?18:buyer.type==='restaurant'?6:retailAssort?(retailAssort.includes(good)?this.depotStockTarget(buyer,retailAssort.length):0):batch ? batch*6 : buyer.type === 'bakery' ? 24 : 18;
        const worldIncoming=buyer.worldIncoming?.[good]||0;
        const importIncoming=buyer.importIncoming?.[good]||0;
        if (buyer.inventory[good] + (buyer.incoming[good] || 0) + worldIncoming + importIncoming > target / 2) continue;
        let remaining = Math.max(0, target - buyer.inventory[good] - (buyer.incoming[good] || 0) - worldIncoming - importIncoming);
        const pool=sellersByGood.get(good),buyerDepot=WHOLESALE_DEPOT_TYPES.has(buyer.type);
        let sellers=[];
        if(pool){
          for(const b of pool)if(b!==buyer&&b.inventory[good]>0&&!(buyerDepot&&WHOLESALE_DEPOT_TYPES.has(b.type)))sellers.push(b);
        }
        if(sellers.length>1){
          const scored=sellers.map(s=>({s,depot:WHOLESALE_DEPOT_TYPES.has(s.type)?1:0,agree:activeAgreements?.has(`${s.id}:${buyer.id}:${good}`)?1:0,score:Math.hypot(s.door.x-buyer.door.x,s.door.y-buyer.door.y)+this.city.reputation.providerPenalty(s)+this.city.relationships.businessPenalty(buyerPerson,s)}));
          scored.sort((a,b)=>(b.agree-a.agree)||(a.depot-b.depot)||(a.score-b.score));
          sellers=scored.map(x=>x.s);
        }
        if(importDepot?.inventory[good]>0&&importDepotClaim(importDepot,buyer,good)>0)sellers.push(importDepot);
        if(sellers.length>1&&activeAgreements){
          sellers.sort((a,b)=>Number(activeAgreements.has(`${b.id}:${buyer.id}:${good}`))-Number(activeAgreements.has(`${a.id}:${buyer.id}:${good}`)));
        }
        // The long-term reserve protects dividends, not purchases of the very
        // stock that earns the next payroll. Keep an immediate wage buffer
        // while allowing a small firm to put its working capital to work.
        const reserve = buyer.workers.length * buyer.wage * 90;
        for (const seller of sellers) {
          const agreement=activeAgreements?.get(`${seller.id}:${buyer.id}:${good}`),unitPrice=seller===importDepot?0:agreement?.unitPrice??(seller.type==='import_exporter'?Math.ceil((seller.importedUnitPrice?.[good]||this.goods[good].price)*1.12):WHOLESALE_DEPOT_TYPES.has(seller.type)?Math.max(this.goods[good].price,Math.ceil((seller.inventoryUnitCost?.[good]||this.goods[good].price)*1.15)):this.goods[good].price);
          const quotedPrice=seller.playerPrices?.[good]>0?seller.playerPrices[good]:unitPrice;
          const quantity = Math.min(this.city.logistics.transportLimit(seller,buyer), inventoryFree(buyer), remaining, seller.inventory[good], seller===importDepot?importDepotClaim(importDepot,buyer,good):Infinity, quotedPrice?Math.max(0,Math.floor((buyer.balance-reserve)/quotedPrice)):Infinity);
          const shipment=quantity>0?this.transferGoods(seller,buyer,good,quantity,unitPrice,{reserveBalance:reserve,partial:true}):false;if(shipment){const deliveredQuantity=shipment.quantity;if(seller===importDepot){importDepot.claims[buyer.id][good]-=deliveredQuantity;shipment.importDepotClaim={buyerId:buyer.id,good,quantity:deliveredQuantity};}remaining-=deliveredQuantity;}
        }
        // Import only after checking local makers and their available stock. The
        // import price includes a substantial premium and still uses real freight.
        const hasLocalMakers=localMakers.has(good);
        const finishedVehicleStock=buyer.type==='cycle_assembler'?['bicicleta','bicicleta_carga','patinete'].reduce((n,type)=>n+(buyer.inventory[type]||0),0):0;
        const assemblerHasStarterStock=buyer.type==='cycle_assembler'&&finishedVehicleStock>=Math.max(12,Math.ceil((this.city.initialPopulation||this.city.citizens.length)/12));
        const canImport=!worldIncoming&&!importIncoming&&(batch||!hasLocalMakers||isRetail)&&remaining>0&&!assemblerHasStarterStock&&!['lixo','sementes','pedra'].includes(good);
        if(canImport&&inventoryFree(buyer)>0){
          const target=buyer,retailBuyer=isRetail,importReserve=reserve;
          const freightHeadroom=this.city.currency.price((this.city.world.width+this.city.world.height+24*4)*12),unitCost=Math.ceil(this.goods[good].price*EXTERNAL_TRADE_RULES.importPriceFactor)+Math.ceil(this.goods[good].price*(this.city.politics?.policy?.importTaxes?.[good]||0))+Math.ceil(this.goods[good].price*.03),affordable=retailBuyer?Math.floor(Math.max(0,target.balance-importReserve-freightHeadroom)/Math.max(1,unitCost)):24;
          const limit=Math.min(remaining,inventoryFree(target),BASE_SHIPMENT_LIMIT,affordable);
          if(limit>0&&target.balance>importReserve){const shipment=orderImport(this.city,target,good,limit,{reserveBalance:importReserve});if(shipment)remaining-=limit;}
        }
      }
    }
  }
  refillPopularRefectory() {
    const city=this.city,refectories=city.buildings.filter(b=>b.type==='popular_refectory'&&b.active&&!b.entity.destroyed),townhall=city.buildings.find(b=>b.type==='townhall'&&b.active&&!b.entity.destroyed),publicStores=refectories.length?refectories:townhall?[townhall]:[];
    const foodGoods=[...new Set([...edible,...INDUSTRIAL_FOODS,'pao'])];
    if(this.publicFoodReserveRevision!==2){
      const expected=Math.max(city.initialPopulation||0,city.citizens.length)*ECONOMY_RULES.mealUnits*ECONOMY_RULES.initialMealsPerCitizen,recorded=this.initialStock.pao||0,holder=refectories[0]||city.buildings.find(b=>b.type==='townhall'&&!b.entity.destroyed);
      if(holder&&expected>recorded){holder.inventory.pao=(holder.inventory.pao||0)+expected-recorded;this.initialStock.pao=expected;city.log('Reserva municipal de alimentos restaurada após atualização da economia.','economy',[],{kind:'public-food-reserve-migrated',buildingId:holder.id,quantity:expected-recorded});}
      else if(holder&&expected<recorded){const excess=Math.min(holder.inventory.pao||0,Math.max(0,(holder.inventory.pao||0)-expected));if(excess){holder.inventory.pao-=excess;this.initialStock.pao=Math.max(0,recorded-excess);city.log('Estoque inicial de pão reduzido para dois dias de refeições.','economy',[],{kind:'public-food-reserve-reduced',buildingId:holder.id,quantity:excess});}}
      if(holder)this.publicFoodReserveRevision=2;
    }
    const businesses=this.businesses;
    for(const store of publicStores){
      // Older saves could put the full multi-week reserve in a small refectory,
      // leaving inventoryFree() at zero and permanently disabling replenishment.
      if(inventoryUsed(store)>store.inventoryCapacity)store.inventoryCapacity=inventoryUsed(store)+256;
      let orders=0;
      while(orders<64){
        const incoming=Object.values(store.incoming||{}).reduce((n,q)=>n+q,0)+Object.values(store.worldIncoming||{}).reduce((n,q)=>n+q,0)+Object.values(store.importIncoming||{}).reduce((n,q)=>n+q,0),stored=Object.entries(store.inventory).reduce((n,[g,q])=>n+(foodGoods.includes(g)?q:0),0),target=Math.max(city.initialPopulation||0,city.citizens.length)*ECONOMY_RULES.mealUnits*ECONOMY_RULES.initialMealsPerCitizen,missing=Math.floor(Math.min(store.inventoryCapacity-stored-incoming,target-stored-incoming));
        if(missing<1||inventoryFree(store)<1)break;
        const local=[],depot=city.economy.importDepot;
        for(const good of foodGoods){
          if(!this.accepts(store,good))continue;
          const claim=importDepotClaim(depot,store,good);if(!(store.worldIncoming?.[good])&&!(store.importIncoming?.[good])&&depot?.inventory[good]>0&&claim>0)local.push({seller:depot,good,price:0,available:Math.min(depot.inventory[good],claim)});
          for(const seller of businesses){
            const isProducer=seller.type==='farm'&&seller.crop===good||seller.type==='bakery'&&good==='pao'||seller.type==='kitchen'&&Object.hasOwn(INDUSTRIES.kitchen.outputs,good)||Object.hasOwn(INDUSTRIES[seller.type]?.outputs||{},good);
            const isLocalRetail=(seller.type==='market'||seller.type==='greengrocer')&&!seller.importedUnitPrice?.[good];
            if((!isProducer&&!isLocalRetail)||seller.inventory[good]<1||city.findPath(seller.door,store.door,{copy:false})===null)continue;
            const agreement=this.supplyAgreements.find(a=>a.sellerId===seller.id&&a.buyerId===store.id&&a.good===good&&a.until>city.minute),price=agreement?.unitPrice??this.goods[good].price;
            local.push({seller,good,price,available:seller.inventory[good],retailPenalty:isProducer?0:1});
          }
        }
        local.sort((a,b)=>a.price-b.price||(a.retailPenalty||0)-(b.retailPenalty||0)||b.available-a.available||a.seller.id-b.seller.id);
        let purchase=local[0]||null,quantity=0;
        if(purchase)quantity=Math.min(missing,purchase.available,inventoryFree(store),purchase.seller===depot?purchase.available:BASE_SHIPMENT_LIMIT);
        else {
          const importCost=good=>this.goods[good].price*EXTERNAL_TRADE_RULES.importPriceFactor+Math.ceil(this.goods[good].price*(city.politics?.policy?.importTaxes?.[good]||0));
          const good=foodGoods.filter(g=>this.accepts(store,g)&&!(store.worldIncoming?.[g])&&!(store.importIncoming?.[g])).sort((a,b)=>importCost(a)-importCost(b))[0];if(!good)break;
          purchase={good,price:Math.ceil(this.goods[good].price*EXTERNAL_TRADE_RULES.importPriceFactor)};quantity=Math.min(missing,10000,inventoryFree(store));
        }
        if(quantity<1)break;
        let fee=city.currency.price(Math.max(120,(city.world.width+city.world.height+quantity*4)*12)*1.5);
        if(purchase.seller===depot)fee=0;
        else if(purchase.seller){const route=city.findPath(purchase.seller.door,store.door);if(route===null)break;fee=Math.ceil(city.currency.price(Math.max(120,(route.length+quantity*4)*12))*1.5);}
        else fee+=Math.ceil(this.goods[purchase.good].price*quantity*((city.politics?.policy?.importTaxes?.[purchase.good]||0)+.03));
        const cost=quantity*purchase.price+fee;let treasury=city.accounts.get('treasury')?.balance||0;
        if(treasury<cost){ensureExternalAccount(city,'supplier','Economia externa');city.transfer('supplier','treasury',cost-treasury,'Crédito internacional para abastecimento alimentar',{essential:true,good:purchase.good,quantity,buildingId:store.id});treasury=city.accounts.get('treasury')?.balance||0;}
        if(treasury<cost)break;
        if(store.type!=='townhall'&&!city.transfer('treasury',store.accountId,cost,'Verba para abastecimento do refeitório popular',{buildingId:store.id,good:purchase.good,quantity,essential:true}))break;
        if(purchase.seller===depot){
          if(!city.transfer(depot.accountId,store.accountId,0,'Abastecimento municipal do refeitório',{buildingId:store.id,good:purchase.good,quantity,essential:true}))break;
          depot.inventory[purchase.good]-=quantity;store.inventory[purchase.good]=(store.inventory[purchase.good]||0)+quantity;depot.claims[store.id][purchase.good]-=quantity;this.recordGoods('public-food-distribution',purchase.good,quantity,depot.id,store.id);orders++;continue;
        }
        const shipment=purchase.seller?this.transferGoods(purchase.seller,store,purchase.good,quantity,purchase.price):orderImport(city,store,purchase.good,quantity,{purpose:'public-meals'});
        if(!shipment){if(store.type!=='townhall')city.transfer(store.accountId,'treasury',cost,'Estorno de compra de alimentos não contratada',{buildingId:store.id,good:purchase.good,quantity});break;}
        if(purchase.seller===depot){depot.claims[store.id][purchase.good]-=quantity;shipment.importDepotClaim={buyerId:store.id,good:purchase.good,quantity};}
        orders++;
      }
    }
  }
  inventory(b) { if (!b) return 0; return edible.reduce((sum, good) => sum + b.inventory[good], 0) + b.inventory.pao; }
  consumerUnitPrice(b, good) {
    const acquired=b?.inventoryUnitCost?.[good],rate=taxRate(this.city,taxCategory(good));
    return Math.ceil(Math.max(this.goods[good]?.price||0,Number.isFinite(acquired)?acquired*1.35*(1+rate):0));
  }
  mealPrice(b, inputs, margin = 1.35) {
    const rate=taxRate(this.city,'food');let marketValue=0,acquiredValue=0;
    for(const [good,quantity] of Object.entries(inputs)){
      const value=this.goods[good]?.price||0,acquired=b?.inventoryUnitCost?.[good];
      marketValue+=value*quantity;
      acquiredValue+=(Number.isFinite(acquired)?Math.max(0,acquired)*(1+rate):value)*quantity;
    }
    return Math.ceil(Math.max(marketValue,acquiredValue)*margin);
  }
  mealTaste(c, offer) {
    if (!c || !offer) return 0;
    const preferences = c.foodPreferences || {};
    const ingredients = Object.keys(offer.ingredients || Object.assign({},...Object.keys(offer.inputs||{}).map(g=>MEAL_COMPONENTS[g]?.ingredients||{[g]:1})));
    return ((preferences[offer.good] || 0) + ingredients.reduce((sum, g) => sum + (preferences[g] || 0), 0)) / (ingredients.length + 1);
  }
  mealScore(c, b) {
    const offer = this.mealOffer(b, c);
    if (!offer || offer.price > (this.city.accounts.get(this.city.payerFor(c))?.balance || 0)) return Infinity;
    const choice=Math.min(1,Math.max(0,(c.needs.food-10)/30));
    const cash=this.city.accounts.get(this.city.payerFor(c))?.balance||0,wealth=Math.min(1,cash/Math.max(1,this.city.currency.price(12000))),priceSensitivity=(.65+(c.traits?.frugality??.5)*.7)*(1-wealth*.8),restaurantBonus=b.type==='restaurant'?wealth*10:0;
    // Keep the free meal as the easy choice for families receiving assistance.
    // Residents who can pay should give nearby private grocers a fair chance
    // to win customers instead of routing every meal through the public hall.
    const paidPublicMeal=['popular_refectory','townhall'].includes(b.type)&&this.city.welfare&&!this.city.welfare.mealAssistanceEligible(c)?24:0;
    const depotPenalty=isWholesaleDepot(this.city,b)&&this.streetMarketVendors().length>0?16:0;
    return Math.hypot(b.door.x - c.entity.x, b.door.y - c.entity.y) + paidPublicMeal + depotPenalty - advertisementPreferenceBonus(this.city,c,b.id,10) + choice*(offer.price / Math.max(1, this.city.currency.price(100)) * priceSensitivity - this.mealTaste(c, offer) * 45 - restaurantBonus + this.city.reputation.providerPenalty(b) + this.city.relationships.businessPenalty(c,b));
  }
  enjoyMeal(c, offer, showBillboard = true) {
    const taste = this.mealTaste(c, offer);
    c.lastMealTaste = taste;
    if(showBillboard)c.lastMealEvent = { sequence: (c.lastMealEvent?.sequence || 0) + 1, minute: this.city.minute };
    c.mood = Math.max(-25, Math.min(25, (c.mood || 0) + taste * 8));
  }
  mealOffer(b, citizen = null) {
    if (!b?.active || b.entity.destroyed || (!retailTypes.has(b.type) && !['townhall','farm','popular_refectory','jail'].includes(b.type) && INDUSTRIES[b.type]?.category !== 'food')) return null;
    const packed=b.type==='jail'||b.type==='restaurant'?null:preparedOffer(this,b,citizen,true);if(packed)return this.city.welfare.mealContribution(b,citizen,packed);if(b.type==='kitchen')return null;
    const free=b.type==='townhall'||b.type==='popular_refectory'||b.type==='jail',cash=citizen?(this.city.accounts.get(this.city.payerFor(citizen))?.balance||0):Infinity;
    let details=null,bestScore=-Infinity;
    for(const option of mealOptions(this.recipes)){
      if(b.type==='restaurant'&&option.good.startsWith('single_'))continue;
      if(!option.entries.every(([g,n])=>(b.inventory[g]||0)>=n))continue;
      const optionCost=this.mealPrice(b,option.inputs,b.type==='restaurant'?1.6:1.35);
      if(citizen&&!free&&optionCost>cash)continue;
      const score=option.quality+(citizen?this.mealTaste(citizen,option)*10:0);
      if(score>bestScore){bestScore=score;details=option;}
    }
    if(!details){if(b.type==='restaurant')return null;const fallback=this.foodOffer(b);return fallback?this.city.welfare.mealContribution(b,citizen,{...fallback,inputs:{[fallback.good]:fallback.quantity},quality:1}):null;}
    const quality = details.quality + (b.mealQuality || 0) - 1;
    const restaurantPrice=this.mealPrice(b,details.inputs,b.type==='restaurant'?1.6:1.35);
    return this.city.welfare.mealContribution(b,citizen,{ good: details.good, label:details.label||details.good, quantity: 1, inputs: details.inputs, quality, price: free ? 0 : restaurantPrice });
  }
  foodOffer(b) {
    const goods = b.type === 'bakery' ? ['pao'] : [...edible, 'pao'];
    const good = goods.filter(g => b.inventory[g] >= (MEAL_COMPONENTS[g]?1:ECONOMY_RULES.mealUnits)).sort((a, c) => b.inventory[c] - b.inventory[a])[0];
    return good ? { good, quantity: MEAL_COMPONENTS[good]?1:ECONOMY_RULES.mealUnits, price: b.type === 'townhall' || b.type === 'popular_refectory' ? 0 : this.mealPrice(b,{[good]:MEAL_COMPONENTS[good]?1:ECONOMY_RULES.mealUnits}) } : null;
  }
  consumeMeal(c, b) {
    const baseOffer=this.mealOffer(b,c),offer=baseOffer&&{...baseOffer,quality:(baseOffer.quality||1)+(c.indoorLocation?.roomType==='dining'?.5:0)}; if (!offer) { this.failedMeals++; if (b) b.stockouts++; return false; }
    if (!this.city.transfer(this.city.payerFor(c), b.accountId, offer.price, `Serviço: Alimentação (${offer.label||GOODS[Object.keys(offer.inputs)[0]]?.label||offer.good})`,{good:offer.good,quantity:offer.quantity||1})) return false;
    for (const [good, amount] of Object.entries(offer.inputs)) { b.inventory[good] -= amount; this.consumed[good] += amount; this.recordGoods('consumption', good, amount, b.id, c.id); }
    this.city.history.record('sale',`Refeição: ${c.entity.properties.name} consumiu ${offer.label||offer.good} em ${b.entity.properties.name}.`,[c.accountId,b.accountId],{amount:offer.price,meal:offer.label||offer.good,ingredients:{...(offer.ingredients||offer.inputs)},consumedProducts:{...offer.inputs},quality:offer.quality});
    this.enjoyMeal(c, offer);
    c.lastMealQuality = offer.quality;
    // Every meal must satisfy hunger. Quality changes how satisfying the
    // meal is, but a simple bread meal still restores a meaningful amount.
    if (c.task !== 'caregiving') c.needs.food = Math.min(100, c.needs.food + 26 + offer.quality * 4);
    b.lastSaleAt = this.city.minute;
    return true;
  }
  farmWork(b,c){
    if(!c||c.entity.destroyed||isVerticalFarm(b)&&!canFarmVertically(b.crop))return false;
    if(b.farmRelocationProjectId)return false;
    if(this.city.substances&&!this.city.substances.canFarm(b))return false;
    b.lastSubstanceGrowerSkill=c.skills.agriculture;if(b.substanceIllegalCultivation)c.lastSubstanceCrime={kind:'substanceCultivation',good:b.crop,minute:this.city.minute,buildingId:b.id};
    this.buySeeds(b);
    let cells,offset=0,best=null;
    search: for(const field of b.fields){
      if(b.crop==='girassol'&&field.sunflowerBoostVersion!==1){field.yield=Math.max(1,Math.floor((field.yield||field.area||12)*4));field.requiredLabor=Math.max(1,Math.ceil((field.requiredLabor||ECONOMY_RULES.farmLabor)*.65));field.sunflowerBoostVersion=1;}
      const area=field.area||12,units=field.unitIds?field.unitIds.map(id=>this.city.units.get(id)).filter(Boolean):(cells??=farmCells(b)).slice(offset,offset+area);offset+=area;if(!units.length)continue;
      const required=field.requiredLabor||ECONOMY_RULES.farmLabor,quota=required/units.length;
      if(field.plantedAt===null&&(b.farmRelocationWaiting||b.seedStock<Math.ceil(area/3)||b.inventory[b.crop]>=Math.max(36,b.fields.length*18)))continue;
      field.cellLabor??=units.map(()=>Math.min(quota,(field.labor||0)/units.length));field.harvestedCells??=units.map(()=>false);
      const mature=field.plantedAt!==null&&(this.city.minute-field.plantedAt)*(field.growthMultiplier||1)>=CROPS[b.crop].grow&&field.labor>=required;
      for(let index=0;index<units.length;index++){
        const harvest=mature&&!field.harvestedCells[index],cultivate=field.cellLabor[index]<quota-.00001;
        if(!harvest&&!cultivate)continue;
        const unit=units[index];
        if(unit.farmWorkerId!=null&&unit.farmWorkerId!==c.id){
          const worker=this.city.accounts.get(`citizen:${unit.farmWorkerId}`);
          if(worker&&!worker.entity.destroyed&&worker.id!==c.id&&(worker.task==='work'||worker.task==='manage')&&worker.workCell?.unitId===unit.id)continue;
        }
        // Finish a cell already reached, otherwise harvest ripe crops first and
        // seed unused fields before repeatedly cycling the first field.
        const priority=unit.id===c.workCell?.unitId?0:harvest?1:field.plantedAt===null?2:3;
        const distance=Math.abs(b.entity.x+unit.x+.5-c.entity.x)+Math.abs(b.entity.y+unit.y+.5-c.entity.y)+Math.abs((unit.z||0)-(c.indoorLocation?.floor||0))*2;
        if(!best||priority<best.priority||priority===best.priority&&distance<best.distance)best={field,units,unit,index,required,quota,area,priority,distance};
        if(priority===0)break search;
      }
    }
    if(!best)return false;
    const {field,units,unit,index,required,quota,area}=best,old=this.city.units.get(c.workCell?.unitId);
    if(old?.farmWorkerId===c.id&&old!==unit)old.farmWorkerId=null;unit.farmWorkerId=c.id;
    if(isVerticalFarm(b)?!activityRoomReady(this.city,c,b,unit,'workspace'):!outdoorCellReady(this.city,c,b,unit))return true;
    if(field.plantedAt===null){const seeds=Math.ceil(area/3);if(b.seedStock<seeds)return false;b.seedStock-=seeds;field.plantedAt=this.city.minute;field.establishedAt??=this.city.minute;field.labor=0;field.cellLabor=units.map(()=>0);field.harvestedCells=units.map(()=>false);field.harvestedQuantity=0;field.growthMultiplier=1;field.fertilized=false;
      if(b.inventory.adubo>0){b.inventory.adubo--;this.consumed.adubo++;field.growthMultiplier=1.5;field.fertilized=true;this.recordGoods('fertilizing','adubo',1,b.id,null);field.labor=Math.min(required,30);field.cellLabor=units.map(()=>field.labor/units.length);}
      this.consumed.sementes+=seeds;this.recordGoods('sowing','sementes',seeds,b.id,null);
    }
    if(field.cellLabor[index]<quota-.00001){const labor=Math.min(quota-field.cellLabor[index],(1+c.skills.agriculture/60+(c.toolUntil>this.city.minute?.3:0))*workEfficiency(c,b));field.cellLabor[index]+=labor;field.labor=Math.min(required,field.labor+labor);if(required-field.labor<.00001)field.labor=required;c.action=`Cultivando célula ${unit.x+1}, ${unit.y+1}`;return true;}
    return this.harvest(b,field,index);
  }

  harvest(b,field,cellIndex=null){
    const baseYield=field.yield||ECONOMY_RULES.farmBatch,agricultureSkill=this.city.politics?.secretaries?.find(row=>row.officeId==='environment')?.skill||0,total=baseYield+Math.floor(baseYield*Math.min(.2,agricultureSkill*.002)),perCell=cellIndex==null?total:Math.floor(total*(cellIndex+1)/field.cellLabor.length)-Math.floor(total*cellIndex/field.cellLabor.length);
    if(inventoryFree(b)<perCell||field.plantedAt===null||field.labor<(field.requiredLabor||ECONOMY_RULES.farmLabor)||(this.city.minute-field.plantedAt)*(field.growthMultiplier||1)<CROPS[b.crop].grow||cellIndex!=null&&field.harvestedCells[cellIndex])return false;
    b.inventory[b.crop]+=perCell;this.produced[b.crop]+=perCell;this.recordGoods('harvest',b.crop,perCell,null,b.id);
    this.city.substances?.harvest(b,b.crop,perCell);
    if(cellIndex!=null){field.harvestedCells[cellIndex]=true;field.harvestedQuantity=(field.harvestedQuantity||0)+perCell;if(!field.harvestedCells.every(Boolean))return true;}
    this.city.log(`${b.entity.properties.name} colheu ${total} unidades de ${CROPS[b.crop].label.toLowerCase()}.`,'production',[b.ownerId],{kind:'harvest',buildingId:b.id,crop:b.crop,quantity:total});
    field.plantedAt=null;field.labor=0;field.cellLabor=null;field.harvestedCells=null;field.harvestedQuantity=0;field.growthMultiplier=1;field.fertilized=false;return true;
  }

  industrialWork(b,c,spec) {
    if(this.city.substances&&!this.city.substances.canProduce(b))return false;
    if(b.type==='paper_mill')spec={...spec,inputs:paperMillInputs(this.city,b)};
    if(b.type==='tobacco_workshop'){const cannabis=this.city.substances?.law('cannabis')?.regime!=='prohibited'&&(b.inventory.flor_cannabis||0)>=2&&((b.inventory.cannabis||0)<(b.inventory.tabaco||0)||b.inventory.folha_tabaco<6);spec={...spec,inputs:cannabis?{flor_cannabis:2,papel:1}:{folha_tabaco:6,papel:1},outputs:cannabis?{cannabis:2}:{tabaco:12}};if(this.city.substances?.law(cannabis?'cannabis':'tabaco')?.regime==='prohibited')return false;}
    if(['cycle_assembler','skate_workshop','shipyard'].includes(b.type))return this.city.vehicles.assemblyWork(b,c);
    if(b.type==='boat_workshop')return this.city.vehicles.boatWorkshopWork(b,c);
    if(b.type==='cycle_workshop')return this.city.vehicles.garageWork(b,c);
    if(b.type==='vehicle_wash')return this.city.vehicles.washWork(b,c);
    if(b.type==='cycle_shop')return Object.keys(INDUSTRIES.cycle_shop.inputs).some(g=>b.inventory[g]>0);
    if(b.type==='boat_shop')return ['canoe','launch','ferry','cargo'].some(g=>b.inventory[g]>0);
    if(b.type==='sports_shop')return b.inventory.capacete>0;
    if(b.type==='bicycle_rental')return [...this.city.vehicles.units.values()].some(v=>v.active&&v.ownerAccountId===b.accountId);
    if(b.type==='clothing_store')return b.inventory.roupas>0;
    if(b.type==='composting'&&(b.inventory.fezes||0)<4&&b.inventory.lixo>=4)spec={...spec,inputs:{lixo:4},outputs:{adubo:2}};
    if(b.type==='laundromat')return b.inventory.sabao>0;
    if(b.type==='barber')return true;
    if(['road_paving','road_maintenance'].includes(b.type))return false;
    if(b.type==='thrift_store'){
      const garment=b.garments?.find(g=>(g.dirt||0)>=8);if(!garment||b.inventory.sabao<1)return false;
      b.laundryLabor=(b.laundryLabor||0)+(1+(c.skills.commerce||0)/80)*workEfficiency(c,b);
      if(b.laundryLabor>=spec.labor){b.laundryLabor-=spec.labor;b.inventory.sabao--;this.consumed.sabao++;this.recordGoods('laundry-soap','sabao',1,b.id,null);washGarment(garment,this.city.minute,b.entity.properties.name);this.city.log(`${b.entity.properties.name} lavou uma peça usada para revenda.`, 'economy',[b.ownerId],{kind:'thrift-garment-cleaned',buildingId:b.id,garmentId:garment.garmentId});}
      return true;
    }
    if(b.type==='newsroom'){if(b.officialJournal&&!this.city.officialJournal.pending)return false;const pages=b.officialJournal?4:3+(b.id+this.city.day)%3;spec={...spec,inputs:{papel:pages},outputs:{jornais:1}};if((b.newsPrintedDay===this.city.day?b.newsCopies||0:0)>=Math.max(2,Math.ceil(this.city.citizens.length*.08)))return false;}
    if(b.type==='publisher'){
      const adDemand=advertisingPamphletDemand(this.city),pamphlet=b.inventory.panfletos<Math.min(96,Math.max(adDemand>0?4:2,b.inventory.livros,this.city.politics.campaigns.getMaterials().demand('panfletos')+adDemand)),pages=pamphlet?1:b.bookPages||5;
      spec={...spec,inputs:{papel:pages},outputs:{[pamphlet?'panfletos':'livros']:1},labor:pamphlet?3:18+pages*2};
    }
    if(b.type==='flagmaker'){
      const bannerDemand=(this.city.politics.campaigns.getMaterials().demand('faixas')||0)+advertisingBannerDemand(this.city);
      spec=b.inventory.faixas<bannerDemand||b.inventory.bandeiras>=b.inventory.faixas*1.5?{...spec,inputs:{tecido:2},outputs:{faixas:2},labor:Math.max(4,(spec.labor||12)-4)}:{...spec,inputs:{tecido:2,madeira:1},outputs:{bandeiras:2}};
    }
    if(b.type==='artisan')spec=b.inventory.carrinho<b.inventory.cesta/2?{...spec,inputs:{madeira:5,fibras:1},outputs:{carrinho:1}}:(b.inventory.porrete||0)<1&&((b.inventory.cesta||0)>0||(b.inventory.carrinho||0)>0)?{...spec,inputs:{madeira:3,fibras:2},outputs:{porrete:1}}:{...spec,inputs:{madeira:3,fibras:2},outputs:{cesta:2}};
    if(b.type==='toolmaker'){const armedDemand=this.city.citizens.some(person=>!person.entity.destroyed&&this.city.society.isAdult(person)&&!person.equipment?.weapon&&person.needs?.safety<42&&(person.traits?.riskTolerance??.5)>.94&&(person.skills?.combat||0)>=35),canMakeGarrucha=(b.inventory.ferro||0)>=4&&(b.inventory.tabuas||0)>=3;spec=armedDemand&&canMakeGarrucha&&(b.inventory.garrucha||0)<1?{...spec,inputs:{ferro:4,tabuas:3},outputs:{garrucha:1},labor:42}:(b.inventory.faca||0)<Math.max(1,(b.inventory.ferramentas||0)*.5)?{...spec,inputs:{ferro:1,tabuas:1},outputs:{faca:1},labor:20}:{...spec,inputs:{ferro:2,tabuas:1},outputs:{ferramentas:1}};}
    if(b.type==='fishmonger'){const good=Object.keys(FISH_SPECIES).filter(g=>(b.inventory[g]||0)>0).sort((a,d)=>b.inventory[d]-b.inventory[a])[0];if(!good)return false;spec={...spec,inputs:{[good]:1}};}
    if(b.type==='forestry')return this.city.nature.forestryWork(b,c);
    if(['fiber_farm','herb_farm'].includes(b.type) && this.city.minute<(b.replantingAt||0)+180) return false;
    if(b.type==='research_institute')return false;
    if(b.type==='bank') return this.city.bank.loans.some(l=>l.bankId===b.id && l.remaining>0) || [...this.city.bank.deposits.values()].some(a=>a.bankId===b.id);
    spec={...spec,inputs:this.city.resources?.industryInputs(b,spec.inputs)||spec.inputs};
    if (!Object.entries(spec.inputs).every(([g,n])=>b.inventory[g]>=n)) return false;
    const net=Object.values(spec.outputs).reduce((n,v)=>n+v,0)-Object.values(spec.inputs).reduce((n,v)=>n+v,0);
    if(inventoryFree(b)<Math.max(0,net) || Object.entries(spec.outputs).some(([g])=>b.inventory[g]>=(b.type==='paintworks'&&b.paintColorOrders?.length?180:48))) return false;
    // Mines must own actual rock deposits; other primary sites have finite extraction reserves.
    if(['iron_mine','bauxite_mine'].includes(b.type)) {
      const revision=this.city.world.revision||0;if(b.depositRevision!==revision||!b.deposits){b.deposits=quarryDeposits(this.city.world,b.entity.x,b.entity.y,b.width,b.depth);b.depositRevision=revision;}
      if(!b.deposits.length) return false;
      const reserves=b.type==='iron_mine'?(this.city.world.ironReserves??=new Map()):(this.city.world.bauxiteReserves??=new Map());
      const target=b.deposits.find(p=>(reserves.get(`${p.x},${p.y}`)??120)>0&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{
        const x=p.x+dx,y=p.y+dy;
        return this.city.walkable(x,y)&&this.city.findPath(c.entity,{x:x+.5,y:y+.5})!==null;
      }));
      if(!target){c.workCell=null;c.action='Aguardando acesso a uma reserva mineral';return false;}b.activeOre=target;
      const cell={id:`${b.id}:ore:${target.x}:${target.y}`,x:target.x-b.entity.x,y:target.y-b.entity.y,z:0};if(!outdoorCellReady(this.city,c,b,cell,true))return true;
    }
    if(['clay_pit','sand_pit'].includes(b.type) && (b.extractionReserve??=b.width*b.depth*120)<Object.values(spec.outputs)[0])return false;
    b.productionLabor=(b.productionLabor||0)+(1+(c.skills[spec.skill]||0)/80+(c.toolUntil>this.city.minute ? .3 : 0))*workEfficiency(c,b);
    if(b.productionLabor<spec.labor)return true;
    b.productionLabor-=spec.labor;
    const sourceFarmId=this.city.substances?.captureRecipeSources(b,spec),substanceQuality=this.city.substances?.recipeQuality(b,c,spec);this.city.substances?.consumedInputs(b,spec);
    this.city.resources?.recordProduction(b,spec.inputs,spec.outputs,c);
    for(const [g,n] of Object.entries(spec.inputs)){this.city.paint.discard(b,g,n);b.inventory[g]-=n;this.city.vehicles.discardComponents(b,g,n);this.consumed[g]+=n;if(g==='lixo')b.wasteProcessed=(b.wasteProcessed||0)+n;this.recordGoods('recipe-input',g,n,b.id,null);}
    for(const [g,n] of Object.entries(spec.outputs)){b.inventory[g]+=n;this.produced[g]+=n;if(b.type==='composting')b.compostProduced=(b.compostProduced||0)+n;this.recordGoods('production',g,n,null,b.id);}
    this.city.substances?.produced(b,spec,substanceQuality,sourceFarmId);
    this.city.vehicles.produced(b,spec.outputs);
    if(b.type==='paintworks')this.city.paint.produced(b,spec.outputs.tinta);
    if(b.type==='tailor')manufactureClothes(this.city,b,spec.outputs.roupas);
    if(b.type==='newsroom'){printNewspaper(this.city,b,spec.inputs.papel,c);if(b.newsPrintedDay!==this.city.day){b.newsPrintedDay=this.city.day;b.newsCopies=0;}b.newsCopies++;}
    if(b.type==='publisher')for(const [good,n] of Object.entries(spec.outputs))for(let i=0;i<n;i++)this.city.publications.stock(b,good,spec.inputs.papel);
    if(b.type==='composting')this.city.history.record('production',`Compostagem: ${Object.keys(spec.inputs).join(', ')} transformadas em adubo.`,[b.accountId],{good:'adubo',quantity:spec.outputs.adubo,inputs:{...spec.inputs}});
    if(['iron_mine','bauxite_mine'].includes(b.type)){const p=b.activeOre,key=`${p.x},${p.y}`,reserves=b.type==='iron_mine'?this.city.world.ironReserves:this.city.world.bauxiteReserves;reserves.set(key,(reserves.get(key)??120)-3);}
    if(['clay_pit','sand_pit'].includes(b.type)) b.extractionReserve-=Object.values(spec.outputs)[0];
    if(['forestry','fiber_farm','herb_farm'].includes(b.type)) b.replantingAt=this.city.minute;
    return true;
  }
  consumerOffer(c, b) {
    const price=good=>this.consumerUnitPrice(b,good);
    if(b?.type==='barber')return barberOffer(this.city,c,b);
    if(b?.type==='market'&&b.active&&!b.entity.destroyed&&(b.inventory.oleo||0)>0&&(c.inventory?.oleo||0)<1&&c.balance>=price('oleo'))return {good:'oleo',price:price('oleo')};
    if(b?.type==='laundromat'&&b.active&&!b.entity.destroyed&&(b.workers.length>0||b.ownerId)&&b.inventory.sabao>0&&(c.wardrobe||[]).some(g=>(g.dirt||0)>=12)){
      const laundryPrice=Math.max(this.city.currency.price(700),Math.ceil((b.inventoryUnitCost?.sabao||0)*1.35*(1+taxRate(this.city,taxCategory('sabao')))));
      return c.balance>=laundryPrice?{service:'laundry',good:'sabao',price:laundryPrice}:null;
    }
    if(b?.active&&!b.entity.destroyed&&['tailor','clothing_store','thrift_store'].includes(b.type))return clothingOffer(this.city,c,b);
    if(b?.active&&!b.entity.destroyed&&b.type==='newsroom')return newspaperOffer(this.city,c,b);
    if(b?.type==='sports_shop'&&b.active&&!b.entity.destroyed&&b.inventory.capacete>0&&c.needs.safety<80&&c.balance>=price('capacete'))return {good:'capacete',spec:INDUSTRIES.sports_shop,price:price('capacete')};
    if(b?.type==='toolmaker'&&b.active&&!b.entity.destroyed&&(b.inventory.garrucha||0)>0&&!c.equipment?.weapon&&c.needs.safety<42&&(c.traits?.riskTolerance??.5)>.94&&(c.skills?.combat||0)>=35&&this.city.society.isAdult(c)&&c.balance>=price('garrucha'))return {good:'garrucha',spec:INDUSTRIES.toolmaker,price:price('garrucha')};
    if(b?.type==='foundry'&&b.active&&!b.entity.destroyed&&(b.inventory.barra_ferro||0)>0&&!c.equipment?.weapon&&c.needs.safety<48&&(c.traits?.riskTolerance??.5)>.78&&c.balance>=price('barra_ferro'))return {good:'barra_ferro',spec:INDUSTRIES.foundry,price:price('barra_ferro')};
    if(b?.type==='toolmaker'&&b.active&&!b.entity.destroyed&&(b.inventory.faca||0)>0&&!c.equipment?.weapon&&c.needs.safety<55&&(c.traits?.riskTolerance??.5)>.72&&c.balance>=price('faca'))return {good:'faca',spec:INDUSTRIES.toolmaker,price:price('faca')};
    if(b?.type==='artisan'&&b.active&&!b.entity.destroyed){if((b.inventory.porrete||0)>0&&!c.equipment?.weapon&&c.needs.safety<65&&(c.traits?.riskTolerance??.5)>.62&&c.balance>=price('porrete'))return {good:'porrete',spec:INDUSTRIES.artisan,price:price('porrete')};const capacity=this.city.vehicles?.cargoCapacity(c)??carryCapacity(c),good=['carrinho','cesta'].find(g=>b.inventory[g]>0&&c.balance>=price(g)&&capacity<(g==='carrinho'?72:36));return good?{good,spec:INDUSTRIES.artisan,price:price(good)}:null;}
    const spec=INDUSTRIES[b?.type];
    if(!b?.active || b.entity.destroyed || !spec?.use) return null;
    if(b.type==='publisher'){const owned=this.city.publications.owned(c.accountId);const good=['livros','panfletos'].find(g=>b.inventory[g]>0&&c.balance>=price(g)&&!owned.some(d=>d.good===g&&d.entries.length<this.city.publications.capacity(d)));return good?{good,spec,price:price(good)}:null;}
    const domestic=spec.use.need==='shelter';
    const adStrength=domestic?0:advertisementImpressionStrength(this.city,c,b.id);
    const threshold=adStrength?Math.min(94,80+Math.round(adStrength*5)):80;
    if(domestic ? !c.homeUnitId : c.needs[spec.use.need]>=threshold) return null;
    const good=Object.keys(spec.outputs).find(g=>b.inventory[g]>0 && c.balance>=price(g) && (!domestic || (c.homeComfort?.[g]||0)<this.city.minute));
    return good ? {good,spec,price:price(good)} : null;
  }
  streetMarketVendors(){
    const city=this.city;if(city.hour<8||city.hour>=17||city.economy.streetMarketsDay!==city.day)return [];
    return (city.economy.streetMarkets||[]).flatMap(site=>(site.vendors||[]).map(vendor=>({site,vendor,business:city.building(vendor.businessId)}))).filter(row=>(row.vendor.lots?.some(l=>l.remaining>0&&city.building(l.businessId)?.active&&!city.building(l.businessId)?.entity?.destroyed)||(row.business?.active&&!row.business.entity.destroyed))&&Object.values(row.vendor.stock||{}).some(quantity=>quantity>0));
  }
  streetMarketMealOffer(c,vendor){
    if(!streetVendorReady(this,vendor))return null;
    const selection=vendorMealSelection(this,vendor,c),offer=selection?.offer;
    if(!offer||offer.price>(this.city.accounts.get(this.city.payerFor(c))?.balance||0))return null;
    return offer;
  }
  streetMarketMealScore(c,row){
    const {vendor}=row;if(!streetVendorReady(this,vendor))return Infinity;
    const selection=vendorMealSelection(this,vendor,c),offer=selection?.offer,b=selection?.originBusiness||row.business;
    if(!offer||!b||offer.price>(this.city.accounts.get(this.city.payerFor(c))?.balance||0))return Infinity;
    const choice=Math.min(1,Math.max(0,(c.needs.food-10)/30)),cash=this.city.accounts.get(this.city.payerFor(c))?.balance||0,wealth=Math.min(1,cash/Math.max(1,this.city.currency.price(12000))),priceSensitivity=(.65+(c.traits?.frugality??.5)*.7)*(1-wealth*.8),restaurantBonus=b.type==='restaurant'?wealth*10:0;
    const distance=Math.hypot(vendor.position.x-c.entity.x,vendor.position.y-c.entity.y),paidPublicMeal=['popular_refectory','townhall'].includes(b.type)&&this.city.welfare&&!this.city.welfare.mealAssistanceEligible(c)?24:0;
    return distance+paidPublicMeal-advertisementPreferenceBonus(this.city,c,b.id,10)+choice*(offer.price/Math.max(1,this.city.currency.price(100))*priceSensitivity-this.mealTaste(c,offer)*45-restaurantBonus+this.city.reputation.providerPenalty(b)+this.city.relationships.businessPenalty(c,b));
  }
  consumeStreetMarketMeal(c,row){
    const {site,vendor}=row||{},position=vendor?.position;
    if(!vendor||!position||Math.hypot(position.x-c.entity.x,position.y-c.entity.y)>2||!streetVendorReady(this,vendor))return false;
    const selection=vendorMealSelection(this,vendor,c),offer=selection?.offer,b=selection?.originBusiness;
    if(!offer||!b||offer.price>(this.city.accounts.get(this.city.payerFor(c))?.balance||0))return false;
    if(!this.city.transfer(this.city.payerFor(c),b.accountId,offer.price,`Serviço: Refeição na feira de rua (${offer.label||offer.good})`,{good:offer.good,quantity:offer.quantity||1,marketId:site.id,buildingId:b.id,gigId:vendor.gigId??null}))return false;
    if(selection.borrowed){
      for(const [good,amount]of Object.entries(offer.inputs)){this.consumed[good]+=amount;this.recordGoods('street-market-sale',good,amount,b.id,c.id,{marketId:site.id,vendorBusinessId:b.id,gigId:vendor.gigId});}
      consumeBorrowedLotSale(this,vendor,b,offer.inputs,offer.price);
    }else{
      for(const [good,amount]of Object.entries(offer.inputs)){b.inventory[good]-=amount;vendor.stock[good]-=amount;this.consumed[good]+=amount;this.recordGoods('street-market-sale',good,amount,b.id,c.id,{marketId:site.id,vendorBusinessId:b.id});}
      vendor.stockRevision=(vendor.stockRevision||0)+1;settleStreetVendorSale(this,vendor,offer.price,b);
    }
    this.city.history.record('sale',`Refeição: ${c.entity.properties.name} comprou ${offer.label||offer.good} na banca de ${b.entity.properties.name}.`,[c.accountId,b.accountId],{amount:offer.price,meal:offer.label||offer.good,ingredients:{...(offer.ingredients||offer.inputs)},consumedProducts:{...offer.inputs},quality:offer.quality,marketId:site.id,buildingId:b.id,gigId:vendor.gigId??null});
    this.enjoyMeal(c,offer);c.lastMealQuality=offer.quality;c.needs.food=Math.min(100,c.needs.food+26+offer.quality*4);c.lastMealAt=this.city.minute;b.lastSaleAt=this.city.minute;return true;
  }
  streetMarketConsumerOffer(c,vendor){
    if(!streetVendorReady(this,vendor))return null;
    return vendorConsumerSelection(this,vendor,c)?.offer||null;
  }
  buyConsumerGood(c,b,streetVendor=null) {
    if(b?.type==='barber')return !streetVendor&&advanceBarberVisit(this.city,c,b);
    const selection=streetVendor?vendorConsumerSelection(this,streetVendor,c):null;
    const offer=streetVendor?(streetVendorReady(this,streetVendor)?selection?.offer:null):this.consumerOffer(c,b);
    const sellerBusiness=streetVendor?(selection?.originBusiness||b):b;
    const salePoint=streetVendor?.position||sellerBusiness?.door;
    if(!offer || !sellerBusiness || streetVendor&&((!streetVendor.lots?.length&&streetVendor.businessId!==b.id)||Math.hypot(salePoint.x-c.entity.x,salePoint.y-c.entity.y)>2)||!streetVendor&&c.indoorLocation?.buildingId!==sellerBusiness.id&&Math.hypot(salePoint.x-c.entity.x,salePoint.y-c.entity.y)>2) return false;
    const {good,spec,price}=offer;
    if(offer.service==='laundry'){
      if(!this.city.transfer(c.accountId,sellerBusiness.accountId,price,'Lavagem de roupas',{good:'sabao',quantity:1}))return false;
      sellerBusiness.inventory.sabao--;this.consumed.sabao++;this.recordGoods('laundry-soap','sabao',1,sellerBusiness.id,null);const washed=washWardrobe(c,this.city.minute,sellerBusiness.entity.properties.name);
      if(washed){c.lastLaundryAt=this.city.minute;c.lastShoppingAt=this.city.minute;this.city.log(`${c.entity.properties.name} levou ${washed} peça(s) para lavar em ${sellerBusiness.entity.properties.name}.`,'economy',[c.id],{kind:'clothes-laundered',buildingId:sellerBusiness.id,quantity:washed});}
      return washed>0;
    }
    if(!this.city.transfer(c.accountId,sellerBusiness.accountId,price,`Serviço: Venda de ${this.goods[good].label}`,{good,quantity:1,gigId:streetVendor?.gigId??null}))return false;
    if(streetVendor&&selection?.borrowed){
      consumeBorrowedLotSale(this,streetVendor,sellerBusiness,{[good]:1},price);
    }else{
      sellerBusiness.inventory[good]--;if(streetVendor){streetVendor.stock[good]--;streetVendor.stockRevision=(streetVendor.stockRevision||0)+1;settleStreetVendorSale(this,streetVendor,price,sellerBusiness);}
    }
    const publication=['livros','panfletos','jornais'].includes(good),durable=publication||good==='roupas'||good==='oleo'||['porrete','barra_ferro','faca','garrucha','cesta','carrinho'].includes(good);if(!durable)this.consumed[good]++;this.recordGoods(streetVendor?'street-market-sale':durable?'durable-purchase':'household-consumption',good,1,sellerBusiness.id,c.id,streetVendor?{marketId:streetVendor.marketId,vendorBusinessId:sellerBusiness.id,gigId:streetVendor.gigId??null}:{});
    sellerBusiness.lastSaleAt=this.city.minute;
    if(good==='oleo'){c.inventory??={};c.inventory.oleo=(c.inventory.oleo||0)+1;return true;}
    if(good==='roupas'){const garmentHolder=selection?.borrowed&&selection.lot?.garments?{id:sellerBusiness.id,type:sellerBusiness.type,entity:sellerBusiness.entity,garments:selection.lot.garments}:sellerBusiness;buyClothes(this.city,c,garmentHolder,offer.garmentIndex);return true;}
    if(['porrete','barra_ferro','faca','garrucha'].includes(good)){c.inventory??={};c.inventory[good]=(c.inventory[good]||0)+1;equipCarriedWeapon(c,good,{boughtAt:this.city.minute,buildingId:sellerBusiness.id});return true;}
    if(good==='jornais'){const doc=this.city.publications.documents.get(offer.documentId);this.city.publications.move(doc,c.accountId);c.newspaperEditions??=[];c.newspaperEditions.push(doc.editionKey);c.newspaperEditions=c.newspaperEditions.slice(-32);this.city.publications.read(doc.id,c.id);return true;}
    if(good==='cesta'||good==='carrinho'){c.equipment??={};c.equipment[good]={boughtAt:this.city.minute,buildingId:sellerBusiness.id};if(good==='carrinho')this.city.vehicles?.activateProducedCart(sellerBusiness,c.accountId,sellerBusiness,price,'Compra pessoal em loja artesanal');return true;}
    c.needs[spec.use.need]=Math.min(100,c.needs[spec.use.need]+spec.use.boost);
    if(spec.use.need==='shelter'){c.homeComfort??={};c.homeComfort[good]=this.city.minute+7*1440;}
    if(good==='livros'||good==='panfletos'){this.city.publications.takeStock(sellerBusiness,c,good);this.practice(c,'management',60);}
    if(good==='ferramentas')c.toolUntil=this.city.minute+1440;
    return true;
  }
  householdPurchases() {
    for(const c of this.city.citizens.filter(c=>!c.entity.destroyed && this.city.society.isAdult(c) && c.id%24===this.city.hour)) {
      if(this.city.fastForward){const interval=this.city.fastForward2?120:60,spread=this.city.fastForward2?121:61;c.nextOptionalPurchaseAt??=this.city.minute+(c.id%spread);if(this.city.minute<c.nextOptionalPurchaseAt)continue;c.nextOptionalPurchaseAt=this.city.minute+interval+(c.id%spread);}
      const shop=this.businesses.find(b=>this.consumerOffer(c,b) && Math.hypot(b.door.x-c.entity.x,b.door.y-c.entity.y)<2);
      if(shop)this.buyConsumerGood(c,shop);
    }
  }
  productionWork(b, c) {
    const gig=c&&this.city.gigs?.get(c.informalJobId),contractor=!!(gig&&gig.serviceEffect==='production'&&gig.workerId===c.id&&gig.buildingId===b.id&&gig.status==='working'&&(c.task==='informal-service'||b.constructionKind==='open-air'&&c.task==='informal-frontage'));
    if(!c||!contractor&&(!['work','manage'].includes(c.task)||c.jobId!==b.id&&c.id!==b.ownerId&&!c.businessIds?.includes(b.id)))return false;
    if(b.type!=='botanical_processor'){const extraction=this.city.extraction?.work(b,c);if(extraction!==undefined)return extraction;}
    if(['builder','cycle_workshop'].includes(b.type)&&this.city.paint.work(b,c))return true;
    if(b.type==='fishery')return fishingWork(this.city,b,c);
    if(!['farm','quarry','iron_mine','bauxite_mine','forestry'].includes(b.type)&&!c.mechanicJob&&!c.washWorkId&&!workCellReady(this.city,c,b))return false;
    if(b.type==='botanical_processor')return this.city.extraction?.work(b,c)||false;
    if(b.type==='kitchen')return kitchenWork(this,b,c);
    if (INDUSTRIES[b.type]) return this.industrialWork(b,c,INDUSTRIES[b.type]);
    if (b.type === 'mill') {
      if (b.inventory.girassol < 1 || inventoryFree(b) < 1) return false;
      b.millingLabor = (b.millingLabor || 0) + workEfficiency(c,b);
      if (b.millingLabor >= 3) { b.millingLabor -= 3; b.inventory.girassol--; b.inventory.oleo++; this.consumed.girassol++; this.produced.oleo++; this.recordGoods('milling', 'oleo', 1, null, b.id); }
      return true;
    }
    if (b.type === 'mint') return this.city.currency.work(b, c);
    if (b.type === 'farm') return this.farmWork(b, c);
    if (b.type === 'builder') return this.city.development.work(this.city.development.projectFor(c, b), c);
    if (b.type === 'quarry') {
      if (this.city.world.map) { const revision = this.city.world.revision || 0; if (b.depositRevision !== revision) { b.deposits = quarryDeposits(this.city.world, b.entity.x, b.entity.y, b.width, b.depth); b.depositRevision = revision; } const deposits = b.deposits; const accessible=deposits.filter(p=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>this.city.walkable(p.x+dx,p.y+dy)));let deposit=accessible.find(p=>p.x===c.quarryTarget?.x&&p.y===c.quarryTarget?.y&&c.quarryTarget.buildingId===b.id&&this.city.minute<c.quarryTarget.until);if(!deposit&&accessible.length){deposit=accessible[(c.id+Math.floor(this.city.minute/60))%accessible.length];c.quarryTarget={x:deposit.x,y:deposit.y,buildingId:b.id,until:this.city.minute+60};} b.activeDeposit = deposit||null; }
      if (inventoryFree(b) < 1) return false;
      const deposit=b.activeDeposit,cell=deposit?{id:`${b.id}:deposit:${deposit.x}:${deposit.y}`,x:deposit.x-b.entity.x,y:deposit.y-b.entity.y,z:0}:b.units.find(u=>!['bathroom','dining'].includes(u.roomType));if(cell&&!outdoorCellReady(this.city,c,b,cell,true))return true;
      b.miningLabor = (b.miningLabor || 0) + (1 + c.skills.mining / 60)*workEfficiency(c,b);
      if (b.miningLabor >= 3) { b.miningLabor -= 3; b.inventory.pedra++; this.produced.pedra++; this.recordGoods('mining', 'pedra', 1, null, b.id); }
      return true;
    }
    if (b.type === 'paid_toilet') return this.city.minute - (b.lastToiletUseAt ?? -Infinity) < 3;
    if (b.type === 'recycler') return this.city.sanitation.recycle(b, c);
    if (b.type === 'carrier' || b.type === 'lamp_service' || b.type === 'cleaner' || b.type === 'waste_collector') return false;
    if (b.type === 'bakery') {
      if (b.inventory.trigo < 2 || b.inventory.pao >= 36 || inventoryFree(b) < 1) return false;
      b.bakingLabor += (1 + c.skills.baking / 60)*workEfficiency(c,b);
      if (b.bakingLabor >= 8) {
        b.bakingLabor -= 8; b.inventory.trigo -= 2; b.inventory.pao += 3;
        this.produced.pao += 3; this.consumed.trigo += 2;
        this.recordGoods('recipe-input', 'trigo', 2, b.id, null); this.recordGoods('baking', 'pao', 3, null, b.id);
      }
      return true;
    }
    return true;
  }
  hourly(phase = null) {
    // A direct call still performs a complete hour (tools and initialization).
    if (phase === null) { for (let i = 0; i < 14; i++) this.hourly(i); return; }
    switch (phase) {
      case 0: this.city.currency.hourly(); this.city.welfare.hourly(); break;
      case 1: this.city.lighting.hourly(); break;
      case 2:
        if(!this.city.profileDiagnostics){this.city.politics.hourly();break;}
        {const started=performance.now();this.city.politics.hourly();return {politicsMs:performance.now()-started};}
      case 3: this.assignHomes(); break;
      case 4:
        if(!this.city.profileDiagnostics){this.hire();break;}
        {const started=performance.now();this.hire();return {hireMs:performance.now()-started,hiring:this.lastHiringProfile};}
      case 5:
        if(!this.city.profileDiagnostics){this.city.development.updateHourly();break;}
        {const started=performance.now();this.city.development.updateHourly();return {developmentMs:performance.now()-started};}
      case 6: this.city.development.balanceContracts(); this.city.nature.hourly(); this.municipalPolicy(); break;
      case 7: if(reducedCadence(this.city,this,'freight-rebalance',120,120,this.city.buildings.length))this.city.logistics.rebalanceWaiting(); break;
      case 8: this.trade(); break;
      case 9: this.city.paint.hourly();updateClothes(this.city); updateCompanyUniforms(this.city); this.householdPurchases(); this.city.publications.hourly(); break;
      case 10: this.city.sanitation.hourly(); this.city.workMeals.purchase(); externalTradeHourly(this.city); tourismHourly(this.city); break;
      case 11:
        {const city=this.city,businesses=this.businesses,marketScarce=Object.values(this.market||{}).some(row=>row.demand>10&&row.stock<2),economySignature=`${city.buildings.length}:${businesses.length}:${city.citizens.length}:${city.development.projects.length}`,demandDue=reducedCadence(city,this,'economic-demand',120,180,economySignature),marketDue=reducedCadence(city,this,'market-prices',marketScarce?30:120,120,`${city.buildings.length}:${marketScarce}`),supplyDue=reducedCadence(city,this,'supply-chain-planning',120,240,`${city.buildings.length}:${city.development.projects.length}`);
        if(!city.profileDiagnostics){if(demandDue)this.updateDemand(true);if(marketDue)updateMarket(this);if(supplyDue)planSupplyChains(this);tradeSharesHourly(city);break;}
        const parts={};let started=performance.now();if(demandDue)this.updateDemand(true);parts.demandMs=performance.now()-started;started=performance.now();if(marketDue)updateMarket(this);parts.marketMs=performance.now()-started;started=performance.now();if(supplyDue)planSupplyChains(this);parts.supplyPlanMs=performance.now()-started;started=performance.now();tradeSharesHourly(city);parts.shareTradingMs=performance.now()-started;return parts;}
      case 12: {
        if(this.city.fastForward&&reducedCadence(this.city,this,'quarry-expansion',120,180,`${this.city.buildings.length}:${this.city.development.projects.length}:${this.city.quarryRevision||0}`))this.serviceInvestment.invest({types:['quarry']});
        if(!this.city.profileDiagnostics){this.city.vehicles.hourly();if(this.city.fastForward||this.city.hour%2===0)this.investInHousing();break;}
        const parts={};let started=performance.now();this.city.vehicles.hourly();parts.vehiclesMs=performance.now()-started;
        if(this.city.fastForward||this.city.hour%2===0){started=performance.now();this.investInHousing();parts.housingInvestmentMs=performance.now()-started;}
        return parts;
      }
      case 13: {
        if(!this.city.profileDiagnostics){if(this.city.fastForward||this.city.hour%2===0)this.invest();break;}
        const parts={};
        if(this.city.fastForward||this.city.hour%2===0){const started=performance.now();this.invest();parts.businessInvestmentMs=performance.now()-started;parts.businessSearch=this.lastInvestmentSearchProfile;}
        return parts;
      }
    }
  }
  daily() {
    this.city.bank.daily();
    for(const [key,value] of this.city.traffic) {if(value<2)this.city.traffic.delete(key);else this.city.traffic.set(key,value*.8);}
    this.municipalPolicy();
    for(const b of this.city.buildings)if(this.city.fiscal?.municipal(b))this.city.fiscal.distribute(b);
    for (const b of this.businesses) {
      const owner = this.citizen(b.ownerId);
      const reserve=this.city.fiscal?.businessReserve(b)??Math.max(this.city.currency.price(5000),b.workers.length*(b.wage||0)*480*7);
      if(b.balance<reserve&&owner&&owner.balance>this.city.welfare.subsistenceFloor(owner)+this.city.currency.price(2500))this.city.transfer(owner.accountId,b.accountId,Math.min(this.city.currency.price(10000),owner.balance-this.city.welfare.subsistenceFloor(owner)-this.city.currency.price(1500)),'Aporte emergencial do proprietário');
      if(b.equityShares?.length){if(b.balance>=reserve)distributeShareDividends(this.city,b);}
      else if(owner){
        const profit = Math.max(0, b.totalRevenue - b.totalExpenses - b.dividends),distributable = Math.min(Math.floor(profit * economicPolicy(this.city,'dividendPayout')), Math.max(0, b.balance - reserve)),plrPaid = distributeWorkerProfitShare(this.city, b, distributable),dividend = Math.max(0, distributable - plrPaid);
        if(dividend>0){const shares=(b.equityPartners||[{citizenId:owner.id,amount:1}]).filter(a=>this.citizen(a.citizenId)),total=shares.reduce((n,a)=>n+a.amount,0);for(const share of shares){const amount=Math.floor(dividend*share.amount/Math.max(1,total));if(amount&&this.city.transfer(b.accountId,`citizen:${share.citizenId}`,amount,'Distribuição de lucros por quota de capital'))b.dividends+=amount;}}
      }
      if(b.balance<reserve){
        b.financialDistressDays=(b.financialDistressDays||0)+1;
        if(!(b.shareOffers||[]).some(o=>o.status==='open')){
          const holders=equityShares(this.city,b).filter(s=>s.accountId!=='treasury'&&s.points>0).sort((a,z)=>z.points-a.points);
          const holder=holders.find(s=>s.accountId===`citizen:${b.ownerId}`)||holders[0],reserved=(b.shareOffers||[]).filter(o=>o.status==='open'&&o.sellerId===holder?.accountId).reduce((n,o)=>n+o.remaining,0),available=Math.max(0,(holder?.points||0)-reserved);
          const points=Math.min(available,b.financialDistressDays>=4?2000:500);
          if(holder&&points){const offer=this.offerShares(b.id,holder.accountId,points,{capitalRaise:true});if(offer&&typeof offer==='object')offer.valuation=Math.max(1,Math.floor(offer.valuation*Math.max(.55,.92-Math.max(0,b.financialDistressDays-1)*.04)));}
        }else if(b.financialDistressDays>=8){const offer=b.shareOffers.find(o=>o.status==='open'&&o.capitalRaise),holder=offer&&equityShares(this.city,b).find(s=>s.accountId===offer.sellerId);if(holder){const expansion=Math.max(0,holder.points-offer.remaining);offer.points+=expansion;offer.remaining+=expansion;offer.valuation=Math.max(1,Math.floor(offer.valuation*.8));offer.lastRepricedAt=this.city.minute;}}
      }else b.financialDistressDays=0;
    }
    // Daily listing decisions need only each owner's units. Keep their original
    // order, but avoid scanning the entire room registry for every adult.
    const unitsByOwner=new Map();
    for(const unit of this.city.units.values()){
      let units=unitsByOwner.get(unit.ownerId);if(!units)unitsByOwner.set(unit.ownerId,units=[]);units.push(unit);
    }
    for (const owner of this.city.citizens) if (!owner.entity.destroyed && this.city.society.isAdult(owner)) {
      for (const u of unitsByOwner.get(owner.accountId)||[]) if (u.ownerId === owner.accountId && ['residential', 'super_popular_housing', 'popular_housing', 'popular_luxury_housing', 'luxury_housing'].includes(this.city.building(u.buildingId)?.type) && u.id !== owner.homeUnitId) {
        if (u.tenantId) continue;
        // Owners choose liquidity or rental income according to reserves and preference.
        u.forSale = owner.balance < 2500 || owner.rentalPreference < .75;
        u.forRent = !u.forSale;
      }
    }
    this.investInHousing(); this.assignHomes(); this.updateDemand();
  }
  removeCitizen(c) {
    if (c.id === this.mayorId) this.mayorId = null;
    for (const b of this.businesses.filter(b => b.ownerId === c.id)) {
      b.ownerId = null; b.active = false;
      for (const id of b.workers) { const worker = this.citizen(id); if (worker) this.leaveJob(worker); }
      for (const u of b.units) { u.occupantId = null; u.forSale = true; }
      this.city.transfer(b.accountId, 'treasury', b.balance, 'Encerramento de empresa sem proprietário');
    }
  }
}

/** Equipment keeps the weapon in carried stock so trading and combat share one item. */
export function equipCarriedWeapon(c,good,details={}){
 if(!['porrete','barra_ferro','faca','garrucha'].includes(good)||!(c.inventory?.[good]>0))return false;
 c.equipment??={};c.storedWeaponEquipment??={};
 if(c.equipment.weapon)c.storedWeaponEquipment[c.equipment.weapon.good]=c.equipment.weapon;
 const weapon=good==='porrete'?{name:'Porrete de madeira',damage:2.4,range:1.8,durability:5}:good==='faca'?{name:'Faca de trabalho',damage:3.4,range:1.55,durability:4}:good==='garrucha'?{name:'Garrucha artesanal',damage:4.6,range:5.5,durability:6,kind:'firearm'}:{name:'Bastão de ferro',damage:3.1,range:1.75,durability:7};
 c.equipment.weapon=c.storedWeaponEquipment[good]||{good,...weapon,...details};return true;
}
