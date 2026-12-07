import {companyLogo} from './city_company_identity.js';

const uniformCities=new WeakMap();
export const INITIAL_COMPANY_UNIFORMS=7;
const usable=g=>g.condition>0&&!g.discarded;
// Keep each citizen's local clock available without adding it to snapshots.
export function bindCompanyUniformCity(city,c){uniformCities.set(c,city);}
function markCompanyUniform(city,company,g){
 const logo=companyLogo(city,company);
 Object.assign(g,{piece:'macacão',style:'uniforme',color:logo.background,uniformCompanyId:company.id,artPrint:{artId:`company-${company.id}`,cacheKey:`company-${company.id}`,companyLogo:logo,message:company.entity.properties.name,color:logo.foreground}});
 return g;
}

/** The founding endowment is physical stock, recorded once even after reactivation or save loading. */
export function initializeCompanyUniforms(city,company){
 if(company.initialUniformsGranted)return 0;
 company.initialUniformsGranted=true;company.garments??=[];
 for(let i=0;i<INITIAL_COMPANY_UNIFORMS;i++){
  const g=markCompanyUniform(city,company,{garmentId:`garment-${city.nextGarmentId=(city.nextGarmentId||0)+1}`,brandId:company.id,brandName:company.entity.properties.name,quality:65,condition:100,dirt:0,manufacturedAt:city.minute,initialCompanyUniform:true,ownerHistory:[{ownerId:company.accountId,ownerName:company.entity.properties.name,minute:city.minute,event:'uniforme do enxoval inicial da empresa'}]});
  company.garments.push(g);
 }
 company.inventory.roupas=(company.inventory.roupas||0)+INITIAL_COMPANY_UNIFORMS;
 city.economy.initialStock.roupas+=INITIAL_COMPANY_UNIFORMS;
 city.economy.recordGoods('initial-company-uniforms','roupas',INITIAL_COMPANY_UNIFORMS,null,company.id);
 return INITIAL_COMPANY_UNIFORMS;
}

/** Issued uniforms remain company property; death leaves them with the deceased. */
export function returnCompanyUniforms(city,c,companyId=null){
 if(c.dead||c.entity.destroyed||!c.wardrobe?.length)return 0;
 const worn=new Map(['wearingIndex','lowerWearIndex','headwearIndex','footwearIndex','handwearIndex'].map(key=>[key,c.wardrobe[c[key]]]));
 const returned=new Set();
 for(const g of c.wardrobe){
  if(g.uniformCompanyId==null||g.discarded||companyId!=null&&g.uniformCompanyId!==companyId)continue;
  if(companyId==null&&(g.uniformCompanyId===c.jobId||c.businessIds?.includes(g.uniformCompanyId)))continue;
  const company=city.building(g.uniformCompanyId)||city.buildings.find(b=>b.id===g.uniformCompanyId);if(!company)continue;
  company.garments??=[];company.garments.push(g);company.inventory.roupas=(company.inventory.roupas||0)+1;
  g.issuedTo=null;g.returnedAt=city.minute;g.storedAtFurnitureId=null;g.storedInBuildingId=null;
  g.ownerHistory??=[];g.ownerHistory.push({ownerId:company.accountId,ownerName:company.entity.properties.name,minute:city.minute,event:'uniforme devolvido após desligamento'});
  g.ownerHistory=g.ownerHistory.slice(-16);returned.add(g);
  city.economy.recordGoods('uniform-returned','roupas',1,c.id,company.id);
 }
 if(returned.size){c.wardrobe=c.wardrobe.filter(g=>!returned.has(g));for(const [key,g]of worn)c[key]=g?c.wardrobe.indexOf(g):-1;}
 return returned.size;
}
export function uniformCompanyId(c){
 const city=uniformCities.get(c),hour=city?.hour;
 if(!(hour>=8&&hour<17))return null;
 const ownedCompanyId=c.businessIds?.find(id=>city.building(id)?.active);
 return ownedCompanyId??c.jobId??null;
}
export function companyUniform(c){
 const id=uniformCompanyId(c);
 return id==null?null:c.wardrobe?.find(g=>g.uniformCompanyId===id&&g.condition>0&&!g.discarded)||null;
}

