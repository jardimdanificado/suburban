import {bindEntityRegistry} from './city_entity_registry.js';
import {mayorDecisionBlocked} from './city_mayor_decisions.js';
import {packCitizenFrame} from './citizen_motion.js';
import { CityStateGraph, bindCityState } from './city_state.js?v=upper-wall-advertising-1';
import { FF_LOD_SPEED, FF2_SPEED, simulationStepSeconds, workerStepSeconds } from './simulation_time.js?v=observer-steps-1';
import { aquecerCatalogos } from './vocabulario.js';

const graph = new CityStateGraph();
const previousPoses={};
let fieldTailPatches=false, motionAck=false, awaitingMotionAck=false, terrainEraseBatches=false, terrainEraseCount=0, terrainErasesInState=false;
let state, entityRegistry, stateRevision=0, paused = false, speed = 1, lastTime = performance.now(), accumulator = 0;
let cityId = 'city-1', observed=true;
let detailedMovement=false, tickRemainder=0;
let overview=false, overviewPending=false, lastScene=null, deferredAt=null;
let tick = 0, elapsed = 0, awaitingAck = false, lastSnapshot = 0, lastMotion = 0, lastSummary=0, lastSnapshotCost = 0, dirty = false, forceSnapshotPending = false, syncSnapshotPending = false;
const pendingCheckpointIds=[];
let lastUpdateMs=0,maxUpdateMs=0,maxUpdateMinute=0,maxUpdateProfile=null,updateTotalMs=0,updateCount=0,maxSnapshotMs=0,maxSnapshotMinute=0;
const phasePeaks={};
const MIN_STEP = 1 / 60;
// Large cities can spend most of the worker's time creating full snapshots.
// Keep motion/vitals at 100 ms and adjust only the heavier UI state update.
// Full graph snapshots are the most expensive worker messages. At fast speeds
// the compact motion stream keeps people and needs current, so batch the slower
// business/political/UI graph updates more aggressively.
const stateInterval = () => {
  const people=state?.city?.citizens?.length||0;
  // Movement and needs have a compact 100 ms stream. Keep the heavier
  // object-graph sync less frequent once the city grows;
  // this avoids repeatedly walking and applying thousands of UI-facing nodes.
  const populationFloor=people>=1024?3500:people>=512?2500:people>=128?1500:400;
  if(speed>=128)return Math.max(4000,populationFloor,Math.min(6000,lastSnapshotCost*10));
  return Math.max(speed>=32?3000:speed>=16?1200:populationFloor,populationFloor,Math.min(5000,lastSnapshotCost*10));
};
const motionInterval=()=>observed?(state?.city?.characterGame?.mode==='play'?33:speed>=128?320:100):500;
// Motion packets carry positions, needs and the clock. Only defer the graph
// while the urban scene is stable and no detail view needs it.
function canDeferGraph(city){
  return overview&&lastScene&&city.citizens.length>=128&&city.characterGame?.mode!=='play'&&
    city.mayorCampaign?.mode!=='play'&&city.structureRevision===lastScene.structure&&
    city.world.revision===lastScene.world&&city.obstacleRevision===lastScene.obstacles&&
    city.citizens.length===lastScene.people&&city.politics.lastResult?.id===lastScene.election&&
    city.vehicles.activeCount===lastScene.vehicles&&city.vehicles.boatCount===lastScene.boats;
}
const allowed = new Set(['clothingAction','gigs.createAdvertisementOrder','gigs.createServiceOrder','mayorAction','gameAction','familyAction','history.configureFavorites','paint.setPalette','paint.requestPurchase','paint.requestVehicle','paint.requestBuilding','vehicles.mountFlag','vehicles.removeFlag','politics.leaseHeadquarters','economy.rentOffice','economy.rentFarmFloor','economy.upgradeFarm','economy.configureEmployment','economy.offerShares','economy.buyShares','economy.cancelShareOffer','vehicles.configureAssembly','vehicles.buyVehicle','vehicles.transferVehicle','vehicles.revisePart','politics.research.commissionService','publications.write', 'publications.read', 'publications.configure', 'politics.executePlayerAction','politics.intervene','politics.startPublicWork','politics.submitBill', 'politics.vetoBill', 'bank.deposit', 'bank.withdraw', 'bank.lend', 'bank.fileRecoveryPlan', 'currency.retire', 'addBuilding', 'setPolicies', 'setCitizenFinance','reserveWorldExport','worldExportReservationInfo','departWorldExport','completeWorldExport','returnWorldExport','reserveWorldImport','cancelWorldImport','receiveWorldImport','deliverWorldImport','reserveWorldPayment','receiveWorldPayment','settleWorldPayment','receiveWorldFreightIncome','setWorldBoatAssigned','approachWorldBoat','reserveWorldBoatCrew','departWorldBoatCrew','returnWorldBoatCrew','payWorldPassengerFare','refundWorldPassengerFare','refundWorldPayment','finalizeWorldPayment','reserveWorldCitizenMigration','cancelWorldCitizenMigration','departWorldCitizenMigration','receiveWorldCitizenMigration','completeWorldCitizenMigration','reserveWorldHouseholdMigration','cancelWorldHouseholdMigration','departWorldHouseholdMigration','receiveWorldHouseholdMigration','completeWorldHouseholdMigration']);

