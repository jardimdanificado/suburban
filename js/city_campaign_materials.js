import {headquartersAccount} from './city_party_headquarters.js?v=wardrobe-expansion-1';
import {ROAD_TILES,tileAt,isRoadAt} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {buildingFacadeBannerSupport} from './city_building_geometry.js?v=banner-placement-2';
import {planPropertyFlags,maintainPropertyFlags} from './city_campaign_property.js';
import {advertisementSurfaces,advertisementSurfaceExists,advertisementSurfaceAvailable,advertisementOwners} from './city_advertising_surfaces.js';
import {wallPosterSupport} from './city_wall_posters.js';
import {reachUpperGraffiti,clearWallClimbing} from './city_graffiti_access.js';
import {initializeBodyMetrics} from './city_body_metrics.js';
import {campaignPortraitPose} from './city_campaign_pose.js';
import {availableAdvertisingPamphlets} from './city_advertising.js';
import {surfaceOccupancyIndex} from './city_surface_occupancy.js';
import {CAMPAIGN_FORMATS,campaignFormat,campaignFormatOrDefault,campaignMaterialData} from './city_campaign_formats.js';
const blocked=new Set(['vote','research','interview','council-session','care','caregiving','food','provisions','water','health','energy','toilet','workmeal','construction','work','manage']);
const live=c=>!!c?.entity&&!c.entity.destroyed;
export const POSTER_DISPATCH_MINUTES=15;
const CAMPAIGN_KINDS=['poster','pamphlet','flag','banner','paint'];
const EXCLUDED_BUILDING_TYPES=new Set(['townhall','council_chamber','mint']);
const pendingCampaignStock=(missions,shopId,good)=>missions.filter(m=>['assigned','active'].includes(m.status)&&m.stage==='pickup'&&m.shopId===shopId&&m.good===good).reduce((total,m)=>total+m.quantity,0);
function shopUnitPrice(city,party,good,shop,hq){
  if(shop===hq)return 0;
  if(good==='tinta')return city.paint.quote(shop,party.flag.background);
  return Math.ceil(Math.max(city.economy.goods[good].price,shop.importedUnitPrice?.[good]||0,shop.importedUnitPrice?.[good]?shop.inventoryUnitCost?.[good]||0:0));
}
function propertyBuildingOptions(city,decorations,kind){
  return city.buildings.filter(b=>b.active&&!b.entity.destroyed&&!b.municipal&&!EXCLUDED_BUILDING_TYPES.has(b.type)&&(kind==='poster'||!b.campaignPaint&&!decorations.some(d=>d.buildingId===b.id&&!d.entity.destroyed)));
}
function minPermissionFeeFor(city,options){
  let min=Infinity;
  for(const b of options){
    const permissionFee=city.currency.price(300+b.width*b.depth*30);
    if(permissionFee<min)min=permissionFee;
  }
  return min;
}
function posterOwnerController(city,accountId){
  if(accountId==='treasury')return null;
  const holder=city.accounts.get(accountId);
  const controller=holder?.entity?.properties?.citizen?holder:holder?.active&&!holder.municipal&&holder.entity?.properties?.cityBuilding?city.society.citizen(holder.ownerId):null;
  return live(controller)&&!controller.dead?controller:null;
}
function posterPermissionValid(city,destination){
  const building=city.building(destination.buildingId);if(!building?.active||building.municipal||building.entity.destroyed)return false;
  const expected=destination.permissionOwners;
  // Existing saved contracts keep their original whole-property authorization.
  if(!expected)return city.accounts.has(destination.ownerAccountId)&&building.units.every(u=>u.ownerId===destination.ownerAccountId);
  const owners=advertisementOwners(city,destination.support);
  return expected.length>0&&owners.length===expected.length&&owners.every(owner=>expected.some(prior=>prior.accountId===owner.accountId&&prior.share===owner.share&&posterOwnerController(city,owner.accountId)?.id===prior.controllerId));
}
function candidateAppearanceSnapshot(candidate,seed){
  const render=candidate.entity?.properties?.render||{},metrics=initializeBodyMetrics({id:candidate.id,bodyHeightCm:candidate.bodyHeightCm,bodyWeightKg:candidate.bodyWeightKg,bodyMetricsSeed:candidate.bodyMetricsSeed},seed);
  return {id:candidate.id,skinColor:candidate.skinColor??render.color??0xe8e8e8,bodyHeightCm:metrics.bodyHeightCm,bodyWeightKg:metrics.bodyWeightKg,bodyMetricsSeed:metrics.bodyMetricsSeed,render:{color:render.color??candidate.skinColor??0xe8e8e8,size:render.size??1}};
}
function formatPosterSupport(wall,seed,formatId){
  const support=wallPosterSupport(wall,seed),format=campaignFormat(formatId);if(!support.paper||!format)return support;
  const ratio=format.width/format.height,angle=support.paper.angle,cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle)),height=Math.min(.86,(support.width||.86)*.94/(ratio*cos+sin),(support.height||.86)*.94/(cos+ratio*sin));
  return {...support,paper:{angle,width:height*ratio,height}};
}
export class CityCampaignMaterials {
  constructor(city){this.city=city;this.missions=[];this.decorations=[];this.nextId=1;this.lastDay=null;}
  posterCrewLimit(candidateCount){
    const adults=this.city.citizens.filter(c=>live(c)&&!c.dead&&this.city.society.isAdult(c)).length;
    return Math.max(2,Math.ceil(adults/Math.max(1,candidateCount)/4));
  }
  demand(good){const p=this.city.politics,e=p.active,preparing=p.nextElectionAt!=null&&p.nextElectionAt-this.city.minute<6*1440;if(e?.status!=='campaign'&&!preparing)return 0;const parties=e?.candidates.length||p.parties.filter(p=>p.active).length,panfletos=this.posterCrewLimit(parties)*(15*60/POSTER_DISPATCH_MINUTES)+24;return ({panfletos,bandeiras:Math.max(6,Math.ceil(this.city.citizens.length/100)),faixas:3,tinta:6})[good]*parties||0;}

