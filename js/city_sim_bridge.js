import {applyBenchSeats} from './bench_seat_motion.js';
import {applyFishing} from './fishing_motion.js';
import {CITIZEN_PATH_ACTIVE,CITIZEN_EMERGENCY_RELIEF,applyCitizenNeeds} from './citizen_motion.js';
import {applyBoatRiders,applyBoatTows} from './boat_rider_motion.js?v=shared-crossings-1';
import {queueMotion,sampleRoundedMotion,interpolateSegment,sampleMotion,MOTION_BUFFER_MS} from './city_motion.js?v=rounded-routes-2';
import { CityStateGraph, bindCityState, CITY_NEED_FIELDS } from './city_state.js?v=upper-wall-advertising-1';
import {canStep,terrainWalkable} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {TILE_WATER} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';

// Ground vehicles use the same delayed position buffer as citizens. Angles
// follow the shortest arc in that buffer, keeping riders aligned with the bike.
export function sampleVehicleMotion(motion,now){
  const done=sampleMotion(motion,now);
  const a=motion.points[0],b=motion.points[1]||a;
  const ratio=a===b?1:Math.max(0,Math.min(1,(now-MOTION_BUFFER_MS-a.at)/(b.at-a.at)));
  const angle=a.angle??motion.targetAngle,next=b.angle??angle;
  if(motion.angleFrom!==angle||motion.angleTo!==next){
    motion.angleFrom=angle;motion.angleTo=next;
    motion.angleDelta=Math.atan2(Math.sin(next-angle),Math.cos(next-angle));
  }
  motion.vehicle.angle=angle+motion.angleDelta*ratio;
  return done;
}