export function companyUniformDemand(city){
 const firms=new Set(city.economy.businesses.map(b=>b.id)),missing=new Map(),available=new Map();
 for(const c of city.citizens){
  if(c.entity.destroyed||c.dead)continue;
  for(const id of new Set([c.jobId,...(c.businessIds||[])].filter(id=>firms.has(id)))){
   if(!c.wardrobe?.some(g=>g.uniformCompanyId===id&&usable(g)))missing.set(id,(missing.get(id)||0)+1);
  }
 }
 for(const holder of [...city.economy.businesses,...city.logistics.shipments.filter(s=>!['delivered','cancelled'].includes(s.status))])for(const g of holder.garments||[])if(g.uniformCompanyId!=null&&usable(g))available.set(g.uniformCompanyId,(available.get(g.uniformCompanyId)||0)+1);
 return [...missing].reduce((n,[id,quantity])=>n+Math.max(0,quantity-(available.get(id)||0)),0);
}

/** After the founding endowment, paid production and normal freight replace missing uniforms. */
export function updateCompanyUniforms(city){
 const firms=city.economy.businesses,tailors=firms.filter(b=>b.type==='tailor');
 const staff=new Map();
 for(const c of city.citizens){
  if(c.entity.destroyed||c.dead)continue;
  returnCompanyUniforms(city,c);
  for(const id of new Set([c.jobId,...(c.businessIds||[])].filter(id=>id!=null))){
   if(!staff.has(id))staff.set(id,[]);staff.get(id).push(c);
  }
 }
 for(const b of firms){
  initializeCompanyUniforms(city,b);
  companyLogo(city,b);
  const people=staff.get(b.id)||[],missing=people.filter(c=>!c.wardrobe?.some(g=>g.uniformCompanyId===b.id&&g.condition>0&&!g.discarded));
  b.garments??=[];
  for(const c of missing){
   const index=b.garments.findIndex(g=>g.uniformCompanyId===b.id&&usable(g));
   const present=c.indoorLocation?.buildingId===b.id||Math.hypot(c.entity.x-b.door.x,c.entity.y-b.door.y)<2;
   if(index<0||!present)continue;
   const [g]=b.garments.splice(index,1);b.inventory.roupas--;
   g.issuedTo=c.id;g.issuedAt=city.minute;g.ownerHistory??=[];
   g.ownerHistory.push({ownerId:b.accountId,ownerName:b.entity.properties.name,minute:city.minute,event:'uniforme entregue ao funcionário'});
   c.wardrobe??=[];c.wardrobe.push(g);
   city.economy.recordGoods('uniform-issued','roupas',1,b.id,c.id);
  }
  const needed=people.filter(c=>!c.wardrobe?.some(g=>g.uniformCompanyId===b.id&&g.condition>0&&!g.discarded)).length;
  const stocked=b.garments.filter(g=>g.uniformCompanyId===b.id&&usable(g)).length;
  const incoming=city.logistics.shipments.filter(s=>s.buyer===b&&!['delivered','cancelled'].includes(s.status)).reduce((n,s)=>n+(s.garments||[]).filter(g=>g.uniformCompanyId===b.id).length,0);
  let ready=0,pending=0;
  for(const tailor of tailors){
   ready+=(tailor.garments||[]).filter(g=>g.uniformCompanyId===b.id&&usable(g)).length;
   pending+=(tailor.companyUniformOrders||[]).filter(o=>o.companyId===b.id).reduce((n,o)=>n+o.remaining,0);
  }
  const quantity=Math.max(0,needed-stocked-incoming-ready-pending);
  const tailor=tailors.find(t=>t!==b)||tailors[0];
  if(quantity&&tailor){tailor.companyUniformOrders??=[];tailor.companyUniformOrders.push({companyId:b.id,remaining:quantity});}
  let remaining=Math.max(0,needed-stocked-incoming);
  for(const seller of tailors){
   const garments=(seller.garments||[]).filter(g=>g.uniformCompanyId===b.id&&usable(g)).slice(0,remaining);
   if(!garments.length)continue;
   if(seller===b)continue;
   const limit=city.logistics.transportLimit(seller,b),ids=garments.slice(0,limit).map(g=>g.garmentId);
   if(ids.length&&city.logistics.order(seller,b,'roupas',ids.length,city.economy.goods.roupas.price,{purpose:'company-uniforms',garmentIds:ids,reserveBalance:(b.workers?.length||0)*(b.wage||0)*60}))remaining-=ids.length;
  }
 }
}

export function manufactureCompanyUniform(city,tailor,g){
 const order=tailor.companyUniformOrders?.find(o=>o.remaining>0&&city.building(o.companyId)?.active&&!city.building(o.companyId)?.entity.destroyed);
 if(!order)return false;
 const company=city.building(order.companyId);markCompanyUniform(city,company,g);
 order.remaining--;
 tailor.companyUniformOrders=tailor.companyUniformOrders.filter(o=>o.remaining>0);
 return true;
}
