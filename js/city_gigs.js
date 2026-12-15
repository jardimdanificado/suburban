import {GIG_SERVICES,gigServiceLabel,createServiceOrder,serviceWork,finishService,postServiceDemand,settleServiceWages} from './city_gig_services.js';
import {gardenPoint,mowPoint,plantGarden,migrateLegacyGardens} from './city_gardens.js';
import {nearbyGraffitiSurfaces,graffitiSurfaceExists} from './city_graffiti_surfaces.js';
import {surfaceOccupancyIndex} from './city_surface_occupancy.js';
import {reachUpperGraffiti,clearWallClimbing} from './city_graffiti_access.js';
import {artworkNarrative} from './city_art_narratives.js';
import {activityRoomReady} from './city_interiors.js?v=citizen-access-1';
import {interiorRoute,interiorUsePoint} from './city_interior_layout.js?v=route-cache-512-index-1';
import {CITY_FLOOR_HEIGHT,buildingFacadeBannerSupport,buildingEntranceDoor} from './city_building_geometry.js?v=banner-placement-2';
import {isRoadAt} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {buildingLeisureSpaces} from './city_balconies.js?v=sertanejo-house-styles-1';
import {createAdvertisementOrder,advertisementOrderValid,advertisementFundsReady,finishAdvertisement,updateAdvertising,campaignPamphletReservations} from './city_advertising.js';
import {gerarTituloArte} from './gerador_titulos_arte.js';
import {dirtVisual,washDirt} from './city_dirt.js';
import {cleanVehicle,freeWashVehicle,vehicleWashReady} from './city_vehicle_wash.js';
import {postResaleConsignmentGigs,advanceResaleGig,cancelResaleGig} from './city_markets.js?v=market-one-pass-1';

