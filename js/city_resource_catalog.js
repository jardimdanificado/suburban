import {NATURAL_PLANTS} from './plant_catalog.js';
import {ANIMAL_SPECIES} from './animal_catalog.js';
import {INDUSTRIAL_GOODS} from './city_industries.js';
import {taxRate,taxCategory} from './city_sales_tax.js';

export const RESOURCE_SCHEMA_VERSION=1;
const cityIdentity=city=>String(city.worldPort?.cityId??`${city.world?.worldId??city.worldId??`world-${city.world?.seed??city.initialSeed??1337}`}:local`);
const PARTS={wood:'Madeira',bark:'Casca',leaf:'Folhas',fruit:'Fruto',sap:'Seiva',fat:'Gordura',meat:'Carne',hide:'Couro',milk:'Leite',eggs:'Ovos',wool:'Lã',extract:'Extrato vegetal',rendered_fat:'Gordura beneficiada'};
const RECURRING={milk:'leite',eggs:'ovos',wool:'la'};
const validQuantity=q=>Number.isSafeInteger(q)&&q>=0;
const industrySourceCache=new WeakMap();
// Provenance is an immutable record of production, not the remaining stock.
// Keep append bookkeeping outside the graph; legacy dictionaries are admitted
// once, and reconciliation can discover replacements made by old readers.
const lotJournals=new WeakMap();
function sealLotValue(value,seen=new WeakSet()){
 if(value===null||typeof value!=='object')return typeof value!=='function';
 if(seen.has(value))return true;
 if(!Array.isArray(value)&&Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)return false;
 seen.add(value);
 for(const key of Object.keys(value)){
  const descriptor=Object.getOwnPropertyDescriptor(value,key);
  if(descriptor.get||descriptor.set||!sealLotValue(descriptor.value,seen))return false;
 }
 Object.freeze(value);return true;
}
export function invalidateResourceLotJournal(catalog){lotJournals.delete(catalog);}
function frozenLotValue(value,seen=new WeakSet()){
 if(value===null||typeof value!=='object')return typeof value!=='function';
 if(seen.has(value))return true;
 if(!Object.isFrozen(value)||!Array.isArray(value)&&Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)return false;
 seen.add(value);
 for(const key of Object.keys(value)){
  const descriptor=Object.getOwnPropertyDescriptor(value,key);
  if(descriptor.get||descriptor.set||!frozenLotValue(descriptor.value,seen))return false;
 }
 return true;
}
export function resourceLotJournal(catalog,{reconcile=false}={}){
 let journal=lotJournals.get(catalog);
 if(journal?.lots===catalog.lots&&!reconcile)return journal;
 const entries=Object.entries(catalog.lots);
 if(journal?.lots===catalog.lots&&entries.length===journal.entries.length&&entries.every(([key,lot],i)=>key===journal.entries[i][0]&&lot===journal.entries[i][1]))return journal;
 journal={lots:catalog.lots,entries,sealed:true};
 for(const [,lot]of entries)if(!frozenLotValue(lot))journal.sealed=false;
 lotJournals.set(catalog,journal);return journal;
}
function appendLot(catalog,id,lot){
 const journal=resourceLotJournal(catalog),replacing=Object.hasOwn(catalog.lots,id);
 catalog.lots[id]=lot;
 if(replacing){invalidateResourceLotJournal(catalog);return;}
 journal.entries.push([id,lot]);if(!sealLotValue(lot))journal.sealed=false;
}
const inbound=(holder,good)=>(holder?.incoming?.[good]||0)+(holder?.worldIncoming?.[good]||0)+(holder?.importIncoming?.[good]||0);
const industryCompatible=(good,material)=>material?.resource&&!material.processed&&(good==='madeira'?material.kind==='plant'&&material.part==='wood':good==='ervas'?material.kind==='plant'&&['leaf','bark'].includes(material.part):good==='fibras'?material.kind==='animal'&&material.part==='wool':false);
const manifestHash=value=>{let hash=2166136261;for(const char of JSON.stringify(value))hash=Math.imul(hash^char.charCodeAt(0),16777619);return (hash>>>0).toString(36);};
export function resourceGood(kind,species,part){return `bio:${kind}:${species}:${part}`;}