  fund(n,e){
    const city=this.city,c=city.society.citizen(n.citizenId),party=city.politics.party(n.partyId);if(!live(c))return;
    n.campaignFinance??={received:0,spent:0,donors:[]};
    for(const donor of city.politics.campaigns.sample(party.memberIds.map(id=>city.society.citizen(id)).filter(a=>live(a)&&a.id!==c.id&&a.balance>city.currency.price(8000)),3)){
      const amount=Math.min(city.currency.price(3000),Math.floor((donor.balance-city.currency.price(5000))*.08));if(amount<=0)continue;
      if(city.transfer(donor.accountId,city.politics.partyAccount(party).accountId,amount,'Doação privada de campanha',{electionId:e.id,candidateId:c.id,partyId:party.id})){n.campaignFinance.received+=amount;n.campaignFinance.donors.push({citizenId:donor.id,amount,minute:city.minute});}
    }
  }
  roadside(){
    const city=this.city;
    for(const [key]of [...city.traffic].sort((a,b)=>b[1]-a[1]).slice(0,24)){
      const [x,y]=key.split(',').map(Number);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
        const px=x+dx,py=y+dy;if(!city.walkable(px,py)||ROAD_TILES.has(tileAt(city.world,px,py))||city.occupied.has(`${px},${py}`)||city.development.plots.some(p=>(p.buildingId||p.projectId||p.ownerId!=='treasury')&&px>=p.x&&py>=p.y&&px<p.x+p.width&&py<p.y+p.depth)||this.decorations.some(d=>!d.entity.destroyed&&Math.hypot(d.entity.x-px-.5,d.entity.y-py-.5)<4)||this.missions.some(m=>m.kind==='flag'&&['assigned','active'].includes(m.status)&&Math.hypot(m.destination.x-px-.5,m.destination.y-py-.5)<2))continue;
        return {x:px+.5,y:py+.5};
      }
    }
    return null;
  }
  property(n,kind='paint',{occupancy=null,maxPermissionFee=Infinity,options:precomputedOptions=null,campaignFormat:formatId=null}={}){
    const city=this.city,party=city.politics.party(n.partyId),candidate=city.society.citizen(n.citizenId),consent=new Map();
    const accepts=owner=>{
      if(kind==='poster'&&consent.has(owner.id))return consent.get(owner.id);
      city.politics.initializeCitizen(owner);const affinity=1-city.politics.distance(owner.political.ideology,party.ideology)/2.8,trust=(city.relationships.view(owner,candidate)?.trust??50)/100;
      const accepted=city.random()<=.1+Math.max(0,affinity)*.4+trust*.15;consent.set(owner.id,accepted);return accepted;
    };
    const options=precomputedOptions??propertyBuildingOptions(city,this.decorations,kind);
    for(const b of city.politics.campaigns.sample(options,8)){
      const permissionFee=city.currency.price(300+b.width*b.depth*30);
      if(permissionFee>maxPermissionFee)continue;
      if(kind==='poster'){
        for(const wall of advertisementSurfaces(city,b,{surface:'wall',format:'poster',radius:6,buildingId:b.id,occupancy}).filter(s=>s.buildingId===b.id)){
          const owners=advertisementOwners(city,wall),controllers=owners.map(owner=>posterOwnerController(city,owner.accountId));
          if(!owners.length||controllers.some(owner=>!owner)||!controllers.every(accepts))continue;
          let allocated=0;const permissionOwners=owners.map((owner,index)=>{
            const amount=index===owners.length-1?permissionFee-allocated:Math.floor(permissionFee*owner.share);allocated+=amount;
            return {...owner,controllerId:controllers[index].id,amount};
          });
          const support=formatPosterSupport(wall,this.nextId+n.citizenId+(city.initialSeed||0),formatId),point=support.approach;
          return {x:point.x,y:point.y,rotation:Math.round(support.rotation/(Math.PI/2)),support,buildingId:b.id,ownerId:controllers[0].id,ownerAccountId:owners[0].accountId,permissionFee,permissionOwners};
        }
        continue;
      }
      const account=b.units[0]?.ownerId,owner=city.accounts.get(account);if(!live(owner)||!owner?.entity?.properties.citizen||!b.units.every(u=>u.ownerId===account))continue;
      if(!accepts(owner))continue;
      const support=kind==='banner'?buildingFacadeBannerSupport(b,{isRoadAt:(x,y)=>isRoadAt(city.world,x,y)}):null;if(kind==='banner'&&!support)continue;
      const point=support?.position||b.door;
      return {x:point.x,y:point.y,rotation:support?Math.round(support.rotation/(Math.PI/2)):b.rotation||0,support,buildingId:b.id,ownerId:owner.id,ownerAccountId:account,permissionFee};
    }
    return null;
  }
  plan(e,{candidateId=null,kind:requestedKind=null,campaignFormat:requestedFormat=null,skipKinds=null}={}){
    const city=this.city;if(city.hour<7||city.hour>=22)return;
    const selected=requestedFormat!=null?campaignFormat(requestedFormat):null;
    if(requestedFormat!=null&&!selected||requestedKind&&!CAMPAIGN_KINDS.includes(requestedKind)||selected&&requestedKind&&selected.kind!==requestedKind)return;
    const hour=Math.floor(city.minute/60);if(this.propertyFlagsHour!==hour){this.propertyFlagsHour=hour;planPropertyFlags(city,this,e);}
    const skipped=skipKinds?new Set(skipKinds):null;
    const fee=city.currency.price(600),posterCrewLimit=this.posterCrewLimit(e.candidates.length);
    const reservedStock=new Map(),partyCommitted=new Map();
    for(const m of this.missions){
      if(!['assigned','active'].includes(m.status))continue;
      if(m.stage==='pickup')reservedStock.set(`${m.shopId}:${m.good}`,(reservedStock.get(`${m.shopId}:${m.good}`)||0)+m.quantity);
      const delta=(m.stage==='pickup'?(m.unitPrice||0)*m.quantity+(m.fee||0):0)+(m.materialConsumed?0:m.destination.permissionFee||0);
      partyCommitted.set(m.partyId,(partyCommitted.get(m.partyId)||0)+delta);
    }
    const stock=(shop,good)=>(shop.inventory?.[good]||0)-(reservedStock.get(`${shop.id}:${good}`)||0);
    const businesses=city.economy.businesses.filter(b=>b.active&&!b.entity.destroyed);
    let pool=null,occupancy=null,freeCommercialPamphlets,posterOptions,paintOptions,minPosterFee,minPaintFee,researchSites;
    for(const n of e.candidates){if(candidateId!==null?n.citizenId!==candidateId:city.mayorCampaign?.mode==='play'&&city.mayorCampaign.status==='active'&&n.partyId===city.mayorCampaign.partyId&&(city.mayorCampaign.campaignControl==='manual'||city.mayorCampaign.programReview?.candidateId===n.citizenId))continue;const candidate=city.society.citizen(n.citizenId),party=city.politics.party(n.partyId);if(!live(candidate)||!party?.active)continue;if(n.campaignFinanceDay!==city.day){this.fund(n,e);n.campaignFinanceDay=city.day;}
      const partyBalance=()=>city.politics.partyAccount(party).balance-(partyCommitted.get(party.id)||0);
      if(partyBalance()<fee)continue;
      pool??=city.citizens.filter(c=>live(c)&&!c.dead&&!c.playerControlled&&!c.custody&&!c.informalJobId&&Math.min(c.needs.food,c.needs.water,c.needs.energy,c.needs.toilet)>=25&&!c.indoorLocation&&city.society.isAdult(c)&&!c.campaign&&!c.mobilityTrip&&!c.ridingVehicleId&&!c.researchAssignment&&!c.deliveryId&&!c.cleaningJobId&&!c.workMeal&&!c.conversation&&!blocked.has(c.task)&&!city.urgentNeed(c));
      const availableWorkers=pool.filter(c=>c.id!==candidate.id&&!c.campaign);
      if(!availableWorkers.length)continue;
      const hq=headquartersAccount(city.politics,party);
      const minSupplyUnit=(good,minQty)=>{
        if(hq.door&&stock(hq,good)>=minQty&&(good!=='tinta'||city.paint.available(hq,party.flag.background)>=minQty))return 0;
        if(good==='panfletos'){
          freeCommercialPamphlets??=availableAdvertisingPamphlets(city);
          if(freeCommercialPamphlets<minQty)return null;
        }
        let cheapest=null;
        for(const b of businesses){
          if(stock(b,good)<minQty||(good==='tinta'&&city.paint.available(b,party.flag.background)<minQty))continue;
          const price=shopUnitPrice(city,party,good,b,hq)*minQty;
          if(cheapest===null||price<cheapest)cheapest=price;
        }
        return cheapest;
      };
      const plannedFormats=selected?[selected]:requestedKind?[campaignFormatOrDefault(null,requestedKind)]:CAMPAIGN_KINDS.flatMap(kind=>kind==='poster'?[campaignFormatOrDefault(null,kind)]:CAMPAIGN_FORMATS.filter(row=>row.kind===kind));
      for(const format of plannedFormats){
        const kind=format.kind;
        if(requestedKind&&kind!==requestedKind||skipped?.has(kind))continue;
        const contracts=this.missions.filter(m=>m.electionId===e.id&&m.candidateId===n.citizenId&&m.kind===kind);
        let slots=1;
        if(kind==='poster'){
          const lastInterrupted=n.lastPosterInterruptedAt??Math.max(-Infinity,...contracts.filter(m=>m.status==='interrupted').map(m=>m.interruptedAt??m.startedAt));
          if(city.minute-lastInterrupted<POSTER_DISPATCH_MINUTES)continue;
          slots=posterCrewLimit-contracts.filter(m=>['assigned','active'].includes(m.status)).length;
        }else if(contracts.some(m=>m.requestDay===city.day&&campaignFormatOrDefault(m.campaignFormat,m.kind).id===format.id))continue;
        if(slots<=0)continue;
        const good=format.good,minQty=format.quantity;
        let kindOptions=null,minPermFee=0;
        if(kind==='poster'){
          posterOptions??=propertyBuildingOptions(city,this.decorations,'poster');
          minPosterFee??=minPermissionFeeFor(city,posterOptions);
          kindOptions=posterOptions;minPermFee=minPosterFee;
        }else if(kind==='banner'||kind==='paint'){
          paintOptions??=propertyBuildingOptions(city,this.decorations,'paint');
          minPaintFee??=minPermissionFeeFor(city,paintOptions);
          kindOptions=paintOptions;minPermFee=minPaintFee;
        }else if(kind==='pamphlet'){
          researchSites??=city.politics.getResearch().sites();
          if(!researchSites.length)continue;
        }
        if(kindOptions&&!kindOptions.length)continue;
        for(let slot=0;slot<slots;slot++){
          const minShopCost=minSupplyUnit(good,minQty);
          if(minShopCost===null)break;
          const maxPermFee=partyBalance()-fee-minShopCost;
          if(maxPermFee<minPermFee)break;
          const worker=city.politics.campaigns.sample(availableWorkers.filter(c=>!c.campaign),8).sort((a,b)=>(b.skills.social||0)-(a.skills.social||0))[0];if(!worker)break;
          let destination;
          if(kind==='flag')destination=this.roadside();
          else if(kind==='pamphlet')destination=researchSites[0];
          else{
            if(kind==='poster')occupancy??=surfaceOccupancyIndex(city);
            destination=this.property(n,kind,{occupancy,maxPermissionFee:maxPermFee,options:kindOptions,campaignFormat:format.id});
          }
          if(!destination){if(kind==='flag'||kind==='pamphlet')break;continue;}
          const quantity=kind==='paint'?Math.max(1,Math.ceil(city.building(destination.buildingId).width*city.building(destination.buildingId).depth/6)):format.quantity;
          const hasPaint=s=>good!=='tinta'||city.paint.available(s,party.flag.background)>=quantity;
          const shop=(hq.door&&stock(hq,good)>=quantity&&hasPaint(hq)?hq:null)||businesses.filter(b=>stock(b,good)>=quantity&&hasPaint(b)).sort((a,b)=>Math.hypot(a.door.x-worker.entity.x,a.door.y-worker.entity.y)-Math.hypot(b.door.x-worker.entity.x,b.door.y-worker.entity.y))[0];
          if(!shop)continue;
          if(good==='panfletos'&&shop!==hq){
            freeCommercialPamphlets??=availableAdvertisingPamphlets(city);
            if(freeCommercialPamphlets<quantity)continue;
          }
          const unitPrice=shopUnitPrice(city,party,good,shop,hq),cost=unitPrice*quantity+fee+(destination.permissionFee||0);
          if(partyBalance()<cost)continue;
          const path=city.findPath(worker.entity,shop.door);if(path===null)continue;
          const mission={...campaignMaterialData(city,e,n,{campaignFormat:format.id}),id:this.nextId++,electionId:e.id,requestDay:city.day,candidateId:n.citizenId,candidateName:n.name,partyId:n.partyId,partyNumber:party.number,workerId:worker.id,shopId:shop.id,kind,good,quantity,unitPrice,fee,destination,status:'assigned',stage:'pickup',startedAt:city.minute,until:Math.min(e.voteAt,city.minute+240),paid:0,docIds:[]};
          this.missions.push(mission);
          reservedStock.set(`${shop.id}:${good}`,(reservedStock.get(`${shop.id}:${good}`)||0)+quantity);
          partyCommitted.set(party.id,(partyCommitted.get(party.id)||0)+cost);
          if(good==='panfletos'&&shop!==hq)freeCommercialPamphlets=null;
          if(kind==='poster')occupancy?.add?.('campaign',mission,mission.destination?.support);
          worker.campaign={type:'paid',missionId:mission.id,campaignFormat:format.id,electionId:e.id,candidateId:n.citizenId,partyId:n.partyId,partyNumber:party.number,partyFlag:party.flag,speechColor:party.flag.background,flag:null,until:mission.until,destination};worker.path=path;worker.task='campaign';worker.targetId=shop.id;worker.action=`Indo retirar ${format.label.toLocaleLowerCase('pt-BR')} de campanha`;
          mission.eventId=city.politics.campaigns.event(e,`${n.name} (${mission.candidateNumber}) contratou ${worker.entity.properties.name}: ${format.label.toLocaleLowerCase('pt-BR')}, ${kind==='pamphlet'?'distribuição de impressos':kind==='poster'?'parede autorizada':kind==='flag'?'à beira da estrada':'fachada autorizada'}.`,'campaign-contract',[n.citizenId,worker.id],{missionId:mission.id,campaignFormat:format.id,partyId:party.id,partyNumber:party.number,good,quantity,shopId:shop.id,buildingId:destination.buildingId}).id;
        }
      }
    }
    while(this.missions.length>128){const i=this.missions.findIndex(m=>!['assigned','active'].includes(m.status)&&!(m.kind!=='poster'&&m.requestDay===city.day));if(i<0)break;this.missions.splice(i,1);}
  }
  release(c,reason){const mission=this.missions.find(m=>m.id===c.campaign?.missionId);if(mission?.wallAccess&&c.climbing?.owner==='installation')clearWallClimbing(c);if(mission?.stage==='descending'&&mission.materialConsumed){this.completeInstallation(c,mission);return;}if(mission&&['assigned','active'].includes(mission.status)){mission.status='interrupted';mission.reason=reason;mission.interruptedAt=this.city.minute;if(mission.kind==='poster'){const election=this.city.politics.active,nomination=election?.id===mission.electionId?election.candidates.find(n=>n.citizenId===mission.candidateId):null;if(nomination)nomination.lastPosterInterruptedAt=this.city.minute;}}c.campaign=null;if(c.task==='campaign'){c.task=null;c.path=[];c.targetId=null;}}
  completeInstallation(c,m){m.status='completed';m.completedAt=this.city.minute;c.campaign=null;if(c.task==='campaign'){c.task=null;c.path=[];c.targetId=null;if(!c.dead&&!c.custody&&(c.unconsciousUntil||0)<=this.city.minute)c.action='Serviço de campanha concluído';}}
  work(c){
    const city=this.city,e=city.politics.active,m=this.missions.find(m=>m.id===c.campaign?.missionId),n=e?.candidates.find(n=>n.citizenId===m?.candidateId),candidate=city.society.citizen(m?.candidateId);
    if(!m||!n||!live(candidate)||e.id!==m.electionId||e.status!=='campaign'||city.minute>=m.until||!live(c)||c.dead||c.custody||(c.unconsciousUntil||0)>city.minute||city.urgentNeed(c)||Math.min(c.needs.food,c.needs.water,c.needs.energy,c.needs.toilet)<25){this.release(c,'Campanha encerrada ou trabalhador indisponível');return;}
    const party=city.politics.party(m.partyId);if(!party?.active){this.release(c,'Partido indisponível');return;}
    if(m.stage==='descending'){
      if(!reachUpperGraffiti(city,c,m.wallAccess,{purpose:'campaign'})){if(m.wallAccess.accessFailed)this.release(c,'A descida da parede foi interrompida');return;}
      this.completeInstallation(c,m);return;
    }
    if(m.kind==='poster'){
      const support=m.destination.support;
      if(!posterPermissionValid(city,m.destination)||!advertisementSurfaceExists(city,support)||!advertisementSurfaceAvailable(city,support,{format:'poster',campaignMissionId:m.id})||!city.walkable(Math.floor(m.destination.x),Math.floor(m.destination.y))){this.release(c,'A parede ou a autorização do cartaz deixou de ser válida');return;}
    }
    c.campaignInventory??={};
    if(m.stage==='pickup'){
      const shop=city.building(m.shopId)||city.accounts.get(m.shopId),cost=m.quantity*m.unitPrice;
      if(!shop?.active||shop.entity?.destroyed||Math.hypot(c.entity.x-shop.door.x,c.entity.y-shop.door.y)>1.5||shop.inventory[m.good]<m.quantity||(m.good==='tinta'&&city.paint.available(shop,party.flag.background)<m.quantity)||city.politics.partyAccount(party).balance<cost+m.fee+(m.destination.permissionFee||0)){this.release(c,'Fornecedor, material ou pagamento indisponível');return;}
      const route=city.findPath(c.entity,m.destination);if(route===null){this.release(c,'Sem rota para instalação ou propaganda');return;}
      if(!city.transfer(city.politics.partyAccount(party).accountId,shop.accountId,cost,'Serviço: Material de campanha',{electionId:e.id,missionId:m.id,good:m.good,quantity:m.quantity,buildingId:shop.id}))return;
      city.paint.discard(shop,m.good,m.quantity,m.good==='tinta'?party.flag.background:null);shop.inventory[m.good]-=m.quantity;city.economy.recordGoods('campaign-pickup',m.good,m.quantity,shop.id,null);m.paid+=cost;n.campaignFinance.spent+=cost;
      const format=campaignFormatOrDefault(m.campaignFormat,m.kind);
      m.campaignFormat=format.id;
      m.materialData??={...campaignMaterialData(city,e,n,{campaignFormat:format.id}),candidateSkinColor:candidate.skinColor??candidate.entity?.properties?.render?.color??null,candidateClothingColor:candidate.wardrobe?.[candidate.wearingIndex]?.color??null,candidateAppearance:candidateAppearanceSnapshot(candidate,city.initialSeed??0),producerId:shop.id,producerName:shop.entity?.properties?.name||shop.name||party.name,printerName:shop.entity?.properties?.name||shop.name||party.name,contractorAccountId:city.politics.partyAccount(party).accountId,contractorName:party.name,printRun:m.quantity,printedAt:city.minute};
      m.materialData.candidatePose={...campaignPortraitPose({...m.materialData,id:m.id,candidatePose:null})};
      if(m.kind==='poster')city.publications.loseStock(shop,m.good,m.quantity);
      if(m.kind==='pamphlet')for(let i=0;i<m.quantity;i++){
        const data=m.materialData,slate=data.slate.map(row=>`${row.candidateRole==='vereador'?'Vereador':'Prefeito'}: ${row.candidateName}, número ${row.candidateNumber}`).join('; '),program=data.promises.map(pr=>pr.title).join('; '),text=format.id==='colinha'?`${format.label}: ${slate||`${data.cargo}: ${data.candidateName}, número ${data.candidateNumber}`}.`:`${format.label}: ${data.candidateName}, ${data.cargo}, número ${data.candidateNumber}, ${data.partyName}.${data.viceName?` Vice: ${data.viceName}.`:''}${data.slogan?` ${data.slogan}.`:''}${program?` Propostas: ${program}.`:''}`;
        const doc=city.publications.takeStock(shop,c,'panfletos'),event=city.history.record('government',text,[candidate.accountId],{kind:'campaign-leaflet',campaignFormat:format.id,campaignMaterial:m.materialData,electionId:e.id,candidateId:n.citizenId,partyId:party.id,partyNumber:party.number,missionId:m.id});
        doc.campaignMaterial={...data,formatWidth:format.width,formatHeight:format.height,sides:format.sides,panels:format.panels,shape:format.shape};
        city.publications.write(doc.id,c.id,{eventId:event.id,type:'propaganda'});doc.title=`${format.label}: ${data.candidateName} · ${data.candidateNumber}`;doc.sealed=true;m.docIds.push(doc.id);
      }
      else c.campaignInventory[m.good]=(c.campaignInventory[m.good]||0)+m.quantity;
      if(!city.transfer(city.politics.partyAccount(party).accountId,c.accountId,m.fee,'Serviço: Propaganda eleitoral contratada',{electionId:e.id,missionId:m.id,workerId:c.id}))return;
      m.paid+=m.fee;n.campaignFinance.spent+=m.fee;m.stage='outreach';m.status='active';c.path=route;c.targetId=m.destination.buildingId??null;c.action='Levando material para campanha';return;
    }
    if(Math.hypot(c.entity.x-m.destination.x,c.entity.y-m.destination.y)>1.5){this.release(c,'Deslocamento interrompido');return;}
    if(m.kind==='pamphlet'){
      const format=campaignFormatOrDefault(m.campaignFormat,m.kind),doc=city.publications.documents.get(m.docIds.find(id=>{const doc=city.publications.documents.get(id);return doc&&!doc.lost&&doc.ownerAccountId===c.accountId;}));
      if(!doc){this.completeInstallation(c,m);return;}
      c.action=`Distribuindo ${format.label.toLocaleLowerCase('pt-BR')} de ${n.name} · ${m.candidateNumber??party.number}`;if(city.minute-(m.lastContactAt??-Infinity)<10)return;m.lastContactAt=city.minute;
      const listeners=city.citizens.filter(v=>live(v)&&!v.indoorLocation&&v.id!==c.id&&city.society.isAdult(v)&&!m.recipientIds?.includes(v.id)&&Math.hypot(v.entity.x-c.entity.x,v.entity.y-c.entity.y)<=3);
      const voter=listeners[Math.floor(city.random()*listeners.length)];if(voter){
        city.politics.initializeCitizen(voter);m.recipientIds??=[];m.recipientIds.push(voter.id);
        city.publications.move(doc,voter.accountId);city.publications.read(doc.id,voter.id);m.distributedCount=(m.distributedCount||0)+1;
        city.politics.campaigns.event(e,`${c.entity.properties.name} entregou ${format.label.toLocaleLowerCase('pt-BR')} de ${n.name} a ${voter.entity.properties.name}.`,'campaign-material-delivered',[n.citizenId,c.id,voter.id],{missionId:m.id,publicationId:doc.id,campaignFormat:format.id,recipientId:voter.id,partyId:party.id});
        const relation=city.relationships.view(voter,c),affinity=1-city.politics.distance(voter.political.ideology,party.ideology)/2.8,quality=Math.max(.02,Math.min(.9,.15+(c.skills.social||0)/200+affinity*.2+((relation?.trust??50)-50)/250-(voter.political.criticalSense??.5)*.15));
        if(city.random()<quality){city.politics.campaigns.hearPromises(voter,n,e,'Conversa com propagandista contratado');city.politics.remember(voter,{kind:'paid-canvassing',electionId:e.id,candidateId:n.citizenId,partyId:party.id,effect:quality*4,promiseKey:`canvassing:${e.id}:${n.citizenId}:${voter.id}`,description:`Conversou com ${c.entity.properties.name} sobre ${n.name}, número ${party.number}.`});}
      }
      if((m.distributedCount||0)>=m.docIds.length)this.completeInstallation(c,m);return;
    }
    if(m.kind==='poster'&&m.destination.support.floor>0){
      m.wallAccess??={surface:m.destination.support};
      if(!reachUpperGraffiti(city,c,m.wallAccess,{purpose:'campaign'})){if(m.wallAccess.accessFailed)this.release(c,'Não foi possível alcançar a parede do cartaz');return;}
    }
    m.installationLabor=(m.installationLabor||0)+1;c.action=m.kind==='paint'?'Pintando fachada contratada':'Instalando propaganda contratada';if(m.installationLabor<(m.kind==='paint'?30:12))return;
    const building=city.building(m.destination.buildingId);
    if(building&&(m.kind==='poster'?!posterPermissionValid(city,m.destination):!building.active||building.entity.destroyed||!building.units.every(u=>u.ownerId===m.destination.ownerAccountId))){this.release(c,'A autorização do imóvel deixou de ser válida');return;}
    if(m.kind==='poster'&&(c.campaignInventory[m.good]||0)<m.quantity){this.release(c,'Material não está com o instalador');return;}
    if(m.destination.permissionFee){
      const payer=city.politics.partyAccount(party),owners=m.kind==='poster'&&m.destination.permissionOwners||[{accountId:m.destination.ownerAccountId,amount:m.destination.permissionFee}];
      if(payer.balance<m.destination.permissionFee||owners.some(owner=>!city.accounts.has(owner.accountId))){this.release(c,'Sem recursos para a autorização');return;}
      for(const owner of owners){if(!city.transfer(payer.accountId,owner.accountId,owner.amount,'Serviço: Autorização de publicidade em fachada',{electionId:e.id,missionId:m.id,buildingId:building.id})){this.release(c,'Sem recursos para a autorização');return;}}
      m.paid+=m.destination.permissionFee;n.campaignFinance.spent+=m.destination.permissionFee;
    }
    if((c.campaignInventory[m.good]||0)<m.quantity){this.release(c,'Material não está com o instalador');return;}c.campaignInventory[m.good]-=m.quantity;this.consumeMaterial(m);
    const d={id:m.id,kind:m.kind,rotation:['banner','poster'].includes(m.kind)?(m.destination.rotation??0):(building?.rotation??0),height:['banner','poster'].includes(m.kind)?undefined:null,support:m.destination.support||null,buildingId:building?.id??null,partyId:party.id,partyNumber:party.number,candidateId:n.citizenId,candidateName:n.name,candidateSkinColor:candidate.skinColor,candidateClothingColor:candidate.wardrobe?.[candidate.wearingIndex]?.color,slogan:n.slogan||null,partyName:party.name,flag:party.flag,color:party.flag.background,electionId:e.id,until:e.voteAt+1440,installedAt:city.minute,missionId:m.id};
    Object.assign(d,m.materialData||campaignMaterialData(city,e,n,{campaignFormat:campaignFormatOrDefault(m.campaignFormat,m.kind).id}));
    d.candidateAppearance=m.materialData?.candidateAppearance||candidateAppearanceSnapshot(candidate,city.initialSeed??0);
    d.candidatePose=m.materialData?.candidatePose||{...campaignPortraitPose(d)};
    const point=m.kind==='poster'?d.support.position:m.destination;
    d.entity=city.createEntity({x:point.x,y:point.y,properties:{name:`${n.name} · ${party.number}`,campaignDecoration:d,render:{size:1,color:parseInt(d.color.slice(1),16)}}});this.decorations.push(d);city.justice?.registerCampaignDecoration(d,c.id);if(m.kind==='paint'){building.campaignPaint=d;building.geometryRevision=(building.geometryRevision||0)+1;}
    city.politics.campaigns.event(e,`${c.entity.properties.name} concluiu ${campaignFormatOrDefault(d.campaignFormat,d.kind).label.toLocaleLowerCase('pt-BR')} de ${n.name}, número ${d.candidateNumber??party.number}.`,'campaign-installation',[n.citizenId,c.id],{missionId:m.id,campaignFormat:d.campaignFormat,buildingId:building?.id,x:d.entity.x,y:d.entity.y,good:m.good,quantity:m.quantity});
    if(m.wallAccess&&c.climbing){m.stage='descending';c.climbing.phase='down';c.action='Descendo da parede após instalar propaganda';return;}
    this.completeInstallation(c,m);
  }
  consumeMaterial(m){
    if(m.materialConsumed||m.kind==='pamphlet')return;
    const city=this.city;city.economy.consumed[m.good]+=m.quantity;m.materialConsumed=true;
    city.economy.recordGoods('campaign-installation',m.good,m.quantity,null,m.destination.buildingId,{missionId:m.id,electionId:m.electionId});
  }
  minute(){
    const city=this.city;
    this.repairBannerPlacements();
    if(city.minute%30===0)maintainPropertyFlags(city,this);
    for(const m of this.missions)if(m.status==='completed')this.consumeMaterial(m);
    for(const d of this.decorations){
      if(!d.campaignFormat){const e=city.politics.active,n=e?.id===d.electionId&&e.candidates.find(n=>n.citizenId===d.candidateId);if(n){const data=campaignMaterialData(city,e,n,{campaignFormat:campaignFormatOrDefault(null,d.kind).id});for(const [key,value]of Object.entries(data))if(d[key]==null)d[key]=value;}}
      if(!d.entity.destroyed&&city.minute>=d.until){d.entity.destroyed=true;const b=city.building(d.buildingId);if(b?.campaignPaint===d){b.campaignPaint=null;b.geometryRevision=(b.geometryRevision||0)+1;}}
    }
    this.decorations=this.decorations.filter(d=>!d.entity.destroyed);
    for(const c of city.citizens)if(c.campaign?.type==='paid'&&(!city.politics.active||city.minute>=c.campaign.until||c.task!=='campaign'))this.release(c,'Contrato interrompido ou encerrado');
    for(const c of city.citizens)if(c.campaign?.type==='canvass'&&c.task!=='campaign')c.campaign=null;
    if(city.minute%POSTER_DISPATCH_MINUTES===0&&this.lastPosterPlanMinute!==city.minute&&city.politics.active?.status==='campaign'){
      this.lastPosterPlanMinute=city.minute;this.plan(city.politics.active,{kind:'poster'});
    }
    // Visibility of a real installation affects only nearby passers-by, once per day.
    if(city.minute%30===0){const e=city.politics.active;if(e?.status!=='campaign')return;for(const d of this.decorations){const n=e.candidates.find(n=>n.citizenId===d.candidateId);if(!n)continue;for(const c of city.citizens.filter(c=>live(c)&&!c.indoorLocation&&city.society.isAdult(c)&&Math.hypot(c.entity.x-d.entity.x,c.entity.y-d.entity.y)<5).slice(0,12)){
      city.politics.initializeCitizen(c);if(c.political.memories.some(m=>m.promiseKey===`sign:${e.id}:${d.id}:${city.day}`))continue;city.politics.campaigns.hearPromises(c,n,e,'Publicidade vista na rua');city.politics.remember(c,{kind:'campaign-sign',electionId:e.id,candidateId:n.citizenId,partyId:n.partyId,effect:.5,promiseKey:`sign:${e.id}:${d.id}:${city.day}`,description:`Viu propaganda de ${n.name}, número ${d.partyNumber}.`});
    }}}
  }
  repairBannerPlacements(){
    if(this.bannerPlacementVersion===1)return;this.bannerPlacementVersion=1;const city=this.city;
    for(const decoration of this.decorations){if(decoration.entity.destroyed||decoration.kind!=='banner'||!decoration.buildingId)continue;const building=city.building(decoration.buildingId);if(!building||building.entity.destroyed)continue;const support=buildingFacadeBannerSupport(building,{isRoadAt:(x,y)=>isRoadAt(city.world,x,y)});if(!support){decoration.entity.destroyed=true;continue;}decoration.support=support;decoration.rotation=Math.round(support.rotation/(Math.PI/2));decoration.entity.x=support.position.x;decoration.entity.y=support.position.y;}
    let changed=false;for(const piece of city.justice?.art||[]){if(piece.entity.destroyed||piece.kind!=='banner'||!piece.buildingId||piece.commercial&&piece.companyId!=null||piece.support?.paper||piece.support&&piece.support.kind!=='facade-banner')continue;const building=city.building(piece.buildingId);if(!building||building.entity.destroyed)continue;const support=buildingFacadeBannerSupport(building,{isRoadAt:(x,y)=>isRoadAt(city.world,x,y)});if(!support){piece.entity.destroyed=true;changed=true;continue;}piece.support=support;piece.x=support.position.x;piece.y=support.position.y;piece.rotation=support.rotation;piece.entity.x=piece.x;piece.entity.y=piece.y;changed=true;}if(changed)city.justice.artRevision++;
  }
}
