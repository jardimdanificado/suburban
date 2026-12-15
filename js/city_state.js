import {CITY_NEED_FIELDS,applyCitizenNeeds} from './citizen_motion.js';
import {allocateWorkerEntity,bindEntityRegistry,resetEntityRegistry} from './city_entity_registry.js';
export {CITY_NEED_FIELDS};
import {CitySubstances} from './city_substances.js?v=economic-flow-7';
import {CityResourceCatalog,resourceLotJournal,invalidateResourceLotJournal} from './city_resource_catalog.js';
import {CityResourceExtraction} from './city_resource_extraction.js';
import {ensureExternalAccount} from './city_currency.js';
import {ensureJusticeSkills} from './city_justice_skills.js';
import {bindCompanyUniformCity} from './city_company_uniforms.js';
import {CityFurniture} from './city_furniture.js?v=fast-speeds-1';
import {CitySupplies} from './city_supplies.js?v=economic-flow-7';
import {CityWater} from './city_water.js';
import {taxCategory,taxRate} from './city_sales_tax.js';
import {CityPaint} from './city_paint.js?v=interiors-completion-2';
import {CityFiscal} from './city_fiscal.js';
import {CityInterventions} from './city_interventions.js?v=infinite-external-money-1';
import {CityVehicles} from './city_vehicles.js?v=event-dynamics-1';
import {CityCampaignMaterials} from './city_campaign_materials.js?v=upper-wall-advertising-1';
import {CityCouncilChamber} from './city_council_chamber.js?v=citizen-access-1';
import {CityResearch} from './city_research.js';
import {CityGovernmentAgenda} from './city_government_agenda.js';
import {CityVoting} from './city_voting.js?v=citizen-access-1';
import {CityPoliticalStanding} from './city_political_standing.js?v=standing-panel-cache-2';
import {CityPartyOrganization} from './city_party_organization.js';
import { CityPublications } from './city_publications.js';
import { CityOfficialJournal } from './city_official_journal.js';
import { CityRelationships } from './city_relationships.js?v=wardrobe-expansion-1';
import { CityGovernment } from './city_government.js?v=party-number-random-1';
import { CityCouncil } from './city_council.js?v=council-mandate-snapshot-2';
import { CityCampaigns } from './city_campaigns.js?v=planted-rally-flags-1';
import { CityMandates } from './city_mandates.js?v=mandate-one-pass-1';
import { CityNature } from './city_nature.js?v=royal-palm-control-1';
import { CityFauna } from './city_fauna.js?v=fauna-nest-2';
import { CityPolitics } from './city_politics.js?v=needs-recovery-1';
import { CityReputation } from './city_reputation.js';
import { CitySimulation,BUILDING_TYPES } from './city_simulation.js?v=upper-wall-advertising-1';
import { CityHistory } from './city_history.js';
import { CityJustice } from './city_justice.js?v=econ-fix-7';
import { CityWelfare } from './city_welfare.js';
import { CityBank } from './city_bank.js?v=econ-fix-7';
import { CityLighting } from './city_lighting.js';
import { CityCurrency } from './city_currency.js';
import { CityHousing } from './city_housing.js?v=housing-reconcile-1';
import { CitySanitation } from './city_sanitation.js?v=ff2-speed-2';
import { CityLife } from './city_life.js?v=shared-crossings-1';
import { CityWorkMeals } from './city_work_meals.js?v=wardrobe-expansion-1';
import { CityDevelopment } from './city_development.js?v=econ-fix-7';
import { CityLogistics } from './city_logistics.js?v=ff2-speed-1';
import { CityGigs } from './city_gigs.js?v=upper-wall-advertising-1';
import { CityEconomy, GOODS,CROPS } from './city_economy.js?v=econ-fix-7';
import {CityEducation} from './city_education.js';
import { CitySociety,ensureAgeClock } from './city_society.js?v=ff2-speed-1';
import { CityServiceInvestment } from './city_service_investment.js?v=service-demand-shared-waste-1';
import { World, WorldClock } from './world.js?v=terrain-generation-reset-1';
import { syncBuildingTerrain } from './city_terrain.js?v=entrance-retaining-clearance-1';

const prototypes = new Map([CityResourceCatalog,CityResourceExtraction,CityEducation,CitySubstances,CityFurniture,CitySupplies,CityWater,CityPaint,CityFiscal,CityInterventions,CityVehicles,CityOfficialJournal,CityCampaignMaterials,CityCouncilChamber,CityResearch,CityGovernmentAgenda,CityVoting,CityPoliticalStanding,CityPartyOrganization,CityPublications,CityGovernment, CityCouncil, CityCampaigns, CityMandates, CityRelationships, CityNature, CityFauna, CityPolitics, CityReputation, CitySimulation, CityHistory, CityWelfare, CityBank, CityLighting,
  CityCurrency, CityHousing, CitySanitation, CityLife, CityWorkMeals, CityDevelopment,
  CityLogistics, CityGigs, CityEconomy, CitySociety, CityServiceInvestment, CityJustice, World, WorldClock]
  .map(type => [type.name, type.prototype]));
// Rebuilt locally. These caches must never enlarge worker messages or overwrite callbacks.
const localFields = new Set(['_boatTowMotion','_boatTowRideId','activity','_uiRevision','_renderPathActive','pathCache', 'pathCacheRevision','_pathBlockedGrid','_pathBlockedRevision','skybridgePathCache','skybridgePathCacheRevision','_boatPathCache','_boatPathCacheRevision','_sleepRouteSafety','_sleepRouteOccupancy','positionChecks','plotOverlapBuckets', 'routeCache', 'routeRevision','familyIndexDirty',
  'childrenByGuardian', 'citizensById', 'buildingsById', 'residentsByHome', 'residentsMinute', 'residentsPopulation', '_statsCache', '_statsMinute', '_conditions', '_conditionsMinute', 'cache', 'cacheVersion', 'siteBuckets', '_vehicleSearchMinute', '_lastVehicleScanMinute', '_movingCitizens', '_hasClimbers', '_initialTaskStaggerUntil', '_nextTaskAt', '_retryUrgent', '_appearanceCache', '_lastNeedsAt', '_idleHomeId', '_routineRevision', 'detailedInteriorBuildingId', '_townhall']);