/** The inventory owns units; these records own identity and provenance only. */
export class CityResourceCatalog{
 constructor(city){this.city=city;this.schemaVersion=RESOURCE_SCHEMA_VERSION;this.definitions={};this.lots={};this.nextLotId=1;this.revision=0;this.receivedTransfers={};this.exportManifests={};}
 // Only the new authoritative worker takes this ownership of a legacy save.
 // A read mirror must remain able to apply deltas from a legacy writer.
 sealProvenance(){for(const lot of Object.values(this.lots))sealLotValue(lot);invalidateResourceLotJournal(this);}
 compactCitizenInventories(){
  // Adopt old dense inventories once at worker initialization. Actual cargo,
  // ordinary goods and the inventory objects themselves keep their identities.
  for(const citizen of this.city.citizens||[])for(const [good,quantity]of Object.entries(citizen.inventory||{}))if(quantity===0&&this.definitions[good]?.resource===true)delete citizen.inventory[good];
 }
 ensureState(){this.definitions??={};this.lots??={};this.receivedTransfers??={};this.exportManifests??={};this.nextLotId??=1;this.revision??=0;this.schemaVersion=RESOURCE_SCHEMA_VERSION;for(const [id,spec]of Object.entries(this.definitions))this.registerGood(id,spec);return this;}
 registerGood(id,spec={}){
  if(typeof id!=='string'||!id||!spec.label)return null;
  const economy=this.city.economy,basePrice=Math.max(1,Math.round(spec.basePrice??spec.price??300));
  const definition={...this.definitions[id],...spec,id,basePrice};delete definition.price;
  const fresh=!this.definitions[id],catalogMissing=!economy.goods[id];this.definitions[id]=definition;
  const good=economy.goods[id]??={};Object.assign(good,definition);
  Object.defineProperty(good,'price',{configurable:true,enumerable:true,get:()=>this.city.currency.price(basePrice*(this.city.economy.market?.[id]?.multiplier||1)*(1+taxRate(this.city,taxCategory(id))))});
  for(const key of ['initialStock','produced','consumed','lost']){economy[key]??={};economy[key][id]??=0;}
  if(fresh||catalogMissing)for(const holder of [...(this.city.buildings||[]),...(definition.resource===true?[]:this.city.citizens||[]),...(this.city.logistics?.shipments||[]),this.city.worldPort,economy.importDepot,...(economy.externalImporters?.values?.()||[])])if(holder?.inventory){holder.inventory[id]??=0;holder.incoming??={};}
  if(fresh)this.revision++;return id;
 }
 describe(kind,species,part){
  const spec=kind==='plant'?NATURAL_PLANTS[species]:kind==='animal'?ANIMAL_SPECIES[species]:null;if(!spec)return null;
  if(kind==='plant'&&!['wood','bark','leaf','fruit','sap','extract'].includes(part)||kind==='animal'&&!['fat','meat','hide','milk','eggs','wool','rendered_fat'].includes(part))return null;
  if(kind==='plant'&&['wood','bark','sap'].includes(part)&&!(spec.wood>0))return null;
  if(kind==='animal'&&RECURRING[part]&&!spec.products?.[RECURRING[part]])return null;
  const id=resourceGood(kind,species,part);
  const processed=part==='extract'||part==='rendered_fat',rawPart=part==='extract'?'leaf':part==='rendered_fat'?'fat':null;
  const inputGood=rawPart?resourceGood(kind,species,rawPart):null;
  return {id,label:`${PARTS[part]} de ${spec.label.toLowerCase()}`,kind,species,part,renewable:kind==='plant'?!['wood'].includes(part):!!RECURRING[part],processed,inputGood,yield:processed?2:1,basePrice:processed?900:part==='wood'?250:part==='fat'?480:320,resource:true};
 }
 material(kind,species,part){
  const id=resourceGood(kind,species,part);if(this.definitions[id])return id;const definition=this.describe(kind,species,part);if(!definition)return null;
  if(definition.inputGood){const [,inputKind,inputSpecies,inputPart]=definition.inputGood.split(':');this.material(inputKind,inputSpecies,inputPart);}
  return this.registerGood(id,definition);
 }
 get materials(){return Object.values(this.definitions).filter(row=>row.resource);}
 availableMaterials({includeProcessed=false}={}){
  const result=new Map();
  for(const plant of this.city.nature?.plants?.values?.()||[]){if(plant.entity?.destroyed||plant.stage!=='mature'||plant.speciesVerified===false||!NATURAL_PLANTS[plant.species])continue;for(const part of ['leaf',...(NATURAL_PLANTS[plant.species].wood>0?['wood','bark','sap']:[]),...(Object.keys(NATURAL_PLANTS[plant.species].products||{}).length?['fruit']:[]),...(includeProcessed?['extract']:[])]){const row=this.describe('plant',plant.species,part);result.set(row.id,row);}}
  for(const animal of this.city.fauna?.animals?.values?.()||[]){const spec=ANIMAL_SPECIES[animal.species];if(!spec||animal.entity?.destroyed||animal.dead||spec.aquatic)continue;const extractable=animal.category==='livestock'||this.city.fauna.wildCount(animal.species)>this.city.fauna.minViableCount(animal.species);for(const part of [...(extractable?['fat','meat','hide']:[]),...Object.keys(RECURRING).filter(p=>spec.products?.[RECURRING[p]]),...(includeProcessed&&extractable?['rendered_fat']:[])]){const row=this.describe('animal',animal.species,part);result.set(row.id,row);}}
  return [...result.values()].sort((a,b)=>a.id.localeCompare(b.id));
 }
 /** Resolve interchangeable industrial feedstocks; exact biological recipes keep their identity. */
 industryInputs(building,inputs={}){
  const resolved={...inputs};if(!building||!Object.keys(inputs).some(g=>['madeira','ervas','fibras'].includes(g)))return resolved;
  const choices=building.resourceInputChoices??={},orders=(this.city.extraction?.orders||[]).filter(o=>o.buildingId===building.id&&!['completed','cancelled'].includes(o.status));
  const materials=this.materials,ordered=good=>orders.some(o=>o.good===good),supply=good=>(building.inventory?.[good]||0)+inbound(building,good);
  let sources;
  const physicalSources=()=>{if(!sources){let cached=industrySourceCache.get(this);if(!cached||cached.minute!==this.city.minute){cached={minute:this.city.minute,materials:this.availableMaterials()};industrySourceCache.set(this,cached);}sources=cached.materials;}return sources;};
  for(const [good,quantity]of Object.entries(inputs)){
   if(!['madeira','ervas','fibras'].includes(good)||!validQuantity(quantity)||quantity<1||supply(good)>=quantity)continue;
   const compatible=materials.filter(m=>industryCompatible(good,m)).sort((a,b)=>a.id.localeCompare(b.id));
   const previous=this.definitions[choices[good]],pending=industryCompatible(good,previous)&&(inbound(building,previous.id)>0||ordered(previous.id));
   let selected=pending?previous:compatible.filter(m=>supply(m.id)>0).sort((a,b)=>Number((building.inventory?.[b.id]||0)>=quantity)-Number((building.inventory?.[a.id]||0)>=quantity)||supply(b.id)-supply(a.id)||a.id.localeCompare(b.id))[0];
   selected??=compatible.find(m=>ordered(m.id));
   selected??=compatible.find(m=>(this.city.economy.businesses||[]).some(b=>b!==building&&b.active&&!b.entity?.destroyed&&(b.inventory?.[m.id]||0)>0));
   selected??=physicalSources().find(m=>industryCompatible(good,m));
   if(!selected)continue;
   const id=this.definitions[selected.id]?selected.id:this.material(selected.kind,selected.species,selected.part);if(!id)continue;
   choices[good]=id;delete resolved[good];resolved[id]=(resolved[id]||0)+quantity;
  }
  return resolved;
 }
 addLot(holder,good,quantity,source={}){
  if(!holder||!validQuantity(quantity)||quantity===0)return null;
  if(!this.definitions[good]){const spec=INDUSTRIAL_GOODS[good];if(!spec||!this.city.economy.goods[good])return null;this.registerGood(good,{label:spec.label,basePrice:spec.price,resource:false,derived:true});}
  const id=`lot:${cityIdentity(this.city)}:${this.nextLotId++}`;
  const lot={createdAt:this.city.minute,sourceKind:'unknown',quality:70,contamination:[],parents:[],...structuredClone(source),id,good,quantity};appendLot(this,id,lot);
  holder.resourceLots??={};(holder.resourceLots[good]??=[]).push({lotId:id,quantity});return lot;
 }
 /** The economy owns inventory accounting; only consume/create provenance here. */
 recordProduction(building,inputs,outputs,worker){
  if(!building||!Object.entries(inputs||{}).every(([good,q])=>validQuantity(q)&&(building.inventory?.[good]||0)>=q))return [];
  const parents=Object.entries(inputs||{}).flatMap(([good,q])=>this.takeLots(building,good,q));if(!parents.length)return [];
  return Object.entries(outputs||{}).map(([good,q])=>this.addLot(building,good,q,{sourceKind:'production',sourceId:building.id,workerId:worker?.id??null,companyId:building.companyId||building.accountId,parents:parents.map(row=>({...row}))})).filter(Boolean);
 }
 reconcileLots(holder,good){
  const definition=this.definitions[good];if(!holder||!definition?.derived||definition.resource)return [];
  const tracked=(holder.resourceLots?.[good]||[]).reduce((n,row)=>n+row.quantity,0),physical=Math.max(0,Math.floor(holder.inventory?.[good]||0));
  return this.takeLots(holder,good,Math.max(0,tracked-physical));
 }
 takeLots(holder,good,quantity){
  if(!validQuantity(quantity)||quantity===0)return [];
  const entries=holder?.resourceLots?.[good]||[],taken=[];let remaining=quantity;
  for(const entry of entries){if(remaining<=0)break;const q=Math.min(remaining,entry.quantity);if(q>0){taken.push({lotId:entry.lotId,quantity:q});entry.quantity-=q;remaining-=q;}}
  if(holder?.resourceLots)holder.resourceLots[good]=entries.filter(e=>e.quantity>0);
  return taken;
 }
 moveLots(from,to,good,quantity){
  if(!this.definitions[good]||!to||from===to)return [];
  const moved=this.takeLots(from,good,quantity);to.resourceLots??={};const target=to.resourceLots[good]??=[];
  for(const row of moved){const existing=target.find(e=>e.lotId===row.lotId);if(existing)existing.quantity+=row.quantity;else target.push({...row});}return moved;
 }
 consume(holder,good,quantity,{reason='resource-consumed'}={}){
  if(!validQuantity(quantity)||!(quantity>0)||(holder?.inventory?.[good]||0)<quantity)return false;
  const provenance=this.takeLots(holder,good,quantity);holder.inventory[good]-=quantity;
  this.city.economy.consumed[good]=(this.city.economy.consumed[good]||0)+quantity;
  this.city.economy.recordGoods(reason,good,quantity,holder.id,null);return provenance;
 }
 convert(holder,from,to,quantity){
  const definition=this.definitions[from],allowed=definition?.part==='wood'&&to==='madeira'||definition?.part==='sap'&&to==='resina'||['leaf','bark'].includes(definition?.part)&&to==='ervas'||definition?.kind==='animal'&&RECURRING[definition.part]===to;
  if(!allowed||!this.city.economy.goods[to])return false;const parents=this.consume(holder,from,quantity,{reason:'resource-conversion-input'});if(parents===false)return false;
  holder.inventory[to]=(holder.inventory[to]||0)+quantity;this.city.economy.produced[to]=(this.city.economy.produced[to]||0)+quantity;this.city.economy.recordGoods('resource-conversion',to,quantity,null,holder.id,{parents});return true;
 }
 exportHolder(holder){
  const holdings=Object.fromEntries(Object.entries(holder?.resourceLots||{}).map(([good,rows])=>[good,rows.filter(r=>r.quantity>0).map(r=>({...r}))]).filter(([,rows])=>rows.length));
  const ids=new Set(Object.values(holdings).flat().map(r=>r.lotId)),pending=[...ids];while(pending.length){const id=pending.pop();for(const parent of this.lots[id]?.parents||[]){const parentId=typeof parent==='string'?parent:parent.lotId;if(parentId&&!ids.has(parentId)){ids.add(parentId);pending.push(parentId);}}}
  const goods=new Set([...Object.keys(holdings),...Object.keys(holder?.inventory||{}).filter(g=>this.definitions[g]&&(holder.inventory[g]||0)>0),...[...ids].map(id=>this.lots[id]?.good).filter(Boolean)]);
  return {version:1,originCityId:cityIdentity(this.city),definitions:Object.fromEntries([...goods].map(g=>[g,{...this.definitions[g]}])),lots:Object.fromEntries([...ids].filter(id=>this.lots[id]).map(id=>[id,JSON.parse(JSON.stringify(this.lots[id]))])),holdings};
 }
 importHolder(holder,manifest,transferId){
  if(!holder||!manifest||manifest.version!==1||!transferId||!manifest.definitions||!manifest.lots||!manifest.holdings)return false;
  this.receivedTransfers??={};const signature=manifestHash(manifest),old=this.receivedTransfers[transferId];if(old)return old.holderId===holder.id&&old.signature===signature;
  for(const [good,spec]of Object.entries(manifest.definitions)){if(spec.id!==good||!spec.label||!Number.isFinite(spec.basePrice)||spec.basePrice<1)return false;const existing=this.definitions[good];if(existing&&['kind','species','part'].some(k=>existing[k]!==spec[k]))return false;}
  for(const [good,rows]of Object.entries(manifest.holdings)){if(!manifest.definitions[good]||!Array.isArray(rows))return false;let total=0;for(const row of rows){const lot=manifest.lots[row.lotId];if(!lot||lot.id!==row.lotId||lot.good!==good||!validQuantity(row.quantity)||row.quantity<1||row.quantity>lot.quantity)return false;total+=row.quantity;}const existing=(holder.resourceLots?.[good]||[]).reduce((n,r)=>n+r.quantity,0);if(existing+total>(holder.inventory?.[good]||0))return false;}
  for(const [id,lot]of Object.entries(manifest.lots)){if(lot.id!==id||!lot.good||!validQuantity(lot.quantity)||lot.quantity<1)return false;const existing=this.lots[id];if(existing&&JSON.stringify(existing)!==JSON.stringify(lot))return false;}
  for(const [good,spec]of Object.entries(manifest.definitions))this.registerGood(good,spec);
  for(const [id,lot]of Object.entries(manifest.lots))if(!this.lots[id])appendLot(this,id,JSON.parse(JSON.stringify(lot)));
  holder.resourceLots??={};for(const [good,rows]of Object.entries(manifest.holdings)){const current=holder.resourceLots[good]??=[];for(const row of rows){const existing=current.find(r=>r.lotId===row.lotId);if(existing)existing.quantity+=row.quantity;else current.push({...row});}}
  this.receivedTransfers[transferId]={holderId:holder.id,signature,minute:this.city.minute};return true;
 }
 exportManifest(holder,good,quantity,transferId){
  if(!transferId||!this.definitions[good]?.resource||!validQuantity(quantity)||quantity<1||(holder?.inventory?.[good]||0)<quantity)return null;
  this.exportManifests??={};const previous=this.exportManifests[transferId];if(previous)return previous.good===good&&previous.quantity===quantity?JSON.parse(JSON.stringify(previous)):null;
  let remaining=quantity;const rows=[];for(const row of holder.resourceLots?.[good]||[]){const q=Math.min(row.quantity,remaining);if(q>0){rows.push({lotId:row.lotId,quantity:q});remaining-=q;}if(!remaining)break;}if(remaining)return null;
  const subset={inventory:{[good]:quantity},resourceLots:{[good]:rows}},manifest={...this.exportHolder(subset),kind:'resource',transferId,good,quantity};
  this.exportManifests[transferId]=manifest;return JSON.parse(JSON.stringify(manifest));
 }
 importManifest(manifest,transferId,holder=null,quantity=manifest?.quantity){
  if(!manifest||manifest.kind!=='resource'||manifest.transferId!==transferId||!validQuantity(quantity)||quantity<1||manifest.quantity!==quantity||!manifest.definitions?.[manifest.good]?.resource||Object.keys(manifest.holdings||{}).some(g=>g!==manifest.good)||(manifest.holdings?.[manifest.good]||[]).reduce((n,row)=>n+row.quantity,0)!==quantity)return false;
  for(const [good,spec]of Object.entries(manifest.definitions)){if(!spec.resource)continue;const canonical=this.describe(spec.kind,spec.species,spec.part);if(!canonical||canonical.id!==good)return false;}
  if(holder)return this.attachImportedLots(holder,manifest,transferId,quantity);
  // Registry admission deliberately has no physical inventory side effect.
  const catalogueHolder={id:`catalog:${transferId}`,inventory:{[manifest.good]:quantity}};
  return this.importHolder(catalogueHolder,manifest,`catalog:${transferId}`);
 }
 attachImportedLots(holder,manifest,transferId,quantity=manifest?.quantity){
  if(!holder||manifest?.quantity!==quantity||manifest.transferId!==transferId)return false;
  return this.importHolder(holder,manifest,`holding:${transferId}`);
 }
 page({offset=0,limit=50}={}){const rows=Object.values(this.lots);return {total:rows.length,rows:rows.slice(Math.max(0,offset),Math.max(0,offset)+Math.min(100,Math.max(1,limit)))};}
}