const ACTIVE=new Set(['open','working']);
const INTERRUPTIBLE=new Set(['leisure','walk','social','sit','outdoor_leisure']);
const SPONTANEOUS_ART_INTERVAL=2*1440,MAX_SPONTANEOUS_ARTWORKS=24,ARTWORK_SPACING=5.5;
const frontagePoints=new WeakMap();
function spontaneousArtworkTitle(city){
 return gerarTituloArte({random:()=>city.random()});
}
const cleanFee=(city,building,scope,payerId=null)=>{
 const feces=[...(building.feces?.values()||[])].reduce((n,p)=>n+(p.amount||0),0),base=city.currency.price(900+Math.min(30,feces)*100+(building.litter||0)*120),factor=scope==='frontage'?1:.8;
 return Math.ceil(base*factor*(payerId==='treasury'?1.5:1));
};
function artworkFacadeSides(building,unit){
 const occupied=new Set([...(building.units||[]),...(building.circulation||[])].map(cell=>`${cell.x},${cell.y},${cell.z}`)),sides=[['north',0,-1,1],['east',1,0,8],['south',0,1,2],['west',-1,0,4]],facade=sides.filter(([,dx,dy])=>!occupied.has(`${unit.x+dx},${unit.y+dy},${unit.z}`)),entrance=buildingEntranceDoor(building),blocked=new Set();
 if(entrance?.unitId===unit.id)blocked.add(entrance.bit);
 for(const space of buildingLeisureSpaces(building))if(space.kind==='balcony'&&space.unitId===unit.id)blocked.add(space.doorBit);
 let windowBit=0;
 if(unit.hasWindow&&unit.id!==entrance?.unitId){const safe=facade.reduce((mask,row)=>mask|row[3],0)&~[...blocked].reduce((mask,bit)=>mask|bit,0),frontBack=safe&3;windowBit=frontBack?(frontBack&2?2:1):(safe&4?4:safe&8?8:0);}
 return {facade,blocked,windowBit};
}
function solidArtworkWallSide(building,unit){const {facade,blocked,windowBit}=artworkFacadeSides(building,unit);return facade.find(([,, ,bit])=>!blocked.has(bit)&&bit!==windowBit)?.[0]||null;}
function artworkWindowSide(building,unit){const {facade,windowBit}=artworkFacadeSides(building,unit);return unit.hasWindow?facade.find(([, , ,bit])=>bit===windowBit)?.[0]||null:null;}
export class CityGigs{
 constructor(city){this.city=city;this.jobs=[];this.nextId=1;this.completed=0;this.lastSpontaneousArtworkDay=null;this.lastSpontaneousArtworkAt=-Infinity;this.artworkTitleMigrationVersion=0;this.lastCleanupProgramAt=-Infinity;this.cleanupProgram=null;}
 migrateLegacyArtworkTitles(){if(this.artworkTitleMigrationVersion>=1)return;const city=this.city,spontaneous=new Set((city.history?.entries||[]).filter(entry=>entry.artId!=null&&entry.data?.kind==='spontaneous-artwork').map(entry=>entry.artId));for(const piece of city.justice?.art||[]){const legacyFixed=piece.kind==='flags'&&piece.creatorId!=null&&piece.sponsorId===piece.creatorId&&/^Nossa janela, nossa voz(?: · .+)?$/u.test(piece.message||''),loggedSpontaneous=spontaneous.has(piece.id);if(!loggedSpontaneous&&!legacyFixed)continue;piece.message=spontaneousArtworkTitle(city);if(piece.entity?.properties)piece.entity.properties.name=`${city.justice.labelArt(piece.kind)}: ${piece.message.slice(0,42)}`;}this.artworkTitleMigrationVersion=1;}
 get(id){return this.jobs.find(j=>j.id===id);}
 serviceLabel(job){return gigServiceLabel(job);}
 createServiceOrder(payerAccountId,buildingId,kind,options={}){return createServiceOrder(this,payerAccountId,buildingId,kind,options);}
 quote(buildingId,scope='interior',payerAccountId=null){const b=this.city.building(buildingId);if(!b)return 0;const city=this.city;if(GIG_SERVICES[scope])return Math.ceil(Math.max(city.currency.price(350),GIG_SERVICES[scope].minutes*Math.max(b.wage||0,city.politics.policy.minimumWage||5)*1.25));if(scope==='repair')return Math.ceil(city.currency.price(1400+Math.max(0,75-(b.condition||100))*45)*(payerAccountId==='treasury'?1.5:1));if(scope==='garden')return Math.ceil(city.currency.price(1800)*(payerAccountId==='treasury'?1.5:1));if(scope==='household-care')return Math.ceil(city.currency.price(1600)*(payerAccountId==='treasury'?1.5:1));if(scope==='equipment-repair')return Math.ceil(city.currency.price(1500)*(payerAccountId==='treasury'?1.5:1));if(scope==='vehicle-wash')return Math.ceil(city.currency.price(950)*(payerAccountId==='treasury'?1.5:1));return cleanFee(city,b,scope,payerAccountId);}
 artworkMaterial(kind,materialUsed=null){const statue=['statue','monument'].includes(kind);if(kind==='banner'&&['panfletos','faixas'].includes(materialUsed))return {good:materialUsed,quantity:1};if(materialUsed==='fezes')return {good:'fezes',quantity:statue?2:1};if(statue&&['pedra','argila','ferro','aco','ceramica'].includes(materialUsed))return {good:materialUsed,quantity:materialUsed==='ferro'||materialUsed==='aco'?1:2};return statue?{good:'pedra',quantity:2}:{good:'tinta',quantity:1};}
 createAdvertisementOrder(companyId,options={}){return createAdvertisementOrder(this,companyId,options);}
 artworkSupplier(kind,materialUsed=null){const city=this.city,{good,quantity}=this.artworkMaterial(kind,materialUsed);return city.buildings.filter(b=>b.active&&!b.entity.destroyed&&(good==='tinta'?b.type==='paintworks'&&city.paint.available(b)>=quantity:(b.inventory?.[good]||0)-(good==='panfletos'?campaignPamphletReservations(city,b.id):0)>=quantity)).sort((a,z)=>a.id-z.id)[0]||null;}
 artworkQuote(buildingId,kind,payerAccountId,materialUsed=null){const city=this.city,b=city.building(buildingId),supplier=this.artworkSupplier(kind,materialUsed);if(!b)return 0;const required=['statue','monument'].includes(kind)?42:24,material=this.artworkMaterial(kind,materialUsed),supply=material.good==='tinta'?(supplier?city.paint.quote(supplier,city.paint.stock(supplier)[0]?.color,material.quantity):city.economy.goods.tinta.price*material.quantity):Math.ceil(Math.max(city.economy.goods[material.good].price,supplier?.importedUnitPrice?.[material.good]||0,supplier?.importedUnitPrice?.[material.good]?supplier.inventoryUnitCost?.[material.good]||0:0))*material.quantity,labor=required*(city.politics.policy.minimumWage||1),base=city.currency.price(900+supply+labor);return Math.ceil(base*(payerAccountId==='treasury'?1.5:1));}
 createArtworkOrder(payerAccountId,buildingId,{kind='banner',message='',subjectId=null,sponsorId=null,truth=null,purpose='expression',commercial=false,partyId=null,color=null,materialUsed=null,fee=null,narrative=null,preferredArtistId=null,supportUnitId=null,supportKind='interior-wall',supportLinkId=null,supportEndpoint=null,observerOrder=false}={}){
  const city=this.city,b=city.building(buildingId),allowed=['banner','painting','graffiti','statue','monument','vase'];if(!b||b.entity.destroyed||b.constructionKind==='open-air'||!allowed.includes(kind)||!city.accounts.has(payerAccountId))return false;message=String(message||'').trim()||spontaneousArtworkTitle(city);
  const owner=b.ownerId!=null?city.society.citizen(b.ownerId)?.accountId:b.municipal?'treasury':b.accountId,unitSponsor=b.units?.some(u=>u.ownerId===payerAccountId||u.tenantId===payerAccountId);if(!observerOrder&&payerAccountId!==owner&&payerAccountId!==b.accountId&&!unitSponsor&&!b.municipal)return false;
  const account=artworkNarrative(city,narrative),resolvedSponsorId=sponsorId??city.citizens.find(c=>c.accountId===payerAccountId)?.id??(b.municipal?city.economy.mayorId:city.society.citizen(b.ownerId)?.id??null);if(narrative&&!account)return false;if(purpose==='defamation'&&(!Number.isInteger(subjectId)||!city.society.citizen(subjectId)||resolvedSponsorId==null||!(!account&&truth===false||account?.mode==='distorted'||account?.mode==='invented')))return false;
  const link=supportKind==='skybridge'?(city.skybridgeLinksForRevision?.()||[]).find(item=>item.id===supportLinkId):null,endpoint=supportKind==='skybridge'?(supportEndpoint==='end'||supportEndpoint==='start'?supportEndpoint:b.id===link?.bId?'end':'start'):null,endpointBuildingId=endpoint==='end'?link?.bId:link?.aId,roomId=supportKind==='skybridge'?(endpoint==='end'?link?.buId:link?.auId):supportUnitId==null?null:Number(supportUnitId),room=roomId==null?null:b.units.find(u=>u.id===roomId),roof=supportKind==='roof-terrace'&&room?buildingLeisureSpaces(b).find(s=>s.kind==='roof_terrace'&&s.unitId===room.id):null;
  if(supportKind==='skybridge'&&(!link||![link.aId,link.bId].includes(b.id)||endpointBuildingId!==b.id||!room)||supportUnitId!=null&&supportKind!=='skybridge'&&!room||supportKind==='roof-terrace'&&!roof)return false;
  const bridgePoint=link?{x:(link.start.x+link.end.x)/2,y:(link.start.y+link.end.y)/2,z:link.height}:null,point=supportKind==='skybridge'?bridgePoint:roof?roof.position:room?interiorUsePoint(b,room,room.roomType,0,'informal-service'):this.frontagePoint(b),routePoint=room?{x:b.entity.x+room.x+.5,y:b.entity.y+room.y+.5,z:room.z*CITY_FLOOR_HEIGHT}:null,wallSide=room&&!roof&&supportKind==='interior-wall'?solidArtworkWallSide(b,room):null,windowSide=room&&!roof&&supportKind==='window'?artworkWindowSide(b,room):null;if(!point||room&&interiorRoute(b,{x:b.door.x,y:b.door.y,z:0},routePoint)===null||room&&!roof&&supportKind==='interior-wall'&&!wallSide||supportKind==='window'&&!windowSide)return false;
  const material=this.artworkMaterial(kind,materialUsed);if(!city.economy.goods[material.good])return false;const required=['statue','monument'].includes(kind)?42:24,amount=fee??this.artworkQuote(b.id,kind,payerAccountId,materialUsed);if(!amount)return false;
  const facadeSupport=kind==='banner'&&!room&&!roof&&supportKind!=='skybridge'?buildingFacadeBannerSupport(b,{isRoadAt:(x,y)=>isRoadAt(city.world,x,y)}):null;if(kind==='banner'&&!room&&!roof&&supportKind!=='skybridge'&&!facadeSupport)return false;
  const wallSupport=kind==='painting'&&!room&&!roof&&supportKind!=='skybridge'?nearbyGraffitiSurfaces(city,{entity:point},Math.max(b.width,b.depth)+3).find(s=>s.surface==='wall'&&s.buildingId===b.id):null;
  if(kind==='painting'&&!room&&!roof&&supportKind!=='skybridge'&&!wallSupport)return false;
  const job=this.reserveOrder(payerAccountId,b,{kind:'art-installation',scope:room?'interior-art':'outdoor',unitId:room?.id||null,fee:amount,point:wallSupport?.approach||facadeSupport?.position||point,required});if(!job)return false;
  const side=wallSide||windowSide||null;
  job.artwork={narrative:account,kind,message:String(message).trim().slice(0,180),subjectId,truth,purpose,sponsorId:resolvedSponsorId,sponsorAccountId:payerAccountId,commercial:!!commercial,partyId,color,materialUsed};job.artworkSupport=supportKind==='skybridge'?{kind:'skybridge',buildingId:b.id,unitId:room.id,floor:room.z,linkId:link.id,endpoint,position:bridgePoint}:roof?{kind:'roof-terrace',buildingId:b.id,unitId:room.id,floor:Math.floor(roof.position.z/CITY_FLOOR_HEIGHT),position:{...roof.position}}:room?{kind:supportKind==='window'?'window':'interior-wall',buildingId:b.id,unitId:room.id,floor:room.z,side,rotation:supportKind==='window'?({north:Math.PI,east:Math.PI/2,south:0,west:-Math.PI/2})[side]:({north:0,east:-Math.PI/2,south:Math.PI,west:Math.PI/2})[side]}:null;
  if(!job.artworkSupport)job.artworkFacadeSupport=wallSupport||facadeSupport;
  job.artworkMaterial=material;job.preferredArtistId=Number.isInteger(preferredArtistId)?preferredArtistId:null;job.waitingReason=this.artworkSupplier(kind,materialUsed)?null:`Aguardando ${material.good} em estoque`;
  return job;
 }
 postSpontaneousArtwork(){
  const city=this.city,profile=city.profileDiagnostics?{startedAt:performance.now()}:null;
  this.migrateLegacyArtworkTitles();
  // Unsponsored art is an ordinary act of expression: it costs little, can
  // come from a resident with modest skill, and does not wait for a patron.
  if(city.minute%180!==120||city.hour<8||city.hour>=19||this.lastSpontaneousArtworkAt===city.minute||city.minute-this.lastSpontaneousArtworkAt<SPONTANEOUS_ART_INTERVAL)return null;
  const activeSpontaneousArt=city.justice.art.filter(piece=>!piece.entity.destroyed&&(piece.support?.kind==='street-graffiti'||piece.buildingId==null&&!piece.support)&&!piece.campaignDecorationId&&Number.isInteger(piece.creatorId)&&piece.sponsorId===piece.creatorId).length;
  if(activeSpontaneousArt>=MAX_SPONTANEOUS_ARTWORKS)return null;
  this.lastSpontaneousArtworkDay=Math.floor(city.minute/1440)+1;
  let phaseStart=profile?performance.now():0;
  const eligible=city.citizens.filter(c=>!c.playerControlled&&!c.entity.destroyed&&!c.dead&&city.society.isAdult(c)&&(c.skills?.artistic||0)>=1&&!c.custody&&!c.informalJobId&&!c.deliveryId&&!c.workMeal&&!c.paintWorkId&&!c.mechanicJob&&!c.conversation&&!c.mobilityTrip&&!c.ridingVehicleId&&!c.path?.length&&(!c.task||INTERRUPTIBLE.has(c.task))&&!city.urgentNeed(c)&&(c.needs?.energy??0)>30&&(c.needs?.health??0)>40&&city.minute-(c.lastSpontaneousArtworkAt??-Infinity)>=SPONTANEOUS_ART_INTERVAL);
  if(profile)profile.eligibleMs=performance.now()-phaseStart;
  phaseStart=profile?performance.now():0;
  const artists=eligible.map(c=>({citizen:c,roll:Math.floor(city.random()*100)})).filter(row=>row.roll<58+(city.politics?.secretaries?.find(office=>office.officeId==='education_culture')?.skill||0)*.2).sort((a,b)=>(b.citizen.skills.artistic-a.citizen.skills.artistic)||a.roll-b.roll||a.citizen.id-b.citizen.id);
  if(profile)profile.rankMs=performance.now()-phaseStart;
  const siteTimings=profile?{filterMs:0,visitMs:0,artistsVisited:0,sitesVisited:0}:null;
  const artistList=city.fastForward?artists.slice(0,8):artists;
  for(const {citizen,roll} of artistList){
   const loopStart=profile?performance.now():0,filterStart=profile?performance.now():0;
   if(profile){siteTimings.filterMs+=performance.now()-filterStart;siteTimings.artistsVisited++;siteTimings.sitesVisited++;}
   const party=city.politics?.party?.(citizen.political?.partyId),partyId=roll%4===0&&party?.active?party.id:null,kind=roll%8===0?'statue':roll%4===0?'painting':'banner',pointStarted=profile?performance.now():0,wallSupport=kind==='painting'?nearbyGraffitiSurfaces(city,citizen).find(s=>s.surface==='wall'):null,point=wallSupport?.approach||this.sidewalkArtworkPoint(citizen);
   if(profile)profile.pointMs=(profile.pointMs||0)+performance.now()-pointStarted;
   if(!point){if(profile)siteTimings.visitMs+=performance.now()-loopStart;continue;}
   const titleStarted=profile?performance.now():0,message=spontaneousArtworkTitle(city);if(profile)profile.titleMs=(profile.titleMs||0)+performance.now()-titleStarted;
   const artworkStarted=profile?performance.now():0,piece=city.justice.createArtwork({kind,message,creatorId:citizen.id,sponsorId:citizen.id,purpose:'expression',partyId,buildingId:wallSupport?.buildingId??null,support:wallSupport,x:point.x,y:point.y,color:party?.flag?.background?parseInt(party.flag.background.replace('#',''),16):0xc9b979,materialUsed:kind==='statue'?'argila':null});if(profile)profile.createArtworkMs=(profile.createArtworkMs||0)+performance.now()-artworkStarted;
   if(!piece){if(profile)siteTimings.visitMs+=performance.now()-loopStart;continue;}citizen.lastSpontaneousArtworkAt=city.minute;this.lastSpontaneousArtworkAt=city.minute;
   const logStarted=profile?performance.now():0;city.log(`${citizen.entity.properties.name} criou ${city.justice.labelArt(kind)} sem patrocínio ${wallSupport?'diretamente numa parede':'em uma calçada'}.`,'justice',[citizen.id],{kind:'spontaneous-artwork',artId:piece.id,partyId,unsponsored:true});if(profile)profile.logMs=(profile.logMs||0)+performance.now()-logStarted;if(profile){siteTimings.visitMs+=performance.now()-loopStart;this.lastSpontaneousArtworkProfile={...profile,...siteTimings,artistsVisited:siteTimings.artistsVisited,sitesVisited:siteTimings.sitesVisited,totalMs:performance.now()-profile.startedAt};}return piece;
  }
  if(profile)this.lastSpontaneousArtworkProfile={...profile,...siteTimings};
  return null;
 }
 sidewalkArtworkPoint(citizen){
  const city=this.city,world=city.world,tiles=world?.sidewalkTiles;if(!tiles?.size)return null;
  const occupied=city.justice.art.filter(piece=>!piece.entity.destroyed).map(piece=>({x:piece.entity.x,y:piece.entity.y})),doors=city.buildings.filter(building=>!building.entity.destroyed&&building.door).map(building=>({x:building.door.x,y:building.door.y}));
  const busy=(x,y)=>occupied.some(point=>Math.hypot(point.x-(x+.5),point.y-(y+.5))<ARTWORK_SPACING),nearDoor=(x,y)=>doors.some(point=>Math.hypot(point.x-(x+.5),point.y-(y+.5))<1.2);
  const options=[];
  for(const key of tiles){const x=key%world.width,y=Math.floor(key/world.width),distance=Math.hypot(citizen.entity.x-(x+.5),citizen.entity.y-(y+.5));if(distance>18||world.sidewalkTreeTiles?.has(key)||!world.hasSidewalk(x,y)||!city.walkable(x,y)||busy(x,y)||nearDoor(x,y))continue;options.push({x:x+.5,y:y+.5,distance,tie:city.random()});}
  options.sort((a,b)=>a.distance-b.distance||a.tie-b.tie);
  for(const point of options.slice(0,city.fastForward?6:48))if(city.findPath(citizen.entity,point)!==null)return {x:point.x,y:point.y};
  return null;
 }
 consumeArtworkMaterial(job){
  const city=this.city,{good,quantity}=job.artworkMaterial||this.artworkMaterial(job.artwork?.kind,job.artwork?.materialUsed),supplier=this.artworkSupplier(job.artwork?.kind,job.artwork?.materialUsed);if(!supplier)return false;
  const price=good==='tinta'?city.paint.quote(supplier,job.artwork.color||city.paint.stock(supplier)[0]?.color,quantity):Math.ceil(Math.max(city.economy.goods[good].price,supplier.importedUnitPrice?.[good]||0,supplier.importedUnitPrice?.[good]?supplier.inventoryUnitCost?.[good]||0:0))*quantity,account=city.accounts.get(job.accountId);if(!Number.isSafeInteger(price)||!account||account.balance<price)return false;
  if(!city.transfer(job.accountId,supplier.accountId,price,'Compra de material para arte urbana',{gigId:job.id,buildingId:job.buildingId,good,quantity}))return false;
  if(good==='tinta'){
    const lots=city.paint.take(supplier,quantity,job.artwork.color||null);if(!lots){city.transfer(supplier.accountId,job.accountId,price,'Estorno de material para arte urbana',{gigId:job.id,buildingId:job.buildingId,good,quantity});return false;}job.artwork.materialLots=lots;job.artwork.color=lots[0]?.color||job.artwork.color;
  }else{if((supplier.inventory?.[good]||0)<quantity){city.transfer(supplier.accountId,job.accountId,price,'Estorno de material para arte urbana',{gigId:job.id,buildingId:job.buildingId,good,quantity});return false;}supplier.inventory[good]-=quantity;}
  if(good==='panfletos')city.publications?.loseStock(supplier,good,quantity);
  city.economy.consumed[good]=(city.economy.consumed[good]||0)+quantity;city.economy.recordGoods('art-installation-input',good,quantity,supplier.id,job.buildingId);job.artwork.materialSourceId=supplier.id;job.artwork.materialCost=price;return true;
 }
 gardenPoint(b){return gardenPoint(this.city,b,this.jobs);}
 createRepairOrder(payerAccountId,buildingId,{fee=null}={}){const city=this.city,b=city.building(buildingId);if(!b||b.constructionKind==='open-air'||!b.units.length||!city.accounts.has(payerAccountId)||!(b.repairNeeded||b.condition<85)||this.jobs.some(j=>(j.kind==='repair'||j.serviceEffect==='repair')&&j.buildingId===b.id&&ACTIVE.has(j.status)))return false;const amount=fee??this.quote(b.id,'repair',payerAccountId),unit=b.units.find(u=>['workspace','office','service'].includes(u.roomType))||b.units[0];return this.reserveOrder(payerAccountId,b,{kind:'repair',scope:'interior',fee:amount,unitId:unit.id,required:24});}
 createGardenOrder(payerAccountId,buildingId,{fee=null,allowMow=true}={}){const city=this.city,b=city.building(buildingId),point=b&&(this.gardenPoint(b)||(allowMow?mowPoint(city,b,this.jobs):null));if(!b||!point||!city.accounts.has(payerAccountId)||this.jobs.some(j=>j.kind==='gardening'&&j.buildingId===b.id&&ACTIVE.has(j.status)))return false;const amount=fee??this.quote(b.id,'garden',payerAccountId);return this.reserveOrder(payerAccountId,b,{kind:'gardening',scope:'outdoor',fee:amount,point,required:point.mowOnly?14:18});}
 createHouseholdCareOrder(payerAccountId,buildingId,{fee=null}={}){const city=this.city,b=city.building(buildingId);if(!b||b.constructionKind==='open-air'||!b.units.length||!city.accounts.has(payerAccountId)||this.jobs.some(j=>j.kind==='household-care'&&j.buildingId===b.id&&ACTIVE.has(j.status)))return false;const amount=fee??this.quote(b.id,'household-care',payerAccountId),unit=b.units.find(u=>u.occupantId===payerAccountId||u.tenantId===payerAccountId||u.ownerId===payerAccountId)||b.units[0];return this.reserveOrder(payerAccountId,b,{kind:'household-care',scope:'interior',fee:amount,unitId:unit.id,required:18});}
 createEquipmentRepairOrder(payerAccountId,buildingId,{fee=null}={}){const city=this.city,b=city.building(buildingId);if(!b||b.constructionKind==='open-air'||!city.accounts.has(payerAccountId)||this.jobs.some(j=>j.kind==='equipment-repair'&&j.payerAccountId===payerAccountId&&ACTIVE.has(j.status)))return false;const amount=fee??this.quote(b.id,'equipment-repair',payerAccountId);return this.reserveOrder(payerAccountId,b,{kind:'equipment-repair',scope:'frontage',fee:amount,required:16});}
 createVehicleWashOrder(payerAccountId,buildingId,vehicleId,{fee=null}={}){const city=this.city,b=city.building(buildingId),v=city.vehicles?.units?.get(vehicleId);if(!b||!v||!freeWashVehicle(v)||(v.boatClass&&city.world?.isWaterTile?.(Math.floor(v.x),Math.floor(v.y)))||dirtVisual(v).level<20||!city.accounts.has(payerAccountId)||!city.walkable(Math.floor(v.x),Math.floor(v.y))||this.jobs.some(j=>j.kind==='vehicle-wash'&&j.vehicleId===v.id&&ACTIVE.has(j.status)))return false;const amount=fee??this.quote(b.id,'vehicle-wash',payerAccountId);const job=this.reserveOrder(payerAccountId,b,{kind:'vehicle-wash',scope:'outdoor',fee:amount,point:{x:v.x,y:v.y},required:10});if(job)job.vehicleId=v.id;return job;}
 reserveOrder(payerAccountId,b,{kind,scope,fee,unitId=null,point=null,required=20}){const city=this.city;if(!Number.isSafeInteger(fee)||fee<1||(city.accounts.get(payerAccountId)?.balance||0)<fee)return false;const id=this.nextId++,accountId=`gig:${id}`,account={name:`Serviço autônomo ${id}`,balance:0};city.accounts.set(accountId,account);if(!city.transfer(payerAccountId,accountId,fee,`Reserva de bico de ${kind}`,{gigId:id,buildingId:b.id})){city.accounts.delete(accountId);return false;}const job={id,accountId,payerAccountId,buildingId:b.id,unitId,point,kind,scope,fee,status:'open',workerId:null,progress:0,required,createdAt:city.minute,completedAt:null};this.jobs.push(job);const label=GIG_SERVICES[kind]?.label||(kind==='art-removal'?'retirada de obra de arte':kind==='art-cleaning'?'limpeza de pichação':kind==='art-installation'?'instalação de arte urbana':kind==='repair'?'pequeno reparo':kind==='equipment-repair'?'reparo de equipamento':kind==='vehicle-wash'?'lavagem de veículo':kind==='household-care'?'cuidados domiciliares':kind==='public-cleaning'?'limpeza pública':'jardinagem');city.history.record('service',`Bico de ${label} anunciado para ${b.entity.properties.name}.`,[payerAccountId,b.accountId],{kind:'gig-posted',gigId:id,buildingId:b.id,service:kind,amount:fee,createdAt:city.minute});city.log(`Bico de ${label} #${id} anunciado.`,'work',[],{kind:'gig-posted',gigId:id,buildingId:b.id,service:kind,accounts:[payerAccountId],amount:fee});return job;}
 createCleaningOrder(payerAccountId,buildingId,{scope='interior',fee=null}={}){
  const city=this.city,b=city.building(buildingId);
  if(!b||!['interior','frontage'].includes(scope)||!city.accounts.has(payerAccountId)||this.jobs.some(j=>j.buildingId===b.id&&j.scope===scope&&(!j.kind||j.kind==='cleaning')&&ACTIVE.has(j.status)))return false;
  const amount=fee??this.quote(b.id,scope,payerAccountId);if(!Number.isSafeInteger(amount)||amount<1||(city.accounts.get(payerAccountId)?.balance||0)<amount)return false;
  const id=this.nextId++,accountId=`gig:${id}`,account={name:`Serviço autônomo ${id}`,balance:0};city.accounts.set(accountId,account);
  if(!city.transfer(payerAccountId,accountId,amount,'Reserva de faxina informal',{gigId:id,buildingId:b.id,scope})){city.accounts.delete(accountId);return false;}
  let unit=null;if(scope==='interior')unit=b.units.find(u=>u.roomType!=='bathroom'&&u.roomType!=='circulation')||b.units[0];
  const job={id,accountId,payerAccountId,buildingId:b.id,unitId:unit?.id||null,scope,fee:amount,status:'open',workerId:null,progress:0,required:scope==='frontage'?18:24,createdAt:city.minute,completedAt:null};
  this.jobs.push(job);city.history.record('service',`Bico de faxina anunciado para ${scope==='frontage'?'a frente':'o interior'} de ${b.entity.properties.name}.`,[payerAccountId,b.accountId],{kind:'gig-posted',gigId:id,buildingId:b.id,scope,amount,createdAt:job.createdAt});city.log(`Serviço de faxina ${id} anunciado para ${scope==='frontage'?'a frente':'o interior'} de ${b.entity.properties.name}.`,'work',[],{kind:'gig-posted',gigId:id,buildingId:b.id,accounts:[payerAccountId],amount});return job;
 }
 candidates(job){
  const city=this.city,b=city.building(job.buildingId);if(!b)return [];
  if(job.kind==='art-installation'&&!this.artworkSupplier(job.artwork?.kind,job.artwork?.materialUsed)){job.waitingReason=`Aguardando ${job.artworkMaterial?.good||'material'} em estoque`;return [];}
  if(job.kind==='art-installation')job.waitingReason=null;
  if(job.kind==='vehicle-wash'){const v=city.vehicles?.units?.get(job.vehicleId);if(!freeWashVehicle(v)||dirtVisual(v).level<5)return [];job.point={x:v.x,y:v.y};}
  const point=job.artworkSupport?b.door:['gardening','art-cleaning','art-installation','art-removal','public-cleaning','vehicle-wash'].includes(job.kind)?job.point:job.scope==='frontage'?this.frontagePoint(b):b.door;if(!point)return [];
  const service=GIG_SERVICES[job.kind],skill=service?.skill??(job.kind==='art-installation'?'artistic':null);
  const eligible=[];
  for(const c of city.citizens){
   if(c.path?.length||c.task&&!INTERRUPTIBLE.has(c.task)||c.deliveryId||c.cleaningJobId||c.informalJobId||c.conversation||c.workMeal||c.mobilityTrip||c.ridingVehicleId)continue;
   if(job.preferredArtistId!==c.id&&(job.preferredArtistId||c.jobId||c.businessIds?.length))continue;
   if(c.playerControlled||c.playerManaged||c.entity.destroyed||c.dead||c.custody||c.role?.includes('councilor'))continue;
   if(job.advertisement&&(c.indoorLocation||(c.unconsciousUntil||0)>city.minute)||job.artworkSupport&&c.indoorLocation&&c.indoorLocation.buildingId!==b.id)continue;
   const score=skill?(c.skills?.[skill]||0):0;
   if(service&&!(score>=service.minSkill))continue;
   if(job.kind==='art-installation'&&(!job.advertisement||job.advertisement.format==='graffiti')&&!(c.skills?.artistic>0))continue;
   if(city.politics.officeHolder(c)||!city.society.isAdult(c)||city.urgentNeed(c)||!(c.needs.energy>25))continue;
   eligible.push({citizen:c,score,distance:Math.hypot(c.entity.x-point.x,c.entity.y-point.y)});
  }
  eligible.sort((a,z)=>z.score-a.score||a.distance-z.distance||a.citizen.id-z.citizen.id);
  job.availableCandidatePool=eligible.length;if(!eligible.length)return [];
  // A posted gig previously ran A* once for every resident just to find one
  // worker. Probe a small rotating batch; unreachable candidates do not starve
  // everyone farther down the list because the next dispatch advances the cursor.
  const count=Math.min(city.fastForward?2:3,eligible.length),start=(job.candidateCursor||0)%eligible.length,reachable=[];
  const support=job.artworkSupport,bridge=support?.kind==='skybridge'?(city.skybridgeLinksForRevision?.()||[]).find(item=>item.id===support.linkId):null,interiorTarget=support?.kind==='skybridge'?bridge&&{x:b.entity.x+b.units.find(u=>u.id===support.unitId).x+.5,y:b.entity.y+b.units.find(u=>u.id===support.unitId).y+.5,z:support.floor*CITY_FLOOR_HEIGHT}:support?{x:job.point.x,y:job.point.y,z:job.point.z||0}:null;
  for(let i=0;i<count;i++){const candidate=eligible[(start+i)%eligible.length].citizen,inside=candidate.indoorLocation?.buildingId===b.id;if((inside||city.findPath(candidate.entity,point)!==null)&&(!support||interiorTarget&&interiorRoute(b,{x:b.door.x,y:b.door.y,z:0},interiorTarget)!==null)){reachable.push(candidate);break;}}
  job.candidateCursor=(start+count)%eligible.length;return reachable;
 }
 frontagePoint(b,{excludeArtId=null}={}){
  const d=b.door,city=this.city;
  const worldRev=city.world.topologyRevision??city.world.revision,structRev=city.structureRevision,artRev=city.justice?.artRevision||0;
  if(excludeArtId==null){
   const cached=frontagePoints.get(b);
   if(cached&&cached.worldRev===worldRev&&cached.structRev===structRev&&cached.artRev===artRev&&cached.doorX===d.x&&cached.doorY===d.y)return cached.point;
  }
  const points=[];
  for(let radius=1;radius<=5;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue;
   points.push({x:Math.floor(d.x)+dx+.5,y:Math.floor(d.y)+dy+.5});
  }
  const outsideBuilding=p=>!city.buildings.some(other=>!other.entity.destroyed&&p.x>=other.entity.x&&p.x<other.entity.x+other.width&&p.y>=other.entity.y&&p.y<other.entity.y+other.depth);
  const clearOfArtwork=p=>!(city.justice?.art||[]).some(piece=>piece.id!==excludeArtId&&!piece.entity.destroyed&&!piece.support&&Math.hypot(piece.entity.x-p.x,piece.entity.y-p.y)<.9);
  const options=points.filter(p=>{const x=Math.floor(p.x),y=Math.floor(p.y);return outsideBuilding(p)&&city.walkable(x,y)&&!isRoadAt(city.world,x,y)&&clearOfArtwork(p);}).sort((a,z)=>Math.hypot(a.x-d.x,a.y-d.y)-Math.hypot(z.x-d.x,z.y-d.y)||a.y-z.y||a.x-z.x);
  let result=null;
  for(const p of options)if(city.findPath(d,p)!==null){result=p;break;}
  if(excludeArtId==null)frontagePoints.set(b,{worldRev,structRev,artRev,doorX:d.x,doorY:d.y,point:result});
  return result;
 }
 release(job,c,{reopen=true}={}){
  if(job.wallAccess){
   if(c)clearWallClimbing(c);
   if(job.wallAccess.returning&&job.artworkId&&c&&ACTIVE.has(job.status)){
    const paid=this.city.transfer(job.accountId,c.accountId,this.city.accounts.get(job.accountId)?.balance||0,`Pagamento por bico de ${job.kind}`,{gigId:job.id,buildingId:job.buildingId,scope:job.scope});
    this.completeJob(job,c,this.city.building(job.buildingId),paid,{keepTask:!c.task?.startsWith('informal-')});
    job.wallAccess=null;job.workerId=null;this.city.furniture?.release(c);return;
   }
   job.wallAccess=null;
  }
  if(c){if(c.informalJobId===job.id){c.task=null;c.targetId=null;c.action='';}this.city.furniture?.release(c);c.informalJobId=null;c.workCell=null;c.path=[];if(job.artworkSupport?.kind==='skybridge'&&(c.skybridgeZ>0||c.skybridgeTransit?.phase==='crossing'))this.city.justice.routeWorkerOffSkybridge(c);}
  if(job.kind==='vehicle-wash'){const v=this.city.vehicles?.units?.get(job.vehicleId);if(v&&v.washerId===job.workerId)v.washerId=null;}
  job.workerId=null;if(reopen){job.status='open';if(!job.serviceEffect)job.progress=0;}
 }
 clean(job,b){
  if(job.scope==='interior'){
   const unit=this.city.units.get(job.unitId),key=unit?`${unit.x},${unit.y},${unit.z}`:null,pile=key&&b.feces?.get(key);
   if(pile){if(pile.amount>1)pile.amount--;else b.feces.delete(key);b.fecesRevision=(b.fecesRevision||0)+1;this.city.sanitation.fecesRevision++;this.city.sanitation.cleanedFeces++;}
   if((b.litter||0)>0){b.litter=Math.max(0,b.litter-1);this.city.economy.lost.lixo++;this.city.economy.recordGoods('litter-cleanup','lixo',1,b.id,null);}
   if(pile){b.inventory.fezes=(b.inventory.fezes||0)+1;this.city.economy.produced.fezes++;}
   b.cleanliness=Math.min(100,(b.cleanliness??55)+35);
  }else{
   const d=b.door,near=[...this.city.sanitation.streetFeces].filter(([key])=>{const [x,y]=key.split(',').map(Number);return Math.hypot(x+.5-d.x,y+.5-d.y)<=3;}).sort((a,z)=>z[1].amount-a[1].amount);
   if(near.length){const [key,pile]=near[0];if(pile.amount>1)pile.amount--;else this.city.sanitation.streetFeces.delete(key);this.city.sanitation.fecesRevision++;this.city.sanitation.cleanedFeces++;}
   if(near.length){b.inventory.fezes=(b.inventory.fezes||0)+1;this.city.economy.produced.fezes++;}
   const remainingDirt=100-(b.frontageCleanliness??55);
   const interiorCleanliness=b.cleanliness;
   washDirt(b,remainingDirt>0?Math.min(1,35/remainingDirt):1);
   b.cleanliness=interiorCleanliness;
   b.frontageCleanliness=Math.min(100,(b.frontageCleanliness??55)+35);
   if(job.scope==='frontage'||job.scope==='outdoor')this.city.nature?.trimGrass?.(b.door.x,b.door.y,2.8,{targetHeight:.16,convertUrban:true});
  }
 }
 cleanPublic(job,b){
  const sanitation=this.city.sanitation,pt=job.point;if(!sanitation||!pt)return;
  let removedFeces=0;
  for(const [key,pile]of [...sanitation.streetFeces]){
   const [x,y]=key.split(',').map(Number);
   if(Math.hypot(x+.5-pt.x,y+.5-pt.y)<=3.2){removedFeces+=pile.amount||1;sanitation.streetFeces.delete(key);}
  }
  if(removedFeces>0){sanitation.fecesRevision++;sanitation.cleanedFeces+=removedFeces;if(b?.inventory&&'fezes'in b.inventory){b.inventory.fezes=(b.inventory.fezes||0)+removedFeces;this.city.economy.produced.fezes+=removedFeces;}}
  let removedStains=0;
  for(const [id,stain]of [...sanitation.stains]){
   if(stain.scope==='street'&&Math.hypot(stain.x-pt.x,stain.y-pt.y)<=3.2){
    sanitation.stains.delete(id);sanitation.cleanedStains++;removedStains++;
    sanitation.pendingTerrainErases.push({x:stain.x,y:stain.y,radius:stain.radius,kind:stain.kind});
   }
  }
  if(removedStains>0)sanitation.stainRevision++;
 }
 environmentCleanupConditions(){
  const city=this.city,reserve=city.fiscal?.reserve?.()??0,cashAvailable=Math.max(0,city.treasury-reserve),minCash=city.currency.price(15000);
  const clean=city.sanitation?.cleanliness?.()||{score:100,streetFeces:0,indoorFeces:0,spilled:0};
  const stainsCount=city.sanitation?.stains?.size||0;
  const dirtyBuildings=city.buildings.filter(b=>!b.entity.destroyed&&b.active&&b.constructionKind!=='open-air'&&((b.feces?.size||0)>0||(b.litter||0)>0||(b.cleanliness??100)<60||(b.frontageCleanliness??100)<60)).length;
  const adults=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)&&!c.custody&&!c.role?.includes('councilor'));
  const unemployed=adults.filter(c=>!c.jobId&&!(c.businessIds?.length));
  const unemploymentRate=adults.length?unemployed.length/adults.length:0;
  const hasCash=cashAvailable>=minCash;
  const highDirt=clean.score<70||(clean.streetFeces+clean.indoorFeces+clean.spilled)>=12||stainsCount>=15||dirtyBuildings>=Math.max(4,Math.ceil(city.buildings.length*.25));
  const highUnemployment=unemployed.length>=4&&unemploymentRate>=.25;
  return {eligible:hasCash&&highDirt&&highUnemployment,hasCash,highDirt,highUnemployment,cashAvailable,clean,stainsCount,dirtyBuildings,unemployedCount:unemployed.length,unemploymentRate};
 }
 runEnvironmentCleanupProgram(){
  const city=this.city;
  if(city.minute-(this.lastCleanupProgramAt??-Infinity)<1440)return null;
  const cond=this.environmentCleanupConditions();
  if(!cond.eligible)return null;
  const envOffice=city.politics?.secretaries?.find(row=>row.officeId==='environment');
  const secretary=city.society.citizen(envOffice?.citizenId);
  if(city.politics?.secretaries?.length&&(!secretary||secretary.entity.destroyed))return null;
  const hall=city.buildings.find(b=>b.type==='townhall'&&!b.entity.destroyed)||city.buildings.find(b=>!b.entity.destroyed&&b.active);
  if(!hall)return null;
  const activeProgramGigs=this.jobs.filter(j=>j.program==='environment-cleanup'&&ACTIVE.has(j.status)).length;
  const targetTotal=Math.min(48,Math.max(20,cond.unemployedCount*2));
  if(activeProgramGigs>=targetTotal)return null;
  let budgetLeft=Math.min(Math.floor(cond.cashAvailable*.5),city.currency.price(60000));
  let opened=0,spent=0;
  const canAfford=fee=>fee>0&&budgetLeft>=fee&&(city.accounts.get('treasury')?.balance||0)>=fee;
  for(const b of city.buildings){
   if(opened+activeProgramGigs>=targetTotal)break;
   if(b.entity.destroyed||!b.active||b.constructionKind==='open-air')continue;
   const dirtyInterior=(b.feces?.size||0)>0||(b.litter||0)>0||(b.cleanliness??100)<80;
   if(dirtyInterior){
    const fee=this.quote(b.id,'interior','treasury');
    if(canAfford(fee)){const job=this.createCleaningOrder('treasury',b.id,{scope:'interior',fee});if(job){job.program='environment-cleanup';budgetLeft-=fee;spent+=fee;opened++;}}
   }
   if(opened+activeProgramGigs>=targetTotal)break;
   const x=Math.floor(b.door.x),y=Math.floor(b.door.y);let nearFeces=false;
   for(let dy=-3;dy<=3&&!nearFeces;dy++)for(let dx=-3;dx<=3;dx++){const pile=city.sanitation?.streetFeces?.get(`${x+dx},${y+dy}`);if(pile?.amount&&Math.hypot(dx,dy)<=3){nearFeces=true;break;}}
   if((b.frontageCleanliness??100)<80||nearFeces){
    const fee=this.quote(b.id,'frontage','treasury');
    if(canAfford(fee)){const job=this.createCleaningOrder('treasury',b.id,{scope:'frontage',fee});if(job){job.program='environment-cleanup';budgetLeft-=fee;spent+=fee;opened++;}}
   }
  }
  const publicSpots=[];
  const covered=p=>publicSpots.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<3.2)||this.jobs.some(j=>j.kind==='public-cleaning'&&ACTIVE.has(j.status)&&j.point&&Math.hypot(j.point.x-p.x,j.point.y-p.y)<3.2);
  for(const [key,pile]of city.sanitation?.streetFeces||[]){
   if(!pile?.amount)continue;
   const [tx,ty]=key.split(',').map(Number),pt={x:tx+.5,y:ty+.5};
   if(!covered(pt)&&city.walkable(tx,ty))publicSpots.push(pt);
  }
  for(const stain of city.sanitation?.stains?.values()||[]){
   if(stain.scope!=='street')continue;
   const tx=Math.floor(stain.x),ty=Math.floor(stain.y),pt={x:tx+.5,y:ty+.5};
   if(!covered(pt)&&city.walkable(tx,ty))publicSpots.push(pt);
  }
  const publicFee=Math.ceil(city.currency.price(1100)*1.5);
  for(const pt of publicSpots){
   if(opened+activeProgramGigs>=targetTotal||!canAfford(publicFee))break;
   const job=this.reserveOrder('treasury',hall,{kind:'public-cleaning',scope:'street',fee:publicFee,point:pt,required:14});
   if(job){job.program='environment-cleanup';budgetLeft-=publicFee;spent+=publicFee;opened++;}
  }
  const washFee=this.quote(hall.id,'vehicle-wash','treasury');
  for(const v of city.vehicles?.units?.values()||[]){
   if(opened+activeProgramGigs>=targetTotal||!canAfford(washFee))break;
   if((v.ownerAccountId==='treasury'||(!v.possessorAccountId&&v.ownerAccountId===hall.accountId))&&!v.boatClass&&freeWashVehicle(v)&&dirtVisual(v).level>=35){
    const job=this.createVehicleWashOrder('treasury',hall.id,v.id,{fee:washFee});
    if(job){job.program='environment-cleanup';budgetLeft-=washFee;spent+=washFee;opened++;}
   }
  }
  for(const piece of city.justice?.art||[]){
   if(opened+activeProgramGigs>=targetTotal)break;
   if(piece.entity.destroyed||!piece.layers.length)continue;
   const job=city.justice.requestArtworkCleaning(piece.id);
   if(job){job.program='environment-cleanup';opened++;}
  }
  if(!opened)return null;
  this.lastCleanupProgramAt=city.minute;
  const secretaryName=secretary?.entity?.properties?.name||'Secretaria de Agricultura e Meio Ambiente';
  this.cleanupProgram={startedAt:city.minute,secretaryId:secretary?.id??null,secretaryName,opened,spent,unemploymentRate:Math.round(cond.unemploymentRate*100),cleanlinessScore:cond.clean.score};
  city.history.record('politics',`${secretaryName} lançou programa emergencial de faxina urbana com ${opened} bicos pagos pelo tesouro.`,[...(secretary?.accountId?[secretary.accountId]:[]),'treasury'],{kind:'environment-cleanup-program',opened,spent,unemploymentRate:cond.unemploymentRate,cleanlinessScore:cond.clean.score,minute:city.minute});
  city.log(`${secretaryName} (Meio Ambiente) lançou programa de faxina urbana: ${opened} bicos abertos para limpeza da cidade e renda temporária.`,'politics',secretary?[secretary.id]:[],{kind:'environment-cleanup-program',opened,spent});
  return this.cleanupProgram;
 }
 postNeededWork(){
  migrateLegacyGardens(this);
  const city=this.city;if(!city.citizens.some(c=>!c.entity.destroyed&&city.society.isAdult(c)&&!c.jobId&&!c.businessIds.length&&!city.politics.officeHolder(c)))return;
  let posted=0;
  const washReady=city.buildings.some(wb=>vehicleWashReady(city,wb));
  for(const b of city.buildings){
   if(posted>=4)break;if(b.entity.destroyed||!b.active)continue;
   if(b.constructionKind==='open-air'){if(b.type==='park'&&mowPoint(city,b,this.jobs)&&(city.accounts.get('treasury')?.balance||0)>=this.quote(b.id,'garden','treasury')*2&&this.createGardenOrder('treasury',b.id))posted++;continue;}
   const dirtyInterior=(b.feces?.size||0)>0||(b.litter||0)>0||Number.isFinite(b.cleanliness)&&b.cleanliness<50;
   const x=Math.floor(b.door.x),y=Math.floor(b.door.y);let dirtyFrontage=false;
   for(let dy=-3;dy<=3&&!dirtyFrontage;dy++)for(let dx=-3;dx<=3;dx++){const pile=city.sanitation.streetFeces.get(`${x+dx},${y+dy}`);if(pile?.amount&&!pile.jobId&&Math.hypot(dx,dy)<=3){dirtyFrontage=true;break;}}
   const tenant=b.units?.find(u=>u.tenantId&&city.accounts.has(u.tenantId))?.tenantId,owner=b.ownerId!=null?city.society.citizen(b.ownerId)?.accountId:b.municipal?'treasury':b.accountId;
   if(dirtyInterior&&this.createCleaningOrder(tenant||owner,b.id,{scope:'interior'})){posted++;continue;}
   if(dirtyFrontage&&this.createCleaningOrder(owner,b.id,{scope:'frontage'})){posted++;continue;}
   if((b.repairNeeded||b.condition<70)&&this.createRepairOrder(owner,b.id)){posted++;continue;}
   if(owner&&owner!=='treasury'&&(this.gardenPoint(b)||mowPoint(city,b,this.jobs))&&(city.accounts.get(owner)?.balance||0)>=this.quote(b.id,'garden',owner)*3&&this.createGardenOrder(owner,b.id)){posted++;continue;}
   const dirtyFleet=[...(city.vehicles?.units?.values()||[])].find(v=>(v.possessorAccountId||v.ownerAccountId)===b.accountId&&!v.boatClass&&freeWashVehicle(v)&&dirtVisual(v).level>=(washReady?58:35));
   if(dirtyFleet&&(city.accounts.get(b.accountId)?.balance||0)>=this.quote(b.id,'vehicle-wash',b.accountId)*2&&this.createVehicleWashOrder(b.accountId,b.id,dirtyFleet.id)){posted++;continue;}
  }
  for(const c of city.citizens){
   if(posted>=6)break;if(c.entity.destroyed||!city.society.isAdult(c)||!c.homeUnitId)continue;
   const home=city.building(city.units.get(c.homeUnitId)?.buildingId);if(!home||home.entity.destroyed)continue;
   const floor=city.welfare?.subsistenceFloor?.(c)||0;
   if((c.needs.hygiene<65||c.needs.leisure<60)&&c.balance>=floor*2+this.quote(home.id,'household-care',c.accountId)&&this.createHouseholdCareOrder(c.accountId,home.id)){posted++;continue;}
   const wornEquip=Object.values(c.equipment||{}).some(item=>item&&Number.isFinite(item.condition)&&item.condition<70)||city.vehicles?.units?.values&&[...city.vehicles.units.values()].some(v=>v.ownerAccountId===c.accountId&&v.active&&!v.scrapped&&(v.condition??100)<70);
   if(wornEquip&&c.balance>=floor*2+this.quote(home.id,'equipment-repair',c.accountId)&&this.createEquipmentRepairOrder(c.accountId,home.id)){posted++;continue;}
   const dirtyVehicle=[...(city.vehicles?.units?.values()||[])].find(v=>v.ownerAccountId===c.accountId&&!v.boatClass&&freeWashVehicle(v)&&dirtVisual(v).level>=(washReady?58:40));
   if(dirtyVehicle&&c.balance>=floor*2+this.quote(home.id,'vehicle-wash',c.accountId)&&this.createVehicleWashOrder(c.accountId,home.id,dirtyVehicle.id))posted++;
  }
  for(const piece of city.justice?.art||[]){if(posted>=4)break;if(piece.entity.destroyed||!piece.layers.length||city.minute-(piece.lastDefacedAt??city.minute)<(piece.support?.kind==='street-graffiti'?3*1440:60))continue;if(city.justice.requestArtworkCleaning(piece.id))posted++;}
 }
 updateMinute(){
  const city=this.city;for(const job of this.jobs)if(job.artwork?.kind==='flags')job.artwork.kind='banner';if(city.profileDiagnostics)this.lastSpontaneousArtworkProfile=null;
  updateAdvertising(this);
  this.postSpontaneousArtwork();
  if(city.minute%30===0&&city.hour>=7&&city.hour<20){if(city.minute%60===0){this.postNeededWork();this.runEnvironmentCleanupProgram();}postServiceDemand(this);}
  if(city.minute%15===0&&city.hour>=8&&city.hour<16)postResaleConsignmentGigs(city);
  const dispatchInterval=city.fastForward?(city.fastForward2?12:6):3;
  let dispatchSearchBudget=city.fastForward?2:3;
  const dispatchStart=(this.dispatchCursor||0)%Math.max(1,this.jobs.length);this.dispatchCursor=(dispatchStart+dispatchSearchBudget)%Math.max(1,this.jobs.length);
  // Dispatch can install/remove art or cancel a reservation before the next
  // order. Rebuild on art changes and check job status at lookup time.
  let occupancy,artRevision,jobCount;
  for(let offset=0;offset<this.jobs.length;offset++){
   const job=this.jobs[(dispatchStart+offset)%this.jobs.length];if(!ACTIVE.has(job.status))continue;
   if(job.kind==='street-resale'){advanceResaleGig(this,job,city.society.citizen(job.workerId));continue;}
   if(job.advertisement&&!(job.wallAccess?.returning&&job.artworkId)){
    if(!occupancy||artRevision!==city.justice.artRevision||jobCount!==this.jobs.length){
     occupancy=surfaceOccupancyIndex(city);artRevision=city.justice.artRevision;jobCount=this.jobs.length;
    }
    if(!advertisementOrderValid(this,job,occupancy)){this.cancel(job,'anunciante, superfície ou proprietário mudou');continue;}
   }
   if(!job.advertisement&&job.artworkFacadeSupport?.kind==='street-graffiti'&&!graffitiSurfaceExists(city,job.artworkFacadeSupport)){this.cancel(job,'parede removida antes de concluir a pintura');continue;}const b=city.building(job.buildingId);if(!b||b.entity.destroyed){this.cancel(job,'imóvel removido');continue;}if(job.serviceEffect&&(city.minute>=job.expiresAt||job.status==='working'&&city.minute-(job.lastProgressAt??job.startedAt)>120)){this.cancel(job,'demanda temporária expirada ou sem acesso ao serviço');continue;}if(job.artworkSupport?.kind==='skybridge'&&(!(city.skybridgeLinksForRevision?.()||[]).some(link=>link.id===job.artworkSupport.linkId)||!b.units.some(unit=>unit.id===job.artworkSupport.unitId))){this.cancel(job,'passarela ou acesso ao prédio removido');continue;}
   let worker=city.society.citizen(job.workerId);
   if(worker&&(worker.entity.destroyed||worker.dead||worker.custody||job.advertisement&&(worker.unconsciousUntil||0)>city.minute||(job.advertisement||job.serviceEffect)&&(worker.informalJobId!==job.id||!worker.task?.startsWith('informal-'))||city.urgentNeed(worker)&&!job.wallAccess?.returning&&!(job.artworkSupport?.kind==='skybridge'&&job.artworkSupport.phase==='returning'))){this.release(job,worker);worker=null;}
   if(!ACTIVE.has(job.status))continue;
   if(job.kind==='vehicle-wash'){const targetV=city.vehicles?.units?.get(job.vehicleId);if(!targetV?.active||targetV.scrapped||dirtVisual(targetV).level<5||(targetV.washerId&&targetV.washerId!==worker?.id)||targetV.driverId||targetV.mechanicId||targetV.paintJobId||targetV.washJobId){this.cancel(job,'veículo indisponível ou já limpo');continue;}job.point={x:targetV.x,y:targetV.y};}
   if(!worker){if(city.hour<7||city.hour>=20||city.minute%dispatchInterval!==job.id%dispatchInterval||dispatchSearchBudget<=0)continue;dispatchSearchBudget--;const candidates=this.candidates(job);job.availableCandidates=job.availableCandidatePool??candidates.length;worker=candidates[0];if(!worker)continue;
    const goal=job.artworkSupport?b.door:['gardening','art-cleaning','art-installation','art-removal','public-cleaning','vehicle-wash'].includes(job.kind)?job.point:job.scope==='frontage'?this.frontagePoint(b):b.door;if(!goal)continue;const path=job.artworkSupport&&worker.indoorLocation?.buildingId===b.id?[]:city.findPath(worker.entity,goal);if(path===null)continue;
    job.workerId=worker.id;job.status='working';job.startedAt=city.minute;worker.informalJobId=job.id;city.furniture?.release(worker);worker.task=job.serviceEffect==='production'&&b.constructionKind==='open-air'?'informal-frontage':job.kind==='gardening'?'informal-gardening':job.artworkSupport?'informal-service':job.kind==='art-installation'?'informal-art-installation':job.scope==='interior'?'informal-service':'informal-frontage';worker.targetId=job.artworkSupport||job.scope==='interior'?b.id:null;worker.path=path;worker.servicePaid=null;const label=job.kind==='repair'?'um reparo':job.kind==='gardening'?'um serviço de jardinagem':job.kind==='art-installation'?'uma instalação artística':job.kind==='art-removal'?'uma retirada de obra de arte':job.kind==='art-cleaning'?'uma limpeza de arte':job.kind==='public-cleaning'?'uma faxina pública':job.kind==='vehicle-wash'?'uma lavagem de veículo':'uma faxina';city.history.record('service',`${worker.entity.properties.name} aceitou ${label} em ${b.entity.properties.name}.`,[job.payerAccountId,worker.accountId,b.accountId],{kind:'gig-accepted',gigId:job.id,buildingId:b.id,citizenIds:[worker.id],scope:job.scope,service:job.kind,amount:job.fee,minute:city.minute});city.log(`${worker.entity.properties.name} aceitou o bico #${job.id}.`,'work',[worker.id],{kind:'gig-accepted',gigId:job.id,buildingId:b.id,service:job.kind,amount:job.fee});
   }
   if(job.artworkSupport?.kind==='skybridge'){
    const support=job.artworkSupport,link=(city.skybridgeLinksForRevision?.()||[]).find(item=>item.id===support.linkId);if(!link){this.cancel(job,'passarela removida antes de concluir o trabalho');continue;}
    if(support.phase==='returning'){if(worker.skybridgeTransit||worker.indoorLocation||worker.skybridgeZ>0||worker.path.length||Math.hypot(worker.entity.x-b.door.x,worker.entity.y-b.door.y)>.8)continue;job.progress=job.required;}
    else{
     if(worker.skybridgeTransit?.phase==='crossing'&&worker.skybridgeId===link.id&&worker.skybridgeZ>0&&!worker.indoorLocation){worker.skybridgeTransit=null;worker.path=[{x:job.point.x,y:job.point.y,z:link.height,skybridgeId:link.id}];worker.action='Atravessando a passarela até a obra';continue;}
     if(worker.skybridgeTransit||worker.indoorLocation||worker.skybridgeZ<=0||worker.skybridgeId!==link.id||worker.path.length||Math.hypot(worker.entity.x-job.point.x,worker.entity.y-job.point.y,(worker.skybridgeZ||0)-link.height)>.2)continue;
    }
   }else if(job.artworkSupport){const location=worker.indoorLocation;if(!location||location.buildingId!==b.id||location.path?.length)continue;if(job.artworkSupport.kind==='roof-terrace'?location.targetRoomType!=='roof_terrace':location.unitId!==job.unitId)continue;if(!job.artworkSupport.cleaning&&Math.hypot(location.position.x-job.point.x,location.position.y-job.point.y,(location.position.z||0)-job.point.z)>.2)continue;
   }else if(['gardening','art-cleaning','art-installation','art-removal','public-cleaning','vehicle-wash'].includes(job.kind)){
    const reach=job.kind==='vehicle-wash'?1.5:.4;
    if(Math.hypot(worker.entity.x-job.point.x,worker.entity.y-job.point.y)>reach||worker.path.length)continue;
    if(job.kind==='vehicle-wash'){const tv=city.vehicles?.units?.get(job.vehicleId);if(tv)tv.washerId=worker.id;}
   }else if(job.serviceEffect==='production'&&b.constructionKind==='open-air'){
    if(worker.indoorLocation||worker.path.length)continue;
   }else if(job.scope==='interior'){
    const room=city.units.get(job.unitId);if(!room){this.cancel(job,'cômodo removido');continue;}
    if(!activityRoomReady(city,worker,b,room,room.roomType))continue;
   }else{
    const goal=this.frontagePoint(b);if(!goal||Math.hypot(worker.entity.x-goal.x,worker.entity.y-goal.y)>.4||worker.path.length)continue;
   }
   if(job.advertisement&&(job.artworkFacadeSupport.floor||0)>0){
    const access=job.wallAccess??={surface:job.artworkFacadeSupport};
    if(!reachUpperGraffiti(city,worker,access,{purpose:'advertisement'})){
     if(access.accessFailed)this.cancel(job,'a escalada para instalar o anúncio foi interrompida');
     continue;
    }
   }
   if(job.serviceEffect&&!serviceWork(this,job,b,worker))continue;
   job.lastProgressAt=city.minute;
   if(job.serviceEffect){job.contributions??={};job.contributions[worker.id]=(job.contributions[worker.id]||0)+1;}
   if(job.artworkSupport?.phase!=='returning'&&!job.wallAccess?.returning)job.progress+=job.kind==='art-installation'?Math.max(.5,1+(worker.skills?.artistic||0)/80):1;
   if(job.kind==='art-cleaning'){const art=city.justice.art.find(a=>a.id===job.artId),layer=art?.layers?.find(l=>l.id===job.layerId);if(layer)layer.cleaningProgress=Math.min(1,job.progress/Math.max(1,job.required||18));}
   worker.action=GIG_SERVICES[job.kind]?`Prestando serviço: ${gigServiceLabel(job)}`:job.artworkSupport?.phase==='returning'?'Voltando pela passarela após o serviço':job.kind==='repair'?'Fazendo pequeno reparo':job.kind==='equipment-repair'?'Reparando equipamento do morador':job.kind==='vehicle-wash'?'Lavando veículo':'household-care'===job.kind?'Prestando cuidados domiciliares':job.kind==='gardening'?(job.point?.mowOnly?'Aparando a grama e o mato':'Plantando no jardim'):job.kind==='art-installation'?(job.advertisement?(job.advertisement.format==='graffiti'?'Pintando pichação publicitária':job.advertisement.format==='banner'?'Instalando faixa publicitária':'Colando anúncio'):'Criando arte urbana'):job.kind==='art-removal'?'Retirando obra de arte':job.kind==='art-cleaning'?'Limpando obra urbana':job.kind==='public-cleaning'?'Limpando via pública (programa ambiental)':job.scope==='frontage'?'Limpando a frente do imóvel':'Fazendo faxina informal';city.economy.practice(worker,GIG_SERVICES[job.kind]?.skill||(job.kind==='repair'?'construction':job.kind==='equipment-repair'?'maintenance':job.kind==='household-care'?'care':job.kind==='gardening'?'agriculture':job.kind==='art-installation'?'artistic':'cleaning'));
   if(job.progress<job.required)continue;
   if(job.kind==='art-installation'&&!job.artworkId){
    if(!advertisementFundsReady(this,job)){this.cancel(job,'cotação de material excedeu a verba reservada');continue;}
    if(!this.consumeArtworkMaterial(job)){this.release(job,worker);job.waitingReason=`Aguardando material ou verba para ${job.artworkMaterial.good}`;continue;}
    const piece=city.justice.createArtwork({narrative:job.artwork.narrative,kind:job.artwork.kind,message:job.artwork.message,creatorId:worker.id,subjectId:job.artwork.subjectId,sponsorId:job.artwork.sponsorId,sponsorAccountId:job.payerAccountId,purpose:job.artwork.purpose,buildingId:job.advertisement?job.artworkFacadeSupport.buildingId??null:b.id,x:job.point.x,y:job.point.y,support:job.artworkSupport||job.artworkFacadeSupport,truth:job.artwork.truth,commercial:job.artwork.commercial,partyId:job.artwork.partyId,color:job.artwork.color?parseInt(String(job.artwork.color).replace('#',''),16):0xc9b979,materialUsed:job.artwork.materialUsed});
    if(!piece){this.cancel(job,'não foi possível instalar a obra encomendada');continue;}job.artworkId=piece.id;finishAdvertisement(this,job,piece);city.justice.registerArtworkDefamation(piece);
   }
   if(job.wallAccess&&!job.wallAccess.returning){
    job.wallAccess.returning=true;worker.climbing.phase='down';worker.action='Descendo da parede após instalar o anúncio';continue;
   }
   if(job.artworkSupport?.kind==='skybridge'&&job.artworkSupport.phase!=='returning'){
    const support=job.artworkSupport,link=(city.skybridgeLinksForRevision?.()||[]).find(item=>item.id===support.linkId),point=support.endpoint==='end'?link?.end:link?.start;if(!link||!point){this.cancel(job,'conexão da passarela removida antes do retorno');continue;}
    support.phase='returning';worker.path=[{x:point.x,y:point.y,z:link.height,skybridgeId:link.id},{x:point.x,y:point.y,z:link.height,skybridgeExit:{buildingId:support.buildingId,unitId:support.unitId,linkId:link.id,endpoint:support.endpoint}}];worker.targetId=support.buildingId;worker.action='Voltando pela passarela à saída do prédio';continue;
   }
   if(job.kind==='art-removal'&&!city.justice.art.some(a=>a.id===job.artId&&!a.entity.destroyed)){this.cancel(job,'obra já retirada ou destruída');continue;}
   if(job.kind==='art-cleaning'&&!city.justice.canCompleteArtworkCleaning(job)){this.cancel(job,'a camada ou a obra mudou antes da limpeza');continue;}
   if(job.serviceEffect&&!finishService(this,job,b)){this.cancel(job,'o serviço deixou de ser necessário');continue;}
   if(job.kind==='cleaning'||!job.kind)this.clean(job,b);else if(job.kind==='public-cleaning')this.cleanPublic(job,b);else if(job.kind==='vehicle-wash'){const tv=city.vehicles?.units?.get(job.vehicleId);if(!tv?.active||tv.scrapped){this.cancel(job,'veículo indisponível');continue;}if(tv.washerId===worker.id)tv.washerId=null;cleanVehicle(city,tv,{method:'gig',soap:true,buildingId:b.id,buildingName:b.entity.properties.name,workerId:worker.id,price:job.fee});}else if(job.kind==='repair'){b.condition=Math.min(100,(b.condition||0)+35);b.repairNeeded=b.condition<70;}else if(job.kind==='household-care'){const payer=city.accounts.get(job.payerAccountId);if(payer?.needs){payer.needs.hygiene=Math.min(100,(payer.needs.hygiene||0)+8);payer.needs.leisure=Math.min(100,(payer.needs.leisure||0)+8);}}else if(job.kind==='equipment-repair'){const payer=city.accounts.get(job.payerAccountId);for(const item of Object.values(payer?.equipment||{}))if(item&&Number.isFinite(item.condition)&&item.condition<100)item.condition=Math.min(100,item.condition+40);for(const v of city.vehicles?.units?.values?.()||[])if(v.ownerAccountId===job.payerAccountId&&v.active&&!v.scrapped&&(v.condition??100)<100)v.condition=Math.min(100,(v.condition??100)+40);}else if(job.kind==='gardening'){if(job.point?.mowOnly){const mowRadius=b.type==='park'?Math.max(3.4,Math.max(b.width||3,b.depth||3)*.6):3.2;city.nature?.trimGrass?.(job.point.x,job.point.y,mowRadius,{targetHeight:.16,convertUrban:b.type!=='park'});}else{const planted=plantGarden(city,b,job.point);if(!planted){this.cancel(job,'canteiro ocupado antes do plantio');continue;}city.nature?.trimGrass?.(job.point.x,job.point.y,1.8,{targetHeight:.16,convertUrban:true});}}
   const paid=job.serviceEffect?settleServiceWages(this,job,true):city.transfer(job.accountId,worker.accountId,city.accounts.get(job.accountId)?.balance||0,`Pagamento por bico de ${job.kind||'faxina'}`,{gigId:job.id,buildingId:b.id,scope:job.scope});
   if(['art-cleaning','art-removal'].includes(job.kind)&&!paid){this.cancel(job,'pagamento da limpeza não concluído');continue;}
   if(job.kind==='art-removal'){const piece=city.justice.art.find(a=>a.id===job.artId);if(piece&&!piece.entity.destroyed){piece.entity.destroyed=true;piece.removedAt=city.minute;piece.removalJobId=job.id;city.justice.artRevision++;city.log(`Obra #${piece.id} retirada por equipe contratada.`, 'justice',[worker.id],{kind:'art-removed',artId:piece.id,gigId:job.id});}}
   this.completeJob(job,worker,b,paid);
  }
  if(this.jobs.length>256){const done=this.jobs.filter(j=>!ACTIVE.has(j.status));if(done.length>128)for(const job of done.slice(0,done.length-128))this.jobs.splice(this.jobs.indexOf(job),1);}
 }
 completeJob(job,worker,b,paid,{keepTask=false}={}){
  const city=this.city;
  job.status='completed';job.completedAt=city.minute;job.completedBy=worker.id;if(job.kind==='art-cleaning')city.justice.finishArtworkCleaning(job);this.completed++;worker.informalJobId=null;worker.workCell=null;
  if(!keepTask){worker.task=null;worker.targetId=null;worker.path=[];}
  const label=gigServiceLabel(job);city.history.record('service',`${label} informal concluída em ${b?.entity.properties.name||'imóvel'}.`,[job.payerAccountId,worker.accountId,b?.accountId],{kind:'gig-completed',gigId:job.id,buildingId:job.buildingId,citizenIds:[worker.id],scope:job.scope,service:job.kind||'cleaning',amount:paid?job.fee:0,progress:job.progress});
  city.log(`${worker.entity.properties.name} concluiu um bico de ${label} em ${b?.entity.properties.name||'imóvel'}.`,'work',[worker.id],{kind:'gig-completed',gigId:job.id,buildingId:job.buildingId,accounts:[job.payerAccountId,worker.accountId],amount:job.fee,service:job.kind||'cleaning'});
 }
  cancel(job,reason='cancelado'){
  if(!ACTIVE.has(job.status))return;
  if(job.kind==='street-resale'){cancelResaleGig(this,job,this.city.society.citizen(job.workerId),reason);return;}
  const worker=this.city.society.citizen(job.workerId);this.release(job,worker,{reopen:false});
  if(job.status==='completed')return;
  if(job.serviceEffect)settleServiceWages(this,job);
  const amount=this.city.accounts.get(job.accountId)?.balance||0;if(amount)this.city.transfer(job.accountId,job.payerAccountId,amount,'Estorno de serviço informal',{gigId:job.id,buildingId:job.buildingId});
  job.status='cancelled';job.completedAt=this.city.minute;job.cancelReason=reason;const label=gigServiceLabel(job);this.city.history.record('service',`Bico de ${label} #${job.id} cancelado: ${reason}.`,[job.payerAccountId,job.accountId],{kind:'gig-cancelled',gigId:job.id,buildingId:job.buildingId,scope:job.scope,service:job.kind||'cleaning',minute:this.city.minute});this.city.log(`Bico de ${label} #${job.id} cancelado: ${reason}.`,'work',worker?[worker.id]:[],{kind:'gig-cancelled',gigId:job.id,buildingId:job.buildingId});
 }
}