// Only these enumerable fields are installed as accessors by the simulation.
// Inspecting every property descriptor in the full state graph is expensive at
// large populations; normal fields can be read directly.
const accessorFields = new Set(['wage','seedStock','price','balance','totalRevenue','totalExpenses']);
// Classify each field once in the visitor; local fields take precedence.
const fieldPolicies=new Map([...localFields].map(key=>[key,1]));
for(const key of accessorFields)fieldPolicies.set(key,(fieldPolicies.get(key)||0)|2);
// Most fields are ordinary. Check the initial character and length before
// hashing a key. Collisions only cause an extra exact lookup in fieldPolicies.
const policyLengths = new Uint32Array(128);
for (const key of fieldPolicies.keys()) policyLengths[key.charCodeAt(0) & 127] |= 1 << (key.length & 31);
const PACKED_POSITION = 1, PACKED_CITIZEN = 2, PACKED_NEEDS = 4, DEFER_USES = 8, DEFER_DETAILS = 16;
// These branches feed detail panels. Keep the journal live for map effects
// and notices, and keep visual state (clothing, dirt, poses and jobs) current.
const citizenDetails = new Set(['social','skills','career','foodPreferences','prejudices','colorPreferences','inventory','pocket','deprivation','dirtContactLoads',
  'bodyFoodNeedTotal','bodyFoodNeedMinutes','lastProgressAt','lastActivityCheckAt','lastVehicleSearchAt','lastShoppingSearchAt','_posCheck','incoming','reputation']);
const needFields=CITY_NEED_FIELDS;
const socialMemoryFields=['salience','factId','eventId','kind','actorId','targetId','otherId','minute','description','firsthand','truth','impact'];
const socialFactFields=['id','kind','actorId','targetId','aboutId','creatorId','truth','minute','eventId','description','parentEventId'];
const hasShape=(object,keys)=>{const own=Object.keys(object);if(own.length!==keys.length)return false;for(let i=0;i<own.length;i++)if(own[i]!==keys[i])return false;return true;};
const emptyPlainObject=(object)=>{for(const key in object)if(Object.prototype.hasOwnProperty.call(object,key)&&!localFields.has(key))return false;return true;};
const hasOnlyPrimitiveValues=(object)=>{
  if(Array.isArray(object)){for(let i=0;i<object.length;i++){const v=object[i];if(v!==null&&(typeof v==='object'||typeof v==='function'))return false;}return true;}
  for(const key in object){if(!Object.prototype.hasOwnProperty.call(object,key))continue;const v=object[key];if(v!==null&&(typeof v==='object'||typeof v==='function'))return false;}
  return true;
};
const same = (a,b) => {if(!a||a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))return false;return true;};

function allocateRecord(kind,data,worker){
  if(worker&&kind==='Object'&&data.length===10&&data[0]==='id'&&data[2]==='destroyed'&&data[4]==='x'&&data[6]==='y'&&data[8]==='properties')return allocateWorkerEntity();
  // Predeclare the wide records created by CityFauna before resolving cycles.
  // Other field orders (e.g. older saves) use the ordinary assignment path.
  if(kind!=='Object'||data[0]!=='id'||data[2]!=='animalId'||data[4]!=='entity'||data[6]!=='species')return Object.create(prototypes.get(kind) || Object.prototype);
  const entries=new Array(data.length/2);
  for(let i=0;i<data.length;i+=2)entries[i/2]=[data[i],undefined];
  return Object.fromEntries(entries);
}

// IDs start at one and are dense in young cities. Bound the fast lookup table
// so a long-running session can keep retiring nodes without growing it forever.
const BASELINE_LIMIT=262144;
class NodeTable {
  byId=[];
  overflow=new Map();
  count=0;
  get size(){return this.count+this.overflow.size;}
  get(id){return id<BASELINE_LIMIT?this.byId[id]:this.overflow.get(id);}
  has(id){return this.get(id)!==undefined;}
  set(id,node){
    if(id<BASELINE_LIMIT){
      if(this.byId[id]===undefined)this.count++;
      this.byId[id]=node;
    }else this.overflow.set(id,node);
    return this;
  }
  delete(id){
    if(id>=BASELINE_LIMIT)return this.overflow.delete(id);
    if(this.byId[id]===undefined)return false;
    this.byId[id]=undefined;this.count--;return true;
  }
  *keys(){
    for(let id=1;id<this.byId.length;id++)if(this.byId[id]!==undefined)yield id;
    yield* this.overflow.keys();
  }
  *values(){
    for(const node of this.byId)if(node!==undefined)yield node;
    yield* this.overflow.values();
  }
  *[Symbol.iterator](){
    for(const id of this.keys())yield [id,this.get(id)];
  }
}

/** Incremental object graph transport. References (including cycles) retain their identity.
 * Only changed nodes cross the worker boundary; journals are not recopied every frame. */
