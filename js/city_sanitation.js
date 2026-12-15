import {soilDirt,washDirt} from './city_dirt.js';
import {activityRoomReady} from './city_interiors.js?v=citizen-access-1';
import { inventoryFree } from './city_inventory.js';
import { HOUSING_TYPES } from './city_housing.js?v=housing-reconcile-1';
import {reducedCadence} from './city_fast_forward.js';
export const SANITATION_RULES = { emergencyReliefMinutes:5, dirtPerUse: 6, freeCleaningInterval: 0, paidCleaningInterval: 180, privateCleaningInterval: 1440, bathroomCleaningLabor:12, fecesCleaningBaseLabor:8, fecesCleaningExtraLabor:4, cleaningPrice: 400, usePrice: 300, wastePerUse: 1, wasteToStone: 2 };
const clamp = n => Math.max(0, Math.min(100, n));
const facilityChoiceIndexes=new WeakMap();
const sharedResidents=new WeakMap();
const sanitationStepCache=new WeakMap();
const unreachableCleaningTargets=new WeakMap();
const sameIds=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((id,index)=>id===b[index]);
function facilityChoiceIndex(sanitation,residents){
  const city=sanitation.city,signature=`${city.minute}:${city.structureRevision}:${city.housing.homes.size}:${sanitation.facilities.size}`;
  let index=facilityChoiceIndexes.get(sanitation);if(index?.signature===signature&&index.residents===residents)return index;
  const byAccess=new Map(),byBuilding=new Map(),byOwner=new Map(),byHome=new Map(),vacant=[],order=new Map();let position=0;
  for(const facility of sanitation.facilities.values()){
    let rows=byAccess.get(facility.access);if(!rows)byAccess.set(facility.access,rows=[]);rows.push(facility);
    rows=byBuilding.get(facility.buildingId);if(!rows)byBuilding.set(facility.buildingId,rows=[]);rows.push(facility);
    const building=city.building(facility.buildingId);if(building?.ownerId!=null){rows=byOwner.get(building.ownerId);if(!rows)byOwner.set(building.ownerId,rows=[]);rows.push(facility);}
    if(residents&&facility.access==='home'&&!residents.has(facility.homeId)&&!facility.homeIds?.some(id=>residents.has(id)))vacant.push(facility);
    if(facility.homeId){rows=byHome.get(facility.homeId);if(!rows)byHome.set(facility.homeId,rows=[]);rows.push(facility);}
    for(const homeId of facility.homeIds||[]){rows=byHome.get(homeId);if(!rows)byHome.set(homeId,rows=[]);rows.push(facility);}
    order.set(facility,position++);
  }
  index={signature,byAccess,byBuilding,byOwner,byHome,vacant,order,candidates:new Set(),ordered:[],residents,residentHomes:null};facilityChoiceIndexes.set(sanitation,index);return index;
}
function facilityChoices(sanitation,c,search,index){
  const candidates=index.candidates;candidates.clear();
  const add=rows=>{for(const facility of rows||[])candidates.add(facility);};
  add(index.byAccess.get('public'));add(index.byAccess.get('paid'));
  if(!search.access)add(index.byAccess.get('home'));
  add(index.byBuilding.get(c.jobId));add(index.byBuilding.get(c.custody?.jailId));
  add(index.byOwner.get(c.id));
  // A vacant unit can change hands before the next housing update.
  for(const f of index.vacant)if(sanitation.city.units.get(f.unitId)?.ownerId===c.accountId)candidates.add(f);
  if(c.homeId)add(index.byHome.get(c.homeId));
  const access=search.access;
  if(access?.hostIds?.size){
    if(!index.residentHomes){
      const homes=new Map();for(const [homeId,residents] of access.residents){for(const resident of residents){let ids=homes.get(resident.id);if(!ids)homes.set(resident.id,ids=[]);ids.push(homeId);}}
      index.residentHomes=homes;
    }
    for(const hostId of access.hostIds)for(const homeId of index.residentHomes.get(hostId)||[])add(index.byHome.get(homeId));
  }
  const ordered=index.ordered;ordered.length=0;for(const facility of candidates)ordered.push(facility);ordered.sort((a,b)=>index.order.get(a)-index.order.get(b));return ordered;
}
// A synchronous facility search may inspect hundreds of homes. Only existing
// contacts can grant visitor access; enumerate them once for this search.
const permitsVisit=view=>view&&view.affection>=65&&view.trust>=50&&view.resentment<30;
function visitorAccess(city,c){
  const society=city.society,housing=city.housing;
  if(!(society?.contactIndex instanceof Map)||!(society.relations instanceof Map)||!housing.indexResidents)return null;
  const hostIds=new Set();
  for(const key of society.contactIndex.get(c.id)||[]){
    const relation=society.relations.get(key);if(!relation)continue;
    const id=relation.a===c.id?relation.b:relation.a,view=relation.views?.[id];
    if(permitsVisit(view))hostIds.add(id);
  }
  return {residents:housing.indexResidents(),hostIds};
}
function residentStatus(housing,home,c,access){
  if(!access)return housing.residentAccessStatus(home,c);
  const residents=access.residents.get(home.id);if(!residents?.length)return 0;
  for(const resident of residents)if(resident.id===c.id||access.hostIds.has(resident.id))return 2;
  return 1;
}
// A single bathroom can serve hundreds of homes. Membership changes with
// housing's resident index, but the host's opinion can change on every call.
function sharedBathroomAccess(city,f,c,access){
  const housing=city.housing;
  let entry=sharedResidents.get(f);
  if(!entry||entry.homeIds!==f.homeIds||entry.homeId!==f.homeId){
    entry={homeIds:f.homeIds,homeId:f.homeId,ids:new Set(f.homeIds)};
    if(f.homeId)entry.ids.add(f.homeId);
    sharedResidents.set(f,entry);
  }
  if(c.homeId&&entry.ids.has(c.homeId))return true;
  const residents=access?.residents??housing.indexResidents();
  if(entry.residents!==residents||entry.count!==housing.homes.size){
    const people=new Set();let hasHome=false;
    for(const id of entry.ids){
      const home=housing.homes.get(id);if(!home)continue;
      hasHome=true;
      for(const person of residents.get(home.id)||[])people.add(person.id);
    }
    entry.residents=residents;entry.count=housing.homes.size;entry.people=people;entry.hasHome=hasHome;
  }
  if(entry.people.has(c.id))return true;
  if(!entry.people.size)return entry.hasHome&&city.units.get(f.unitId)?.ownerId===c.accountId;
  if(access){
    for(const id of access.hostIds)if(entry.people.has(id))return true;
  }else{
    const {contactIndex,relations}=city.society;
    for(const key of contactIndex.get(c.id)||[]){
      const relation=relations.get(key);if(!relation)continue;
      const id=relation.a===c.id?relation.b:relation.a;
      if(!entry.people.has(id))continue;
      if(permitsVisit(relation.views?.[id]))return true;
    }
  }
  return false;
}
export class CitySanitation {
  constructor(city) { this.city = city; this.facilities = new Map(); this.jobs = []; this.streetFeces = new Map(); this.fecesRevision=0; this.stains = new Map(); this.stainRevision=0; this.nextStainId=1; this.cleanedStains=0; this.pendingTerrainErases=[]; this.nextJobId = 1; this.cleaned = 0; this.cleanedFeces=0; this.collected = 0; }
  invalidateFacilityChoiceIndex(){facilityChoiceIndexes.delete(this);}
  updateFacilityHomeIds(facility,homeIds){if(!facility||sameIds(facility.homeIds,homeIds))return false;facility.homeIds=homeIds;this.invalidateFacilityChoiceIndex();return true;}
  removeFacility(id){const removed=this.facilities.delete(id);if(removed)this.invalidateFacilityChoiceIndex();return removed;}
  addFacility(b, { unitId = null, homeId = null, homeIds = null, access = 'employees' } = {}) {
    const id = `toilet:${unitId || b.id}`;
    if (this.facilities.has(id)) {const existing=this.facilities.get(id),price=access==='paid'?this.city.currency.price(SANITATION_RULES.usePrice):0,changed=existing.buildingId!==b.id||existing.unitId!==unitId||existing.homeId!==homeId||existing.access!==access||existing.price!==price||homeIds&&!sameIds(existing.homeIds,homeIds);existing.buildingId=b.id;existing.unitId=unitId;existing.homeId=homeId;existing.access=access;existing.price=price;if(homeIds)existing.homeIds=homeIds;if(changed)this.invalidateFacilityChoiceIndex();return existing;}
    const f = { id, buildingId: b.id, unitId, homeId, homeIds:homeIds||null, access, price: access === 'paid' ? this.city.currency.price(SANITATION_RULES.usePrice) : 0, cleanliness: 100, uses: 0, occupantId: null, busyUntil: 0, createdAt: this.city.minute, lastCleanedAt: this.city.minute, cleaningJobId: null };
    this.facilities.set(id, f);this.invalidateFacilityChoiceIndex();return f;
  }
  setupBuilding(b) {
    b.litter ??= 0;
    if (HOUSING_TYPES.includes(b.type)) {
      for (const u of b.units.filter(u => u.roomType === 'bathroom')) {const homes=[...this.city.housing.homes.values()].filter(h=>h.buildingId===b.id&&h.bathroomUnitId===u.id).map(h=>h.id);this.addFacility(b, { unitId: u.id, homeId: u.homeId, homeIds:homes, access: 'home' });}
      this.setupBusinessRooms(b);
    } else {
      const access = ['public_toilet', 'popular_refectory'].includes(b.type) ? 'public' : b.type === 'paid_toilet' ? 'paid' : 'employees';
      const u = b.units.find(u => u.roomType === 'bathroom') || b.units.at(-1);
      if(u&&u.roomType!=='bathroom'){u.roomType='bathroom';b.layoutRevision=(b.layoutRevision||0)+1;}
      this.addFacility(b, { unitId: u?.id || null, access });
    }
  }
  setupBusinessRooms(b) {
    if (HOUSING_TYPES.includes(b.type)) return;
    if(b.type==='public_toilet'){
      for(const room of b.units){if(room.roomType!=='bathroom'){room.roomType='bathroom';b.layoutRevision=(b.layoutRevision||0)+1;}this.addFacility(b,{unitId:room.id,access:'public'});}
      return;
    }
    if(b.type==='popular_refectory'){
      // Dedicated refectories use every usable floor for meals. Circulation
      // stays separate and existing toilets keep their real facilities.
      let changed=false;
      const bathroom=b.units.find(u=>u.roomType==='bathroom')||b.units.at(-1);
      if(bathroom&&bathroom.roomType!=='bathroom'){bathroom.roomType='bathroom';changed=true;}
      for(const room of b.units){
        if(room.roomType==='bathroom'){this.addFacility(b,{unitId:room.id,access:'public'});continue;}
        if(room.roomType!=='circulation'&&room.roomType!=='dining'){room.roomType='dining';changed=true;}
      }
      if(changed)b.layoutRevision=(b.layoutRevision||0)+1;
      return;
    }
    // Reuse existing rooms so repeated setup/expansion cannot duplicate facilities.
    let bathroom = b.units.find(u => u.roomType === 'bathroom');
    bathroom ||= b.units.find(u => u.roomType === 'workspace');
    if (bathroom) {
      if(bathroom.roomType!=='bathroom'){bathroom.roomType='bathroom';b.layoutRevision=(b.layoutRevision||0)+1;}
      this.addFacility(b, { unitId: bathroom.id, access: ['public_toilet', 'popular_refectory'].includes(b.type) ? 'public' : b.type === 'paid_toilet' ? 'paid' : 'employees' });
    }
    if(b.type==='quarry'){
      const dining=b.units.find(u=>u.roomType==='dining')||b.units.find(u=>u!==bathroom&&u.roomType==='workspace');
      if(dining&&dining.roomType!=='dining'){dining.roomType='dining';b.layoutRevision=(b.layoutRevision||0)+1;}
    }
  }