// Worker snapshots can skip several corners of a valid route. Interpolating
// directly between those snapshots would draw a straight chord through water
// or rock even though the simulated route itself never crossed it.
function renderSegmentWalkable(world,ax,ay,bx,by,allowWater=false,occupied=null){
  if(!Number.isFinite(ax)||!Number.isFinite(ay)||!Number.isFinite(bx)||!Number.isFinite(by))return false;
  const distance=Math.hypot(bx-ax,by-ay),steps=Math.max(1,Math.ceil(distance/.2));let px,py;
  for(let i=0;i<=steps;i++){
    const t=i/steps,x=ax+(bx-ax)*t,y=ay+(by-ay)*t,tx=Math.floor(x),ty=Math.floor(y);
    if(tx===px&&ty===py)continue;
    if(occupied?.has(`${tx},${ty}`))return false;
    const water=world.getTile(tx,ty)===TILE_WATER;if(!terrainWalkable(world,tx,ty)&&!(allowWater&&water))return false;
    if(px!==undefined){
      const previousWater=world.getTile(px,py)===TILE_WATER;
      if(!water&&!previousWater&&tx!==px&&ty!==py){
        if(occupied?.has(`${tx},${py}`)||occupied?.has(`${px},${ty}`)||!terrainWalkable(world,tx,py)||!terrainWalkable(world,px,ty))return false;
      }
      if(!water&&!previousWater&&!canStep(world,px,py,tx,ty))return false;
    }
    px=tx;py=ty;
  }
  return true;
}
function citizenMotionObstacles(sample){
  const city=sample.city;if(!city?._ensureBlockedGrid)return city?.occupied;
  sample.collisionGrid=city._ensureBlockedGrid();sample.collisionWidth=city.world.width;
  return sample.collisionTiles??={has(key){const comma=key.indexOf(','),x=Number(key.slice(0,comma)),y=Number(key.slice(comma+1));if(sample.collisionGrid[y*sample.collisionWidth+x]!==1)return false;const seatId=sample.citizen?.seatId;if(seatId){const benchId=Number(seatId.slice(0,seatId.indexOf(':'))),bench=city.furniture?.benches?.find(b=>b.id===benchId);if(bench&&Math.floor(bench.x)===x&&Math.floor(bench.y)===y)return false;}const onBenchTarget=(Math.floor(sample.to.x)===x&&Math.floor(sample.to.y)===y||Math.floor(sample.entity.x)===x&&Math.floor(sample.entity.y)===y);return !(onBenchTarget&&city.furniture?.benches?.some(b=>Math.floor(b.x)===x&&Math.floor(b.y)===y));}};
}
export function sampleCitizenMotion(world,sample,now,smoothMovement=true){
  if(sample.citizen?.playerControlled){
    // The player must not inherit the 180 ms observation buffer used by NPCs.
    sample.segment=null;sample.entity.x=sample.to.x;sample.entity.y=sample.to.y;if(sample.points)sample.points.length=0;return true;
  }
  const obstacles=citizenMotionObstacles(sample);
  if(smoothMovement&&sample.points?.length&&!sample.citizen?.boatClass){
    const city=sample.city,occupied=obstacles;
    if(sample.clearWorld!==world||sample.clearTerrain!==world.revision||sample.clearObstacles!==city?.obstacleRevision||sample.clearSize!==city?.occupied?.size){
      sample.clearWorld=world;sample.clearTerrain=world.revision;sample.clearObstacles=city?.obstacleRevision;sample.clearSize=city?.occupied?.size;
      sample.motionRevision=(sample.motionRevision||0)+1;
    }
    const allowWaterAt=(ax,ay,bx,by)=>!!sample.citizen?.boatClass||!!sample.citizen?.swimming||sample.clearWorld.getTile(Math.floor(ax),Math.floor(ay))===TILE_WATER||sample.clearWorld.getTile(Math.floor(bx),Math.floor(by))===TILE_WATER;
    sample.segmentClear??=((a,b)=>a.indoor||b.indoor||renderSegmentWalkable(sample.clearWorld,a.x,a.y,b.x,b.y,allowWaterAt(a.x,a.y,b.x,b.y),sample.collisionTiles||sample.city?.occupied));
    sample.cornerClear??=((a,b,c)=>{
      if(a.indoor||b.indoor||c.indoor)return false;
      const world=sample.clearWorld,occupied=sample.collisionTiles||sample.city?.occupied,margin=.28;
      const allowW=allowWaterAt(a.x,a.y,c.x,c.y)||world.getTile(Math.floor(b.x),Math.floor(b.y))===TILE_WATER;
      const x0=Math.floor(Math.min(a.x,b.x,c.x)-margin),x1=Math.floor(Math.max(a.x,b.x,c.x)+margin);
      const y0=Math.floor(Math.min(a.y,b.y,c.y)-margin),y1=Math.floor(Math.max(a.y,b.y,c.y)+margin);
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const isW=world.getTile(x,y)===TILE_WATER;if(occupied?.has(`${x},${y}`)||(!terrainWalkable(world,x,y)&&!(allowW&&isW))||(!allowW&&!canStep(world,Math.floor(b.x),Math.floor(b.y),x,y)))return false;}
      return true;
    });
    const done=sampleRoundedMotion(sample,now);
    if(!sample.motionBlocked){sample.blockedSince=null;return done;}
    sample.blockedSince??=now;
    const tx=Math.floor(sample.to.x),ty=Math.floor(sample.to.y);
    if(now-sample.blockedSince>=600&&(terrainWalkable(world,tx,ty)||world.getTile(tx,ty)===TILE_WATER)&&!occupied?.has(`${tx},${ty}`)){
      sample.entity.x=sample.to.x;sample.entity.y=sample.to.y;sample.points.length=0;sample.blockedSince=null;return true;
    }
    return false;
  }
  sample.segment=null;
  const x=sample.entity.x,y=sample.entity.y,tx=sample.to.x,ty=sample.to.y;
  if(sample.indoorPose||sample.points?.some(point=>point.indoor)){
    sample.entity.x=tx;sample.entity.y=ty;sample.blockedSince=null;sample.points.length=0;return true;
  }
  // Most worker updates move a citizen within the same tile. The current tile
  // is already known to be walkable, so avoid sampling its terrain repeatedly
  // on every motion packet and render frame.
  if(Math.floor(x)===Math.floor(tx)&&Math.floor(y)===Math.floor(ty)&&!obstacles?.has(`${Math.floor(tx)},${Math.floor(ty)}`)){
    sample.entity.x=tx;sample.entity.y=ty;sample.blockedSince=null;sample.points.length=0;return true;
  }
  const segAllowWater=!!sample.citizen?.boatClass||!!sample.citizen?.swimming||world.getTile(Math.floor(x),Math.floor(y))===TILE_WATER||world.getTile(Math.floor(tx),Math.floor(ty))===TILE_WATER;
  if(renderSegmentWalkable(world,x,y,tx,ty,segAllowWater,obstacles)){
    sample.entity.x=tx;sample.entity.y=ty;sample.blockedSince=null;sample.points.length=0;return true;
  }
  sample.blockedSince??=now;
  if(now-sample.blockedSince>=600&&(terrainWalkable(world,Math.floor(tx),Math.floor(ty))||world.getTile(Math.floor(tx),Math.floor(ty))===TILE_WATER)&&!obstacles?.has(`${Math.floor(tx)},${Math.floor(ty)}`)){sample.entity.x=tx;sample.entity.y=ty;sample.points.length=0;sample.blockedSince=null;return true;}
  return false;
}
function sampleCitizenPath(sample,now){
  if(sample.pathActive===undefined)return;
  const points=sample.points,a=points?.[0],b=points?.[1]||a;
  sample.citizen._renderPathActive=!b?sample.pathActive:now-MOTION_BUFFER_MS<b.at?!!(a.pathActive||b.pathActive):!!b.pathActive;
}
function renderEmergencyRelief(c,flags){
  const active=!!(flags&CITIZEN_EMERGENCY_RELIEF);
  if(Object.prototype.hasOwnProperty.call(c,'_renderEmergencyRelief'))c._renderEmergencyRelief=active;
  else Object.defineProperty(c,'_renderEmergencyRelief',{value:active,writable:true,configurable:true});
}
function activateCitizenMotion(bridge,sample,now){
  // Check once per packet, not on every render sample. Keep recent stationary
  // anchors so a departure retains the same observation buffer and curve.
  const points=sample.points,x=sample.entity.x,y=sample.entity.y;
  if(!sample.citizen?.playerControlled&&x===sample.to.x&&y===sample.to.y&&points?.length&&points.every(point=>point.x===x&&point.y===y&&(point.z??0)===(sample.indoorPose?.z??0)&&point.pathActive===sample.pathActive)){
    if(points.length>2)points.splice(0,points.length-2);
    sample.previous=null;sample.motionBlocked=false;sample.blockedSince=null;bridge.motion.delete(sample.id);sampleCitizenPath(sample,now);return;
  }
  bridge.motion.set(sample.id,sample);
  if(sampleCitizenMotion(bridge.city.world,sample,now,bridge.motionOptions?.smoothMovement!==false))bridge.motion.delete(sample.id);
  sampleCitizenPath(sample,now);
}
function renderIndoorPosition(c,position){
  if(Object.prototype.hasOwnProperty.call(c,'_renderIndoorPosition'))c._renderIndoorPosition=position;
  else Object.defineProperty(c,'_renderIndoorPosition',{value:position,writable:true,configurable:true,enumerable:false});
  const inside=!!position;
  if(Object.prototype.hasOwnProperty.call(c,'_renderInside'))c._renderInside=inside;
  else Object.defineProperty(c,'_renderInside',{value:inside,writable:true,configurable:true,enumerable:false});
}
function sampleInterior(bridge,sample,now){
  if(bridge.time.paused){renderIndoorPosition(sample.citizen,sample.indoorPose?{x:sample.entity.x,y:sample.entity.y,z:sample.indoorPose.z}:null);return;}
 const points=sample.points,a=points?.[0],b=points?.[1]||a;
 const t=!a||a===b?1:Math.max(0,Math.min(1,(now-MOTION_BUFFER_MS-a.at)/(b.at-a.at)));
 const inside=a?!!(t>=1?b.indoor:a.indoor||b.indoor):!!sample.indoorPose;
 const z=a?(a.z??0)+((b.z??0)-(a.z??0))*t:sample.indoorPose?.z??0;
 renderIndoorPosition(sample.citizen,inside?{x:sample.entity.x,y:sample.entity.y,z}:null);
 if(!inside&&!sample.indoorPose)bridge.interiorMotion.delete(sample.id);
}
function receiveInteriorMotion(bridge,packet,now){
  if(!packet)return;
  const live=new Set();
  for(let i=0;i<(packet?.length||0);i+=4){
    const id=packet[i],sample=bridge.motionSamples.get(id),c=sample?.citizen??bridge.city.society.citizen(id);if(!c)continue;
    if(sample?.stationaryPacket===packet){
      sample.stationaryPacket=null;
      if(sample.stillInside)live.add(id);
      continue;
    }
    const x=packet[i+1],y=packet[i+2],z=packet[i+3];
    const position=Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z)?{x,y,z}:null;
    if(sample){
      // Discrete exits still need the previous indoor pose to cross the wall.
      if(position)sample.indoorPose=position;
      const points=sample.points,last=points?.at(-1);
      if(last){
        const wasInside=!!last.indoor;last.indoor=!!position;last.z=position?.z??0;
        if(wasInside!==last.indoor)sample.motionRevision=(sample.motionRevision||0)+1;
        if(points.length===2&&points[0].x===last.x&&points[0].y===last.y&&points[0].indoor===undefined){points[0].indoor=last.indoor;points[0].z=last.z;}
      }
      activateCitizenMotion(bridge,sample,now);
      sample.indoorPose=position;
    }
    // Share one consumed timeline for both poses; retaining a second unused
    // queue grew it until the next graph and switched clocks at each doorway.
    const pending=sample?.points?.some(point=>point.indoor);
    if(sample&&(position||pending)){
      live.add(id);sample.citizen=c;bridge.interiorMotion.set(id,sample);sampleInterior(bridge,sample,now);
      sample.stillInside=!bridge.motion.has(id)&&!!position&&sample.points?.every(p=>p.indoor&&p.z===z);
    }else{renderIndoorPosition(c,position);bridge.interiorMotion.delete(id);}
  }
  for(const [id,sample]of bridge.interiorMotion)if(!live.has(id)){renderIndoorPosition(sample.citizen,null);bridge.interiorMotion.delete(id);}
}