export class CityStateGraph {
  constructor() { this.supportsFieldTailPatches=true; this.supportsTerrainEraseBatches=true; this.ids = new WeakMap(); this.objects = new NodeTable(); this.previous = new NodeTable(); this.nextId = 1; this.historyCursors = new Map(); this.mapChildren = []; this.relationNodes = new Map(); this.ledgerCursors=new Map(); this.verifiedLedgerEntries=new WeakSet(); this.referenceTokens=[]; this.mutableIds=null; this.resourceLotArchive=null; }
  ref(value) {
    if (value === null || typeof value !== 'object') return value;
    const id = this.ids.get(value);
    if (!id) throw new Error('Objeto ainda não sincronizado.');
    return { ref: id };
  }
  value(value) { return value && typeof value === 'object' && 'ref' in value ? this.objects.get(value.ref) : value; }
  encode(root,{packNeeds=false,packPositions=false,omitCitizenPaths=false,omitTerrainErases=false,fieldTailPatches=false,historyEvery=1,stateRevision,reconcile=false,reconcileEvery=64,overview=false}={}) {
    const nodes=[],removed=[],histories=[];
    const registry=Array.isArray(root.entities)?bindEntityRegistry(root.entities,root.city):null;
    registry?.flush();
    this.sendSequence=(this.sendSequence||0)+1;
    const reconcileLots=reconcile||this.sendSequence%Math.max(1,reconcileEvery)===0;
    const partial=overview&&!reconcileLots&&this.previous.has(this.ids.get(root));
    // Rotate detail work so the next inspection does not have to replay an
    // entire session. Only encodes that actually walk the graph advance it.
    const phase=(this.encodeCount||0)%4;
    const journal=stateRevision!==undefined&&root.city.resources instanceof CityResourceCatalog?resourceLotJournal(root.city.resources,{reconcile:reconcileLots}):null;
    const archiveJournal=journal?.sealed&&journal.entries.length?journal:null;
    // The wire format stays the ordinary object graph. Only sealed provenance
    // owned by the current archive can bypass discovery and the mutable sweep.
    // Releasing the archive restores normal reachability, including aliases.
    if(this.resourceLotArchive?.journal!==archiveJournal){
      this.mutableIds=archiveJournal?new Set(this.objects.keys()):null;
      this.resourceLotArchive=archiveJournal?{journal:archiveJournal,count:0}:null;
    }
    const lotArchive=this.resourceLotArchive;
    let packedNeeds = null;
    // One identity lookup per visited node. An alias can play several roles.
    const packedNodes = packPositions || packNeeds ? new WeakMap() : null;
    const markPacked = (object, flag) => packedNodes.set(object, (packedNodes.get(object) || 0) | flag);
    if (packPositions) {
      for (const citizen of root.city.citizens) markPacked(citizen.entity, PACKED_POSITION);
    }
    if (packNeeds) {
      const people = root.city.citizens, stride = needFields.length + 2;
      packedNeeds = new Float64Array(people.length * stride);
      for (let i = 0; i < people.length; i++) {
        const citizen = people[i], needs = citizen.needs;
        const defer=partial&&i%4!==phase;
        markPacked(citizen, defer?PACKED_CITIZEN|DEFER_DETAILS:PACKED_CITIZEN);
        markPacked(needs, PACKED_NEEDS);
        if(defer&&citizen.substanceState)markPacked(citizen.substanceState,DEFER_USES);
        for (let j = 0; j < needFields.length; j++) packedNeeds[i * stride + j] = needs[needFields[j]];
        packedNeeds[i * stride + needFields.length] = citizen.happiness;
        packedNeeds[i * stride + needFields.length + 1] = citizen.mood;
      }
    }
    // Opt-in authoritative transaction contract: callers advance the revision
    // before every simulation step or command that may write to the graph.
    // Callers without that contract retain the complete discovery path. A full
    // reconciliation also runs periodically, and exports use a fresh encoder.
    const encodingMode=`${packNeeds}:${packPositions}:${omitCitizenPaths}:${omitTerrainErases}:${fieldTailPatches}:${historyEvery}:${partial}`;
    this.lastEncodeVisited=0;
    if(stateRevision!==undefined&&!reconcile&&this.revisionRoot===root&&this.stateRevision===stateRevision&&this.encodingMode===encodingMode&&this.entityRegistryRevision===registry?.revision&&(!lotArchive||lotArchive.count===journal.entries.length)&&!(this.deferredHistory&&this.sendSequence%historyEvery===0)&&this.sendSequence%Math.max(1,reconcileEvery)!==0){
      return {rootId:this.ids.get(root),nodes,removed,histories,nextId:this.nextId,...(packedNeeds?{packedNeeds}:{}),...(omitCitizenPaths?{omittedCitizenPaths:true}:{})};
    }
    this.deferredHistory=false;
    this.encodeCount=(this.encodeCount||0)+1;
    const sweep=(!partial&&stateRevision!==undefined)||this.encodeCount%4===0;
    const retained=partial&&sweep?[]:null;
    const city=root.city;
    const deferred=partial?new Set():null;
    if(partial&&phase!==2)for(const branch of [city.society?.relations,city.society?.contactIndex,city.relationships?.facts])deferred.add(branch);
    if(partial&&phase!==0)for(const branch of [city.ledger,city.marketHistory,city.economy?.goodsLedger,city.economy?.recruitmentQueue,city.bank,city.reputation,city.officialJournal])deferred.add(branch);
    // Most visits use integer wire IDs, avoiding repeated weak-map lookups on
    // every reference. Cap the dense table so long sessions cannot grow it
    // without bound; IDs beyond that cap use weak marks instead.
    let marks=this.visitIds??=new Uint32Array(1024),visited=this.visitMarks??=new WeakMap();
    let generation=(this.visitGeneration||0)+1;
    if(generation>0xffffffff){marks.fill(0);visited=this.visitMarks=new WeakMap();generation=1;}
    this.visitGeneration=generation;
    const denseLimit=1048576;
    const mark=(id,object)=>{if(id<marks.length)marks[id]=generation;else visited.set(object,generation);};
    // Removal checks only need to fetch the object when its ID exceeds the dense table.
    const wasVisited = (id, object) => id < marks.length
      ? marks[id] === generation
      : visited.get(object ?? this.objects.get(id)) === generation;
    const ownLotTree=(lot)=>{
      const pending=[lot],seen=new WeakSet();
      while(pending.length){
        const value=pending.pop();if(value===null||typeof value!=='object'||seen.has(value))continue;
        seen.add(value);const id=this.ids.get(value);
        if(id!==undefined)this.mutableIds.delete(id);
        for(const child of Object.values(value))if(child!==null&&typeof child==='object')pending.push(child);
      }
    };
    const map = root.city.world.map, mapRevision = root.city.world.revision;
    const visit = object => {
      if (object === null || typeof object !== 'object') return object;
      let id = this.ids.get(object);
      if (!id) { id = this.nextId++; this.ids.set(object, id); }
      if(id>=marks.length&&id<denseLimit){let size=marks.length;while(size<=id)size*=2;const grown=new Uint32Array(Math.min(size,denseLimit));grown.set(marks);marks=this.visitIds=grown;}
      if(wasVisited(id,object))return id;
      mark(id,object);
      this.lastEncodeVisited++;
      const previous = this.previous.get(id);
      if(previous&&deferred?.has(object)){retained?.push(previous);return id;}
      // Existing nodes already occupy this ID in objects. Reinsert only new or
      // reappearing nodes, avoiding a Map write for every edge on every snapshot.
      if(!previous){this.objects.set(id, object);this.mutableIds?.add(id);}
      let kind, data;
      if (previous?.kind === 'FrozenObject' || previous?.kind === 'FrozenArray' || previous?.kind === 'SocialMemory' || previous?.kind === 'SocialFact') return id;
      if(lotArchive&&object===lotArchive.journal.lots){
        const entries=lotArchive.journal.entries,start=lotArchive.count;
        if(previous&&start===entries.length)return id;
        const suffix=[];
        for(let i=start;i<entries.length;i++){
          const [key,lot]=entries[i];suffix.push(key,reference(lot));ownLotTree(lot);
        }
        const baseline=start?previous?.data:null,complete=baseline?baseline.concat(suffix):suffix;
        if(!previous||previous.kind!=='Object'||!same(previous.data,complete)){
          const tail=fieldTailPatches&&baseline&&suffix.length+8<complete.length;
          nodes.push(tail?{id,kind:'Object',data:{keep:baseline.length,updates:[],fields:suffix},tailPatch:true}:{id,kind:'Object',data:complete});
          this.previous.set(id,{kind:'Object',data:complete});
        }
        lotArchive.count=entries.length;return id;
      }
      // Empty collections have no children to visit and cannot have changed
      // while both their previous and current lengths remain zero.
      if(previous?.data.length===0 && ((previous.kind==='Array'&&object.length===0)||(previous.kind==='Map'&&object.size===0)||(previous.kind==='Set'&&object.size===0)||(previous.kind==='Object'&&emptyPlainObject(object))))return id;
      // The initial graph establishes the needs objects. Subsequent worker
      // snapshots carry their numeric values in one compact typed array.
      const packedFlags = packedNodes?.get(object) || 0;
      if ((packedFlags & PACKED_NEEDS) && previous) return id;
      if(object._socialPair && previous){const pair=this.relationNodes.get(id);if(pair?.revision===object.revision){for(const child of pair.children){const value=this.objects.get(child);if(value)mark(child,value);}return id;}}
      if (object === map && this.mapRevision === mapRevision && this.previous.has(id)) {
        for(const child of this.mapChildren){const value=this.objects.get(child);if(value)mark(child,value);}
        return id;
      }
      if (object instanceof CityHistory) {
        kind = 'CityHistory'; data = ['city', reference(object.city)];
        const cursor = this.historyCursors.get(id);
        if (!cursor || cursor.lastId !== object.nextId - 1 || cursor.pendingRevision !== object.pendingFinanceRevision || cursor.favoriteRevision !== object.favoriteRevision) {
          // Journal payloads are the heaviest part of a large snapshot. With
          // historyEvery > 1 the cursor is deliberately left behind, so the
          // next sending snapshot carries the accumulated window at once
          // (and a fresh graph or a sync snapshot always sends everything).
          if (!(historyEvery > 1 && cursor && this.sendSequence % historyEvery !== 0)) {
            const snapshot = object.snapshotSince(cursor);
            histories.push({id,...snapshot.payload}); this.historyCursors.set(id,snapshot.cursor);
          } else this.deferredHistory=true;
        }
      }
      // A previously encoded mutable node can stay on the normal path even if
      // it is frozen later. Avoid probing every object in the graph on each send.
      else if ((!previous || object.appliedAt!=null && object.status!=='análise') && (Array.isArray(object) || Object.getPrototypeOf(object)===Object.prototype) && Object.isFrozen(object) && hasOnlyPrimitiveValues(object)) {
        // Keep callback captures inside their branch, avoiding a context allocation on every visitor call.
        if(!Array.isArray(object)&&object.salience!=null&&hasShape(object,socialMemoryFields)){kind='SocialMemory';const source=object;data=socialMemoryFields.map(key=>source[key]);}
        else if(!Array.isArray(object)&&object.parentEventId!=null&&hasShape(object,socialFactFields)){kind='SocialFact';const source=object;data=socialFactFields.map(key=>source[key]);}
        else{kind=Array.isArray(object)?'FrozenArray':'FrozenObject';data=Array.isArray(object)?object.map(reference):Object.entries(object).flatMap(([key,value])=>[key,reference(value)]);}
      }
      else if (object === root.city.events) { kind = 'CityFeed'; data = object.map(entry => entry.id); }
      else if(object===root.city.ledger && object.every(entry=>{if(this.verifiedLedgerEntries.has(entry))return true;for(const k in entry)if(Object.prototype.hasOwnProperty.call(entry,k)&&k!=='minute'&&k!=='from'&&k!=='to'&&k!=='amount'&&k!=='reason'&&k!=='eventId')return false;this.verifiedLedgerEntries.add(entry);return true;})){
        const old=this.ledgerCursors.get(id);let drop=0,start=0,reset=!old;
        if(old?.length){const end=object.lastIndexOf(old[old.length-1]);drop=old.length-end-1;if(end<0||drop<0)reset=true;else{start=end+1;for(let i=drop;i<old.length;i++)if(old[i]!==object[i-drop]){reset=true;break;}}}
        if(reset){drop=0;start=0;}
        if(reset||drop||start!==object.length){const rows=[];for(let i=start;i<object.length;i++){const e=object[i];rows.push(e.minute,e.from,e.to,e.amount,e.reason,e.eventId);}nodes.push({id,kind:'CityLedger',data:{reset,drop,rows}});}
        this.ledgerCursors.set(id,object.slice());this.previous.set(id,{kind:'CityLedger',data:[]});return id;
      }
      else if (ArrayBuffer.isView(object)) {
        kind = object.constructor.name;
        data = object instanceof Uint8Array ? object : Array.from(object);
      }
      else if (object instanceof Map) {
        kind = 'Map';
        const prevData = previous?.kind === 'Map' && previous.data.length === object.size * 2 ? previous.data : null;
        if (prevData) {
          let i = 0, changed = false; data = null;
          for (const [k, v] of object) {
            const rk = reference(k), rv = reference(v);
            if (!changed && (!Object.is(prevData[i], rk) || !Object.is(prevData[i + 1], rv))) { changed = true; data = prevData.slice(0, i); }
            if (changed) data.push(rk, rv);
            i += 2;
          }
          if (!changed) return id;
        } else { const encoded = []; object.forEach((v, k) => encoded.push(reference(k), reference(v))); data = encoded; }
      }
      else if (object instanceof Set) {
        kind = 'Set';
        const prevData = previous?.kind === 'Set' && previous.data.length === object.size ? previous.data : null;
        if (prevData) {
          let i = 0, changed = false; data = null;
          for (const value of object) {
            const rv = reference(value);
            if (!changed && !Object.is(prevData[i], rv)) { changed = true; data = prevData.slice(0, i); }
            if (changed) data.push(rv);
            i++;
          }
          if (!changed) return id;
        } else { const encoded = []; object.forEach(value => encoded.push(reference(value))); data = encoded; }
      }
      else if (Array.isArray(object)) {
        kind = 'Array';
        // Negotiated worker effects travel in acknowledged batches. Keep an
        // empty ordinary array on the graph so legacy readers and full saves
        // retain the existing shape without walking already delivered effects.
        const batchedErases=omitTerrainErases&&object===root.city.sanitation?.pendingTerrainErases;
        const len = batchedErases?0:object.length, prevData = previous?.kind === 'Array' && previous.data.length === len ? previous.data : null;
        if (prevData) {
          let changed = false; data = null;
          for (let i = 0; i < len; i++) {
            const rv = reference(object[i]);
            if (!changed && !Object.is(prevData[i], rv)) { changed = true; data = prevData.slice(0, i); }
            if (changed) data.push(rv);
          }
          if (!changed) return id;
        } else { data = batchedErases?[]:object.map(reference); }
      }
      else {
        kind = object.constructor?.name || 'Object';
        const packedCitizen = packedFlags & PACKED_CITIZEN, packedEntity = packedFlags & PACKED_POSITION;
        let oldFields=previous?.kind===kind?previous.data:null;
        if(omitCitizenPaths&&packedCitizen&&oldFields){
          const pathIndex=oldFields.indexOf('path');
          if(pathIndex>=0){const compact=[];for(let i=0;i<oldFields.length;i+=2)if(oldFields[i]!=='path')compact.push(oldFields[i],oldFields[i+1]);oldFields=compact;this.previous.set(id,{kind,data:compact});}
        }
        let index=0,delta=null,full=oldFields?null:[],fullKeep=0;
        // Index the key snapshot so this recursive hot path does not allocate an iterator per object.
        const keys = Object.keys(object);
        for (let keyAt = 0; keyAt < keys.length; keyAt++) {
          const key = keys[keyAt];
          const possiblePolicy = policyLengths[key.charCodeAt(0) & 127] & (1 << (key.length & 31));
          const policy = possiblePolicy ? fieldPolicies.get(key) || 0 : 0;
          if ((policy&1) || (omitCitizenPaths && packedCitizen && key === 'path')) continue;
          if((policy&2)&&Object.getOwnPropertyDescriptor(object,key)?.get)continue;
          const value=object[key];
          if(typeof value === 'function')continue;
          const sameKey = oldFields?.[index] === key;
          // Only plain scalars can match their wire value directly. A literal
          // starting with '@' may equal an old reference or escaped string.
          if (!full && sameKey && Object.is(oldFields[index + 1], value) &&
              (value === null || typeof value !== 'object') && (typeof value !== 'string' || !value.startsWith('@'))) {
            index += 2;
            continue;
          }
          const packedField = (packedCitizen && (key === 'happiness' || key === 'mood')) ||
            (packedEntity && (key === 'x' || key === 'y'));
          let encoded;
          if(((packedFlags&DEFER_DETAILS)&&oldFields&&citizenDetails.has(key))||((packedFlags&DEFER_USES)&&key==='uses')){
            // Preserve the delivered token even when a preceding field was
            // removed. New details will be discovered at the next full sync.
            if(!oldFields)continue;
            let prior=index;
            if(!sameKey){
              prior=0;
              while(prior<oldFields.length&&oldFields[prior]!==key)prior+=2;
              if(prior===oldFields.length)continue;
            }
            encoded=oldFields[prior+1];
            if(retained&&typeof encoded==='string'&&encoded[0]==='@'&&encoded[1]!=='s')retained.push(Number(encoded.slice(1)));
          }else encoded = sameKey && packedField ? oldFields[index + 1] : reference(value);
          if(full)full.push(key,encoded);
          else if(sameKey){if(!Object.is(oldFields[index+1],encoded))(delta??=[]).push(index,encoded);}
          else{
            fullKeep=index;full=oldFields.slice(0,index);
            if(delta)for(let i=0;i<delta.length;i+=2)full[delta[i]+1]=delta[i+1];
            full.push(key,encoded);
          }
          index+=2;
        }
        if(!full && index!==oldFields.length){fullKeep=index;full=oldFields.slice(0,index);if(delta)for(let i=0;i<delta.length;i+=2)full[delta[i]+1]=delta[i+1];}
        if(full){
          let tail=null;
          if(fieldTailPatches&&oldFields&&full.length>=12&&(delta?.length||0)+full.length-fullKeep+8<full.length){
            tail={keep:fullKeep,updates:delta||[],fields:full.slice(fullKeep)};
          }
          nodes.push(tail?{id,kind,data:tail,tailPatch:true}:{id,kind,data:full});this.previous.set(id,{kind,data:full});
        }
        else if(delta){
          if(delta.length+4<oldFields.length){nodes.push({id,kind,data:delta,patch:true});for(let i=0;i<delta.length;i+=2)oldFields[delta[i]+1]=delta[i+1];}
          else{data=oldFields.slice();for(let i=0;i<delta.length;i+=2)data[delta[i]+1]=delta[i+1];nodes.push({id,kind,data});this.previous.set(id,{kind,data});}
        }
        if(object._socialPair)this.relationNodes.set(id,{revision:object.revision,children:[object.views,object.views[object.a],object.views[object.b],object.names,object.contexts].map(child=>this.ids.get(child)).filter(child=>child!=null)});
        return id;
      }
      if (!previous || previous.kind !== kind || !same(previous.data, data)) {
        // Own the byte snapshot only when it changes, before gameplay mutates it again.
        if(data===object)data=object.slice();
        nodes.push({id,kind,data});this.previous.set(id,{kind,data});
      }
      return id;
    };
    // Reference tokens are stable strings internally, avoiding one object allocation per edge.
    const reference = value => {
      if(value!==null&&typeof value==='object'){const id=visit(value);return id<65536?(this.referenceTokens[id]??=`@${id}`):`@${id}`;}
      return typeof value==='string'&&value.startsWith('@')?`@s${value}`:value;
    };
    // Finish the live traversal before marking deferred references. An object
    // shared with the scene must still receive its current visual fields.
    const rootId = visit(root);
    while(retained?.length){
      let prior=retained.pop();
      if(typeof prior==='number'){
        const id=prior;
        if(wasVisited(id))continue;
        prior=this.previous.get(id);
        if(!prior)continue;
        mark(id,this.objects.get(id));
      }
      const {kind,data}=prior;
      if(kind==='CityLedger'||kind==='Uint8Array'||kind==='SocialFact'||kind==='SocialMemory')continue;
      const stride=kind==='Array'||kind==='Map'||kind==='Set'?1:2;
      for(let j=stride-1;j<data.length;j+=stride){
        const token=data[j];
        if(typeof token==='string'&&token[0]==='@'&&token[1]!=='s')retained.push(Number(token.slice(1)));
      }
    }
    this.mapRevision = mapRevision;
    this.mapChildren = Array.isArray(map) ? map.map(row => this.ids.get(row)) : [];
    // Removal discovery is a full scan of every ID ever mirrored. Defer it for
    // three unversioned snapshots: dead records are invisible to the current root graph,
    // and batching keeps the worker's hot snapshot path from paying that scan
    // at 10+ Hz in large cities. A revisioned full pass sweeps immediately,
    // since intervening unchanged encodes can skip discovery entirely.
    if(sweep){
      const candidates=lotArchive?this.mutableIds:this.objects.keys();
      for (const id of candidates) {
        if (wasVisited(id)) continue;
        removed.push(id);
        this.objects.delete(id);
        this.mutableIds?.delete(id);
        this.previous.delete(id);
        this.relationNodes.delete(id);
        this.ledgerCursors.delete(id);
        this.historyCursors.delete(id);
      }
    }
    this.revisionRoot=root;this.stateRevision=stateRevision;this.encodingMode=encodingMode;this.entityRegistryRevision=registry?.revision;
    return { rootId, nodes, removed, histories, nextId: this.nextId, ...(packedNeeds?{packedNeeds}:{}),...(omitCitizenPaths?{omittedCitizenPaths:true}:{}) };
  }
  apply(packet,{worker=false}={}) {
    this.mutableIds=null;this.resourceLotArchive=null;
    for (const { id, kind, data } of packet.nodes) if (!this.objects.has(id)) {
      const object = kind === 'Array' || kind === 'FrozenArray' || kind === 'CityFeed' || kind === 'CityLedger' ? [] : kind === 'CityHistory' ? new CityHistory(null) : kind === 'Map' ? new Map() : kind === 'Set' ? new Set() :
        kind === 'Uint8Array' ? new Uint8Array(data.length) : allocateRecord(kind,data,worker);
      this.objects.set(id, object); this.ids.set(object, id);
    }
    let omittedPathCitizens=null;
    if(packet.omittedCitizenPaths){
      const root=this.objects.get(packet.rootId);
      omittedPathCitizens=new WeakSet();
      for(const citizen of root?.city?.citizens||[]){omittedPathCitizens.add(citizen);const id=this.ids.get(citizen),previous=this.previous.get(id);if(!previous)continue;const data=previous.data;for(let i=0;i<data.length;i+=2)if(data[i]==='path'){const compact=data.slice();compact.splice(i,2);this.previous.set(id,{kind:previous.kind,data:compact});break;}}
    }
    const resolve = value => typeof value === 'string' && value.startsWith('@') ?
      value.startsWith('@s') ? value.slice(2) : this.objects.get(Number(value.slice(1))) : value;
    const feeds=[];
    for (const node of packet.nodes) {
      const { id, kind, data, patch, tailPatch }=node;
      if(kind==='CityFeed'){feeds.push(node);continue;}
      const object = this.objects.get(id);
      if(kind==='SocialMemory'||kind==='SocialFact'){const fields=kind==='SocialMemory'?socialMemoryFields:socialFactFields;for(let i=0;i<fields.length;i++)object[fields[i]]=data[i];}
      else if(kind==='CityLedger'){if(data.reset)object.length=0;else if(data.drop)object.splice(0,data.drop);const rows=data.rows;for(let i=0;i<rows.length;i+=6){const entry={minute:rows[i],from:rows[i+1],to:rows[i+2],amount:rows[i+3],reason:rows[i+4]};if(rows[i+5]!==undefined)entry.eventId=rows[i+5];object.push(Object.freeze(entry));}}
      else if (kind === 'CityHistory') { for (let i=0;i<data.length;i+=2) object[data[i]]=resolve(data[i+1]); }
      else if (kind === 'Map') { object.clear(); for (let i = 0; i < data.length; i += 2) object.set(resolve(data[i]), resolve(data[i + 1])); }
      else if (kind === 'Set') { object.clear(); for (const value of data) object.add(resolve(value)); }
      else if (kind === 'Array' || kind === 'FrozenArray') { object.length = data.length; for (let i = 0; i < data.length; i++) object[i] = resolve(data[i]); resetEntityRegistry(object); }
      else if (kind === 'Uint8Array') object.set(data);
      else if(tailPatch){
        const previous=this.previous.get(id),baseline=previous?.data;
        if(previous?.kind!==kind||!Array.isArray(baseline)||!Number.isInteger(data.keep)||data.keep<0||data.keep>baseline.length||data.keep%2)throw new Error(`Mudança de estrutura sem estado inicial válido: ${id}`);
        const complete=baseline.slice(0,data.keep);
        // Rebuild only the changed suffix. The prefix keeps its identities and
        // insertion order, including locally installed callback properties.
        for(let i=data.keep;i<baseline.length;i+=2){
          const key=baseline[i],descriptor=Object.getOwnPropertyDescriptor(object,key);
          if(descriptor&&!descriptor.get&&typeof descriptor.value!=='function'&&!localFields.has(key))delete object[key];
        }
        for(let i=0;i<data.updates.length;i+=2){const at=data.updates[i];complete[at+1]=data.updates[i+1];object[complete[at]]=resolve(data.updates[i+1]);}
        for(let i=0;i<data.fields.length;i+=2){const key=data.fields[i],value=data.fields[i+1];complete.push(key,value);object[key]=resolve(value);}
        this.previous.set(id,{kind,data:complete});
        continue;
      }
      else {
        const baseline=this.previous.get(id)?.data;
        if(patch&&!baseline)throw new Error(`Atualização parcial sem estado inicial: ${id}`);
        let sameShape=!patch&&!!baseline&&baseline.length===data.length;
        if(sameShape)for(let i=0;i<data.length;i+=2)if(baseline[i]!==data[i]){sameShape=false;break;}
        // Newly allocated records have no previous fields to remove.
        const keys=patch||sameShape||!baseline?null:new Set();
        for(let i=0;i<data.length;i+=2){const key=patch?baseline[data[i]]:data[i];keys?.add(key);object[key]=resolve(data[i+1]);}
        if(keys)for (const key of Object.keys(object)) if (!keys.has(key) && !localFields.has(key) && !(key==='path'&&omittedPathCitizens?.has(object))) {
          const descriptor=Object.getOwnPropertyDescriptor(object,key);
          if (!descriptor.get && typeof descriptor.value !== 'function') delete object[key];
        }
      }
      if(kind==='FrozenObject'||kind==='FrozenArray'||kind==='SocialMemory'||kind==='SocialFact')Object.freeze(object);
      if(patch){
        const complete=this.previous.get(id)?.data;
        if(!complete)throw new Error(`Atualização parcial sem estado inicial: ${id}`);
        for(let i=0;i<data.length;i+=2)complete[data[i]+1]=data[i+1];
      }else this.previous.set(id,{kind,data});
    }
    for (const payload of packet.histories || []) {
      const history = this.objects.get(payload.id);
      history.applySnapshot(payload);
      const cursor=!payload.reset && this.historyCursors.get(payload.id) || {versions:new Map()};
      cursor.favoriteRevision=history.favoriteRevision;cursor.favoriteConfig=JSON.stringify([history.favoriteIds,history.favoriteLimit,history.favoriteTargets]);cursor.lastId=history.nextId-1;cursor.pendingRevision=history.pendingFinanceRevision;
      cursor.financeLastId=payload.financeLastId??history.financeArchive.at(-1)?.id??0;
      for(const [account,total] of payload.totals)cursor.versions.set(account,total);
      this.historyCursors.set(payload.id,cursor);
    }
    const root = this.objects.get(packet.rootId);
    // Resolve only the feeds after their journal deltas have arrived.
    for (const {id,kind,data,patch} of feeds) {
      const feed = this.objects.get(id), previous = new Map(feed.map(e=>[e.id,e]));
      feed.length=0;
      for (const eventId of data) {const entry=root.city.history.get(eventId)||previous.get(eventId);if(entry)feed.push(entry);}
      if(patch){
        const complete=this.previous.get(id)?.data;
        if(!complete)throw new Error(`Atualização parcial sem estado inicial: ${id}`);
        for(let i=0;i<data.length;i+=2)complete[data[i]+1]=data[i+1];
      }else this.previous.set(id,{kind,data});
    }
    for (const id of packet.removed) {this.objects.delete(id);this.previous.delete(id);this.historyCursors.delete(id);this.relationNodes.delete(id);}
    if(packet.packedNeeds){
      const people=root.city.citizens,stride=needFields.length+2;
      for(let i=0;i<people.length;i++)if(people[i].needs)applyCitizenNeeds(people[i],packet.packedNeeds,i*stride);
    }
    this.nextId = Math.max(this.nextId, packet.nextId);
    this.mapRevision = root.city.world.revision;
    this.mapChildren = Array.isArray(root.city.world.map) ? root.city.world.map.map(row=>this.ids.get(row)) : [];
    root.city.extraction?.invalidateOrderIndex?.();
    const lots=root.city.resources?.lots,lotsId=lots&&this.ids.get(lots);
    if(lotsId!==undefined&&packet.nodes.some(node=>node.id===lotsId))invalidateResourceLotJournal(root.city.resources);
    return root;
  }
}