  allowed(c, f, search=null) {
    const b = this.city.building(f.buildingId); if (!b) return false;
    // Older persistent saves may still mark the town hall toilet as public.
    // Enforce its staff-only rule here as well as migrating its facility data.
    if(b.type==='jail'&&c.custody?.jailId===b.id)return b.active;
    if(b.type==='townhall')return b.active&&c.jobId===b.id;
    if(b.type==='school'&&b.active&&c.education?.schoolId===b.id&&this.city.society.age(c)>=6&&!this.city.society.isAdult(c))return true;
    if (f.access === 'public' || f.access === 'paid') return f.price <= (this.city.accounts.get(this.city.payerFor(c))?.balance || 0);
    if (f.access === 'employees') return b.active && (c.jobId === b.id || c.id === b.ownerId);
    if(f.homeIds?.length>=16&&this.city.housing.indexResidents&&this.city.society?.contactIndex instanceof Map&&this.city.society.relations instanceof Map)return sharedBathroomAccess(this.city,f,c,search?.access);
    if(c.homeId&&(f.homeId===c.homeId||f.homeIds?.includes(c.homeId)))return true;
    const housing=this.city.housing,homeIds=f.homeIds||[];let hasHome=false,hasResidents=false;
    if(search&&search.access===undefined)search.access=visitorAccess(this.city,c);
    const access=search?.access;
    for(const id of homeIds){const home=housing.homes.get(id);if(!home)continue;hasHome=true;const status=residentStatus(housing,home,c,access);if(status===2)return true;if(status===1)hasResidents=true;}
    if(f.homeId&&!homeIds.includes(f.homeId)){const home=housing.homes.get(f.homeId);if(home){hasHome=true;const status=residentStatus(housing,home,c,access);if(status===2)return true;if(status===1)hasResidents=true;}}
    if(!hasHome)return false;
    if(!hasResidents&&this.city.units.get(f.unitId)?.ownerId===c.accountId)return true;
    return false;
  }
  choose(c,task='toilet') {
    // Count people already travelling as demand, without granting queue priority.
    // Otherwise every simultaneous decision picks the same still-empty cubicle.
    this.inboundMinute??=-1;
    if(this.inboundMinute!==this.city.minute){this.inboundMinute=this.city.minute;this.inboundFacilities=new Map();for(const person of this.city.citizens){if(person.entity.destroyed)continue;const id=person.task==='toilet'?person.toiletTargetId:person.task==='hygiene'?person.hygieneTargetId:null;if(id)this.inboundFacilities.set(id,(this.inboundFacilities.get(id)||0)+1);}}
    if(task==='toilet')c.trespassToiletFacilityId=null;else if(task==='hygiene')c.trespassHygieneFacilityId=null;
    if(task==='hygiene')c.hygieneWaitingSince??=this.city.minute;
    const need=task==='hygiene'?'hygiene':'toilet',waitingSince=task==='hygiene'?(c.hygieneWaitingSince??this.city.minute):(c.toiletWaitingSince??this.city.minute);
    const illegal=['toilet','hygiene'].includes(task)&&!c.custody&&(c.needs?.[need]??100)<20&&this.city.minute-waitingSince>=90;
    const search={access:visitorAccess(this.city,c)},index=facilityChoiceIndex(this,search.access?.residents);
    const choices=facilityChoices(this,c,search,index);
    const rows=this._facilityChoiceRows??=[],pool=this._facilityChoicePool??=[];this._facilityChoiceRows=rows;this._facilityChoicePool=pool;rows.length=0;let rowCount=0;
    const addChoice=(facility,trespass)=>{let row=pool[rowCount];if(!row)pool[rowCount]=row=[null,0,false,0];row[0]=facility;row[1]=this.score(c,facility);row[2]=trespass;row[3]=rowCount;rows.push(row);rowCount++;};
    for(const f of choices)if(this.allowed(c,f,search)&&this.city.units.get(f.unitId)?.roomType==='bathroom')addChoice(f,false);
    // Several bathrooms can share one entrance. A failed route applies to all
    // of them during this decision, including the private-access fallback.
    // Do not retain failures across decisions: boats and terrain can change.
    let unreachableDoors=null;
    const routeChoices=()=>{
      if(!rows.length)return false;
      // Build a stable min-heap instead of sorting every eligible facility for
      // every citizen. Path failures pop the next-best candidate lazily.
      const before=(a,b)=>a[1]===b[1]?a[3]<b[3]:a[1]<b[1];
      const siftDown=(index,size)=>{for(;;){let child=index*2+1;if(child>=size)return;const right=child+1;if(right<size&&before(rows[right],rows[child]))child=right;if(!before(rows[child],rows[index]))return;const hold=rows[index];rows[index]=rows[child];rows[child]=hold;index=child;}};
      for(let i=(rows.length>>1)-1;i>=0;i--)siftDown(i,rows.length);
      const tryChoice=row=>{
        const [f,,trespass]=row,b=this.city.building(f.buildingId),doorKey=`${b.door.x},${b.door.y}`;
        if(unreachableDoors?.has(doorKey))return false;
        const path=this.city.findPath(c.entity,b.door);
        if(path===null){(unreachableDoors??=new Set()).add(doorKey);return false;}
        const previous=c.task==='toilet'?c.toiletTargetId:c.task==='hygiene'?c.hygieneTargetId:null;if(previous)this.inboundFacilities.set(previous,Math.max(0,(this.inboundFacilities.get(previous)||0)-1));this.inboundFacilities.set(f.id,(this.inboundFacilities.get(f.id)||0)+1);
        if(task==='toilet'){c.toiletTargetId=f.id;if(trespass)c.trespassToiletFacilityId=f.id;}else{c.hygieneTargetId=f.id;if(trespass)c.trespassHygieneFacilityId=f.id;else c.hygieneWaitingSince=null;}c.task=task;c.targetId=b.id;c.path=path;
        if(trespass)c.action=task==='hygiene'?'Indo usar sem autorização a pia de uma propriedade privada':'Indo usar sem autorização o banheiro de uma propriedade privada';
        return true;
      };
      while(rows.length){const best=rows[0],last=rows.pop();if(rows.length){rows[0]=last;siftDown(0,rows.length);}if(tryChoice(best)){rows.length=0;return true;}}
      return false;
    };
    if(routeChoices())return true;
    if(illegal){
      rowCount=0;const businesses=this.city.economy.businesses,businessIds=this._businessIdsScratch??=new Set();businessIds.clear();for(const business of businesses)businessIds.add(business.id);
      for(const f of index.byAccess.get('employees')||[])if(this.city.units.get(f.unitId)?.roomType==='bathroom'&&!this.allowed(c,f)){
        const b=this.city.building(f.buildingId);if(b?.active&&!b.entity.destroyed&&!['jail','townhall','hospital','clinic','public_toilet','paid_toilet','popular_refectory'].includes(b.type)&&(b.ownerId!=null||businessIds.has(b.id)))addChoice(f,true);
      }
      if(routeChoices())return true;
    }
    return false;
  }
  score(c, f) {
    const b = this.city.building(f.buildingId);
    const entrance=b.officeTenantOf?this.city.building(b.officeTenantOf)||b:b;
    let queued=0;const queue=entrance.serviceQueue;
    if(queue)for(let i=0;i<queue.length;i++){const e=queue[i];if(e.buildingId===b.id&&(e.kind==='toilet'||e.kind==='hygiene')&&e.resource===f.id&&e.citizenId!==c.id)queued++;}
    const room=this.city.units?.get?.(f.unitId);
    const busy=(f.occupantId&&f.occupantId!==c.id&&this.city.minute<f.busyUntil)||!!room?.activityReservedIds?.some(id=>id!==c.id);
    return Math.hypot(c.entity.x - b.door.x, c.entity.y - b.door.y) + (100 - f.cleanliness) * .12 + f.price / 50 + Math.max(queued,this.inboundFacilities?.get(f.id)||0)*35+(busy?60:0) - ((f.homeId === c.homeId || f.homeIds?.includes(c.homeId)) ? 24 : 0) - (c.jobId === b.id ? 4 : 0);
  }
  isBusy(f, c) {
    if (!f) return false;
    if (f.occupantId && f.occupantId !== c.id && this.city.minute < f.busyUntil) return true;
    const room = this.city.units?.get?.(f.unitId);
    if (room?.activityReservedIds?.some(id => id !== c.id)) return true;
    const b = this.city.building(f.buildingId), entrance = b?.officeTenantOf ? this.city.building(b.officeTenantOf) || b : b;
    if (entrance?.serviceQueue?.some(e => e.buildingId === b.id && (e.kind === 'toilet' || e.kind === 'hygiene') && e.resource === f.id && e.citizenId !== c.id)) return true;
    const inbound = this.inboundFacilities?.get(f.id) || 0;
    const own = (c.task === 'toilet' && c.toiletTargetId === f.id) || (c.task === 'hygiene' && c.hygieneTargetId === f.id) ? 1 : 0;
    return inbound > own;
  }
  releaseHygieneSelection(c) {
    if (c.hygieneTargetId && this.inboundFacilities) {
      this.inboundFacilities.set(c.hygieneTargetId, Math.max(0, (this.inboundFacilities.get(c.hygieneTargetId) || 0) - 1));
    }
    c.hygieneTargetId = null;
    c.trespassHygieneFacilityId = null;
    c.targetId = null;
    c.path = [];
  }
  addWaste(b, amount = 1) {
    const stored = Math.min(amount, inventoryFree(b)); b.inventory.lixo += stored; b.litter += amount - stored;
    this.city.economy.produced.lixo += amount;
    this.city.economy.recordGoods('waste', 'lixo', amount, null, b.id);
  }
  emergencyRelief(c) {
    if(c.emergencyRelief)return;
    this.city.furniture?.release(c);
    c.emergencyRelief={startedAt:this.city.minute,endsAt:this.city.minute+SANITATION_RULES.emergencyReliefMinutes};
    c.toiletWaitingSince=null;c.toiletTargetId=null;c.trespassToiletFacilityId=null;c.servicePaid=null;c.targetId=null;c.path=[];
    if(c.indoorLocation)c.indoorLocation.path=[];
    c.task='emergency-relief';c.seated=true;c.action='Aliviando-se por falta de banheiro';
  }
  advanceEmergencyRelief(c) {
    if(!c.emergencyRelief)return false;
    if(this.city.minute<c.emergencyRelief.endsAt){
      c.task='emergency-relief';c.path=[];c.seated=true;c.action='Aliviando-se por falta de banheiro';return true;
    }
    c.emergencyRelief=null;c.seated=false;c.furnitureUse=null;
    c.needs.toilet=clamp(c.needs.toilet+65);c.needs.hygiene=clamp(c.needs.hygiene-12);c.mood=Math.max(-25,(c.mood||0)-8);
    c.toiletWaitingSince=null;c.toiletTargetId=null;c.task=null;c.targetId=null;c.path=[];c.action='Aliviou-se por falta de banheiro';
    const place=this.depositFeces(c),inside=place.scope==='building';this.outdoorIncidents=(this.outdoorIncidents||0)+(!inside?1:0);
    this.disgustNearby(place,c);
    this.city.log(`${c.entity.properties.name} não conseguiu chegar ao banheiro e deixou fezes ${inside?'dentro de um prédio':'na via pública'}.`, 'sanitation', [c.id], {kind:'feces-incident',scope:place.scope,buildingId:place.buildingId??null,x:place.x,y:place.y});
    return true;
  }
  depositFeces(c){
    const location=c.indoorLocation,b=location&&this.city.building(location.buildingId);
    if(b&&b.constructionKind!=='open-air'){
      const position=location.position||{x:c.entity.x,y:c.entity.y,z:0},floor=Math.max(0,Math.floor((position.z||0)/1.8)),unit=this.city.units.get(location.unitId||location.targetUnitId)||b.units.filter(u=>u.z===floor).sort((a,d)=>Math.hypot(b.entity.x+a.x+.5-position.x,b.entity.y+a.y+.5-position.y)-Math.hypot(b.entity.x+d.x+.5-position.x,b.entity.y+d.y+.5-position.y))[0];
      if(unit){b.feces??=new Map();const key=`${unit.x},${unit.y},${unit.z}`,pile=b.feces.get(key)||{amount:0,jobId:null};pile.amount++;b.feces.set(key,pile);b.fecesRevision=(b.fecesRevision||0)+1;this.fecesRevision++;const place={scope:'building',buildingId:b.id,unitId:unit.id,cellKey:key,x:b.entity.x+unit.x+.5,y:b.entity.y+unit.y+.5,z:unit.z*1.8};this.requestFecesCleaning(place);return place;}
    }
    const x=Math.floor(c.entity.x),y=Math.floor(c.entity.y),key=`${x},${y}`,pile=this.streetFeces.get(key)||{amount:0,jobId:null};pile.amount++;this.streetFeces.set(key,pile);this.fecesRevision++;
    const place={scope:'street',cellKey:key,x:x+.5,y:y+.5,z:0};this.requestFecesCleaning(place);return place;
  }
  ownerForCell(buildingId,unitId){
    const b=this.city.building(buildingId),unit=this.city.units.get(unitId);
    let candidate=unit?.ownerId&&unit.ownerId!=='treasury'?unit.ownerId:null;
    if(!candidate&&b?.ownerId!=null)candidate=this.city.economy.citizen(b.ownerId)?.accountId;
    if(!candidate&&b?.ownerId==null)candidate=b?.accountId;
    return candidate&&this.city.accounts.has(candidate)?candidate:'treasury';
  }
  requestFecesCleaning(place){
    if(this.jobs.some(j=>j.kind==='feces'&&j.scope===place.scope&&j.cellKey===place.cellKey&&(j.buildingId??null)===(place.buildingId??null)&&!['completed','cancelled'].includes(j.status)))return null;
    const b=place.scope==='building'?this.city.building(place.buildingId):null,pile=place.scope==='building'?b?.feces?.get(place.cellKey):this.streetFeces.get(place.cellKey);if(!pile)return null;
    if(place.scope==='street'&&this.city.walkable&&!this.city.walkable(Math.floor(place.x),Math.floor(place.y)))return null;
    const failureKey=this.cleaningFailureSignature();
    if(unreachableCleaningTargets.get(pile)===failureKey)return null;
    const target=b||{id:`street:${place.cellKey}`,door:{x:place.x,y:place.y},entity:{properties:{name:'Via pública'}}},payer=place.scope==='street'?'treasury':this.ownerForCell(b.id,place.unitId),company=this.selectCompany(target),fee=Math.ceil(this.city.currency.price(180+Math.min(20,pile.amount)*80)*(payer==='treasury'?1.5:1));
    if(!company){unreachableCleaningTargets.set(pile,failureKey);pile.jobId=null;return null;}
    if((this.city.accounts.get(payer)?.balance||0)<fee){pile.jobId=null;return null;}
    const id=this.nextJobId++,accountId=`cleaning:${id}`;this.city.accounts.set(accountId,{name:`Limpeza urbana ${id}`,balance:0});if(!this.city.transfer(payer,accountId,fee,'Reserva de limpeza de fezes',{scope:place.scope,buildingId:place.buildingId??null,cellKey:place.cellKey})){this.city.accounts.delete(accountId);return null;}
    const job={id,kind:'feces',scope:place.scope,buildingId:place.buildingId??null,unitId:place.unitId??null,cellKey:place.cellKey,door:{x:place.x,y:place.y},payerId:payer,accountId,providerId:company.id,fee,quantity:Math.min(20,pile.amount),status:'waiting',workerId:null,labor:0,createdAt:this.city.minute};pile.jobId=id;this.jobs.push(job);return job;
  }
  disgustNearby(place,offender){
    const city=this.city,amount=place.scope==='building'?city.building(place.buildingId)?.feces?.get(place.cellKey)?.amount:this.streetFeces.get(place.cellKey)?.amount;
    for(const person of city.citizens){if(person===offender||person.entity.destroyed)continue;const inside=person.indoorLocation,near=place.scope==='street'?!inside&&Math.hypot(person.entity.x-place.x,person.entity.y-place.y)<=3:inside?.buildingId===place.buildingId&&Math.hypot((inside.position?.x||0)-place.x,(inside.position?.y||0)-place.y)<=3;if(!near)continue;const cleanliness=person.traits?.cleanliness??.5,disgust=Math.min(7,1+(amount||1)*.5)*(.5+cleanliness);person.mood=Math.max(-25,(person.mood||0)-disgust);person.needs.hygiene=clamp(person.needs.hygiene-disgust*.35);person.lastFecesDisgustAt=city.minute;}
  }
  exposeNearby(){
    const city=this.city,expose=(x,y,amount,buildingId=null)=>{if(amount<2)return;for(const person of city.citizens){if(person.entity.destroyed||city.minute-(person.lastFecesExposureAt||-Infinity)<60)continue;const location=person.indoorLocation,near=buildingId!=null?location?.buildingId===buildingId&&Math.hypot((location.position?.x||0)-x,(location.position?.y||0)-y)<=2.2:!location&&Math.hypot(person.entity.x-x,person.entity.y-y)<=2.2;if(!near)continue;const dose=Math.min(3,amount*.18);person.needs.hygiene=clamp(person.needs.hygiene-dose);this.soilCitizen(person,'bosta',Math.max(2,dose*3));person.mood=Math.max(-25,(person.mood||0)-dose*.45);person.lastFecesExposureAt=city.minute;}};
    for(const [key,pile]of this.streetFeces){const [x,y]=key.split(',').map(Number);expose(x+.5,y+.5,pile.amount);}
    for(const b of city.buildings)for(const [key,pile]of b.feces||[]){const unit=b.units.find(u=>`${u.x},${u.y},${u.z}`===key);if(unit)expose(b.entity.x+unit.x+.5,b.entity.y+unit.y+.5,pile.amount,b.id);}
  }
  cleanliness(){
    const street=[...this.streetFeces.values()].reduce((n,p)=>n+p.amount,0),indoors=this.city.buildings.reduce((n,b)=>n+[...(b.feces?.values()||[])].reduce((s,p)=>s+p.amount,0),0),spilled=this.city.buildings.reduce((n,b)=>n+(b.litter||0),0),facilities=[...this.facilities.values()];
    const population=Math.max(1,this.city.citizens.filter(c=>!c.entity.destroyed).length),fecesScore=100/(1+(street+indoors)/(population*.04)),bathroomScore=facilities.length?facilities.reduce((n,f)=>n+f.cleanliness,0)/facilities.length:100,litterScore=100/(1+spilled/(population*.1));
    return {score:Math.round((fecesScore*.65+bathroomScore*.25+litterScore*.1)*10)/10,streetFeces:street,indoorFeces:indoors,spilled,dirtyStreetTiles:this.streetFeces.size,dirtyBuildings:this.city.buildings.filter(b=>b.feces?.size).length};
  }
  environmentalReport(){
    const city=this.city,population=Math.max(1,city.citizens.filter(c=>!c.entity.destroyed).length),weights={steel_mill:5,aluminum_smelter:5,foundry:4,charcoal:3,brickworks:2,pottery:2,paintworks:2,rubberworks:2},emitters=city.buildings.filter(b=>b.active&&!b.entity.destroyed&&weights[b.type]).reduce((n,b)=>n+weights[b.type]*(.45+Math.min(4,b.workers?.length||0)*.14),0),waste=city.buildings.filter(b=>!['waste_collector','recycler','composting'].includes(b.type)).reduce((n,b)=>n+(b.inventory.lixo||0)+(b.litter||0),0),trees=city.nature?.plants?.size||0,agricultureEnvironmentSkill=city.politics?.secretaries?.find(row=>row.officeId==='environment')?.skill||0,load=Math.max(0,emitters*7+waste/population*8-Math.sqrt(trees)*1.4),pressure=Math.round(Math.max(0,Math.min(100,load))*(1-Math.min(.2,agricultureEnvironmentSkill*.002))*10)/10;
    return {pressure,emitters:Math.round(emitters*10)/10,waste,trees,regulation:agricultureEnvironmentSkill};
  }
  use(c) {
    const f = this.facilities.get(c.toiletTargetId), b = f && this.city.building(f.buildingId);
    const trespass=!!f&&c.trespassToiletFacilityId===f.id&&!this.allowed(c,f);
    if (f && b && (this.allowed(c, f) || trespass) && f.occupantId && f.occupantId !== c.id && this.city.minute < f.busyUntil) {
      if (this.choose(c, 'toilet')) return false;
      c.path = []; c.action = 'Aguardando banheiro livre'; return false;
    }
    if (!f || !b || (!this.allowed(c, f)&&!trespass)) {
      const entrance=b?.officeTenantOf?this.city.building(b.officeTenantOf):b;if(entrance?.serviceQueue)entrance.serviceQueue=entrance.serviceQueue.filter(q=>q.citizenId!==c.id||q.kind!=='toilet');
      this.city.furniture?.release(c);c.task=null;c.toiletTargetId=null;c.toiletWaitingSince=null;c.targetId=null;c.path=[];c.serviceQueue=null;c.facingTarget=null;return false;
    }
    const room=this.city.units.get(f.unitId);if(!room||!activityRoomReady(this.city,c,b,room,'bathroom'))return false;
    if (c.servicePaid !== f.id) {
     if (!trespass&&!this.city.transfer(this.city.payerFor(c), b.accountId, f.price, 'Serviço: Banheiro')) { c.task = null; return false; }
      b.lastToiletUseAt = this.city.minute; f.occupantId = c.id; f.busyUntil = this.city.minute + 20; f.uses++;
      const quality = f.cleanliness;
      const cleanlinessScale = 0.5 + (c.traits?.cleanliness ?? 0.5);
      c.mood = Math.max(-25, Math.min(25, (c.mood || 0) + (quality >= 95 ? 6 : quality < 25 ? -9 * cleanlinessScale : quality < 60 ? -4 * cleanlinessScale : 0)));
      if (quality < 25) { c.needs.hygiene = clamp(c.needs.hygiene - 5); c.needs.health = clamp(c.needs.health - 1);c.healthDepletionSource='insalubridade e falta de higiene'; }
      f.cleanliness = clamp(f.cleanliness - SANITATION_RULES.dirtPerUse);
      this.addWaste(b, SANITATION_RULES.wastePerUse);if('fezes' in b.inventory&&inventoryFree(b)>=1){b.inventory.fezes++;this.city.economy.produced.fezes++;this.city.economy.recordGoods('feces-collected','fezes',1,null,b.id);} c.servicePaid = f.id;
       this.city.log(`${c.entity.properties.name} usou banheiro ${trespass?'privado sem autorização':f.access === 'public' ? 'público gratuito' : f.access === 'paid' ? 'pago' : 'privado'}, limpeza ${Math.round(quality)}%.`, 'sanitation', [c.id], { kind: 'toilet-use', facilityId: f.id, quality, waste: SANITATION_RULES.wastePerUse,trespass });
       if(trespass)this.city.justice?.recordTrespassUse(c,b,f);
    }
    c.needs.toilet = clamp(c.needs.toilet + 10); c.action = `Usando banheiro / limpeza ${Math.round(f.cleanliness)}%`;
    if (c.needs.toilet >= 95) { f.occupantId = null; c.task = null; c.servicePaid = null; c.toiletTargetId = null;c.trespassToiletFacilityId=null; }
    return true;
  }
  payer(f) {
    const b = this.city.building(f.buildingId); if (!b) return null;
    if (f.access === 'public') return 'treasury';
    const unit=this.city.units.get(f.unitId);if(unit?.ownerId==='treasury'&&f.access!=='paid')return 'treasury';
    if (f.homeId) {
      const home = this.city.housing.homes.get(f.homeId), resident = home && this.city.housing.residents(home).find(c => this.city.society.isAdult(c));
      return resident?.accountId || this.city.units.get(f.unitId)?.ownerId;
    }
    if(f.homeIds?.length){for(const id of f.homeIds){const home=this.city.housing.homes.get(id),resident=home&&this.city.housing.residents(home).find(c=>this.city.society.isAdult(c));if(resident)return resident.accountId;}}
    return b.accountId;
  }
  eligibleCleaners() {
    const cache=sanitationStepCache.get(this);
    if(cache?.minute===this.city.minute&&cache.eligibleCleaners)return cache.eligibleCleaners;
    const cleaners=[];
    for(const b of this.city.buildings){
      if(b.type!=='cleaner'||!this.city.economy.isBusiness(b))continue;
      if(!(this.city.economy.workingOwner(b)||b.workers.length&&b.balance>=b.wage))continue;
      cleaners.push(b);
    }
    if(cache?.minute===this.city.minute){cache.eligibleCleaners=cleaners;cache.cleanerSignature=null;}
    return cleaners;
  }
  cleaningFailureSignature() {
    const cache=sanitationStepCache.get(this),cleaners=this.eligibleCleaners();
    let cleanerSig;
    if(cache?.minute===this.city.minute&&cache.cleanerSignature!=null)cleanerSig=cache.cleanerSignature;
    else{cleanerSig=cleaners.map(c=>`${c.id}@${Math.floor(c.door.x)},${Math.floor(c.door.y)}`).join(',');if(cache?.minute===this.city.minute)cache.cleanerSignature=cleanerSig;}
    const wRev=this.city.world?.topologyRevision??this.city.world?.revision??0;
    return `${wRev}:${this.city.obstacleRevision||0}:${this.city.occupied?.size||0}:${this.city.nature?.plants?.size||0}:${this.city.furniture?.benches?.length||0}:${cleanerSig}`;
  }
  selectCompany(site) {
    const eligible=this.eligibleCleaners();
    if(!eligible.length)return null;
    const companies=[];
    for(const b of eligible){
      if(this.city.economy.connected(b,site))companies.push(b);
    }
    if(companies.length<=1)return companies[0]||null;
    const cache=sanitationStepCache.get(this);
    let counts=cache?.minute===this.city.minute?cache.jobCounts:null;
    if(!counts){
      counts=new Map();
      for(const j of this.jobs){
        if(j.providerId==null||j.status==='completed'||j.status==='cancelled')continue;
        counts.set(j.providerId,(counts.get(j.providerId)||0)+1);
      }
    }
    const load=b=>(counts.get(b.id)||0)/Math.max(1,b.workers.length+(b.ownerId?1:0));
    return companies.sort((a,b)=>load(a)-load(b)||a.id-b.id)[0]||null;
  }
  rebalanceWaiting() {
    for(const job of this.jobs.filter(j=>!j.workerId && !['completed','cancelled'].includes(j.status))) {
      const f=this.facilities.get(job.facilityId),site=f && this.city.building(f.buildingId);if(!site)continue;
      const company=this.selectCompany(site);if(!company)continue;
      if(!job.fee){const fee=Math.ceil(this.city.currency.price(SANITATION_RULES.cleaningPrice)*(job.payerId==='treasury'?1.5:1));if(!this.city.transfer(job.payerId,job.accountId,fee,'Reserva de limpeza por nova prestadora'))continue;job.fee=fee;}
      job.providerId=company.id;
    }
  }
  requestCleaning(facilityId, payerId = null, providerId = null) {
    const f = this.facilities.get(facilityId); if (!f || f.cleaningJobId || f.cleanliness >= 99) return null;
    const interval = f.access === 'public' ? SANITATION_RULES.freeCleaningInterval : f.access === 'paid' ? SANITATION_RULES.paidCleaningInterval : SANITATION_RULES.privateCleaningInterval;
    if (f.cleanliness >= 35 && this.city.minute - f.lastCleanedAt < interval) return null;
    const payer = this.payer(f); if (!payer || (payerId && payerId !== payer)) return null;
    const b = this.city.building(f.buildingId);
    const company = providerId ? this.city.economy.businesses.find(p=>p.id===providerId && p.type==='cleaner' && this.city.economy.connected(p,b)) : this.selectCompany(b);
    if (providerId && !company) return null;
    // Municipal workers are a fallback only for free public toilets.
    if (!company && f.access !== 'public') return null;
    const fee = company ? Math.ceil(this.city.currency.price(SANITATION_RULES.cleaningPrice)*(payer==='treasury'?1.5:1)) : 0;
    if ((this.city.accounts.get(payer)?.balance || 0) < fee) return null;
    const id = this.nextJobId++, accountId = `cleaning:${id}`;
    this.city.accounts.set(accountId, { name: `Limpeza ${id}`, balance: 0 });
    if (!this.city.transfer(payer, accountId, fee, 'Reserva de limpeza', {jobId:id})) { this.city.accounts.delete(accountId); return null; }
    const job = { id, facilityId, providerId: company?.id || null, payerId: payer, accountId, fee, status: 'waiting', workerId: null, labor: 0, createdAt: this.city.minute };
    this.jobs.push(job); f.cleaningJobId = id; return job;
  }
  worker(job) {
    const b = this.city.building(job.providerId);
    const cache = sanitationStepCache.get(this);
    const target=(job.kind==='feces'||job.kind==='stain')?this.city.building(job.buildingId)?.door||job.door:this.city.building(this.facilities.get(job.facilityId)?.buildingId)?.door;
    const distance=c=>{const origin=this.city.building(c.indoorLocation?.buildingId)?.door||c.entity;return target?Math.hypot(origin.x-target.x,origin.y-target.y):0;};
    if (cache?.minute === this.city.minute) {
      const key = b ? b.id : 0;
      let pool = cache.idleWorkersByProvider.get(key);
      if (!pool) {
        pool = [];
        const ids = b ? [...b.workers, b.ownerId] : cache.hall?.workers || [];
        for (const id of ids) {
          if (id == null) continue;
          const c = this.city.society.citizen(id);
          if (c && !c.entity.destroyed && !c.sleep?.active && !c.custody && c.role!=='councilor' && (!b||c.id===b.ownerId||c.jobId===b.id&&b.balance>=b.wage) && !c.deliveryId && !c.cleaningJobId && !c.informalJobId && !c.workMeal && !c.conversation && !c.mobilityTrip && !c.ridingVehicleId && !this.city.urgentNeed(c)) pool.push(c);
        }
        cache.idleWorkersByProvider.set(key, pool);
      }
      if (!pool.length) return undefined;
      let best, bestDist = Infinity;
      for (const c of pool) {
        if (c.cleaningJobId) continue;
        const d = distance(c);
        if (d < bestDist || d === bestDist && c.id < best.id) { best = c; bestDist = d; }
      }
      return best;
    }
    const hall = this.city.buildings.find(b => b.type === 'townhall');
    const ids = b ? [...b.workers, b.ownerId] : hall?.workers || [];
    return ids.map(id => this.city.society.citizen(id)).filter(c => c && !c.entity.destroyed && !c.sleep?.active && !c.custody && c.role!=='councilor' && (!b||c.id===b.ownerId||c.jobId===b.id&&b.balance>=b.wage) && !c.deliveryId && !c.cleaningJobId && !c.informalJobId && !c.workMeal && !c.conversation && !c.mobilityTrip && !c.ridingVehicleId && !this.city.urgentNeed(c)).sort((a,b)=>distance(a)-distance(b)||a.id-b.id)[0];
  }
  releaseCitizen(c) {
    for (const f of this.facilities.values()) if (f.occupantId === c.id) f.occupantId = null;
    const job = this.jobs.find(j => j.workerId === c.id && j.status !== 'completed' && j.status !== 'cancelled');
    if (job) { job.workerId = null; job.status = 'waiting'; }
    c.cleaningJobId = null;
  }
  cancelJob(job,reason){
    const worker=this.city.society.citizen(job.workerId);if(worker?.cleaningJobId===job.id){this.releaseCitizen(worker);worker.task=null;worker.path=[];worker.targetId=null;}
    const facility=this.facilities.get(job.facilityId);if(facility?.cleaningJobId===job.id)facility.cleaningJobId=null;
    const account=this.city.accounts.get(job.accountId),payer=this.city.accounts.get(job.payerId);if(account?.balance)this.city.transfer(job.accountId,payer&&!payer.entity?.destroyed?job.payerId:'treasury',account.balance,'Estorno de limpeza',{jobId:job.id});
    job.status='cancelled';job.completedAt=this.city.minute;job.reason=reason;
  }
  updateMinute() {
    const bathrooms=[],fecesJobs=[],stainJobs=[],jobCounts=new Map();
    for(const job of this.jobs){
      if(job.status==='completed'||job.status==='cancelled')continue;
      if(job.providerId!=null)jobCounts.set(job.providerId,(jobCounts.get(job.providerId)||0)+1);
      if(job.kind==='feces')fecesJobs.push(job);else if(job.kind==='stain')stainJobs.push(job);else bathrooms.push(job);
    }
    bathrooms.sort((a,b)=>(this.facilities.get(a.facilityId)?.cleanliness??100)-(this.facilities.get(b.facilityId)?.cleanliness??100)||a.createdAt-b.createdAt||a.id-b.id);
    const hall=this.city.buildings.find(b=>b.type==='townhall')||null;
    const stepCache={minute:this.city.minute,hall,jobCounts,idleWorkersByProvider:new Map(),dispatchBudget:16};
    sanitationStepCache.set(this,stepCache);
    for (const job of bathrooms) {
      const f = this.facilities.get(job.facilityId), site = f && this.city.building(f.buildingId);
      const room=this.city.units.get(f?.unitId);
      if (!f || !site || site.entity.destroyed || !room || room.roomType!=='bathroom') {this.cancelJob(job,'Banheiro removido ou convertido');continue;}
      let provider=this.city.building(job.providerId);
      if(job.providerId&&(!provider?.active||provider.entity.destroyed||!this.city.economy.workingOwner(provider)&&(!provider.workers.length||provider.balance<provider.wage))){
        const old=this.city.society.citizen(job.workerId);if(old?.cleaningJobId===job.id){this.releaseCitizen(old);old.task=null;old.path=[];}
        provider=this.selectCompany(site);if(!provider)continue;job.providerId=provider.id;
        jobCounts.set(provider.id,(jobCounts.get(provider.id)||0)+1);
      }
      let c = this.city.society.citizen(job.workerId);
      if (c && (c.entity.destroyed||c.sleep?.active||c.custody||this.city.urgentNeed(c)||provider&&c.id!==provider.ownerId&&c.jobId!==provider.id)) { this.releaseCitizen(c); c.task = null; c.path = []; c = null; }
      job.nextWorkerSearchAt??=this.city.minute;
      if (!c && (this.city.fastForward?this.city.minute>=job.nextWorkerSearchAt:this.city.minute%5===0) && this.city.hour >= 7 && this.city.hour < 19) {
        if (stepCache.dispatchBudget <= 0) continue;
        c = this.worker(job);
        if (!c) { job.nextWorkerSearchAt=this.city.minute+(this.city.fastForward?(this.city.fastForward2?20+(job.id%11):10+(job.id%6)):5); continue; }
        stepCache.dispatchBudget--;
        job.nextWorkerSearchAt=this.city.minute+(this.city.fastForward?(this.city.fastForward2?20+(job.id%11):10+(job.id%6)):5);
        const path = c.indoorLocation?[]:this.city.findPath(c.entity, site.door);
        if (path === null) continue;
        c.cleaningJobId = job.id; c.task = 'clean'; c.servicePaid = null; c.targetId = site.id; c.path = path; job.workerId = c.id; job.status = 'working';
      }
      if (!c || c.workMeal || c.task==='workmeal' || c.conversation) continue;
      if(c.indoorLocation&&c.path.length)c.path=[];
      if(c.path.length)continue;
      if(c.task!=='clean'){c.task='clean';c.targetId=site.id;}
      // The indoor route owns entry, stairs and the walk to the cubicle.
      // Distance to the street entrance is no longer relevant once inside.
      if(!activityRoomReady(this.city,c,site,room,'bathroom'))continue;
      const employer = this.city.building(job.providerId);
      if (employer && c.id !== employer.ownerId) {
        if (employer.balance < employer.wage) { this.releaseCitizen(c); continue; }
        this.city.payWage(c, employer);
      }
      job.labor += 1 + (c.skills.cleaning || 0) / 50; c.action = 'Limpando banheiro'; this.city.economy.practice(c, 'cleaning');
      if (job.labor >= SANITATION_RULES.bathroomCleaningLabor) {
        f.cleanliness = 100; f.lastCleanedAt = this.city.minute; f.cleaningJobId = null; this.cleaned++;
        this.city.transfer(job.accountId, employer?.accountId || 'treasury', job.fee, 'Serviço de limpeza', {jobId:job.id});
        if (this.city.accounts.get(job.payerId)?.entity?.properties.cityBuilding) this.city.accounts.get(job.payerId).totalExpenses += job.fee;
        this.city.history.record('service',`Limpeza de banheiro em ${site.entity.properties.name}.`,[job.payerId,employer?.accountId,site.accountId,c.accountId],{amount:job.fee,jobId:job.id});
        this.city.reputation.completed(employer,c,'faxina concluída',{jobId:job.id});
        job.status = 'completed'; job.completedAt = this.city.minute; c.cleaningJobId = null; c.task = null; c.path = [];
        this.city.log(`Banheiro em ${site.entity.properties.name} foi limpo por ${employer?.entity.properties.name || 'equipe municipal'}.`, 'sanitation', [c.id], { kind: 'cleaning-completed', facilityId: f.id, jobId: job.id });
      }
    }
    for (const f of this.facilities.values()) if (f.occupantId && (!this.city.society.citizen(f.occupantId) || this.city.minute >= f.busyUntil)) f.occupantId = null;
    const city=this.city;
    if(city.minute%60===0){
      for(const [cell,pile] of this.streetFeces) if(!pile.jobId){const [x,y]=cell.split(',').map(Number);this.requestFecesCleaning({scope:'street',cellKey:cell,x:x+.5,y:y+.5});}
      for(const b of city.buildings)for(const [cell,pile] of b.feces||[])if(!pile.jobId){const unit=b.units.find(u=>`${u.x},${u.y},${u.z}`===cell);if(unit)this.requestFecesCleaning({scope:'building',buildingId:b.id,unitId:unit.id,cellKey:cell,x:b.entity.x+unit.x+.5,y:b.entity.y+unit.y+.5,z:unit.z*1.8});}
      for(const stain of this.stains.values())if(!stain.jobId)this.requestStainCleaning(stain);
      this.exposeNearby();
    }
    this.updateFecesJobs(fecesJobs);
    this.updateStainJobs(stainJobs);
  }
  updateFecesJobs(fecesJobs){
    const city=this.city;
    const cache=sanitationStepCache.get(this);
    const activeCache=cache?.minute===city.minute?cache:null;
    const jobs=fecesJobs||this.jobs.filter(j=>j.kind==='feces'&&!['completed','cancelled'].includes(j.status));
    for(const job of jobs){
      const site=job.scope==='building'?city.building(job.buildingId):null,pile=job.scope==='building'?site?.feces?.get(job.cellKey):this.streetFeces.get(job.cellKey);
      if(!pile||site?.entity.destroyed){const c=city.society.citizen(job.workerId);if(c){c.cleaningJobId=null;c.task=null;c.path=[];}const account=city.accounts.get(job.accountId);if(account?.balance)city.transfer(job.accountId,job.payerId,account.balance,'Estorno: local de fezes removido',{jobId:job.id});job.status='cancelled';continue;}
      const target=site||{id:`street:${job.cellKey}`,door:job.door,entity:{properties:{name:'Via pública'}}};
      let company=city.building(job.providerId);
      if(!company||company.type!=='cleaner'||!company.active||!city.economy.connected(company,target)){
        if(job.nextProviderSearchAt!=null&&city.minute<job.nextProviderSearchAt)continue;
        company=this.selectCompany(target);if(!company){job.nextProviderSearchAt=city.minute+(city.fastForward?20:10);continue;}
        job.nextProviderSearchAt=null;
        // The job fee is already in escrow. Reassigning an unavailable cleaner
        // changes the provider, not the price charged to the property owner.
        job.providerId=company.id;
        if(activeCache)activeCache.jobCounts.set(company.id,(activeCache.jobCounts.get(company.id)||0)+1);
      }
      let worker=city.society.citizen(job.workerId);
      if(worker&&(worker.entity.destroyed||worker.dead||worker.sleep?.active||worker.custody||city.urgentNeed(worker)||company&&worker.id!==company.ownerId&&worker.jobId!==company.id)){this.releaseCitizen(worker);worker.task=null;worker.path=[];worker=null;}
      job.nextWorkerSearchAt??=city.minute;
      if(!worker&&(city.fastForward?city.minute>=job.nextWorkerSearchAt:city.minute%5===0)&&city.hour>=7&&city.hour<19){
        if(activeCache&&activeCache.dispatchBudget<=0)continue;
        worker=this.worker(job);
        if(!worker){job.nextWorkerSearchAt=city.minute+(city.fastForward?(city.fastForward2?20+(job.id%11):10+(job.id%6)):5);continue;}
        if(activeCache)activeCache.dispatchBudget--;
        job.nextWorkerSearchAt=city.minute+(city.fastForward?(city.fastForward2?20+(job.id%11):10+(job.id%6)):5);
        const destination=site?.door||job.door,path=city.findPath(worker.entity,destination);if(path===null)continue;worker.cleaningJobId=job.id;worker.task='clean';worker.targetId=site?.id??null;worker.path=worker.indoorLocation?[]:path;worker.servicePaid=null;job.workerId=worker.id;job.status='working';
      }
      if(!worker||worker.workMeal||worker.task==='workmeal'||worker.conversation)continue;
      if(worker.indoorLocation&&worker.path.length)worker.path=[];
      if(worker.path.length)continue;
      if(job.scope==='street'){
        if(worker.indoorLocation)continue;
        if(Math.hypot(worker.entity.x-job.door.x,worker.entity.y-job.door.y)>.45){const path=city.findPath(worker.entity,job.door);if(path===null){this.releaseCitizen(worker);worker.task=null;worker.path=[];job.nextWorkerSearchAt=city.minute+(city.fastForward?(city.fastForward2?20+(job.id%11):10+(job.id%6)):5);continue;}worker.path=path.length?path:[{x:job.door.x,y:job.door.y}];continue;}
      }else{
        const room=city.units.get(job.unitId);if(!room){this.releaseCitizen(worker);continue;}
        if(!activityRoomReady(city,worker,site,room,room.roomType))continue;
      }
      if(worker.id!==company.ownerId){if(company.balance<company.wage){this.releaseCitizen(worker);continue;}city.payWage(worker,company);}
      const environmentalSkill=city.politics?.secretaries?.find(row=>row.officeId==='environment')?.skill||0;job.labor+=1+(worker.skills.cleaning||0)/50+(job.scope==='street'?environmentalSkill/200:0);worker.action=job.scope==='street'?'Limpando fezes da via pública':'Limpando fezes do prédio';city.economy.practice(worker,'cleaning');
      // New deposits must not keep moving the finish line of an existing job.
      const quantity=Math.min(pile.amount,job.quantity??=Math.min(20,pile.amount));
      if(job.labor<SANITATION_RULES.fecesCleaningBaseLabor+Math.max(0,quantity-1)*SANITATION_RULES.fecesCleaningExtraLabor)continue;
      if(inventoryFree(company)<quantity)continue;company.inventory.fezes+=quantity;city.economy.produced.fezes+=quantity;city.economy.recordGoods('feces-collected','fezes',quantity,site?.id,company.id);
      pile.amount-=quantity;pile.jobId=null;
      if(job.scope==='building'){if(pile.amount<=0)site.feces.delete(job.cellKey);site.fecesRevision=(site.fecesRevision||0)+1;}else if(pile.amount<=0)this.streetFeces.delete(job.cellKey);this.fecesRevision++;this.cleanedFeces+=quantity;
      const paid=city.transfer(job.accountId,company.accountId,city.accounts.get(job.accountId)?.balance||0,'Serviço de remoção de fezes',{jobId:job.id,scope:job.scope});job.status='completed';job.completedAt=city.minute;job.cleanedAmount=quantity;job.workerId=worker.id;worker.cleaningJobId=null;worker.task=null;worker.targetId=null;worker.path=[];worker.workCell=null;
      city.history.record('service',job.scope==='street'?'Limpeza de fezes em via pública.':'Limpeza de fezes em propriedade privada.',[job.payerId,company.accountId,worker.accountId],{amount:paid?job.fee:0,jobId:job.id,scope:job.scope,buildingId:job.buildingId,cellKey:job.cellKey,quantity});
      city.reputation.completed(company,worker,'limpeza concluída',{jobId:job.id});city.log(`${job.scope==='street'?'A prefeitura':'O proprietário'} pagou a limpeza de fezes ${job.scope==='street'?'na via pública':`em ${site.entity.properties.name}`}.`,'sanitation',[worker.id],{kind:'feces-cleaned',jobId:job.id,scope:job.scope,buildingId:job.buildingId,amount:job.fee});
    }
  }
  addStain({ kind = 'blood', scope = 'street', x, y, z = 0, buildingId = null, unitId = null, plantId = null, color = null, radius = 0.42, amount = 1, side = null } = {}) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    for (const existing of this.stains.values()) {
      if (existing.kind === kind && existing.scope === scope && existing.buildingId === buildingId && existing.plantId === plantId && Math.hypot(existing.x - x, existing.y - y) < 0.65) {
        existing.amount = Math.min(5, existing.amount + amount);
        existing.radius = Math.min(0.85, Math.max(existing.radius, radius));
        existing.updatedAt = this.city.minute;
        this.stainRevision++;
        return existing;
      }
    }
    if (this.stains.size >= 350) {
      const oldest = this.stains.keys().next().value;
      if (oldest != null) this.stains.delete(oldest);
    }
    const id = `stain:${this.nextStainId++}`;
    const stain = {
      id,
      kind,
      scope,
      x,
      y,
      z,
      buildingId,
      unitId,
      plantId,
      side,
      color: color ?? (kind === 'blood' ? 0x8c1118 : 0x5c4228),
      radius,
      amount: Math.min(5, Math.max(0.25, amount)),
      createdAt: this.city.minute,
      updatedAt: this.city.minute,
      jobId: null,
    };
    this.stains.set(id, stain);
    this.stainRevision++;
    return stain;
  }
  emitCombatBlood(x, y, amount = 1) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    this.addStain({ kind: 'blood', scope: 'street', x, y, color: 0x8c1118, radius: 0.35 + Math.min(0.4, amount * 0.12), amount });
  }
  soilCitizen(c, kind = 'terra', amount = 4, color = null, zone = null) {
    return soilDirt(c,kind,amount,color,zone);
  }
  washCitizenDirt(c, fraction = 1) {
    return washDirt(c,fraction);
  }
  requestStainCleaning(stain) {
    if (!stain || stain.jobId || !this.stains.has(stain.id)) return null;
    const city = this.city;
    const site = stain.scope === 'wall' && stain.buildingId != null ? city.building(stain.buildingId) : null;
    if (stain.scope === 'wall' && (!site || site.entity?.destroyed)) return null;
    const door = site?.door || { x: Math.floor(stain.x) + 0.5, y: Math.floor(stain.y) + 0.5 };
    if (stain.scope !== 'wall' && city.walkable && !city.walkable(Math.floor(door.x), Math.floor(door.y))) return null;
    const failureKey = this.cleaningFailureSignature();
    if (unreachableCleaningTargets.get(stain) === failureKey) return null;
    const target = site || { id: `street:${stain.id}`, door, entity: { properties: { name: 'Via pública' } } };
    const company = this.selectCompany(target);
    if (!company) { unreachableCleaningTargets.set(stain, failureKey); return null; }
    const payerId = site ? (site.units?.[0]?.ownerId || site.ownerId || site.accountId || 'treasury') : 'treasury';
    const fee = Math.ceil(city.currency.price(220 + Math.round(stain.amount * 60)) * (payerId === 'treasury' ? 1.25 : 1));
    if ((city.accounts.get(payerId)?.balance || 0) < fee) return null;
    const id = this.nextJobId++, accountId = `cleaning:${id}`;
    city.accounts.set(accountId, { name: `Limpeza ${id}`, balance: 0 });
    if (!city.transfer(payerId, accountId, fee, `Reserva de limpeza de ${stain.kind === 'blood' ? 'sangue' : 'barro'}`, { jobId: id })) {
      city.accounts.delete(accountId);
      return null;
    }
    const job = {
      id,
      kind: 'stain',
      stainId: stain.id,
      stainKind: stain.kind,
      scope: stain.scope,
      buildingId: stain.buildingId,
      unitId: stain.unitId,
      door,
      providerId: company.id,
      payerId,
      accountId,
      fee,
      status: 'waiting',
      workerId: null,
      labor: 0,
      createdAt: city.minute,
    };
    this.jobs.push(job);
    stain.jobId = id;
    return job;
  }
  updateStainJobs(stainJobs) {
    const city = this.city;
    const cache = sanitationStepCache.get(this);
    const activeCache = cache?.minute === city.minute ? cache : null;
    const jobs = stainJobs || this.jobs.filter(j => j.kind === 'stain' && !['completed', 'cancelled'].includes(j.status));
    for (const job of jobs) {
      const stain = this.stains.get(job.stainId);
      const site = job.scope === 'wall' && job.buildingId != null ? city.building(job.buildingId) : null;
      if (!stain || site?.entity?.destroyed) {
        const c = city.society.citizen(job.workerId);
        if (c) { c.cleaningJobId = null; c.task = null; c.path = []; }
        const account = city.accounts.get(job.accountId);
        if (account?.balance) city.transfer(job.accountId, job.payerId, account.balance, 'Estorno: mancha removida', { jobId: job.id });
        job.status = 'cancelled';
        continue;
      }
      const target = site || { id: `street:${job.stainId}`, door: job.door, entity: { properties: { name: 'Via pública' } } };
      let company = city.building(job.providerId);
      if (!company || company.type !== 'cleaner' || !company.active || !city.economy.connected(company, target)) {
        if (job.nextProviderSearchAt != null && city.minute < job.nextProviderSearchAt) continue;
        company = this.selectCompany(target);
        if (!company) { job.nextProviderSearchAt = city.minute + (city.fastForward ? 20 : 10); continue; }
        job.nextProviderSearchAt = null;
        job.providerId = company.id;
        if (activeCache) activeCache.jobCounts.set(company.id, (activeCache.jobCounts.get(company.id) || 0) + 1);
      }
      let worker = city.society.citizen(job.workerId);
      if (worker && (worker.entity.destroyed || worker.dead || worker.sleep?.active || worker.custody || city.urgentNeed(worker) || company && worker.id !== company.ownerId && worker.jobId !== company.id)) { this.releaseCitizen(worker); worker.task = null; worker.path = []; worker = null; }
      job.nextWorkerSearchAt ??= city.minute;
      const workerBackoff = city.fastForward ? (city.fastForward2 ? 20 + (job.id % 11) : 10 + (job.id % 6)) : 5;
      if (!worker && (city.fastForward ? city.minute >= job.nextWorkerSearchAt : city.minute % 5 === 0) && city.hour >= 7 && city.hour < 19) {
        if (activeCache && activeCache.dispatchBudget <= 0) continue;
        worker = this.worker(job);
        if (!worker) { job.nextWorkerSearchAt = city.minute + workerBackoff; continue; }
        if (activeCache) activeCache.dispatchBudget--;
        job.nextWorkerSearchAt = city.minute + workerBackoff;
        const destination = site?.door || job.door, path = city.findPath(worker.entity, destination);
        if (path === null) continue;
        worker.cleaningJobId = job.id; worker.task = 'clean'; worker.targetId = site?.id ?? null; worker.path = worker.indoorLocation ? [] : path; worker.servicePaid = null;
        job.workerId = worker.id; job.status = 'working';
      }
      if (!worker || worker.workMeal || worker.task === 'workmeal' || worker.conversation) continue;
      if (worker.indoorLocation && worker.path.length) worker.path = [];
      if (worker.path.length) continue;
      if (stain.scope !== 'wall' && worker.indoorLocation) continue;
      if (Math.hypot(worker.entity.x - (site?.door?.x ?? job.door.x), worker.entity.y - (site?.door?.y ?? job.door.y)) > 0.8) {
        const destination = site?.door || job.door;
        const path = city.findPath(worker.entity, destination);
        if (path === null) { this.releaseCitizen(worker); worker.task = null; worker.path = []; job.nextWorkerSearchAt = city.minute + workerBackoff; continue; }
        worker.path = path.length ? path : [{ x: destination.x, y: destination.y }];
        continue;
      }
      if (worker.id !== company.ownerId) {
        if (company.balance < company.wage) { this.releaseCitizen(worker); continue; }
        city.payWage(worker, company);
      }
      const kindLabel = stain.kind === 'blood' ? 'sangue' : 'barro';
      job.labor += 1 + (worker.skills.cleaning || 0) / 50;
      worker.action = stain.scope === 'wall' ? `Limpando ${kindLabel} da parede` : `Limpando ${kindLabel} da via`;
      city.economy.practice(worker, 'cleaning');
      if (job.labor < 4 + stain.amount * 2) continue;
      this.stains.delete(stain.id);
      this.stainRevision++;
      this.cleanedStains++;
      if (stain.scope === 'street') this.pendingTerrainErases.push({ x: stain.x, y: stain.y, radius: stain.radius, kind: stain.kind });
      const paid = city.transfer(job.accountId, company.accountId, city.accounts.get(job.accountId)?.balance || 0, `Limpeza de ${kindLabel}`, { jobId: job.id, scope: job.scope, stainKind: stain.kind });
      job.status = 'completed'; job.completedAt = city.minute; job.workerId = worker.id;
      worker.cleaningJobId = null; worker.task = null; worker.targetId = null; worker.path = [];
      city.history.record('service', `Limpeza de ${kindLabel} ${stain.scope === 'wall' ? 'em parede' : 'em via pública'}.`, [job.payerId, company.accountId, worker.accountId], { amount: paid ? job.fee : 0, jobId: job.id, scope: job.scope, stainKind: stain.kind });
      city.reputation.completed(company, worker, 'limpeza concluída', { jobId: job.id });
    }
  }
  wasteMetrics() {
    const city=this.city,buildings=city.buildings.filter(b=>!b.entity.destroyed);
    const loads=city.logistics.shipments.filter(s=>s.good==='lixo' && !['delivered','cancelled'].includes(s.status));
    const processors=buildings.filter(b=>['recycler','composting'].includes(b.type));
    return {
      awaiting:buildings.filter(b=>!['waste_collector','recycler','composting'].includes(b.type)).reduce((n,b)=>n+(b.inventory.lixo||0)+(b.litter||0),0),
      atCollectors:buildings.filter(b=>b.type==='waste_collector').reduce((n,b)=>n+(b.inventory.lixo||0)+(b.litter||0),0),
      atProcessors:processors.reduce((n,b)=>n+(b.inventory.lixo||0)+(b.litter||0),0),
      collecting:loads.filter(s=>s.purpose==='waste-collection').reduce((n,s)=>n+s.quantity,0),
      transferring:loads.filter(s=>s.purpose!=='waste-collection').reduce((n,s)=>n+s.quantity,0),
      total:city.goodsStock('lixo'),processed:city.economy.consumed.lixo,
    };
  }
  hourly() {
    const city=this.city,environmentSkill=city.politics?.secretaries?.find(row=>row.officeId==='environment')?.skill||0,planContracts=reducedCadence(city,this,'sanitation-contract-planning',120,180,`${this.facilities.size}:${city.buildings.length}`);
    if(planContracts)this.rebalanceWaiting();
    if(planContracts)for (const f of this.facilities.values()) if (f.cleanliness < (f.access === 'paid' ? 85 : f.access==='public'?60+environmentSkill*.2:60)) this.requestCleaning(f.id);
    const hall=city.buildings.find(b=>b.type==='townhall'&&!b.entity.destroyed);if(hall)this.setupBusinessRooms(hall);
    for(const building of city.buildings)if(!building.entity.destroyed&&['public_toilet','popular_refectory'].includes(building.type))this.setupBusinessRooms(building);
    // Fertilizer firms buy physical feedstock; payment and transport follow
    // the same escrow/delivery flow as every other industrial input.
    if(planContracts)for(const buyer of city.economy.businesses.filter(b=>b.type==='composting')){
      let missing=Math.min(24,Math.max(0,24-(buyer.inventory.fezes||0)-(buyer.incoming.fezes||0)),inventoryFree(buyer));
      for(const seller of city.buildings.filter(b=>b!==buyer&&b.active&&!b.entity.destroyed&&(b.inventory.fezes||0)>0).sort((a,b)=>Math.hypot(a.door.x-buyer.door.x,a.door.y-buyer.door.y)-Math.hypot(b.door.x-buyer.door.x,b.door.y-buyer.door.y))){
        const amount=Math.min(missing,seller.inventory.fezes,city.logistics.transportLimit(seller,buyer));if(amount<1)continue;
        if(city.logistics.order(seller,buyer,'fezes',amount,city.economy.goods.fezes.price,{purpose:'feces-processing'}))missing-=amount;if(missing<=0)break;
      }
    }
    const collectors=city.economy.businesses.filter(b=>b.type==='waste_collector');
    const processors=city.economy.businesses.filter(b=>['recycler','composting'].includes(b.type));
    const activeLoads=()=>city.logistics.shipments.filter(s=>!['delivered','cancelled'].includes(s.status));
    if(planContracts)for (const b of city.buildings.filter(b=>!b.entity.destroyed)) {
      // Keep spilled and stored waste conserved while deliveries clear bin space.
      if (b.litter>0) {const n=Math.min(b.litter,inventoryFree(b));b.inventory.lixo+=n;b.litter-=n;}
      if(b.inventory.lixo<2 || ['waste_collector','recycler','composting'].includes(b.type))continue;
      if(activeLoads().some(s=>s.seller===b && s.purpose==='waste-collection'))continue;
      const options=collectors.filter(c=>inventoryFree(c)>=2 && city.economy.connected(c,b)).sort((a,d)=>inventoryFree(d)-inventoryFree(a)||a.id-d.id);
      const f=[...this.facilities.values()].find(f=>f.buildingId===b.id);
      let payer=['residential','super_popular_housing','popular_housing','popular_luxury_housing','luxury_housing'].includes(b.type)?b.units[0]?.ownerId:f?this.payer(f):b.accountId;
      if(!b.active)payer=b.units[0]?.ownerId||payer;
      if(!payer)continue;
      for(const collector of options) {
        const quantity=Math.min(24,b.inventory.lixo,inventoryFree(collector));
        const fee=Math.ceil(city.currency.price(200+quantity*50)*(payer==='treasury'?1.5:1));
        const order=city.logistics.order(b,collector,'lixo',quantity,0,{payerAccountId:payer,purpose:'waste-collection',serviceFee:fee,serviceAccountId:collector.accountId});
        if(order)break;
      }
    }
    // Alternate destinations so recycling and composting both receive physical inputs.
    const offset=(this.processorCursor||0)%Math.max(1,processors.length);
    const ordered=[...processors.slice(offset),...processors.slice(0,offset)];if(planContracts)this.processorCursor=offset+1;
    if(planContracts)for(const processor of ordered) {
      let need=Math.max(0,12-processor.inventory.lixo-(processor.incoming.lixo||0));
      for(const seller of collectors) {
        const quantity=Math.min(24,seller.inventory.lixo,inventoryFree(processor),need);
        if(quantity>0 && city.logistics.order(seller,processor,'lixo',quantity,city.economy.goods.lixo.price,{purpose:'waste-processing'}))need-=quantity;
      }
    }
    const pressure=this.environmentalReport().pressure;if(pressure>65){const healthLoss=(pressure-65)*.001;for(const citizen of city.citizens)if(!citizen.entity.destroyed)citizen.needs.health=Math.max(0,citizen.needs.health-healthLoss);}
    if(this.jobs.length>200){
      let done=0;for(const j of this.jobs)if(j.status==='completed'||j.status==='cancelled')done++;
      let drop=done-100;
      if(drop>0){
        let write=0;
        for(let i=0;i<this.jobs.length;i++){
          const j=this.jobs[i];
          if(drop>0&&(j.status==='completed'||j.status==='cancelled')){drop--;if(j.accountId&&!city.accounts.get(j.accountId)?.balance)city.accounts.delete(j.accountId);continue;}
          this.jobs[write++]=j;
        }
        this.jobs.length=write;
      }
    }
  }

  recycle(b, c) {
    if (b.inventory.lixo < SANITATION_RULES.wasteToStone) return false;
    b.recyclingLabor = (b.recyclingLabor || 0) + 1 + (c.skills.recycling || 0) / 60;
    if (b.recyclingLabor >= 8) {
      b.recyclingLabor -= 8; b.inventory.lixo -= SANITATION_RULES.wasteToStone; b.inventory.pedra++; b.recycledStone=(b.recycledStone||0)+1; b.wasteProcessed=(b.wasteProcessed||0)+SANITATION_RULES.wasteToStone;
      this.city.history.record('production','Reciclagem: lixo transformado em pedra.',[b.accountId],{good:'pedra',quantity:1,waste:SANITATION_RULES.wasteToStone});
      this.city.economy.consumed.lixo += SANITATION_RULES.wasteToStone; this.city.economy.produced.pedra++;
      this.city.economy.recordGoods('recycling-input', 'lixo', SANITATION_RULES.wasteToStone, b.id, null); this.city.economy.recordGoods('recycling-output', 'pedra', 1, null, b.id);
    }
    return true;
  }
  reconcile() {
    const hall=this.city.buildings.find(b=>b.type==='townhall'&&!b.entity.destroyed);
    if(hall){
      let hallFacilitiesChanged=false;
      for(const f of this.facilities.values())if(f.buildingId===hall.id){f.access='employees';f.price=0;hallFacilitiesChanged=true;}
      // access/price feed the facility-choice index grouping; every other
      // mutation site goes through registerFacility/updateFacilityHomeIds/
      // removeFacility, so this direct write invalidates explicitly too.
      if(hallFacilitiesChanged)this.invalidateFacilityChoiceIndex();
      for(const c of this.city.citizens){const f=this.facilities.get(c.toiletTargetId);if(c.task!=='toilet'||f?.buildingId!==hall.id||this.allowed(c,f))continue;
        hall.serviceQueue=(hall.serviceQueue||[]).filter(q=>q.citizenId!==c.id||q.kind!=='toilet');
        c.task=null;c.targetId=null;c.toiletTargetId=null;c.toiletWaitingSince=null;c.path=[];c.serviceQueue=null;c.facingTarget=null;this.city.furniture?.release(c);
      }
    }
    for(const b of this.city.buildings)if(!b.entity.destroyed&&['public_toilet','popular_refectory'].includes(b.type))this.setupBusinessRooms(b);
    const activeJobs=new Map(this.jobs.filter(j=>!['completed','cancelled'].includes(j.status)).map(j=>[j.id,j]));
    for (const [id, f] of this.facilities){
      if (!this.city.building(f.buildingId) || (f.unitId && this.city.units.get(f.unitId)?.roomType!=='bathroom')){this.removeFacility(id);continue;}
      if(f.cleaningJobId&&activeJobs.get(f.cleaningJobId)?.facilityId!==id)f.cleaningJobId=null;
    }
  }
}