/** The worker owns simulation state; the UI keeps a read mirror with stable references. */
export class CitySimulationBridge {
  constructor({ cityId = 'city-1', city, entities, nextId, time, changed, notice, noticeTarget, onProgress=()=>{}, onSummary=()=>{}, observed=true, profiling=false, motionOptions=null, overview=null }) {
    this.overview=overview;
    this.cityId = cityId;
    this.motionOptions = motionOptions;
    this.movingAnimals=new Set();
    for(const person of city.citizens||[])person.globalId??=`${cityId}:${person.id}`;
    this.onProgress=onProgress;this.onSummary=onSummary;this.observed=!!observed;
    this.city = city; this.city.profileDiagnostics=profiling; this.entities = entities; this.time = time; this.changed = changed; this.notice = notice; this.noticeTarget = noticeTarget;
    this.graph = new CityStateGraph(); this.state = { city, entities, nextId };
    this.active = false; this.baselineReady = false; this.commandId = 0; this.pending = new Map(); this.restores = [];
    this.motion = new Map();this.motionSamples=new Map();this.interiorMotion=new Map();this.vehicleMotion=new Map();this.animalMotion=new Map(); this.lastPositionUpdate = performance.now();
    this.checkpointWaiters=new Map();this.checkpointId=0;this.exportWaiters=new Map();this.exportId=0;
    if (typeof Worker === 'undefined') return;
    try {
      this.worker = new Worker(new URL('./city_sim_worker.js?v=overview-1', import.meta.url), { type: 'module' });
      this.worker.onmessage = event => { try { this.receive(event.data); } catch (error) { this.fail(error.message); } };
      this.worker.onerror = event => this.fail(event.message || 'Falha ao carregar a simulação.');
      this.worker.postMessage({ type: 'init', cityId:this.cityId, packet: this.graph.encode(this.state),profileDiagnostics:profiling,detailedMovement:motionOptions?.detailedMovement===true,stateFeatures:{motionAck:true,terrainEraseBatches:this.graph.supportsTerrainEraseBatches===true,fieldTailPatches:this.graph.supportsFieldTailPatches===true} });
      this.active = true;
      for (const [target, path, method] of [[city, '', 'clothingAction'],[city, '', 'mayorAction'],[city, '', 'gameAction'],[city, '', 'familyAction'],[city.history, 'history.', 'configureFavorites'],[city, '', 'addBuilding'], [city, '', 'setPolicies'], [city, '', 'setCitizenFinance'],...['reserveWorldExport','worldExportReservationInfo','departWorldExport','completeWorldExport','returnWorldExport','reserveWorldImport','cancelWorldImport','receiveWorldImport','deliverWorldImport','reserveWorldPayment','receiveWorldPayment','settleWorldPayment','receiveWorldFreightIncome','setWorldBoatAssigned','approachWorldBoat','reserveWorldBoatCrew','departWorldBoatCrew','returnWorldBoatCrew','payWorldPassengerFare','refundWorldPassengerFare','refundWorldPayment','finalizeWorldPayment','reserveWorldCitizenMigration','cancelWorldCitizenMigration','departWorldCitizenMigration','receiveWorldCitizenMigration','completeWorldCitizenMigration','reserveWorldHouseholdMigration','cancelWorldHouseholdMigration','departWorldHouseholdMigration','receiveWorldHouseholdMigration','completeWorldHouseholdMigration'].map(method=>[city,'',method]),
        ...['setPalette','requestPurchase','requestVehicle','requestBuilding'].map(method=>[city.paint,'paint.',method]),[city.gigs,'gigs.','createAdvertisementOrder'],[city.gigs,'gigs.','createServiceOrder'],[city.vehicles,'vehicles.','mountFlag'],[city.vehicles,'vehicles.','removeFlag'],[city.economy,'economy.','rentOffice'],[city.economy,'economy.','rentFarmFloor'],[city.economy,'economy.','upgradeFarm'],[city.economy,'economy.','configureEmployment'],[city.economy,'economy.','offerShares'],[city.economy,'economy.','buyShares'],[city.economy,'economy.','cancelShareOffer'],[city.vehicles,'vehicles.','configureAssembly'],[city.vehicles,'vehicles.','buyVehicle'],[city.vehicles,'vehicles.','transferVehicle'],[city.vehicles,'vehicles.','revisePart'],[city.politics.research,'politics.research.','commissionService'],[city.publications, 'publications.', 'write'], [city.publications, 'publications.', 'read'], [city.publications, 'publications.', 'configure'], [city.bank, 'bank.', 'deposit'], [city.bank, 'bank.', 'withdraw'], [city.bank, 'bank.', 'lend'], [city.bank, 'bank.', 'fileRecoveryPlan'],
        [city.politics, 'politics.', 'leaseHeadquarters'],[city.politics, 'politics.', 'executePlayerAction'],[city.politics, 'politics.', 'intervene'],[city.politics, 'politics.', 'startPublicWork'],[city.politics, 'politics.', 'submitBill'], [city.politics, 'politics.', 'issueDecree'], [city.politics, 'politics.', 'secretaryVeto'], [city.politics, 'politics.', 'vetoBill'], [city.currency, 'currency.', 'retire'], [city.world, 'world.', 'setTile']]) {
        const original = target[method];
        target[method] = (...args) => { this.command(path + method, args); return true; };
        this.restores.push(() => { delete target[method]; if (!Object.getPrototypeOf(target)[method]) target[method] = original; });
      }
    } catch (error) { this.fail(error.message); }
  }
  command(path, args, resolve=null) {
    const id = ++this.commandId;
    // Policies/options are plain data. Bank/building references use graph IDs.
    const encoded = args.map(arg => arg && typeof arg === 'object' && this.graph.ids.has(arg) ? this.graph.ref(arg) : arg);
    this.pending.set(id, {path,target:this.noticeTarget?.(),resolve}); this.worker.postMessage({ type: 'command', cityId:this.cityId, id, path, args: encoded });
  }
  request(path,args){
    if(!this.active)return Promise.resolve({ok:false,message:'Worker da cidade indisponível.'});
    return new Promise(resolve=>this.command(path,args,resolve));
  }
  checkpoint(){
    if(!this.active)return Promise.reject(new Error('Worker da cidade indisponível.'));
    const id=++this.checkpointId;
    return new Promise((resolve,reject)=>{this.checkpointWaiters.set(id,{resolve,reject});try{this.worker.postMessage({type:'checkpoint',cityId:this.cityId,id});}catch(error){this.checkpointWaiters.delete(id);reject(error);}});
  }
  exportState(){
    if(!this.active)return Promise.reject(new Error('Worker da cidade indisponível.'));
    const id=++this.exportId;
    return new Promise((resolve,reject)=>{this.exportWaiters.set(id,{resolve,reject});try{this.worker.postMessage({type:'export-state',cityId:this.cityId,id});}catch(error){this.exportWaiters.delete(id);reject(error);}});
  }
  control() {
    if (!this.active) return;
    const pauseForCouncilBills=this.motionOptions?.pauseForCouncilBills===true;
    const detailedMovement=this.motionOptions?.detailedMovement===true;
    const { paused, speed } = this.time, detailBuildingId=this.city.detailedInteriorBuildingId??null;
    const overview=this.observed&&!paused&&detailBuildingId==null&&this.overview?.()===true;
    const signature = `${paused}:${speed}:${detailBuildingId}:${this.observed}:${pauseForCouncilBills}:${detailedMovement}:${overview}`;
    if (signature !== this.controlSignature) {
      this.controlSignature = signature; this.worker.postMessage({ type: 'control', cityId:this.cityId, paused, speed, detailBuildingId,observed:this.observed,pauseForCouncilBills,detailedMovement,overview });
    }
  }
  setObserved(value){this.observed=!!value;this.control();}
  step() { if (this.active && this.time.paused) { this.control(); this.worker.postMessage({ type: 'step', cityId:this.cityId }); return true; } return false; }
  receive(data) {
    if (!this.active) return;
    if (data.cityId && data.cityId !== this.cityId) return;
    if (data.type === 'failure') { this.fail(data.message); return; }
    if (data.type === 'export-state') {
      const waiter=this.exportWaiters.get(data.id);
      if(waiter){this.exportWaiters.delete(data.id);waiter.resolve(data.packet);}
      return;
    }
    if (data.type === 'result') {
      const pending = this.pending.get(data.id),path=pending?.path; this.pending.delete(data.id);
      if(pending?.resolve)pending.resolve({ok:data.ok,value:data.value,message:data.message});
      if (pending&&!pending.resolve&&(!data.ok||['gigs.createAdvertisementOrder','gigs.createServiceOrder','politics.leaseHeadquarters','economy.rentOffice','economy.rentFarmFloor','economy.upgradeFarm','politics.intervene','economy.offerShares','economy.buyShares','economy.cancelShareOffer','politics.submitBill'].includes(path))) this.notice(data.message || `Não foi possível concluir a operação: ${path}.`,pending.target);
      return;
    }
    if(data.type==='player-control'){
      const game=this.city.characterGame,c=this.city.society.citizen(data.citizenId);
      if(game?.mode==='play'&&game.citizenId===data.citizenId&&c){game.input=data.input;game.intent=data.intent;c.task=data.task;c.action=data.action;}
      return;
    }
    if (data.type === 'motion') {
      this.receiveMotion(data);
      if(data.motionAck)this.worker?.postMessage({type:'motion-ack',cityId:this.cityId});
      return;
    }
    if(data.type==='heartbeat'){if(Number.isFinite(data.minute)){this.city.minute=data.minute;this.city.syncClock?.();this.onProgress?.(data.minute);}this.time.observeProgress?.(data.elapsed);this.time.tick=data.tick;this.time.elapsed=data.elapsed;if(data.workerMetrics)this.metrics={...this.metrics,...data.workerMetrics};return;}
    if(data.type==='summary'){this.onSummary?.(data.summary);return;}
    if(data.type==='terrain-erases'){
      this.city.sanitation.pendingTerrainErases.push(...data.erases);
      this.worker?.postMessage({type:'terrain-erases-ack',cityId:this.cityId});
      return;
    }
    if (data.type !== 'state') return;
    // A background city keeps its mirror frozen: the worker stops emitting
    // periodic graphs and the UI thread must not pay to apply them. The first
    // packet still establishes the baseline, and an explicit checkpoint (city
    // selection or save) brings the mirror up to date on demand. A packet that
    // was encoded while the city was still observed also applies, so flipping
    // observation cannot desynchronise the incremental encoder.
    const explicitSync = data.sync === true || (data.checkpointIds?.length || 0) > 0;
    if (!this.observed && !explicitSync && data.encodedWhileObserved !== true && this.baselineReady) {
      if(data.terrainErases?.length)this.city.sanitation.pendingTerrainErases.push(...data.terrainErases);
      this.worker?.postMessage({ type: 'ack', cityId: this.cityId });
      return;
    }
    this.baselineReady = true;
    const nodeKinds=this.city.profileDiagnostics?Object.fromEntries(data.packet.nodes.reduce((counts,node)=>counts.set(node.kind,(counts.get(node.kind)||0)+1),new Map())):null;
    const receiveStarted=performance.now();
    const world=this.city.world,revision=world.revision,count=this.entities.length,structure=this.city.structureRevision,map=world.map;
    const mapId=this.graph.ids.get(map),mapChanged=data.packet.nodes.some(node=>node.id===mapId&&node.kind==='Uint8Array');
    let previousMap=null;
    if(mapChanged){
      if(!this._prevMapScratch||this._prevMapScratch.length!==map.length)this._prevMapScratch=new Uint8Array(map.length);
      this._prevMapScratch.set(map);
      previousMap=this._prevMapScratch;
    }
    const sidewalks=world.sidewalkTiles,sidewalkId=sidewalks&&this.graph.ids.get(sidewalks),sidewalksChanged=sidewalkId!=null&&data.packet.nodes.some(node=>node.id===sidewalkId&&node.kind==='Set'),previousSidewalks=sidewalksChanged?new Set(sidewalks):null;
    const buildingLots=world.buildingLotTiles,buildingLotId=buildingLots&&this.graph.ids.get(buildingLots),buildingLotsChanged=buildingLotId!=null&&data.packet.nodes.some(node=>node.id===buildingLotId&&node.kind==='Map'),previousBuildingLots=buildingLotsChanged?new Map(buildingLots):null;
    for(const c of this.city.citizens){
      let sample=this.motionSamples.get(c.id);
      if(!sample){sample={id:c.id,from:{},to:{},entity:c.entity};this.motionSamples.set(c.id,sample);}
      sample.city=this.city;sample.from.x=c.entity.x;sample.from.y=c.entity.y;
    }
    // Unchanged graph nodes still hold authoritative positions, not an interpolation sample.
    for (const motion of this.motion.values()) { motion.entity.x = motion.to.x; motion.entity.y = motion.to.y; }
    for(const motion of this.vehicleMotion.values()){motion.entity.x=motion.to.x;motion.entity.y=motion.to.y;if(motion.vehicle)motion.vehicle.angle=motion.targetAngle;}
    this.graph.apply(data.packet);
    if(data.terrainErases?.length)this.city.sanitation.pendingTerrainErases.push(...data.terrainErases);
    for(const id of data.checkpointIds||[]){const waiter=this.checkpointWaiters.get(id);if(waiter){this.checkpointWaiters.delete(id);waiter.resolve(this.state);}}
    this.onProgress(this.city.minute);
    const structureChanged=count!==this.entities.length||structure!==this.city.structureRevision;
    if(structureChanged)bindCityState(this.city,{rebuildIndexes:true});
    const terrainChanged=revision!==world.revision;
    let terrainTiles;
    if(terrainChanged){
      const currentMap=world.map,currentSidewalks=world.sidewalkTiles,currentBuildingLots=world.buildingLotTiles;
      const unknown=mapChanged&&(map!==currentMap||previousMap?.length!==currentMap.length)||!sidewalks&&currentSidewalks||!buildingLots&&currentBuildingLots;
      if(!unknown){
        const dirty=new Set(),addIndex=index=>{if(Number.isInteger(index)&&index>=0&&index<world.width*world.height)dirty.add(index);},addPointKey=key=>{
          if(Number.isInteger(key)){addIndex(key);return;}
          const comma=String(key).indexOf(',');if(comma<0)return;
          const x=Number(String(key).slice(0,comma)),y=Number(String(key).slice(comma+1));if(Number.isInteger(x)&&Number.isInteger(y))addIndex(y*world.width+x);
        };
        if(previousMap)for(let i=0;i<previousMap.length;i++)if(previousMap[i]!==currentMap[i])addIndex(i);
        if(previousSidewalks){for(const key of previousSidewalks)if(!currentSidewalks?.has(key))addPointKey(key);for(const key of currentSidewalks||[])if(!previousSidewalks.has(key))addPointKey(key);}
        if(previousBuildingLots){for(const [key,val]of previousBuildingLots)if(currentBuildingLots?.get(key)!==val)addPointKey(key);for(const [key,val]of currentBuildingLots||[])if(previousBuildingLots.get(key)!==val)addPointKey(key);}
        terrainTiles=[...dirty].map(index=>({x:index%world.width,y:Math.floor(index/world.width)}));
      }
    }
    if(!data.inside)for(const c of this.city.citizens)renderIndoorPosition(c,c.indoorLocation?.position?{...c.indoorLocation.position}:null);
    this.time.observeProgress?.(data.elapsed);this.time.tick = data.tick; this.time.elapsed = data.elapsed;
    this.city._statsCache = null;this.city._uiRevision=(this.city._uiRevision||0)+1;
    const now = performance.now();
    this.lastPositionUpdate = now;
    this.motion.clear();
    for(let i=0;i<this.city.citizens.length;i++){
      const c=this.city.citizens[i], at=i*4;
      let sample=this.motionSamples.get(c.id);const existing=!!sample;
      if(!sample){sample={id:c.id,from:{x:c.entity.x,y:c.entity.y},to:{}};this.motionSamples.set(c.id,sample);}
      sample.entity=c.entity;sample.citizen=c;sample.city=this.city;sample.seen=this.city._uiRevision;
      sample.to.x=data.positions?.[at]===c.id?data.positions[at+1]:c.entity.x;
      sample.to.y=data.positions?.[at]===c.id?data.positions[at+2]:c.entity.y;
      if(Array.isArray(c.path))c.path.length=0;else c.path=[];
      const flags=data.positions?.[at]===c.id?data.positions[at+3]:null;
      sample.pathActive=!!(flags&CITIZEN_PATH_ACTIVE);
      if(flags!=null)renderEmergencyRelief(c,flags);
      c.entity.x=sample.to.x;c.entity.y=sample.to.y;
      const dx=sample.to.x-sample.from.x,dy=sample.to.y-sample.from.y;
      const reset=!existing||this.time.paused||Math.hypot(dx,dy)>=8;
      queueMotion(sample,sample.to.x,sample.to.y,now,{reset});
      sample.points.at(-1).pathActive=sample.pathActive;sample.points[0].pathActive??=sample.pathActive;
      if(data.inside?.[at]!==c.id){
        if(!reset)activateCitizenMotion(this,sample,now);else sampleCitizenPath(sample,now);
      }
    }
    for(const [id,sample] of this.motionSamples)if(sample.seen!==this.city._uiRevision)this.motionSamples.delete(id);
    receiveInteriorMotion(this,data.inside,now);
    applyBoatRiders(this.city,data.boatRiders);applyBoatTows(this.city,data.boatTows);applyFishing(this.city,data.fishing);applyBenchSeats(this.city,data.benchSeats);
    this.applyVehiclePositions(data.vehicles);
    this.applyAnimalPositions(data.animals, now);
    this.changed({ terrain: terrainChanged, terrainTiles, entities: structureChanged });
    this.metrics={...this.metrics,...data.workerMetrics,encodeMs:data.workMs,applyMs:performance.now()-receiveStarted,changedNodes:data.packet.nodes.length,...(nodeKinds?{nodeKinds}:{}),newEvents:(data.packet.histories||[]).reduce((n,h)=>n+h.entries.length,0)};
    this.worker.postMessage({ type: 'ack', cityId:this.cityId });
  }
  receiveMotion(data) {
    const now=performance.now();
    // The clock travels with the compact stream instead of freezing until
    // the much heavier business/political snapshot arrives.
    if(Number.isFinite(data.minute)){this.city.minute=data.minute;this.city.syncClock?.();this.onProgress?.(data.minute);}
    if(data.workerMetrics)this.metrics={...this.metrics,...data.workerMetrics};
    applyBoatRiders(this.city,data.boatRiders);applyBoatTows(this.city,data.boatTows);applyFishing(this.city,data.fishing);applyBenchSeats(this.city,data.benchSeats);
    const positions=data.positions,needs=data.needs,needsStride=CITY_NEED_FIELDS.length+2;
    this.lastPositionUpdate=now;
    this.time.observeProgress?.(data.elapsed);this.time.tick=data.tick;this.time.elapsed=data.elapsed;
    for(let i=0;i<positions.length;i+=4){
      const sample=this.motionSamples.get(positions[i]);
      if(!sample||sample.entity.destroyed)continue;
      if(needs)applyCitizenNeeds(sample.citizen,needs,i/4*needsStride);
      if(!Array.isArray(sample.citizen.path))sample.citizen.path=[];
      else if(sample.citizen.path.length)sample.citizen.path.length=0;
      sample.pathActive=!!(positions[i+3]&CITIZEN_PATH_ACTIVE);renderEmergencyRelief(sample.citizen,positions[i+3]);
      sample.city=this.city;
      const x=positions[i+1],y=positions[i+2],fromX=sample.to.x,fromY=sample.to.y;
      sample.from.x=fromX;sample.from.y=fromY;sample.to.x=x;sample.to.y=y;
      const dx=x-fromX,dy=y-fromY;
      // A settled pose only needs fresh timestamps for the next departure.
      // Never bypass a pending entrance, floor change, stop or blocked route.
      const points=sample.points,inside=data.inside;
      if(dx===0&&dy===0&&inside?.[i]===sample.id&&!data.indoors&&!this.time.paused&&!sample.citizen.playerControlled&&
         points?.length===2&&now>points[1].at&&!this.motion.has(sample.id)&&!sample.motionBlocked&&
         sample.entity.x===x&&sample.entity.y===y&&points[0].x===x&&points[0].y===y&&
         points[0].indoor===!!sample.indoorPose&&points[1].indoor===points[0].indoor&&
         points[0].z===(sample.indoorPose?.z??0)&&points[1].z===points[0].z&&
         points[0].pathActive===sample.pathActive&&points[1].pathActive===sample.pathActive&&
         (sample.indoorPose?sample.stillInside&&inside[i+1]===sample.indoorPose.x&&inside[i+2]===sample.indoorPose.y&&inside[i+3]===sample.indoorPose.z:
           !Number.isFinite(inside[i+1])&&!this.interiorMotion.has(sample.id)&&!sample.citizen._renderInside)){
        points[0].at=points[1].at;points[1].at=now;
        sample.previous=null;sample.segment=null;sample.stationaryPacket=inside;
        continue;
      }
      const reset=this.time.paused||Math.hypot(dx,dy)>=8;
      queueMotion(sample,x,y,now,{reset});
      sample.points.at(-1).pathActive=sample.pathActive;sample.points[0].pathActive??=sample.pathActive;
      // Current packets include a matching interior record for every position.
      // Sample once after both halves of the pose are available.
      if(reset){sample.entity.x=x;sample.entity.y=y;this.motion.delete(sample.id);sampleCitizenPath(sample,now);}
      else if(data.inside?.[i]!==sample.id)activateCitizenMotion(this,sample,now);
      // Older/diagnostic motion packets carried a compact inside bit beside
      // ground coordinates. Keep it readable while current packets use the
      // richer four-float interior position stream below.
      if(data.indoors)renderIndoorPosition(sample.citizen,data.indoors[i/4]?{x,y,z:0}:null);
    }
    receiveInteriorMotion(this,data.inside,now);
    // Poses were applied before sampling: repeating them here rescans the whole
    // population and recreates the same fishing/seat state on every packet.
    this.applyVehiclePositions(data.vehicles);
    this.applyAnimalPositions(data.animals, now);
    if(this.city.profileDiagnostics){
      const cost=performance.now()-now,metrics=this.metrics??={};
      metrics.motionApplyMs=cost;metrics.maxMotionApplyMs=Math.max(metrics.maxMotionApplyMs||0,cost);metrics.motionPackets=(metrics.motionPackets||0)+1;
    }
  }
  applyVehiclePositions(positions,now=performance.now()) {
    if(!positions)return;
    const live=new Set();
    for(let i=0;i<positions.length;i+=5){
      const v=this.city.vehicles.units.get(positions[i]);
      if(!v?.entity)continue;
      live.add(v.id);let motion=this.vehicleMotion.get(v.id);
      if(!motion){motion={entity:v.entity,to:{}};this.vehicleMotion.set(v.id,motion);}
      motion.entity=v.entity;motion.vehicle=v;
      const x=positions[i+1],y=positions[i+2],angle=positions[i+4];
      const reset=!motion.points?.length||this.time?.paused||!!v.boatClass||this.motionOptions?.smoothMovement===false||Math.hypot(x-motion.to.x,y-motion.to.y)>=8;
      motion.snap=!!v.boatClass||this.motionOptions?.smoothMovement===false;
      v.x=x;v.y=y;queueMotion(motion,x,y,now,{reset});
      motion.points.at(-1).angle=angle;motion.points[0].angle??=angle;
      motion.targetAngle=angle;v.altitude=positions[i+3];
      if(reset){v.entity.x=x;v.entity.y=y;v.angle=angle;}
      else sampleVehicleMotion(motion,now);
    }
    for(const id of this.vehicleMotion.keys())if(!live.has(id))this.vehicleMotion.delete(id);
    this.synchronizeRiders();
  }
  applyAnimalPositions(positions, now = performance.now()) {
    if (!positions || !this.city.fauna?.animals) return;
    const moving=this.movingAnimals??=new Set();moving.clear();
    const states = ['idle', 'walk', 'eat', 'sleep', 'flee'];
    const live = new Set();
    for (let i = 0; i < positions.length; i += 6) {
      const a = this.city.fauna.animals.get(positions[i]);
      if (!a?.entity) continue;
      live.add(a.id);
      let motion = this.animalMotion.get(a.id);
      if (!motion) { motion = { entity: a.entity, vehicle: a, to: { x: a.x, y: a.y } }; this.animalMotion.set(a.id, motion); }
      motion.entity = a.entity; motion.vehicle = a;
      const x = positions[i + 1], y = positions[i + 2], angle = positions[i + 3], code = positions[i + 4], altitude = positions[i + 5] || 0;
      a.dead = code === 5;
      a.state = a.dead ? 'sleep' : (states[code] || 'idle');
      a.altitude = altitude;
      const moved = Math.hypot(x - (motion.to.x ?? x), y - (motion.to.y ?? y));
      const reset = !motion.points?.length || this.time?.paused || this.motionOptions?.smoothMovement === false || moved >= 8;
      motion.snap = this.motionOptions?.smoothMovement === false;
      queueMotion(motion, x, y, now, { reset });
      motion.points.at(-1).angle = angle; motion.points[0].angle ??= angle;
      motion.targetAngle = angle;
      const bufferedSpan = motion.points.length >= 2 ? Math.hypot(motion.points.at(-1).x - motion.points[0].x, motion.points.at(-1).y - motion.points[0].y) : 0;
      a._renderMoving = !a.dead && (a.state === 'walk' || a.state === 'flee') && (moved > 0.001 || bufferedSpan > 0.005);
      // Keep stationary anchors for the next departure. A turn in place or
      // an unfinished segment still needs the buffered interpolation clock.
      const idle=!moved&&motion.points.every(p=>p.x===x&&p.y===y&&p.angle===angle);
      if (reset||idle) {
        if(motion.points.length>2)motion.points.splice(0,motion.points.length-2);
        motion.previous=null;a.x=x;a.y=y;a.entity.x=x;a.entity.y=y;a.angle=angle;
      }else{
        if(!sampleVehicleMotion(motion,now))moving.add(motion);
        a.x=a.entity.x;a.y=a.entity.y;
      }
    }
    for (const id of this.animalMotion.keys()) if (!live.has(id)) this.animalMotion.delete(id);
  }
  synchronizeRiders(){
    for(const v of this.city.vehicles?.units?.values()||[]){
      if(!v.entity)continue;
      const passengers=v.passengerIds||[];
      for(let i=-1;i<passengers.length;i++){
        const id=i<0?v.driverId:passengers[i];if(id==null)continue;
        const c=this.city.society.citizen(id);if(!c||(v.boatClass?c.boatVehicleId!==v.id:c.ridingVehicleId!==v.id))continue;
        const angle=v.angle||0,columns=Math.min(3,Math.max(1,passengers.length)),rows=Math.ceil(passengers.length/columns);
        const behind=i<0?0:v.boatClass?(v.pickLength||2.5)*(.12+.25*Math.floor(i/columns)/Math.max(1,rows-1)):(i+1)*.38;
        const side=v.boatClass&&i>=0?((i%columns)-(columns-1)/2)*(v.pickWidth||1.2)*.24:0;
        c.entity.x=v.entity.x-Math.sin(angle)*behind+Math.cos(angle)*side;c.entity.y=v.entity.y-Math.cos(angle)*behind-Math.sin(angle)*side;
      }
    }
  }
  interpolate(now) {
    const city=this.city,world=city.world,smooth=this.motionOptions?.smoothMovement!==false,target=now-MOTION_BUFFER_MS;
    if(!this.time.paused)for (const motion of this.motion.values()) {
      // Between packets the path flag and validated curve stay constant up
      // to the next waypoint. Blocked routes always use the recovery path.
      if(smooth&&motion.segment&&target<motion.segment.at&&motion.clearWorld===world&&
         motion.clearTerrain===world.revision&&motion.clearObstacles===city.obstacleRevision&&
         motion.clearSize===city.occupied?.size&&motion.segment.safeRevision===(motion.motionRevision||0)&&
         !motion.citizen?.playerControlled&&!motion.citizen?.boatClass){
        interpolateSegment(motion,target);continue;
      }
      if(sampleCitizenMotion(world,motion,now,smooth))this.motion.delete(motion.id);
      sampleCitizenPath(motion,now);
    }
    for(const motion of this.interiorMotion.values())if(!motion.stillInside)sampleInterior(this,motion,now);
    if(!this.time.paused)for(const motion of this.vehicleMotion.values())if(!motion.snap)sampleVehicleMotion(motion,now);
    if(!this.time.paused)for(const motion of this.movingAnimals||[]){
      if(sampleVehicleMotion(motion,now))this.movingAnimals.delete(motion);
      motion.vehicle.x=motion.entity.x;motion.vehicle.y=motion.entity.y;
    }
    this.synchronizeRiders();
  }
  fail(message) {
    const wasRunning=this.active;
    this.worker?.terminate(); this.active = false;
    for(const waiter of this.checkpointWaiters.values())waiter.reject(new Error(String(message)));this.checkpointWaiters.clear();
    for(const waiter of this.exportWaiters.values())waiter.reject(new Error(String(message)));this.exportWaiters.clear();
    if(wasRunning)this.time.paused=true;
    for (const restore of this.restores) restore(); this.restores = [];
    bindCityState(this.city);
    for(const c of this.city.citizens)delete c._renderEmergencyRelief;
    this.city.lighting.siteBuckets=null;
    for (const motion of this.motion.values()) { motion.entity.x = motion.to.x; motion.entity.y = motion.to.y; }
    for(const motion of this.vehicleMotion.values()){motion.entity.x=motion.to.x;motion.entity.y=motion.to.y;if(motion.vehicle)motion.vehicle.angle=motion.targetAngle;}
    for(const motion of this.animalMotion.values()){motion.entity.x=motion.to.x;motion.entity.y=motion.to.y;if(motion.vehicle)motion.vehicle.angle=motion.targetAngle;}
    for(const pending of this.pending.values())pending.resolve?.({ok:false,message:String(message)});
    this.pending.clear(); this.motion.clear();this.motionSamples.clear();this.interiorMotion.clear();this.vehicleMotion.clear();this.animalMotion.clear();this.movingAnimals?.clear();
    console.error('Simulação em segundo plano indisponível:', message);
    this.notice(wasRunning?`Simulação pausada após erro: ${String(message).split('\n')[0]}`:'Simulação em segundo plano indisponível; execução local ativada.');
  }
}