function vehiclePositions() {
  const vehicles = [...state.city.vehicles.units.values()].filter(v => v.active && !v.scrapped && v.entity);
  const result = new Float64Array(vehicles.length * 5);
  let at = 0;
  for (const v of vehicles) {
    result[at++] = v.id; result[at++] = v.x || 0; result[at++] = v.y || 0;
    result[at++] = v.altitude || 0; result[at++] = v.angle || 0;
  }
  return result;
}
const ANIMAL_STATE_CODE = { idle: 0, walk: 1, eat: 2, sleep: 3, flee: 4 };
function animalPositions() {
  const fauna = state.city.fauna?.animals;
  if (!fauna?.size) return new Float64Array(0);
  const animals = [...fauna.values()].filter(a => a.entity && !a.entity.destroyed);
  const result = new Float64Array(animals.length * 6);
  let at = 0;
  for (const a of animals) {
    result[at++] = a.id;
    result[at++] = a.x ?? a.entity.x ?? 0;
    result[at++] = a.y ?? a.entity.y ?? 0;
    result[at++] = a.angle || 0;
    result[at++] = a.dead ? 5 : (ANIMAL_STATE_CODE[a.state] ?? 0);
    result[at++] = a.altitude || 0;
  }
  return result;
}
function recordProfile(profile,prefix=''){
  if(!profile)return;
  for(const [key,value]of Object.entries(profile)){
    if(key==='step'||key==='societyDetail'||key==='conversationParts'||key==='businessSearch'||key==='civicDetail'||key==='justiceParts'||key==='siteSearch'||key==='citizenDetail'){recordProfile(value,`${prefix}${key==='step'?'step.':key==='societyDetail'?'societyDetail.':key==='conversationParts'?'conversationParts.':key==='civicDetail'?'civicDetail.':key==='justiceParts'?'justiceParts.':key==='siteSearch'?'siteSearch.':key==='citizenDetail'?'citizenDetail.':'businessSearch.'}`);continue;}
    if(key==='pathSearchPeak'&&value){
      const current=phasePeaks[`${prefix}pathSearchPeak`];
      if(!current||profile.pathSearchMaxMs>current.ms)phasePeaks[`${prefix}pathSearchPeak`]={ms:profile.pathSearchMaxMs,minute:profile.minute,...value};
      continue;
    }
    if(key==='economyHourly'&&value){
      const name=`${prefix}economyHourly`,current=phasePeaks[name];
      if(!current||value.ms>current.ms)phasePeaks[name]={...value,minute:profile.minute};
      recordProfile(value,`${prefix}economyHourly.`);
      continue;
    }
    if(key==='pathSearchWork'&&value){
      const name=`${prefix}pathSearchWork`,current=phasePeaks[name];
      if(!current||profile.pathSearchTotalMs>current.ms)phasePeaks[name]={ms:profile.pathSearchTotalMs,minute:profile.minute,...value};
      continue;
    }
    if(key==='pathSearches'&&Number.isFinite(value)){
      const name=`${prefix}pathSearches`,current=phasePeaks[name];
      if(!current||value>current.count)phasePeaks[name]={count:value,minute:profile.minute};
      continue;
    }
    if((key==='completedCount'||key==='prejudiceActCount'||key==='calls'||key==='inspections'||key==='orientationHits'||key.endsWith('CandidateCount'))&&Number.isFinite(value)){
      const name=prefix+key,peak=phasePeaks[name];if(!peak||value>peak.count)phasePeaks[name]={count:value,minute:profile.minute};
      continue;
    }
    if(key.endsWith('CacheHits')&&Number.isFinite(value)){
      const name=prefix+key,peak=phasePeaks[name];if(!peak||value>peak.count)phasePeaks[name]={count:value,minute:profile.minute};
      continue;
    }
    if(!key.endsWith('Ms')||!Number.isFinite(value))continue;
    const name=prefix+key,peak=phasePeaks[name];if(!peak||value>peak.ms)phasePeaks[name]={ms:value,minute:profile.minute};
  }
}
function workerMetrics(includeProfile=false){return{lastUpdateMs,maxUpdateMs,maxUpdateMinute,...(includeProfile?{maxUpdateProfile,phasePeaks}:{}),averageUpdateMs:updateCount?updateTotalMs/updateCount:0,maxSnapshotMs,maxSnapshotMinute};}
function acceptTerrainErases(){
  if(!terrainEraseCount)return;
  state.city.sanitation.pendingTerrainErases.splice(0,terrainEraseCount);
  terrainEraseCount=0;terrainErasesInState=false;stateRevision++;
}
function sendTerrainErases(){
  if(!state||!terrainEraseBatches||!observed||terrainEraseCount)return;
  const erases=state.city.sanitation.pendingTerrainErases.slice(0,256);
  if(!erases.length)return;
  postMessage({type:'terrain-erases',cityId,erases});
  terrainEraseCount=erases.length;terrainErasesInState=false;
}
function snapshot(force = false, sync = false, advancedMinute = false) {
  if (!state) return false;
  // A city nobody is viewing keeps its state in the worker. Periodic graphs
  // would still cost hundreds of milliseconds to encode and would force the
  // UI thread to rebuild a mirror that is not drawn. Only explicit checkpoints
  // (city selection or save) request a state transfer.
  if (!observed && !sync) return false;
  if (awaitingAck) { if (force) forceSnapshotPending = true; if (sync) syncSnapshotPending = true; return false; }
  if (!force) {
    const now=performance.now(),age=now-lastSnapshot,interval=stateInterval();
    if(age<interval||age<Math.min(10000,interval*4)&&canDeferGraph(state.city))return false;
    // Avoid stacking graph work on a payroll or task-choice spike. At high
    // speeds every callback can advance the minute, so bound the extra wait.
    if(overview&&advancedMinute){
      deferredAt??=now;
      if(speed>=FF_LOD_SPEED||now-deferredAt<64)return false;
    }
  }
  deferredAt=null;
  // A slow graph encode can outlast the interpolation buffer. Deliver the
  // current pose first when the previous encode took a full motion interval.
  if(!force&&observed&&motionAck&&!paused&&lastSnapshotCost>=motionInterval()&&performance.now()-lastMotion>=motionInterval()/2)sendMotion(true);
  const started = performance.now();  // The compact typed array for citizen needs beats routing them through the
  // object graph (measured: graph deltas cost ~8% more bytes and ~10% more
  // encode time than the packed array). The journal cadence, however, stays: it
  // trades the same bytes for lighter per-snapshot encoding and apply.
  const terrainErases=terrainEraseBatches&&!terrainEraseCount?state.city.sanitation.pendingTerrainErases.slice(0,256):null;
  const city=state.city;
  const mapOnly=!force&&!sync&&overview&&city.citizens.length>=128&&city.characterGame?.mode!=='play'&&city.mayorCampaign?.mode!=='play';
  const packet = graph.encode(state,{packNeeds:true,packPositions:true,omitCitizenPaths:true,omitTerrainErases:terrainEraseBatches,fieldTailPatches,historyEvery:sync||overview||overviewPending?1:4,stateRevision,overview:mapOnly});
  const frame=packCitizenFrame(city.citizens,previousPoses,true),vehicles=vehiclePositions(),animals=animalPositions();
  overviewPending=mapOnly;
  lastScene={structure:city.structureRevision,world:city.world.revision,obstacles:city.obstacleRevision,
    people:city.citizens.length,election:city.politics.lastResult?.id,vehicles:city.vehicles.activeCount,boats:city.vehicles.boatCount};
  lastSnapshotCost=performance.now()-started;
  if(lastSnapshotCost>maxSnapshotMs){maxSnapshotMs=lastSnapshotCost;maxSnapshotMinute=state.city.minute;}
  const checkpointIds=pendingCheckpointIds.splice(0);
  const transfer=[frame.positions.buffer, frame.inside.buffer, vehicles.buffer, animals.buffer];
  if(packet.packedNeeds)transfer.push(packet.packedNeeds.buffer);
  postMessage({ type: 'state', cityId, packet, checkpointIds, ...(terrainErases?{terrainErases}:{}), ...frame, vehicles, animals, tick, elapsed, sync, encodedWhileObserved: observed, workMs: lastSnapshotCost, workerMetrics:workerMetrics(true) }, transfer);
  if(terrainErases?.length){terrainEraseCount=terrainErases.length;terrainErasesInState=true;}
  awaitingAck = true; lastSnapshot = lastMotion = performance.now(); dirty = forceSnapshotPending = false;
  return true;
}
function sendMotion(force=false) {
  if (!state || !dirty || !force&&(paused || performance.now() - lastMotion < motionInterval())) return;
  if(!observed){postMessage({type:'heartbeat',cityId,minute:state.city.minute,tick,elapsed,workerMetrics:workerMetrics()});lastMotion=performance.now();return;}
  // Keep at most one compact packet in flight. A busy or suspended UI must
  // not accumulate stale positions and typed arrays while simulation continues.
  if(motionAck&&awaitingMotionAck)return;
  const frame=packCitizenFrame(state.city.citizens,previousPoses),vehicles=vehiclePositions(),animals=animalPositions();
  postMessage({ type: 'motion', cityId, motionAck, minute:state.city.minute, ...frame, vehicles, animals, tick, elapsed, workerMetrics:workerMetrics() }, [frame.positions.buffer, frame.inside.buffer, vehicles.buffer, animals.buffer, frame.needs.buffer]);
  awaitingMotionAck=motionAck;
  lastMotion = performance.now();
}
function sendSummary(){
  if(!state||performance.now()-lastSummary<5000)return;lastSummary=performance.now();
  const city=state.city,people=(city.citizens||[]).filter(person=>!person.dead&&!person.entity.destroyed);
  const happiness=people.map(person=>Number.isFinite(person.happiness)?person.happiness:person.mood||0);
  const stats=city.stats(),units=Number.isFinite(stats.units)?stats.units:0,occupied=Number.isFinite(stats.occupied)?stats.occupied:0;
  postMessage({type:'summary',cityId,summary:{minute:city.minute,population:people.length,adults:people.filter(person=>city.society.isAdult(person)).length,homeless:people.filter(person=>!person.homeUnitId).length,employed:people.filter(person=>!!person.jobId).length,businesses:city.economy.businesses.length,averageHappiness:happiness.length?Math.round(happiness.reduce((sum,value)=>sum+value,0)/happiness.length):0,units,occupied,vacancies:Math.max(0,units-occupied),openJobs:Math.max(0,(Number.isFinite(stats.vacancies)?stats.vacancies:0))}});
}
function fail(error) {
  paused = true;
  postMessage({ type: 'failure', cityId, message: error.stack || error.message || String(error) });
}
self.onmessage = ({ data }) => {
  if(data.type!=='init'&&data.cityId&&data.cityId!==cityId)return;
  try {
    if (data.type === 'init') {
      stateRevision++;
      cityId = data.cityId || 'city-1';
      overview=overviewPending=false;deferredAt=null;
      if(data.detailedMovement!==undefined)detailedMovement=data.detailedMovement===true;
      motionAck=data.stateFeatures?.motionAck===true;awaitingMotionAck=false;
      fieldTailPatches=data.stateFeatures?.fieldTailPatches===true&&graph.supportsFieldTailPatches===true;
      terrainEraseBatches=data.stateFeatures?.terrainEraseBatches===true&&graph.supportsTerrainEraseBatches===true;terrainEraseCount=0;terrainErasesInState=false;
      state = graph.apply(data.packet,{worker:true}); bindCityState(state.city);
      state.city.sanitation.pendingTerrainErases??=[];
      state.city.resources.sealProvenance();
      state.city.resources.compactCitizenInventories();
      entityRegistry=bindEntityRegistry(state.entities,state.city);
      for(const citizen of state.city.citizens)citizen.globalId??=`${cityId}:${citizen.id}`;
      state.city.staggerInitialTaskDecisions();
      state.city.profileDiagnostics=data.profileDiagnostics===true;
      state.city.createEntity = ({ x = 0, y = 0, properties = {}, ...extra }) => {
        const entity = { id: state.nextId++, x, y, destroyed: false, ...extra, properties };
        state.entities.push(entity);entityRegistry.add(entity); return entity;
      };
      lastTime = performance.now(); snapshot(true, true);
      setTimeout(() => { try { aquecerCatalogos(); } catch {} }, 2000);
    } else if(data.type==='benchmark-memory'&&state&&globalThis.process?.memoryUsage){
      const beforeGc=globalThis.process?.memoryUsage?.()||null;globalThis.gc?.();
      const memory=globalThis.process?.memoryUsage?.()||null,cacheSizes={},graphKinds={},graphSlots={};
      const holders={city:state.city,economy:state.city.economy,society:state.city.society,relationships:state.city.relationships,history:state.city.history,logistics:state.city.logistics,development:state.city.development,housing:state.city.housing,sanitation:state.city.sanitation,justice:state.city.justice,government:state.city.government,graph};
      for(const [holderName,holder] of Object.entries(holders))for(const [key,value] of Object.entries(holder||{}))if((value instanceof Map||value instanceof Set||Array.isArray(value))&&/cache|index|path|route|moving|next|retry|history|fact|relation|ship|event|feed|object|previous/i.test(key))cacheSizes[`${holderName}.${key}`]=value.size??value.length;
      for(const node of graph.previous.values()){graphKinds[node.kind]=(graphKinds[node.kind]||0)+1;graphSlots[node.kind]=(graphSlots[node.kind]||0)+(node.data?.length||0);}
      const people=state.city.citizens||[];
      postMessage({type:'benchmark-memory',id:data.id,beforeGc,memory,gcAvailable:typeof globalThis.gc==='function',diagnostics:{graphObjects:graph.objects.size,graphPrevious:graph.previous.size,graphRelations:graph.relationNodes.size,graphHistoryCursors:graph.historyCursors.size,graphKinds,graphSlots,people:people.length,relationships:state.city.society.relations.size,socialFacts:state.city.relationships.facts?.size||0,socialMemories:people.reduce((sum,person)=>sum+(person.social?.memories?.length||0)+(person.social?.beliefs?.length||0),0),cacheSizes}});
    } else if (data.type === 'control') {
      stateRevision++;
      const timeChanged=paused!==data.paused||speed!==data.speed,observationChanged=observed!== (data.observed!==false);
      paused = data.paused; speed = data.speed;
      observed=data.observed!==false;
      const wasOverview=overview;
      overview=observed&&!paused&&data.detailBuildingId==null&&data.overview===true;
      detailedMovement=data.detailedMovement===true;
      if(state){
        const pauseBills=data.pauseForCouncilBills===true;
        if(state.city.mayorPauseForCouncilBills!==pauseBills){state.city.mayorPauseForCouncilBills=pauseBills;dirty=true;}
        // Simulation LOD speed tiers apply to the observed city; a background
        // city nobody renders always runs the fast-forward deferral, cutting
        // the per-minute CPU of every resident pass without touching system
        // rules more than the tested ff path already does (plano-fase 4).
        state.city.fastForward = observed ? speed >= FF_LOD_SPEED : true;
        state.city.fastForward2 = speed >= FF2_SPEED;
        state.city.detailedInteriorBuildingId=data.detailBuildingId??null;
      }
      if(timeChanged){accumulator = 0; lastTime = performance.now();}
      // Resuming observation needs a graph update even while paused so the
      // frozen mirror catches up before the city is drawn.
      if(observationChanged&&observed){lastSnapshot=0;dirty=true;}
      // A map packet can be the very last message before pause or inspection.
      // No simulation step is needed to make its deferred details due.
      if(!overview&&observed&&(overviewPending||wasOverview&&dirty)){dirty=true;snapshot(true,true);}
    } else if (data.type === 'motion-ack') {
      awaitingMotionAck=false;
    } else if (data.type === 'terrain-erases-ack') {
      if(!terrainErasesInState)acceptTerrainErases();
      sendTerrainErases();
    } else if (data.type === 'ack') {
      if(terrainErasesInState)acceptTerrainErases();
      awaitingAck = false;
      if (dirty) { const force=forceSnapshotPending, sync=syncSnapshotPending; forceSnapshotPending=false; syncSnapshotPending=false; snapshot(force,sync); }
      sendTerrainErases();
    } else if (data.type === 'checkpoint' && state) {
      if(Number.isSafeInteger(data.id))pendingCheckpointIds.push(data.id);
      dirty = true;
      if (awaitingAck) { forceSnapshotPending = true; syncSnapshotPending = true; }
      else snapshot(true, true);
    } else if (data.type === 'export-state' && state) {
      // A fresh encoder walks the whole authoritative state, so the packet can
      // be restored without any baseline from the receiver. This keeps the
      // large encode off the UI thread when the world is saved.
      const started=performance.now();
      const packet=new CityStateGraph().encode(state);
      postMessage({type:'export-state',cityId,id:data.id,packet,workMs:performance.now()-started});
    } else if (data.type === 'step' && state && paused) {
      stateRevision++;
      state.city.update(MIN_STEP); tick++; elapsed += MIN_STEP; dirty = true; snapshot(true, true);
    } else if (data.type === 'command' && state) {
      // Invalidate before dispatch: a rejected command can still have written
      // reservation state, and throwing must not hide any partial mutation.
      stateRevision++;
      // These two export operations mutate state only when the reservation
      // advances status. In particular, loading -> reserved must still sync
      // when departure then fails for insufficient port inventory.
      const tracksExportStatus=data.path==='departWorldExport'||data.path==='completeWorldExport';
      const exportId=tracksExportStatus?graph.value(data.args[0]):null;
      const exportStatusBefore=tracksExportStatus?state.city.worldPort.reservations[exportId]?.status:null;
      const terminalId=graph.value(data.args[0]),port=state.city.worldPort;
      const unchangedTerminalCommand=(data.path==='receiveWorldImport'||data.path==='deliverWorldImport')?port.receipts[terminalId]?.status==='delivered':['receiveWorldPayment','settleWorldPayment','finalizeWorldPayment'].includes(data.path)&&port.payments[terminalId]?.status==='settled';
      let result;
      if (data.path === 'world.setTile') result = state.city.world.setTile(...data.args);
      else if (data.path === 'destroy') {
        const entity = graph.value(data.args[0]); if (entity) entity.destroyed = true;
        // Editor commands must take effect even while paused.
        state.city.reconcile(); state.city.development.reconcile();
        state.city.housing.reconcile(); state.city.sanitation.reconcile(); state.city.lighting.reconcile();
      } else if (allowed.has(data.path)) {
        const parts = data.path.split('.'), method = parts.pop();
        const target = parts.reduce((object, key) => object[key], state.city);
        result = target[method](...data.args.map(arg => graph.value(arg)));
      } else throw new Error(`Comando desconhecido: ${data.path}`);
      const errors = {
        'gigs.createServiceOrder': 'Não foi possível contratar o bico. Confira a demanda, o acesso, o saldo e os serviços já anunciados.',
        'gigs.createAdvertisementOrder': 'Não foi possível contratar o anúncio. Confira a empresa, o vendedor, o saldo e a disponibilidade do local.',
        'bank.deposit': 'Depósito indisponível: confira saldo e operação do banco.',
        'bank.withdraw': 'Saque indisponível: confira o saldo do depósito.',
        'bank.lend': 'Crédito indisponível: confira renda, limite e caixa do banco.',
        'currency.retire': 'É preciso preservar a reserva do tesouro e a base monetária mínima.',
        reserveWorldCitizenMigration: 'Este adulto não está mais elegível para embarque. Atualize a seleção e tente novamente.',
        reserveWorldHouseholdMigration: 'Este núcleo familiar não está mais elegível para embarque. Atualize a seleção e tente novamente.',
      };
      const ok = result !== false && result !== null;
      postMessage({ type: 'result', cityId, id: data.id, ok, value:result, message: ok ? (data.path==='gigs.createServiceOrder'?`Bico #${result.id} contratado; pagamento reservado.`:data.path==='gigs.createAdvertisementOrder'?`Anúncio #${result.id} contratado. Pagamento reservado até a instalação.`:['politics.leaseHeadquarters','economy.rentOffice','economy.rentFarmFloor','economy.upgradeFarm','politics.intervene','economy.offerShares','economy.buyShares','economy.cancelShareOffer','politics.submitBill'].includes(data.path)?(result?.description||'Operação concluída.'):'') : errors[data.path] || state.city.lastError });
      // A read or an unchanged terminal poll needs only its result. Keep any
      // existing dirty/pending checkpoint flags; other commands retain their
      // snapshots, even when their return value reports failure.
      if(data.path==='worldExportReservationInfo'||tracksExportStatus&&exportStatusBefore===state.city.worldPort.reservations[exportId]?.status||unchangedTerminalCommand)return;
      // Commands still answer immediately; the mirror of a background city
      // catches up on its next checkpoint instead of paying a graph transfer.
      dirty = true;
      if(data.path==='gameAction'&&data.args[0]==='input'){
        // Held keys never walk/encode the world graph. The controlled actor uses
        // the compact motion stream; management commands keep their snapshots.
        const game=state.city.characterGame,c=state.city.society.citizen(game?.citizenId);
        if(game&&c)postMessage({type:'player-control',cityId,citizenId:c.id,input:game.input,intent:game.intent,task:c.task,action:c.action});
        if(observed)sendMotion(true);
      }else if(observed)snapshot(true);
    }
  } catch (error) {
    if (data.type === 'command') postMessage({ type: 'result', cityId, id: data.id, ok: false, message: error.message });
    else fail(error);
  } finally { entityRegistry?.flush(); }
};

