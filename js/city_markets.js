import {injuredCarryCapacity,injuryWorkFactor} from './city_injury_effects.js';
import { INDUSTRIES, MEAL_COMPONENTS, KITCHEN_RECIPES } from './city_industries.js';
import { inventoryFree } from './city_inventory.js';
import {isRoadAt} from './city_terrain.js?v=entrance-retaining-clearance-1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function carryCapacity(c){return injuredCarryCapacity(c,c?.equipment?.carrinho?72:c?.equipment?.cesta?36:24);}
const STREET_MERCHANT_TYPES=new Set(['market','greengrocer','bakery','restaurant','cycle_shop','clothing_store','sports_shop','thrift_store','pharmacy','artisan','publisher','farm','furniture','tailor','pottery','soapworks','toolmaker','juice_bar','brewery','shoemaker','jeweler','bar']);
const live=c=>!!c?.entity&&!c.entity.destroyed;
function hasStreetProducts(b){return STREET_MERCHANT_TYPES.has(b.type)||['services','food'].includes(INDUSTRIES[b.type]?.category);}
function nearRoad(city,x,y){return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>isRoadAt(city.world,x+dx,y+dy));}
function stallFootprintClear(city,site,position){
 const dx=site.x-position.x,dy=site.y-position.y,angle=Math.hypot(dx,dy)>.1?Math.atan2(dx,dy):0,cx=position.x+Math.sin(angle)*.1,cy=position.y+Math.cos(angle)*.1;
 for(const lx of [-.48,0,.48])for(const lz of [-.36,0,.36]){const x=cx+Math.cos(angle)*lx+Math.sin(angle)*lz,y=cy-Math.sin(angle)*lx+Math.cos(angle)*lz;if(isRoadAt(city.world,Math.floor(x),Math.floor(y)))return false;}
 return true;
}
function fairStock(economy,business){
 const stock={},available=Object.keys(business.inventory||{}).filter(good=>(business.inventory[good]||0)>0);
 let offered=available;
 if(['market','greengrocer'].includes(business.type))offered=economy.retailAssortment(business).filter(good=>available.includes(good));
 else if(business.type==='farm'&&business.crop)offered=available.filter(good=>good===business.crop);
 else if(business.type==='bakery')offered=available.filter(good=>good==='pao');
 else if(business.type==='restaurant'){
  const meal=economy.mealOffer(business);offered=meal?Object.keys(meal.inputs).filter(good=>available.includes(good)):[];
 }
 else if(INDUSTRIES[business.type]?.outputs)offered=Object.keys(INDUSTRIES[business.type].outputs).filter(good=>available.includes(good));
 for(const good of offered.slice(0,6))stock[good]=Math.min(business.inventory[good],['market','greengrocer'].includes(business.type)?6:business.type==='restaurant'?3:4);
 return stock;
}
function hasSaleableStreetStock(economy,business,stock){
 if(!business?.active||business.entity.destroyed)return false;
 const inventory=Object.fromEntries(Object.entries(stock||{}).map(([good,quantity])=>[good,Math.min(quantity,business.inventory[good]||0)]).filter(([,quantity])=>quantity>0));
 if(!Object.keys(inventory).length)return false;
 if(business.type==='market'&&inventory.oleo>0)return true;
 if(['farm','bakery','greengrocer','market','restaurant'].includes(business.type))return !!economy.mealOffer({...business,inventory});
 return true;
}
function prepareStreetMarkets(economy){
  const city=economy.city,owners=new Set(),vendors=[];
  for(const business of economy.businesses.filter(b=>b.active&&!b.entity.destroyed&&hasStreetProducts(b))){const owner=city.society.citizen(business.ownerId)||business.workers.map(id=>city.society.citizen(id)).find(live),stock=fairStock(economy,business);if(!live(owner)||owners.has(owner.id)||!hasSaleableStreetStock(economy,business,stock))continue;owners.add(owner.id);vendors.push({business,owner,stock});}
  economy.streetMarkets=[];economy.streetMarketsDay=city.day;
  for(const c of city.citizens)if(c.marketStall){c.marketStall=null;if(c.task==='market-vending'){c.task=null;c.targetId=null;c.path=[];}}
  if(vendors.length<2)return;
  const siteCount=Math.min(4,Math.floor(vendors.length/2),Math.max(1,Math.ceil(city.citizens.length/70)));
  const candidates=[...city.traffic.entries()].sort((a,b)=>b[1]-a[1]).map(([key,flow])=>{const [x,y]=key.split(',').map(Number);return{x:x+.5,y:y+.5,flow};});
  candidates.push({x:city.spawn.x,y:city.spawn.y,flow:0});
  const sites=[];for(const point of candidates){if(sites.length>=siteCount)break;if(!city.walkable(Math.floor(point.x),Math.floor(point.y))||sites.some(s=>Math.hypot(s.x-point.x,s.y-point.y)<8))continue;sites.push({...point,id:`${city.day}:${sites.length+1}`,vendors:[]});}
  if(!sites.length)return;
  const entrances=city.buildings.filter(b=>b.active&&!b.entity.destroyed&&b.door).map(b=>b.door),nearEntrance=(x,y)=>entrances.some(door=>Math.hypot(x-door.x,y-door.y)<2.25);
  vendors.sort((a,b)=>Number(a.business.type!=='market')-Number(b.business.type!=='market')||a.business.id-b.business.id);
  const occupied=new Set();
  for(const {business,owner,stock} of vendors){const site=sites.slice().sort((a,b)=>a.vendors.length-b.vendors.length||b.flow-a.flow)[0],slot=site.vendors.length,candidates=[];
    for(let radius=2;radius<=6;radius++)for(let step=0;step<24;step++){const angle=(slot*2.399963229728653+step*Math.PI/12),x=site.x+Math.cos(angle)*radius,y=site.y+Math.sin(angle)*radius,cx=Math.floor(x)+.5,cy=Math.floor(y)+.5,key=`${Math.floor(x)},${Math.floor(y)}`,position={x:cx,y:cy},road=isRoadAt(city.world,Math.floor(x),Math.floor(y));if(occupied.has(key)||[...occupied].some(other=>{const [ox,oy]=other.split(',').map(Number);return Math.hypot(cx-(ox+.5),cy-(oy+.5))<1.35;})||nearEntrance(cx,cy)||road||!city.walkable(Math.floor(x),Math.floor(y))||city.buildings.some(b=>!b.entity.destroyed&&x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth))continue;
      const roadside=nearRoad(city,Math.floor(x),Math.floor(y)),hasStall=STREET_MERCHANT_TYPES.has(business.type);if(hasStall&&!stallFootprintClear(city,site,position))continue;candidates.push({position,roadside,radius,step});}
    candidates.sort((a,b)=>Number(!a.roadside)-Number(!b.roadside)||a.radius-b.radius||a.step-b.step);const position=candidates[0]?.position||null;
    if(!position)continue;
    occupied.add(`${Math.floor(position.x)},${Math.floor(position.y)}`);
    const vendor={marketId:site.id,businessId:business.id,ownerId:owner.id,name:business.entity.properties.name,position,stock,stockRevision:0};
    site.vendors.push(vendor);owner.marketStall={marketId:site.id,businessId:business.id,position,until:city.minute+(17-city.hour)*60};if(['work','manage','work-wait'].includes(owner.task)){city.furniture.release(owner);owner.workWait=null;owner.task=null;owner.targetId=null;owner.path=[];owner.serviceQueue=null;}}
  economy.streetMarkets=sites;
  const vendorCount=sites.reduce((n,s)=>n+s.vendors.length,0);
  city.log(`Comerciantes abriram ${sites.length} feiras de rua nos pontos mais movimentados; ${vendorCount} bancas venderão parte do estoque de lojas locais.`, 'business',sites.flatMap(s=>s.vendors.map(v=>v.ownerId)),{kind:'street-markets-opened',markets:sites.map(s=>({id:s.id,x:s.x,y:s.y,traffic:s.flow,vendorIds:s.vendors.map(v=>v.businessId)}))});
}
export function streetMarketFor(economy,c){
  const stall=c?.marketStall;if(!stall||economy.city.minute>=stall.until||economy.city.hour<8||economy.city.hour>=17)return null;
  const site=economy.streetMarkets?.find(site=>site.id===stall.marketId),vendor=site?.vendors.find(vendor=>vendor.businessId===stall.businessId),business=economy.city.building(stall.businessId);
  if(!vendor||!hasSaleableStreetStock(economy,business,vendor.stock))return null;
  return stall;
}
export function discoverStreetMarket(economy,c,point){
  if(!live(c)||c.marketStall)return;
  const city=economy.city;
  for(const site of economy.streetMarkets||[])if(Math.hypot(point.x-site.x,point.y-site.y)<=2.6){
    c.knownAdvertisements??={};for(const vendor of site.vendors)c.knownAdvertisements[vendor.businessId]=Math.max(c.knownAdvertisements[vendor.businessId]||0,city.minute+3*1440);
    c.lastMarketDiscoveryAt=city.minute;return;
  }
}
export function updateMarket(economy){
  const city=economy.city,people=city.citizens.filter(c=>!c.entity.destroyed),firms=economy.businesses;
  economy.market??={};
  // Gather values shared by every good once. The old per-good reductions
  // walked all businesses, projects, and building inventories repeatedly.
  const foodGoods=new Set(city.workMeals.foodGoods()),likesByGood=Object.create(null),inputDemandByGood=Object.create(null),stockByGood=Object.create(null);
  const consumerByGood=Object.create(null);
  for(const spec of Object.values(INDUSTRIES))if(spec.use&&spec.outputs)for(const good of Object.keys(spec.outputs))if(!consumerByGood[good])consumerByGood[good]=spec;
  const specialGoods=new Set(['livros','panfletos','cesta','carrinho']),needsUsed=new Set(Object.entries(consumerByGood).filter(([good])=>!specialGoods.has(good)).map(([,spec])=>spec.use.need)),wantsByNeed=new Map();
  for(const need of needsUsed)wantsByNeed.set(need,people.reduce((count,c)=>count+(c.needs[need]<80?1:0),0));
  let wantsCestas=0,wantsCarrinhos=0;
  if(consumerByGood.cesta||consumerByGood.carrinho)for(const c of people){const capacity=city.vehicles?.cargoCapacity(c)??carryCapacity(c);if(capacity<36)wantsCestas++;if(capacity<72)wantsCarrinhos++;}
  for(const c of people)for(const [good,value]of Object.entries(c.foodPreferences||{}))if(value>0)likesByGood[good]=(likesByGood[good]||0)+value;
  for(const business of firms)for(const [good,value]of Object.entries(business.inputDemand||{}))inputDemandByGood[good]=(inputDemandByGood[good]||0)+value;
  for(const building of city.buildings)if(building.active&&!building.entity.destroyed)for(const [good,value]of Object.entries(building.inventory||{}))stockByGood[good]=(stockByGood[good]||0)+value;
  const projectStoneDemand=city.development.projects.reduce((total,project)=>total+(!project.cancelled&&project.status!=='completed'?Math.max(0,project.stone-(project.inventory.pedra||0)-(project.incoming.pedra||0)):0),0);
  for(const good of Object.keys(economy.goods)){
    const previous=economy.market[good]||{multiplier:1},food=foodGoods.has(good),likes=likesByGood[good]||0;
    const consumer=consumerByGood[good];
    const wants=!consumer?0:['livros','panfletos'].includes(good)?people.filter(c=>!city.publications.owned(c.accountId).some(d=>d.good===good&&d.entries.length<city.publications.capacity(d))).length:good==='cesta'?wantsCestas:good==='carrinho'?wantsCarrinhos:wantsByNeed.get(consumer.use.need)||0;
    const retail=food?people.length*.3+likes*.8:wants*.35;
    const demand=retail+(good==='oleo'?(economy.lightingSupplyReport?.oilRequired||0):0)+(inputDemandByGood[good]||0)+(good==='pedra'?projectStoneDemand:0);
    const stock=stockByGood[good]||0;
    const target=demand>0?clamp((demand+12)/(stock+12),.55,2.5):stock>24?.65:1;
    const multiplier=Math.round(clamp(previous.multiplier+clamp(target-previous.multiplier,-.035,.035),.55,2.5)*1000)/1000;
    economy.market[good]={multiplier,demand,stock,likes,updatedAt:city.minute};
  }
  const doors=city.buildings.filter(b=>b.active&&!b.entity.destroyed&&b.door).map(b=>b.door),blocksEntrance=(economy.streetMarkets||[]).some(site=>(site.vendors||[]).some(vendor=>doors.some(door=>Math.hypot(vendor.position.x-door.x,vendor.position.y-door.y)<2.25))),blocksRoad=(economy.streetMarkets||[]).some(site=>(site.vendors||[]).some(vendor=>isRoadAt(city.world,Math.floor(vendor.position.x),Math.floor(vendor.position.y))||(STREET_MERCHANT_TYPES.has(city.building(vendor.businessId)?.type)&&!stallFootprintClear(city,site,vendor.position))));
  if(city.hour>=8&&(economy.streetMarketsDay!==city.day||blocksEntrance||blocksRoad))prepareStreetMarkets(economy);
}
export function planSupplyChains(economy){
  const city=economy.city,firms=economy.businesses;
  economy.supplyAgreements=(economy.supplyAgreements||[]).filter(a=>a.until>city.minute&&city.building(a.sellerId)?.active&&city.building(a.buyerId)?.active);
  for(const buyer of firms){for(const good of Object.keys(buyer.inputDemand||{})){
    if(!buyer.inputDemand[good]||economy.supplyAgreements.some(a=>a.buyerId===buyer.id&&a.good===good))continue;
    const sellers=firms.filter(b=>b!==buyer&&((b.type==='farm'&&b.crop===good)||INDUSTRIES[b.type]?.outputs[good]||b.type==='bakery'&&good==='pao'||b.type==='mill'&&good==='oleo'));
    const seller=sellers.sort((a,b)=>(b.inventory[good]||0)-(a.inventory[good]||0)||Math.hypot(a.door.x-buyer.door.x,a.door.y-buyer.door.y)-Math.hypot(b.door.x-buyer.door.x,b.door.y-buyer.door.y))[0];
    if(!seller||!economy.connected(seller,buyer))continue;
    const agreement={id:`supply:${seller.id}:${buyer.id}:${good}:${city.day}`,sellerId:seller.id,buyerId:buyer.id,good,unitPrice:Math.max(1,Math.round(economy.goods[good].price*.95)),signedAt:city.minute,until:city.minute+2*1440,ownerIds:[seller.ownerId,buyer.ownerId].filter(id=>id!=null)};
    economy.supplyAgreements.push(agreement);city.history.record('business','Acordo de fornecimento entre empresas para uma etapa da cadeia produtiva.',[seller.accountId,buyer.accountId],{buildingIds:[seller.id,buyer.id],good,unitPrice:agreement.unitPrice,until:agreement.until});
  }}
  if(economy.supplyAgreements.length>256)economy.supplyAgreements.length=256;
}
export function kitchenWork(economy,b,c){
  const ready=KITCHEN_RECIPES.filter(r=>Object.entries(r.inputs).every(([g,n])=>b.inventory[g]>=n)&&b.inventory[r.good]<48&&inventoryFree(b)>=Math.max(0,r.quantity-Object.values(r.inputs).reduce((n,v)=>n+v,0)));
  const recipe=ready.sort((a,d)=>b.inventory[a.good]-b.inventory[d.good])[0];if(!recipe)return false;
  b.cookingLabor=(b.cookingLabor||0)+(1+(c.skills.baking||0)/80)*injuryWorkFactor(c);if(b.cookingLabor<recipe.labor)return true;b.cookingLabor-=recipe.labor;
  for(const [good,quantity] of Object.entries(recipe.inputs)){b.inventory[good]-=quantity;economy.consumed[good]+=quantity;economy.recordGoods('recipe-input',good,quantity,b.id,null);}
  b.inventory[recipe.good]+=recipe.quantity;economy.produced[recipe.good]+=recipe.quantity;economy.recordGoods('production',recipe.good,recipe.quantity,null,b.id);
  b.lastRecipe=recipe.good;return true;
}
export function preparedOffer(economy,b,c=null,affordable=false){
  const price=g=>['townhall','popular_refectory'].includes(b.type)?0:economy.mealPrice?.(b,{[g]:1})??Math.ceil(economy.goods[g].price*1.35);
  const foods=Object.keys(MEAL_COMPONENTS).filter(g=>(b.inventory[g]||0)>0&&(!affordable||!c||price(g)<=(economy.city.accounts.get(economy.city.payerFor(c))?.balance||0)));
  const good=foods.sort((a,d)=>economy.mealTaste(c,{good:d,ingredients:MEAL_COMPONENTS[d].ingredients})-economy.mealTaste(c,{good:a,ingredients:MEAL_COMPONENTS[a].ingredients}))[0];
  if(!good)return null;return {good,quantity:1,inputs:{[good]:1},ingredients:MEAL_COMPONENTS[good].ingredients,quality:MEAL_COMPONENTS[good].quality,price:price(good)};
}
export function bootstrapEnterprise(economy){
  const city=economy.city;if(economy.lastBootstrapDay===city.day)return false;
  // Business ownership is a capital decision, not a requirement to quit a
  // resident's day job. Restricting founders to unemployed residents meant
  // the first shop became impossible exactly as hiring improved.
  const people=city.citizens.filter(c=>!c.playerManaged&&!c.entity.destroyed&&city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length&&!c.startupProjectId&&c.balance>=city.currency.price(500)).sort((a,b)=>b.balance-a.balance);
  if(!people.length)return false;
  const options=economy.demands.filter(d=>d.score>=30&&['market','greengrocer','restaurant','artisan','kitchen','carrier','cleaner','waste_collector'].includes(d.type)).sort((a,b)=>Number(!['market','greengrocer'].includes(a.type))-Number(!['market','greengrocer'].includes(b.type))||b.score-a.score);
  if(!people.length||!options.length)return false;
  // Do not consume the daily attempt before any resident can fund a business;
  // early in a new city, household balances start at zero and grow through work.
  economy.lastBootstrapDay=city.day;
  for(const option of options){
    const founder=people[0],partners=people.slice(0,6),capital=city.currency.price(({market:200000,greengrocer:75000,restaurant:75000,bakery:60000})[option.type]||2000),cost=capital+city.currency.price(4*4000)+8*economy.goods.pedra.price+city.currency.price(4*12000);
    const pooled=partners.reduce((n,c)=>n+Math.max(0,c.balance-city.currency.price(500)),0);let loan=null;if(pooled<cost){const bank=city.bank.available()[0],need=cost-pooled,bankReserve=bank&&Math.max(city.currency.price(20000),bank.workers.length*bank.wage*480);if(bank&&(bank.balance-bankReserve)>=need)loan=city.bank.lendForBusiness(bank,founder,need,{type:option.type,score:option.score,budget:cost,initialChain:false,allowPublicRefinance:false});if(!loan)continue;}
    let lot=city.development.plots.find(p=>p.ownerId===founder.accountId&&!p.projectId&&!p.buildingId&&p.width*p.depth===4);
    if(!lot){for(let radius=6;radius<=26&&!lot;radius+=4)for(let i=0;i<12&&!lot;i++){const angle=i*Math.PI/6,x=Math.floor(city.spawn.x+Math.cos(angle)*radius),y=Math.floor(city.spawn.y+Math.sin(angle)*radius);const shapes=[[2,2]],first=Math.floor(city.random()*shapes.length);for(let shape=0;shape<shapes.length&&!lot;shape++){const [width,depth]=shapes[(first+shape)%shapes.length];const candidate=city.development.createPlot(x,y,width,depth);if(candidate)lot=candidate;}}}
    if(!lot){if(loan)city.bank.cancelBusinessLoan(loan);continue;}
    const contributions=[];let missing=Math.max(0,cost-founder.balance);
    for(const donor of partners.slice(1)){const amount=Math.min(missing,Math.max(0,donor.balance-city.currency.price(500)));if(amount&&city.transfer(donor.accountId,founder.accountId,amount,'Quota de capital de empreendimento conjunto')){contributions.push({citizenId:donor.id,amount});missing-=amount;}}
    if(lot.ownerId==='treasury')lot=city.development.buyPlot(founder.accountId,lot.id);
    const project=lot&&city.development.beginProject(founder.accountId,lot.id,option.type,{width:lot.width,depth:lot.depth,floors:1,kind:'building',micro:true});
    if(!project){for(const item of contributions)city.transfer(founder.accountId,`citizen:${item.citizenId}`,item.amount,'Devolução de capital: empreendimento não iniciado');if(loan)city.bank.cancelBusinessLoan(loan);continue;}
    const shares=[{citizenId:founder.id,amount:Math.max(1,cost-contributions.reduce((n,a)=>n+a.amount,0))},...contributions];project.equityPartners=shares;const building=city.building(project.buildingId)||city.buildings.find(b=>b.plotId===project.plotId);if(building)building.equityPartners=shares;else founder.startupProjectId=project.id;
    city.log('Moradores sem ocupação reuniram poupança para iniciar um pequeno empreendimento.','business',partners.map(c=>c.id),{kind:'cooperative-startup',projectId:project.id,type:option.type});return true;
  }
  return false;
}
