import {injuredCarryCapacity,injuryWorkFactor} from './city_injury_effects.js';
import { INDUSTRIES, MEAL_COMPONENTS, KITCHEN_RECIPES } from './city_industries.js';
import { inventoryFree } from './city_inventory.js';
import {clothingTradeStock,takeTradeGarments} from './city_clothing.js?v=party-apparel-1';
import {isRoadAt} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {officeStartupCost,rentAvailableOffice,isWholesaleDepot} from './city_offices.js?v=office-demand-rollout-1';
import {advertisementPreferenceBonus,recordAdvertisementImpression} from './city_advertisement_effects.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function carryCapacity(c){return injuredCarryCapacity(c,c?.equipment?.carrinho?72:c?.equipment?.cesta?36:24);}
const STREET_MERCHANT_TYPES=new Set(['market','greengrocer','bakery','restaurant','cycle_shop','clothing_store','sports_shop','thrift_store','pharmacy','artisan','publisher','farm','furniture','tailor','pottery','soapworks','toolmaker','juice_bar','brewery','shoemaker','jeweler','bar']);
const MULTI_STALL_RETAIL_TYPES=new Set(['market','greengrocer','clothing_store','thrift_store','sports_shop','cycle_shop','boat_shop']);
const RESALE_SUPPLIER_TYPES=new Set(['market','greengrocer','bakery','clothing_store','thrift_store','pharmacy','sports_shop','artisan','publisher','tailor','pottery','soapworks','juice_bar','shoemaker','jeweler','farm','furniture','toolmaker']);
const live=c=>!!c?.entity&&!c.entity.destroyed;
const RETAIL_CONSIGNMENT_TYPES=new Set(['market','greengrocer','clothing_store','thrift_store','pharmacy','publisher']);
const VENDING_INTERRUPTIBLE=new Set(['leisure','walk','social','sit','outdoor_leisure']);
function independentSeller(city,c){return live(c)&&!c.dead&&!c.playerManaged&&!c.playerControlled&&city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.custody&&!c.jobId&&!c.businessIds?.length&&!c.startupProjectId&&!c.deliveryId&&!c.informalJobId&&!c.cleaningJobId&&!c.workMeal&&!c.mobilityTrip&&!c.ridingVehicleId&&!c.conversation&&!c.indoorLocation&&!c.path?.length&&(!c.task||VENDING_INTERRUPTIBLE.has(c.task))&&!city.urgentNeed(c)&&!c.marketStall;}
function canVendForBusiness(city,business,c){return live(c)&&!c.dead&&!c.playerManaged&&!c.playerControlled&&city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.role?.includes('councilor')&&!c.custody&&!c.deliveryId&&!c.cleaningJobId&&!c.informalJobId&&!c.workMeal&&!c.mobilityTrip&&!c.ridingVehicleId&&!c.conversation&&!city.urgentNeed(c)&&(c.id===business.ownerId||c.jobId===business.id)&&(!c.indoorLocation||c.indoorLocation.buildingId===business.id);}
/** Consignment only earns money while the independent seller attends the stall. */
export function streetVendorReady(economy,vendor){
 if(!vendor?.consignment)return true;
 const city=economy.city,c=city.society.citizen(vendor.ownerId);
 if(!live(c)||c.dead||c.custody||c.jobId||c.businessIds?.length||c.task!=='market-vending'||c.indoorLocation||c.path?.length||city.urgentNeed(c)||Math.hypot(c.entity.x-vendor.position.x,c.entity.y-vendor.position.y)>.6)return false;
 if(vendor.gigId){
  const job=city.gigs?.get?.(vendor.gigId);
  return !!job&&job.status==='working'&&job.consignment?.phase==='vending'&&c.informalJobId===vendor.gigId&&c.marketStall?.vendorId===vendor.id;
 }
 return !c.informalJobId&&c.marketStall?.businessId===vendor.businessId&&(!c.marketStall?.vendorId||!vendor.id||c.marketStall.vendorId===vendor.id);
}
export function settleStreetVendorSale(economy,vendor,amount,originBusiness=null,lot=null){
 if(!vendor?.consignment||!Number.isSafeInteger(amount)||amount<1||!streetVendorReady(economy,vendor))return 0;
 const city=economy.city,b=originBusiness||city.building(vendor.businessId),c=city.society.citizen(vendor.ownerId),rate=vendor.commissionRate??.2,commission=Math.floor(amount*rate);
 if(!commission||!b)return 0;
 if(vendor.gigId){
  const job=city.gigs?.get?.(vendor.gigId);
  if(!job||!city.transfer(b.accountId,job.accountId,commission,'Reserva diária de comissão de revenda',{buildingId:b.id,citizenId:c.id,marketId:vendor.marketId,gigId:job.id,kind:'street-consignment-commission'}))return 0;
  b.totalExpenses=(b.totalExpenses||0)+commission;
  vendor.commissionPaid=(vendor.commissionPaid||0)+commission;
  if(job.consignment){job.consignment.dailyCommission=(job.consignment.dailyCommission||0)+commission;job.consignment.totalSalesRevenue=(job.consignment.totalSalesRevenue||0)+amount;job.fee=job.consignment.dailyCommission;}
  if(lot){lot.salesRevenue=(lot.salesRevenue||0)+amount;lot.commission=(lot.commission||0)+commission;}
  return commission;
 }
 if(!city.transfer(b.accountId,c.accountId,commission,'Comissão de revenda ambulante',{buildingId:b.id,citizenId:c.id,marketId:vendor.marketId,kind:'street-consignment-income'}))return 0;
 b.totalExpenses=(b.totalExpenses||0)+commission;
 vendor.commissionPaid=(vendor.commissionPaid||0)+commission;c.streetSalesIncome=(c.streetSalesIncome||0)+commission;
 return commission;
}
function hasStreetProducts(b){return STREET_MERCHANT_TYPES.has(b.type)||['services','food'].includes(INDUSTRIES[b.type]?.category);}
function nearRoad(city,x,y){return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>isRoadAt(city.world,x+dx,y+dy));}
function stallFootprintClear(city,site,position){
 const dx=site.x-position.x,dy=site.y-position.y,angle=Math.hypot(dx,dy)>.1?Math.atan2(dx,dy):0,cx=position.x+Math.sin(angle)*.1,cy=position.y+Math.cos(angle)*.1;
 for(const lx of [-.48,0,.48])for(const lz of [-.36,0,.36]){const x=cx+Math.cos(angle)*lx+Math.sin(angle)*lz,y=cy-Math.sin(angle)*lx+Math.cos(angle)*lz;if(isRoadAt(city.world,Math.floor(x),Math.floor(y)))return false;}
 return true;
}
function offeredGoodsForBusiness(economy,business){
 const available=Object.keys(business.inventory||{}).filter(good=>(business.inventory[good]||0)>0);
 if(['market','greengrocer'].includes(business.type))return [...new Set([...economy.retailAssortment(business),...available.filter(good=>economy.accepts(business,good))])].filter(good=>available.includes(good));
 if(business.type==='farm'&&business.crop)return available.filter(good=>good===business.crop);
 if(business.type==='bakery')return available.filter(good=>good==='pao');
 if(business.type==='restaurant'){
  const meal=economy.mealOffer(business);return meal?Object.keys(meal.inputs).filter(good=>available.includes(good)):[];
 }
 if(INDUSTRIES[business.type]?.outputs)return Object.keys(INDUSTRIES[business.type].outputs).filter(good=>available.includes(good));
 return available;
}
function fairStock(economy,business,maxPerGood=null){
 const stock={},offered=offeredGoodsForBusiness(economy,business),limit=maxPerGood??(['market','greengrocer'].includes(business.type)?(isWholesaleDepot(economy.city,business)?12:6):business.type==='restaurant'?3:4);
 for(const good of offered.slice(0,8))stock[good]=Math.min(business.inventory[good],limit);
 return stock;
}
function splitStockAcrossStalls(stock,count){
 if(count<=1)return [stock];
 const buckets=Array.from({length:count},()=>({}));
 for(const [good,qty] of Object.entries(stock)){
  const base=Math.floor(qty/count),extra=qty%count;
  for(let i=0;i<count;i++){const share=base+(i<extra?1:0);if(share>0)buckets[i][good]=share;}
 }
 return buckets;
}
function hasSaleableStreetStock(economy,business,stock,{borrowed=false}={}){
 if(!business?.active||business.entity.destroyed)return false;
 const inventory=Object.fromEntries(Object.entries(stock||{}).map(([good,quantity])=>[good,borrowed?quantity:Math.min(quantity,business.inventory[good]||0)]).filter(([,quantity])=>quantity>0));
 if(!Object.keys(inventory).length)return false;
 if(business.type==='market'&&inventory.oleo>0)return true;
 if(['farm','bakery','greengrocer','market','restaurant'].includes(business.type))return !!economy.mealOffer({...business,inventory});
 return true;
}
function vendorOriginGroups(economy,vendor){
 if(!vendor?.lots?.length)return [];
 const groups=new Map();
 for(const lot of vendor.lots){
  if((lot.remaining||0)<1)continue;
  const b=economy.city.building(lot.businessId);if(!b?.active||b.entity.destroyed)continue;
  let row=groups.get(b.id);
  if(!row){row={business:b,inventory:{},inventoryUnitCost:{},garments:[],lots:[]};groups.set(b.id,row);}
  row.inventory[lot.good]=(row.inventory[lot.good]||0)+lot.remaining;
  if(lot.good==='roupas'&&lot.garments?.length)row.garments.push(...lot.garments);
  if(Number.isFinite(lot.unitCost))row.inventoryUnitCost[lot.good]=lot.unitCost;
  else if(Number.isFinite(b.inventoryUnitCost?.[lot.good]))row.inventoryUnitCost[lot.good]=b.inventoryUnitCost[lot.good];
  row.lots.push(lot);
 }
 return [...groups.values()];
}
export function vendorMealSelection(economy,vendor,c){
 if(!vendor?.lots?.length){
  const b=economy.city.building(vendor?.businessId);if(!b?.active||b.entity.destroyed)return null;
  const fairBusiness={...b,inventory:Object.fromEntries(Object.keys(b.inventory||{}).map(good=>[good,Math.min(b.inventory[good]||0,vendor.stock?.[good]||0)]))};
  const offer=economy.mealOffer(fairBusiness,c);
  return offer?{offer,originBusiness:b,borrowed:false}:null;
 }
 let best=null,bestScore=Infinity;
 const payerCash=economy.city.accounts.get(economy.city.payerFor(c))?.balance||0;
 for(const group of vendorOriginGroups(economy,vendor)){
  const fairBusiness={...group.business,inventory:group.inventory,inventoryUnitCost:group.inventoryUnitCost};
  const offer=economy.mealOffer(fairBusiness,c);if(!offer||offer.price>payerCash)continue;
  const score=offer.price/Math.max(1,economy.city.currency.price(100))-economy.mealTaste(c,offer)*45+economy.city.reputation.providerPenalty(group.business)+economy.city.relationships.businessPenalty(c,group.business)-advertisementPreferenceBonus(economy.city,c,group.business.id,10);
  if(score<bestScore){bestScore=score;best={offer,originBusiness:group.business,borrowed:true,lots:group.lots};}
 }
 return best;
}
export function vendorConsumerSelection(economy,vendor,c){
 if(!vendor?.lots?.length){
  const b=economy.city.building(vendor?.businessId);if(!b?.active||b.entity.destroyed)return null;
  const fairBusiness={...b,inventory:Object.fromEntries(Object.keys(b.inventory||{}).map(good=>[good,Math.min(b.inventory[good]||0,vendor.stock?.[good]||0)]))};
  const offer=economy.consumerOffer(c,fairBusiness);
  if(!offer||offer.service||!offer.good||(vendor.stock?.[offer.good]||0)<1||(b.inventory[offer.good]||0)<1)return null;
  return {offer,originBusiness:b,borrowed:false};
 }
 for(const group of vendorOriginGroups(economy,vendor)){
  const fairBusiness={...group.business,inventory:group.inventory,inventoryUnitCost:group.inventoryUnitCost,garments:group.garments.length?group.garments:group.business.garments};
  const offer=economy.consumerOffer(c,fairBusiness);
  if(!offer||offer.service||!offer.good||(group.inventory[offer.good]||0)<1)continue;
  const lot=offer.good==='roupas'&&offer.garmentIndex!=null?(group.lots.find(l=>l.good==='roupas'&&l.remaining>0&&l.garments?.includes(group.garments[offer.garmentIndex]))||group.lots.find(l=>l.good==='roupas'&&l.remaining>0)):group.lots.find(l=>l.good===offer.good&&l.remaining>0);
  const garmentIndex=offer.good==='roupas'&&lot?.garments?.length&&group.garments[offer.garmentIndex]?lot.garments.indexOf(group.garments[offer.garmentIndex]):offer.garmentIndex;
  return {offer:garmentIndex!=null?{...offer,garmentIndex}:offer,originBusiness:group.business,borrowed:true,lot:lot||null};
 }
 return null;
}
export function consumeBorrowedLotSale(economy,vendor,originBusiness,inputs,price){
 const city=economy.city,job=city.gigs?.get?.(vendor.gigId);
 let firstLot=null,totalUnits=0;
 for(const [good,amount]of Object.entries(inputs||{})){
  let left=amount;
  for(const lot of vendor.lots||[]){
   if(left<1)break;
   if(lot.businessId!==originBusiness.id||lot.good!==good||lot.remaining<1)continue;
   const take=Math.min(left,lot.remaining);
   lot.remaining-=take;lot.sold=(lot.sold||0)+take;left-=take;
   if(!firstLot)firstLot=lot;
  }
  vendor.stock[good]=Math.max(0,(vendor.stock[good]||0)-amount);
  totalUnits+=amount;
 }
 vendor.stockRevision=(vendor.stockRevision||0)+1;
 if(job?.consignment){job.consignment.totalSold=(job.consignment.totalSold||0)+totalUnits;job.progress=job.consignment.totalSold;}
 settleStreetVendorSale(economy,vendor,price,originBusiness,firstLot);
}
function ensureStreetMarketSites(city,siteCount){
 const candidates=[...city.traffic.entries()].sort((a,b)=>b[1]-a[1]).map(([key,flow])=>{const [x,y]=key.split(',').map(Number);return{x:x+.5,y:y+.5,flow};});
 candidates.push({x:city.spawn.x,y:city.spawn.y,flow:0});
 const sites=[];
 for(const point of candidates){
  if(sites.length>=siteCount)break;
  if(!city.walkable(Math.floor(point.x),Math.floor(point.y))||sites.some(s=>Math.hypot(s.x-point.x,s.y-point.y)<8))continue;
  sites.push({...point,id:`${city.day}:${sites.length+1}`,vendors:[]});
 }
 return sites;
}
function findStallPosition(city,site,occupied,businessType,owner,requirePath){
 const entrances=city.buildings.filter(b=>b.active&&!b.entity.destroyed&&b.door).map(b=>b.door),nearEntrance=(x,y)=>entrances.some(door=>Math.hypot(x-door.x,y-door.y)<2.25);
 const slot=site.vendors.length,candidates=[];
 for(let radius=2;radius<=6;radius++)for(let step=0;step<24;step++){
  const angle=(slot*2.399963229728653+step*Math.PI/12),x=site.x+Math.cos(angle)*radius,y=site.y+Math.sin(angle)*radius,cx=Math.floor(x)+.5,cy=Math.floor(y)+.5,key=`${Math.floor(x)},${Math.floor(y)}`,position={x:cx,y:cy},road=isRoadAt(city.world,Math.floor(x),Math.floor(y));
  if(occupied.has(key)||[...occupied].some(other=>{const [ox,oy]=other.split(',').map(Number);return Math.hypot(cx-(ox+.5),cy-(oy+.5))<1.35;})||nearEntrance(cx,cy)||road||!city.walkable(Math.floor(x),Math.floor(y))||city.buildings.some(b=>!b.entity.destroyed&&x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth))continue;
  const roadside=nearRoad(city,Math.floor(x),Math.floor(y)),hasStall=!businessType||STREET_MERCHANT_TYPES.has(businessType);
  if(hasStall&&!stallFootprintClear(city,site,position))continue;
  candidates.push({position,roadside,radius,step});
 }
 candidates.sort((a,b)=>Number(!a.roadside)-Number(!b.roadside)||a.radius-b.radius||a.step-b.step);
 for(const cand of candidates.slice(0,requirePath?4:1)){
  if(!requirePath||city.findPath(owner.entity,cand.position)!==null)return cand.position;
 }
 return null;
}
function prepareStreetMarkets(economy){
  const city=economy.city,owners=new Set(),vendors=[];
  const activeResaleVendors=[];
  for(const site of economy.streetMarkets||[])for(const vendor of site.vendors||[]){
    if(!vendor.gigId)continue;
    const job=city.gigs?.get?.(vendor.gigId),seller=city.society.citizen(vendor.ownerId);
    if(job&&job.status==='working'&&job.consignment?.phase!=='returning'&&live(seller)&&!seller.dead&&!seller.custody){
      owners.add(seller.id);activeResaleVendors.push(vendor);
    }
  }
  const freelancers=city.citizens.filter(c=>independentSeller(city,c)&&!owners.has(c.id)).sort((a,b)=>a.balance-b.balance||a.id-b.id);
  for(const business of economy.businesses.filter(b=>b.active&&!b.entity.destroyed&&hasStreetProducts(b))){
    const multiStall=MULTI_STALL_RETAIL_TYPES.has(business.type);
    const fullStock=fairStock(economy,business,multiStall?Math.max(12,(isWholesaleDepot(city,business)?18:12)):null);
    if(!hasSaleableStreetStock(economy,business,fullStock))continue;
    const workers=(business.workers||[]).map(id=>city.society.citizen(id)).filter(c=>canVendForBusiness(city,business,c)&&!owners.has(c.id));
    const ownerCitizen=city.society.citizen(business.ownerId);
    const staffPool=[...workers,...(canVendForBusiness(city,business,ownerCitizen)&&!owners.has(ownerCitizen.id)&&!workers.includes(ownerCitizen)?[ownerCitizen]:[])];
    if(staffPool.length>0){
      const totalUnits=Object.values(fullStock).reduce((sum,n)=>sum+n,0);
      const maxStalls=multiStall?Math.min(3,staffPool.length,Math.max(1,Math.floor(totalUnits/3))):1;
      const splitStocks=splitStockAcrossStalls(fullStock,maxStalls);
      for(let i=0;i<splitStocks.length;i++){
        const seller=staffPool[i],stallStock=splitStocks[i];
        if(!seller||owners.has(seller.id)||!hasSaleableStreetStock(economy,business,stallStock))continue;
        owners.add(seller.id);
        vendors.push({business,owner:seller,stock:stallStock,consignment:false,credentialed:true});
      }
      continue;
    }
    if(RETAIL_CONSIGNMENT_TYPES.has(business.type)){
      const seller=freelancers.find(c=>!owners.has(c.id));
      if(seller){
        const fallbackStock=fairStock(economy,business,6);
        if(hasSaleableStreetStock(economy,business,fallbackStock)){owners.add(seller.id);vendors.push({business,owner:seller,stock:fallbackStock,consignment:true,credentialed:false});}
      }
    }
  }
  economy.streetMarkets=[];economy.streetMarketsDay=city.day;economy.streetMarketsUpdatedAt=city.minute;
  for(const c of city.citizens)if(c.marketStall&&!c.marketStall.gigId){c.marketStall=null;if(c.task==='market-vending'){c.task=null;c.targetId=null;c.path=[];}}
  if(!vendors.length&&!activeResaleVendors.length)return;
  const totalWanted=vendors.length+activeResaleVendors.length;
  const siteCount=Math.min(4,Math.max(1,Math.ceil(totalWanted/2)),Math.max(1,Math.ceil(city.citizens.length/70)));
  const sites=ensureStreetMarketSites(city,siteCount);
  if(!sites.length)return;
  const occupied=new Set();
  for(const vendor of activeResaleVendors){
    const site=sites.find(s=>s.id===vendor.marketId)||sites.slice().sort((a,b)=>a.vendors.length-b.vendors.length||b.flow-a.flow)[0];
    vendor.marketId=site.id;site.vendors.push(vendor);
    occupied.add(`${Math.floor(vendor.position.x)},${Math.floor(vendor.position.y)}`);
    const seller=city.society.citizen(vendor.ownerId);
    if(seller?.marketStall)seller.marketStall.marketId=site.id;
  }
  vendors.sort((a,b)=>Number(a.business.type!=='market')-Number(b.business.type!=='market')||a.business.id-b.business.id);
  for(const {business,owner,stock,consignment,credentialed} of vendors){
    const site=sites.slice().sort((a,b)=>a.vendors.length-b.vendors.length||b.flow-a.flow)[0];
    const position=findStallPosition(city,site,occupied,business.type,owner,consignment);
    if(!position)continue;
    occupied.add(`${Math.floor(position.x)},${Math.floor(position.y)}`);
    const id=`${site.id}:${business.id}:${owner.id}`;
    const vendor={id,marketId:site.id,businessId:business.id,ownerId:owner.id,name:business.entity.properties.name,position,stock,stockRevision:0,consignment,credentialed:!!credentialed};
    site.vendors.push(vendor);owner.marketStall={vendorId:id,marketId:site.id,businessId:business.id,position,until:city.minute+(17-city.hour)*60};
    if(['work','manage','work-wait'].includes(owner.task)){city.furniture.release(owner);owner.workWait=null;owner.task=null;owner.targetId=null;owner.path=[];owner.serviceQueue=null;}
  }
  economy.streetMarkets=sites;
  const vendorCount=sites.reduce((n,s)=>n+s.vendors.length,0);
  city.log(`Comerciantes abriram ${sites.length} feiras de rua nos pontos mais movimentados; ${vendorCount} bancas venderão produtos de lojas e depósitos locais.`, 'business',sites.flatMap(s=>s.vendors.map(v=>v.ownerId)),{kind:'street-markets-opened',markets:sites.map(s=>({id:s.id,x:s.x,y:s.y,traffic:s.flow,vendorIds:s.vendors.map(v=>v.businessId)}))});
}
export function streetMarketFor(economy,c){
  const stall=c?.marketStall;if(!stall||economy.city.minute>=stall.until||economy.city.hour<8||economy.city.hour>=17)return null;
  const site=economy.streetMarkets?.find(site=>site.id===stall.marketId),vendor=site?.vendors.find(v=>stall.vendorId?v.id===stall.vendorId:v.businessId===stall.businessId),business=economy.city.building(stall.businessId);
  if(!vendor)return null;
  if(vendor.gigId){
    const job=economy.city.gigs?.get?.(vendor.gigId);
    if(!job||job.status!=='working'||job.consignment?.phase!=='vending'||c.informalJobId!==vendor.gigId||!Object.values(vendor.stock||{}).some(q=>q>0))return null;
    return stall;
  }
  if(!hasSaleableStreetStock(economy,business,vendor.stock))return null;
  if(vendor.consignment&&(c.jobId||c.businessIds?.length||c.informalJobId||c.custody||c.dead))return null;
  return stall;
}
export function discoverStreetMarket(economy,c,point){
  if(!live(c)||c.marketStall)return;
  const city=economy.city;
  for(const site of economy.streetMarkets||[])if(Math.hypot(point.x-site.x,point.y-site.y)<=2.6){
    c.knownAdvertisements??={};
    for(const vendor of site.vendors){
      recordAdvertisementImpression(city,c,vendor.businessId,{weight:1});
      for(const lot of vendor.lots||[])recordAdvertisementImpression(city,c,lot.businessId,{weight:.85});
    }
    c.lastMarketDiscoveryAt=city.minute;return;
  }
}
function removeResaleVendor(city,job){
 const marketId=job.consignment?.marketId,vendorId=job.consignment?.vendorId;
 for(const site of city.economy.streetMarkets||[]){
  if(marketId&&site.id!==marketId)continue;
  site.vendors=(site.vendors||[]).filter(v=>v.id!==vendorId&&v.gigId!==job.id);
 }
}
function returnRemainingConsignmentStock(city,job,worker=null,{buildingId=null}={}){
 const economy=city.economy,consign=job.consignment;if(!consign)return 0;
 let returned=0;
 for(const lot of consign.lots||[]){
  if((lot.remaining||0)<1)continue;
  if(buildingId!=null&&lot.businessId!==buildingId)continue;
  const origin=city.building(lot.businessId),qty=lot.remaining;
  if(origin&&!origin.entity.destroyed){
   origin.inventory[lot.good]=(origin.inventory[lot.good]||0)+qty;
   if(lot.good==='roupas'&&lot.garments?.length){origin.garments??=[];origin.garments.push(...lot.garments.splice(0));}
   economy.recordGoods('consignment-return',lot.good,qty,null,origin.id,{gigId:job.id,citizenId:worker?.id??job.workerId,buildingIds:[origin.id]});
  }else{
   if(lot.garments?.length)lot.garments.length=0;
   economy.lost[lot.good]=(economy.lost[lot.good]||0)+qty;
   economy.recordGoods('consignment-lost',lot.good,qty,null,null,{gigId:job.id,citizenId:worker?.id??job.workerId,originBuildingId:lot.businessId});
  }
  lot.returned=(lot.returned||0)+qty;lot.remaining=0;consign.totalReturned=(consign.totalReturned||0)+qty;returned+=qty;
 }
 return returned;
}
function finishResaleGig(city,job,worker,reason=null){
 const consign=job.consignment;if(!consign)return;
 removeResaleVendor(city,job);
 returnRemainingConsignmentStock(city,job,worker);
 const earned=city.accounts.get(job.accountId)?.balance||0;
 if(earned>0&&worker&&!worker.entity.destroyed&&!worker.dead){
  if(city.transfer(job.accountId,worker.accountId,earned,'Comissão diária de revenda consignada',{gigId:job.id,buildingId:job.buildingId,kind:'street-consignment-daily-income'})){
   worker.streetSalesIncome=(worker.streetSalesIncome||0)+earned;
  }
 }else if(earned>0&&job.payerAccountId){
  city.transfer(job.accountId,job.payerAccountId,earned,'Estorno de comissão não resgatada',{gigId:job.id});
 }
 if(worker){
  if(worker.informalJobId===job.id)worker.informalJobId=null;
  if(worker.marketStall?.gigId===job.id)worker.marketStall=null;
  if(['resale-pickup','resale-return','market-vending'].includes(worker.task)){worker.task=null;worker.targetId=null;worker.path=[];worker.action='';}
 }
 consign.phase='completed';
 const suppliers=(job.supplierIds||[]).map(id=>city.building(id)?.entity?.properties?.name).filter(Boolean);
 const cancelled=!!reason&&consign.totalBorrowed===0;
 job.status=cancelled?'cancelled':'completed';job.completedAt=city.minute;job.completedBy=worker?.id??job.workerId;
 if(cancelled){job.cancelReason=reason;return;}
 city.gigs.completed++;
 const summary=`${worker?.entity?.properties?.name||'Revendedor'} encerrou revenda consignada (${suppliers.length} empresas): ${consign.totalSold||0} vendido(s), ${consign.totalReturned||0} devolvido(s) sem prejuízo, comissão diária de R$ ${(earned/100).toFixed(2).replace('.',',')}.`;
 city.history.record('service',summary,[worker?.accountId,...(job.supplierIds||[]).map(id=>city.building(id)?.accountId)].filter(Boolean),{kind:'resale-consignment-settled',gigId:job.id,citizenId:worker?.id,supplierIds:job.supplierIds,borrowed:consign.totalBorrowed,sold:consign.totalSold,returned:consign.totalReturned,commission:earned,revenue:consign.totalSalesRevenue});
 city.log(summary,'work',worker?[worker.id]:[],{kind:'resale-consignment-settled',gigId:job.id,borrowed:consign.totalBorrowed,sold:consign.totalSold,returned:consign.totalReturned,commission:earned});
}
function nextConsignmentStop(city,job,worker){
 const consign=job.consignment;
 while(consign.stopIndex<consign.stops.length&&consign.totalBorrowed<consign.capacity){
  const stop=consign.stops[consign.stopIndex],b=city.building(stop.businessId);
  if(!b?.active||b.entity.destroyed){consign.stopIndex++;continue;}
  const path=city.findPath(worker.entity,b.door);
  if(path===null){consign.stopIndex++;continue;}
  return {stop,building:b,path};
 }
 return null;
}
function nextReturnTarget(city,job,worker){
 const consign=job.consignment,seen=new Set();
 for(const lot of consign.lots||[]){
  if((lot.remaining||0)<1||seen.has(lot.businessId))continue;
  seen.add(lot.businessId);
  const b=city.building(lot.businessId);if(!b?.active||b.entity.destroyed)continue;
  const path=city.findPath(worker.entity,b.door);
  if(path!==null)return {building:b,path};
 }
 return null;
}
function beginConsignmentReturn(city,job,worker){
 const consign=job.consignment;
 removeResaleVendor(city,job);
 if(worker?.marketStall?.gigId===job.id)worker.marketStall=null;
 consign.phase='returning';
 const next=nextReturnTarget(city,job,worker);
 if(!next){finishResaleGig(city,job,worker);return false;}
 worker.task='resale-return';worker.targetId=next.building.id;worker.path=next.path;worker.action='Devolvendo mercadorias consignadas às lojas';
 return true;
}
export function createResaleConsignmentGig(city,worker,{suppliers=null,site=null}={}){
 const economy=city.economy,gigs=city.gigs;
 if(!city||!economy||!gigs||!live(worker)||worker.dead||worker.custody||worker.jobId||worker.businessIds?.length||worker.informalJobId||worker.marketStall)return null;
 if(city.hour<8||city.hour>=17)return null;
 if(!(economy.streetMarkets?.length))economy.streetMarkets=ensureStreetMarketSites(city,Math.min(4,Math.max(1,Math.ceil(city.citizens.length/70))));
 const sites=economy.streetMarkets||[];if(!sites.length)return null;
 const candidateSites=site?[site]:sites.slice().sort((a,b)=>a.vendors.length-b.vendors.length||b.flow-a.flow);
 const pool=(suppliers||economy.businesses.filter(b=>b.active&&!b.entity.destroyed&&RESALE_SUPPLIER_TYPES.has(b.type)))
  .map(b=>({b,goods:offeredGoodsForBusiness(economy,b).filter(g=>(b.inventory[g]||0)>0)}))
  .filter(row=>row.goods.length&&city.findPath(worker.entity,row.b.door)!==null);
 if(!pool.length)return null;
 pool.sort((a,b)=>Number(!['market','greengrocer','bakery'].includes(a.b.type))-Number(!['market','greengrocer','bakery'].includes(b.b.type))||b.goods.length-a.goods.length||a.b.id-b.b.id);
 const chosen=[];const seenTypes=new Set();
 for(const row of pool){if(chosen.length>=4)break;if(!seenTypes.has(row.b.type)){chosen.push(row.b);seenTypes.add(row.b.type);}}
 for(const row of pool){if(chosen.length>=4)break;if(!chosen.includes(row.b))chosen.push(row.b);}
 if(!chosen.length)return null;
 const occupied=new Set(sites.flatMap(s=>(s.vendors||[]).map(v=>`${Math.floor(v.position.x)},${Math.floor(v.position.y)}`)));
 let chosenSite=null,position=null;
 for(const candidateSite of candidateSites){
  position=findStallPosition(city,candidateSite,occupied,chosen[0].type,worker,true);
  if(position){chosenSite=candidateSite;break;}
 }
 if(!chosenSite||!position)return null;
 const cap=carryCapacity(worker),perSupplier=Math.max(3,Math.floor(cap/chosen.length)),id=gigs.nextId++,accountId=`gig:${id}`,vendorId=`resale:${id}`;
 city.accounts.set(accountId,{name:`Revenda consignada ${id}`,balance:0});
 const commissionRate=Math.min(.25,.2+Math.floor((worker.skills?.commerce||0)/25)*.01);
 const job={id,accountId,payerAccountId:chosen[0].accountId,buildingId:chosen[0].id,supplierIds:chosen.map(s=>s.id),kind:'street-resale',scope:'outdoor',fee:0,status:'working',workerId:worker.id,progress:0,required:1,createdAt:city.minute,completedAt:null,point:position,consignment:{phase:'pickup',marketId:chosenSite.id,vendorId,capacity:cap,commissionRate,stops:chosen.map(s=>({businessId:s.id,targetQty:perSupplier})),stopIndex:0,lots:[],totalBorrowed:0,totalSold:0,totalReturned:0,totalSalesRevenue:0,dailyCommission:0}};
 const firstPath=city.findPath(worker.entity,chosen[0].door);if(firstPath===null){city.accounts.delete(accountId);return null;}
 const firstName=String(worker.entity.properties.name||'Revendedor').split(' ')[0];
 const vendor={id:vendorId,marketId:chosenSite.id,businessId:chosen[0].id,ownerId:worker.id,gigId:job.id,name:`Revenda · ${firstName}`,position,stock:{},lots:job.consignment.lots,stockRevision:0,consignment:true,multiSource:true,commissionRate};
 chosenSite.vendors.push(vendor);gigs.jobs.push(job);
 worker.informalJobId=job.id;worker.marketStall={vendorId,marketId:chosenSite.id,businessId:chosen[0].id,position,until:city.minute+Math.max(60,(17-city.hour)*60),gigId:job.id};
 worker.task='resale-pickup';worker.targetId=chosen[0].id;worker.path=firstPath;worker.action='Indo buscar mercadorias emprestadas para revenda';
 city.history.record('service',`${worker.entity.properties.name} aceitou bico de revenda consignada de ${chosen.length} empresa(s).`,[worker.accountId,...chosen.map(s=>s.accountId)],{kind:'resale-gig-started',gigId:id,citizenId:worker.id,supplierIds:job.supplierIds,capacity:cap});
 city.log(`${worker.entity.properties.name} iniciou bico de revendedor (#${id}) com até ${cap} itens de ${chosen.length} empresa(s).`,'work',[worker.id],{kind:'resale-gig-started',gigId:id,supplierIds:job.supplierIds});
 return job;
}
export function postResaleConsignmentGigs(city){
 if(!city?.gigs||city.hour<8||city.hour>=16)return 0;
 if(city.economy.streetMarketsDay!==city.day)prepareStreetMarkets(city.economy);
 const activeResellers=city.gigs.jobs.filter(j=>j.kind==='street-resale'&&(j.status==='open'||j.status==='working'));
 const candidates=city.citizens.filter(c=>independentSeller(city,c)).sort((a,b)=>a.balance-b.balance||a.id-b.id);
 const cap=Math.min(8,Math.max(1,Math.floor((candidates.length+activeResellers.length)/2)));
 if(!candidates.length||activeResellers.length>=cap)return 0;
 let opened=0;
 for(const worker of candidates){
  if(activeResellers.length+opened>=cap)break;
  if(createResaleConsignmentGig(city,worker))opened++;
 }
 return opened;
}
export function advanceResaleGig(gigs,job,worker){
 const city=gigs.city,economy=city.economy,consign=job.consignment;if(!consign)return;
 if(!worker||worker.entity.destroyed||worker.dead||worker.custody||worker.jobId||worker.businessIds?.length||city.urgentNeed(worker)){
  finishResaleGig(city,job,worker,'interrupção por necessidade urgente ou vínculo formal');return;
 }
 const site=(economy.streetMarkets||[]).find(s=>s.id===consign.marketId),vendor=site?.vendors?.find(v=>v.id===consign.vendorId||v.gigId===job.id);
 if(consign.phase==='pickup'){
  if(city.hour>=17){if(consign.totalBorrowed>0)beginConsignmentReturn(city,job,worker);else finishResaleGig(city,job,worker,'expediente encerrado antes da retirada');return;}
  if(worker.path.length){worker.action='Indo buscar mercadorias em consignação';return;}
  const stop=consign.stops[consign.stopIndex],supplier=stop&&city.building(stop.businessId);
  if(supplier?.active&&!supplier.entity.destroyed&&Math.hypot(worker.entity.x-supplier.door.x,worker.entity.y-supplier.door.y)<=1.6){
   const goods=offeredGoodsForBusiness(economy,supplier),roomLeft=Math.max(0,consign.capacity-consign.totalBorrowed);
   let takenFromStore=0;
   for(const good of goods){
    if(takenFromStore>=stop.targetQty||consign.totalBorrowed>=consign.capacity)break;
    const avail=good==='roupas'?Math.min(supplier.inventory[good]||0,clothingTradeStock(supplier)):(supplier.inventory[good]||0),qty=Math.min(avail,6,stop.targetQty-takenFromStore,roomLeft-takenFromStore);
    if(qty<1)continue;
    const garments=good==='roupas'?takeTradeGarments(supplier,qty):null;
    const actualQty=garments?garments.length:qty;
    if(actualQty<1)continue;
    supplier.inventory[good]-=actualQty;takenFromStore+=actualQty;consign.totalBorrowed+=actualQty;
    const lot={businessId:supplier.id,good,borrowed:actualQty,remaining:actualQty,sold:0,returned:0,salesRevenue:0,commission:0,unitCost:supplier.inventoryUnitCost?.[good]??null,...(garments?{garments}:{})};
    consign.lots.push(lot);
    if(vendor){vendor.stock[good]=(vendor.stock[good]||0)+actualQty;vendor.stockRevision=(vendor.stockRevision||0)+1;}
    economy.recordGoods('consignment-loan',good,actualQty,supplier.id,null,{gigId:job.id,citizenId:worker.id,buildingIds:[supplier.id]});
   }
   consign.stopIndex++;
  }else if(stop){consign.stopIndex++;}
  const next=nextConsignmentStop(city,job,worker);
  if(next){worker.targetId=next.building.id;worker.path=next.path;worker.action='Indo retirar lote consignado em outra loja';return;}
  if(consign.totalBorrowed<1||!vendor){finishResaleGig(city,job,worker,'sem mercadorias disponíveis para consignação');return;}
  const toStall=city.findPath(worker.entity,vendor.position);
  if(toStall===null){beginConsignmentReturn(city,job,worker);return;}
  consign.phase='vending';worker.task='market-vending';worker.targetId=null;worker.path=toStall;worker.action='Indo armar barraca de revenda na feira';return;
 }
 if(consign.phase==='vending'){
  const hasLeft=consign.lots.some(l=>l.remaining>0);
  if(city.hour>=17||!hasLeft||!vendor){
   if(hasLeft)beginConsignmentReturn(city,job,worker);else finishResaleGig(city,job,worker);
   return;
  }
  if(worker.task!=='market-vending'){worker.task='market-vending';worker.targetId=null;}
  if(worker.path.length){worker.action='Indo para a barraca na feira';return;}
  if(Math.hypot(worker.entity.x-vendor.position.x,worker.entity.y-vendor.position.y)>.6){
   const toStall=city.findPath(worker.entity,vendor.position);
   if(toStall!==null){worker.path=toStall;return;}
   beginConsignmentReturn(city,job,worker);return;
  }
  worker.action=`Revendendo produtos de ${new Set(consign.lots.filter(l=>l.remaining>0).map(l=>l.businessId)).size} loja(s) na feira`;
  economy.practice(worker,'commerce',1);return;
 }
 if(consign.phase==='returning'){
  if(worker.path.length){worker.action='Devolvendo mercadorias não vendidas às lojas';return;}
  const target=city.building(worker.targetId);
  if(target&&Math.hypot(worker.entity.x-target.door.x,worker.entity.y-target.door.y)<=1.6){
   returnRemainingConsignmentStock(city,job,worker,{buildingId:target.id});
  }
  const next=nextReturnTarget(city,job,worker);
  if(next){worker.targetId=next.building.id;worker.path=next.path;worker.action='Devolvendo sobra consignada à empresa';return;}
  finishResaleGig(city,job,worker);
 }
}
export function cancelResaleGig(gigs,job,worker,reason='cancelado'){
 finishResaleGig(gigs.city,job,worker,reason);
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
  const emptyMarket=!(economy.streetMarkets||[]).some(site=>site.vendors?.length);
  if(city.hour>=8&&city.hour<17&&(economy.streetMarketsDay!==city.day||blocksEntrance||blocksRoad||emptyMarket&&city.minute-(economy.streetMarketsUpdatedAt??-Infinity)>=60))prepareStreetMarkets(economy);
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
  const city=economy.city;if(city.minute<(economy.nextBootstrapAt??-Infinity))return false;
  if(economy.bootstrapCountDay!==city.day){economy.bootstrapCountDay=city.day;economy.bootstrapCount=0;}
  const unemployed=city.citizens.filter(c=>live(c)&&!c.dead&&city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.jobId&&!c.businessIds?.length&&!c.startupProjectId).length;
  if((economy.bootstrapCount||0)>=Math.min(4,Math.max(1,Math.ceil(unemployed/6))))return false;
  // Business ownership is a capital decision, not a requirement to quit a
  // resident's day job. Restricting founders to unemployed residents meant
  // the first shop became impossible exactly as hiring improved.
  const people=city.citizens.filter(c=>!c.playerManaged&&!c.playerControlled&&live(c)&&!c.dead&&!c.custody&&city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length&&!c.startupProjectId&&c.balance>=city.currency.price(500)).sort((a,b)=>Number(!!a.jobId)-Number(!!b.jobId)||b.balance-a.balance);
  if(!people.length)return false;
  const options=economy.demands.filter(d=>d.score>=30&&['market','greengrocer','restaurant','artisan','kitchen','carrier','cleaner','waste_collector'].includes(d.type)).sort((a,b)=>Number(!['market','greengrocer'].includes(a.type))-Number(!['market','greengrocer'].includes(b.type))||b.score-a.score);
  if(!people.length||!options.length)return false;
  // A failed attempt waits two hours, rather than wasting the rest of the day.
  // Keep each household's food and shelter money outside the pooled capital.
  economy.nextBootstrapAt=city.minute+120;
  const reserve=c=>Math.max(city.currency.price(500),city.welfare?.subsistenceFloor?.(c)||0);
  const success=()=>{economy.lastBootstrapDay=city.day;economy.bootstrapCount=(economy.bootstrapCount||0)+1;economy.nextBootstrapAt=city.minute+240;economy.streetMarketsDay=null;return true;};
  for(const option of options){
    // Vacant shared space creates a job immediately, without another masonry queue.
    for(const person of people.slice(0,6)){
      const price=officeStartupCost(city,person,null,option.type);
      if(Number.isFinite(price)&&person.balance>=price+reserve(person)&&rentAvailableOffice(city,option.type,person))return success();
    }
    const founder=people[0],partners=people.slice(0,6),capital=city.currency.price(({market:200000,greengrocer:75000,restaurant:75000,bakery:60000})[option.type]||2000),cost=capital+city.currency.price(4*4000)+8*economy.goods.pedra.price+city.currency.price(4*12000);
    const pooled=partners.reduce((n,c)=>n+Math.max(0,c.balance-reserve(c)),0);let loan=null;if(pooled<cost){const bank=city.bank.available()[0],need=cost-pooled+Math.max(0,reserve(founder)-founder.balance),bankReserve=bank&&Math.max(city.currency.price(20000),bank.workers.length*bank.wage*480);if(bank&&(bank.balance-bankReserve)>=need)loan=city.bank.lendForBusiness(bank,founder,need,{type:option.type,score:option.score,budget:cost+reserve(founder),initialChain:false,allowPublicRefinance:false});if(!loan)continue;}
    let lot=city.development.plots.find(p=>p.ownerId===founder.accountId&&!p.projectId&&!p.buildingId&&p.width*p.depth===4);
    if(!lot){for(let radius=6;radius<=26&&!lot;radius+=4)for(let i=0;i<12&&!lot;i++){const angle=i*Math.PI/6,x=Math.floor(city.spawn.x+Math.cos(angle)*radius),y=Math.floor(city.spawn.y+Math.sin(angle)*radius);const shapes=[[2,2]],first=Math.floor(city.random()*shapes.length);for(let shape=0;shape<shapes.length&&!lot;shape++){const [width,depth]=shapes[(first+shape)%shapes.length];const candidate=city.development.createPlot(x,y,width,depth);if(candidate)lot=candidate;}}}
    if(!lot){if(loan)city.bank.cancelBusinessLoan(loan);continue;}
    const contributions=[];let missing=Math.max(0,cost-Math.max(0,founder.balance-reserve(founder)));
    for(const donor of partners.slice(1)){const amount=Math.min(missing,Math.max(0,donor.balance-reserve(donor)));if(amount&&city.transfer(donor.accountId,founder.accountId,amount,'Quota de capital de empreendimento conjunto')){contributions.push({citizenId:donor.id,amount});missing-=amount;}}
    if(missing>0){for(const item of contributions)city.transfer(founder.accountId,`citizen:${item.citizenId}`,item.amount,'Devolução de capital: empreendimento não financiado');if(loan)city.bank.cancelBusinessLoan(loan);continue;}
    if(lot.ownerId==='treasury')lot=city.development.buyPlot(founder.accountId,lot.id);
    const project=lot&&city.development.beginProject(founder.accountId,lot.id,option.type,{width:lot.width,depth:lot.depth,floors:1,kind:'building',micro:true});
    if(!project){for(const item of contributions)city.transfer(founder.accountId,`citizen:${item.citizenId}`,item.amount,'Devolução de capital: empreendimento não iniciado');if(loan)city.bank.cancelBusinessLoan(loan);continue;}
    const shares=[{citizenId:founder.id,amount:Math.max(1,cost-contributions.reduce((n,a)=>n+a.amount,0))},...contributions];project.equityPartners=shares;const building=city.building(project.buildingId)||city.buildings.find(b=>b.plotId===project.plotId);if(building)building.equityPartners=shares;else founder.startupProjectId=project.id;
    city.log('Moradores reuniram poupança para iniciar um pequeno empreendimento.','business',partners.map(c=>c.id),{kind:'cooperative-startup',projectId:project.id,type:option.type});return success();
  }
  return false;
}