setInterval(() => {
  if (!state) return;
  try {
    const now = performance.now(), dt = Math.min(.1, (now - lastTime) / 1000); lastTime = now;
    const minuteBefore=state.city.minute;
    if (!paused&&!mayorDecisionBlocked(state.city)) {
      // A bounded backlog prevents a slow hour from causing endless catch-up work.
      accumulator = Math.min(accumulator + dt * speed, Math.max(.25, speed * .25));
      // A busy overview may never get a callback without a minute step. Give
      // the deferred graph its own callback, retaining the elapsed time above.
      if(overview&&speed>=FF_LOD_SPEED&&dirty&&deferredAt!=null&&now-deferredAt>=64&&snapshot())return;
      const deadline = performance.now() + (speed>=16?14:8), step=workerStepSeconds(speed,state.city,detailedMovement);
      // Water, foliage and other animations use the original tick clock.
      const ticksPerStep=step/simulationStepSeconds(speed);
      let steps = 0;
      while (accumulator >= step && steps < 240 && performance.now() < deadline) {
        const started=performance.now();stateRevision++;state.city.update(step);lastUpdateMs=performance.now()-started;recordProfile(state.city.lastUpdateProfile);updateTotalMs+=lastUpdateMs;updateCount++;
        if(lastUpdateMs>maxUpdateMs){maxUpdateMs=lastUpdateMs;maxUpdateMinute=state.city.minute;maxUpdateProfile=state.city.profileDiagnostics?state.city.lastUpdateProfile:null;}
        accumulator -= step; elapsed += step; steps++;
        tickRemainder+=ticksPerStep;
        const wholeTicks=Math.floor(tickRemainder);tick+=wholeTicks;tickRemainder-=wholeTicks;
        if(mayorDecisionBlocked(state.city)){accumulator=0;break;}
      }
      if (steps) dirty = true;
    }
    // Background cities may run for days without an observer snapshot. Their
    // active registry must still release retired representations every batch.
    entityRegistry?.flush();
    sendTerrainErases();
    sendSummary();
    const snapshotDue = overview || lastUpdateMs <= 12 || forceSnapshotPending || syncSnapshotPending || performance.now() - lastSnapshot >= stateInterval() * 1.5;
    if (dirty && !(snapshotDue && snapshot(false,false,minuteBefore!==state.city.minute))) sendMotion();
  } catch (error) { fail(error); }
}, 16);