/** Restore computed fields, never serialized as stale monetary values. */
export function bindCityState(city,{rebuildIndexes=true}={}) {
  city.society??=new CitySociety(city);
  if(Object.getPrototypeOf(city.society)!==CitySociety.prototype)Object.setPrototypeOf(city.society,CitySociety.prototype);
  city.society.city=city;city.society.citizensById??=new Map();
  if(rebuildIndexes){city.society.citizensById.clear();for(const citizen of city.citizens||[]){city.society.citizensById.set(citizen.id,citizen);bindCompanyUniformCity(city,citizen);if(citizen.entity?.properties?.heldItem?.resourceType==='torch'&&citizen.entity.properties.heldItem.name==='Tocha portátil')delete citizen.entity.properties.heldItem;}}
  city.education??=new CityEducation(city);if(Object.getPrototypeOf(city.education)!==CityEducation.prototype)Object.setPrototypeOf(city.education,CityEducation.prototype);city.education.city=city;
  city.education.invalidate();
  if(rebuildIndexes)for(const citizen of city.citizens||[])ensureAgeClock(city,citizen);
  city.accounts??=new Map();ensureExternalAccount(city,'supplier','Economia externa');if(city.accounts.has('external-trade'))ensureExternalAccount(city,'external-trade','Comércio exterior');
  city.buildingsById ??= new Map();
  city.childrenByGuardian ??= new Map();
  if(rebuildIndexes){city.buildingsById.clear();for(const b of city.buildings||[])city.buildingsById.set(b.id,b);}
  if(city.world&&Number.isInteger(city.world.width)&&Number.isInteger(city.world.height)&&!city.world.buildingLotTiles){
    city.world.buildingLotTiles=new Map();
    for(const b of city.buildings||[])if(b&&!b.entity?.destroyed&&b.constructionKind!=='open-air'&&!b.officeTenantOf)syncBuildingTerrain(city.world,b,{silent:true});
  }
  city.justice??=new CityJustice(city);
  if(Object.getPrototypeOf(city.justice)!==CityJustice.prototype)Object.setPrototypeOf(city.justice,CityJustice.prototype);
  city.justice.city=city;city.justice.ensureState();
  city.life??=new CityLife(city);if(Object.getPrototypeOf(city.life)!==CityLife.prototype)Object.setPrototypeOf(city.life,CityLife.prototype);city.life.city=city;if(!(city.life.positionChecks instanceof WeakMap))city.life.positionChecks=new WeakMap();
  if(rebuildIndexes)for(const [index,c]of city.citizens.entries()){ensureJusticeSkills(c,index,city.initialSeed,{newborn:c.initialAge===0});c.skills.fishing??=0;c.skills.teaching??=c.initialAge===0?0:2+((Math.imul(c.id+23,2654435761)>>>0)%1600)/100;}
  city.furniture??=new CityFurniture(city);
  city.supplies??=new CitySupplies(city);city.water??=new CityWater(city);
  city.substances??=new CitySubstances(city);city.substances.city=city;city.substances.ensureState();
  city.resources??=new CityResourceCatalog(city);if(Object.getPrototypeOf(city.resources)!==CityResourceCatalog.prototype)Object.setPrototypeOf(city.resources,CityResourceCatalog.prototype);city.resources.city=city;city.resources.ensureState();
  city.extraction??=new CityResourceExtraction(city);if(Object.getPrototypeOf(city.extraction)!==CityResourceExtraction.prototype)Object.setPrototypeOf(city.extraction,CityResourceExtraction.prototype);city.extraction.city=city;city.extraction.ensureState();
  city.paint??=new CityPaint(city);
  city.fiscal??=new CityFiscal(city);
  if(city.substanceSchemaVersion!==6||city.goodsCatalogSchemaVersion!==3||city.developmentCatalogVersion!==1){
    city.economy.crops=CROPS;city.buildingTypes=BUILDING_TYPES;
    const goods=Object.keys(GOODS);
    for(const good of goods){
      const spec=GOODS[good];
      city.economy.goods[good]??={...spec};city.economy.goods[good].label??=spec.label;city.economy.goods[good].price??=spec.price;
      for(const key of ['initialStock','produced','consumed','lost'])city.economy[key][good]??=0;
    }
    // Install missing slots in catalog order in one operation. This preserves
    // inventory identity and lets repeated snapshots enumerate a shared shape.
    const zero={value:0,writable:true,enumerable:true,configurable:true};
    for(const holder of [...city.buildings,...city.citizens,city.worldPort,city.economy.importDepot]){
      if(!holder?.inventory)continue;
      const inventory=holder.inventory,missing={};
      for(const good of goods)if(inventory[good]==null){
        if(Object.hasOwn(inventory,good))inventory[good]=0;
        else missing[good]=zero;
      }
      Object.defineProperties(inventory,missing);holder.incoming??={};
    }
    city.substanceSchemaVersion=6;city.goodsCatalogSchemaVersion=3;city.developmentCatalogVersion=1;
  }
  if(!Object.prototype.hasOwnProperty.call(city.buildingTypes,'barber'))city.buildingTypes.barber=structuredClone(BUILDING_TYPES.barber);
  if(!Object.prototype.hasOwnProperty.call(city.buildingTypes,'vehicle_wash'))city.buildingTypes.vehicle_wash=structuredClone(BUILDING_TYPES.vehicle_wash);
  for(const [good,spec]of Object.entries(GOODS))if(spec.plantSpecies&&!Object.prototype.hasOwnProperty.call(city.economy.goods,good)){
    city.economy.crops=CROPS;
    city.economy.goods[good]={...spec};
    for(const key of ['initialStock','produced','consumed','lost'])city.economy[key][good]??=0;
    for(const holder of [...city.buildings,...city.citizens,city.worldPort,city.economy.importDepot].filter(h=>h?.inventory)){holder.inventory[good]??=0;holder.incoming??={};}
  }
  if(city.nature){
    if(Object.getPrototypeOf(city.nature)!==CityNature.prototype)Object.setPrototypeOf(city.nature,CityNature.prototype);
    city.nature.city=city;
    if(city.world?.width&&city.world?.height&&!city.nature.grass)city.nature.ensureGrassField?.({seedInitial:false});
  }
  city.housing.invalidateResidents();
  if(city.development)city.development.plotOverlapBuckets=null;
  city.buildingsById ??= new Map();
  city.childrenByGuardian ??= new Map();
  city.economy.routeCache ??= new Map();
  if(rebuildIndexes){
    city.buildingsById.clear();
    for (const b of city.buildings) {
      city.buildingsById.set(b.id, b);
      if (!Object.getOwnPropertyDescriptor(b, 'wage')?.get) {
        Object.defineProperty(b, 'wage', { configurable: true, get: () => city.currency.price(Math.max(b.baseWage,city.politics?.policy?.minimumWage||0)), set: value => { b.baseWage = value / city.currency.priceIndex; } });
        Object.defineProperty(b, 'seedStock', { configurable: true, get: () => b.inventory.sementes, set: value => { b.inventory.sementes = value; } });
        if (b.type === 'townhall') for (const field of ['balance', 'totalRevenue', 'totalExpenses']) Object.defineProperty(b, field, {
          configurable: true, enumerable: true, get: () => city.accounts.get('treasury')[field] || 0,
          set: value => { city.accounts.get('treasury')[field] = value; },
        });
      }
    }
  }
  for (const [id, good] of Object.entries(city.economy.goods)) if (!Object.getOwnPropertyDescriptor(good, 'price')?.get) {const basePrice=GOODS[id]?.price??good.price??0;Object.defineProperty(good, 'price', {
    enumerable: true, configurable: true, get: () => city.currency.price(basePrice*(city.economy.market?.[id]?.multiplier||1)*(1+taxRate(city,taxCategory(id)))),
  });}
  if(rebuildIndexes){city.familyIndexDirty=true;city.indexFamilies();}
}
