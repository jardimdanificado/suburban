import {anuncioDoEstabelecimento} from './city_commercial_text.js';
import {advertisementIdentity} from './city_advertisement_identity.js';
import {selectAdvertisementSurface,advertisementSurfaceExists,advertisementSurfaceAvailable,advertisementOwners} from './city_advertising_surfaces.js';
import {wallPosterSupport} from './city_wall_posters.js';
import {streetGraffitiPaintSupport} from './city_graffiti_surfaces.js';
import {surfaceOccupancyIndex} from './city_surface_occupancy.js';
import {inventoryFree} from './city_inventory.js';
import {orderImport,importDepotClaim} from './city_external_trade.js';

export const ADVERTISING_RULES=Object.freeze({duration:7*1440,laborMinutes:8,reviewMinutes:15,companyCooldown:90,maxAutomaticAds:192,maxOrdersPerReview:16,maxAdsPerCompany:12,pamphletsPerCompany:4,bannersPerCompany:2,initialPermissionFee:120});
const active=job=>['open','working'].includes(job.status);
const formats=Object.freeze({poster:{kind:'banner',material:'panfletos'},banner:{kind:'banner',material:'faixas'},graffiti:{kind:'graffiti',material:null}});
const minimumPosterFee=city=>(city.economy.goods.panfletos?.price||0)+city.currency.price(600+ADVERTISING_RULES.initialPermissionFee)+ADVERTISING_RULES.laborMinutes*(city.politics.policy.minimumWage||1);

export function campaignPamphletReservations(city,shopId){
  return (city.politics?.campaigns?.materials?.missions||[]).filter(m=>['assigned','active'].includes(m.status)&&m.stage==='pickup'&&m.good==='panfletos'&&m.shopId===shopId).reduce((total,m)=>total+m.quantity,0);
}

/** Pending physical installations cannot promise the same ready sheet twice. */
export function availableAdvertisingPamphlets(city){
  const shops=city.buildings.filter(b=>b.active&&!b.entity.destroyed),ids=new Set(shops.map(b=>b.id)),
    stock=shops.reduce((total,b)=>total+(b.inventory?.panfletos||0),0),
    gigs=(city.gigs?.jobs||[]).filter(job=>active(job)&&!job.artworkId&&job.artworkMaterial?.good==='panfletos').reduce((total,job)=>total+job.artworkMaterial.quantity,0),
    campaigns=(city.politics?.campaigns?.materials?.missions||[]).filter(m=>['assigned','active'].includes(m.status)&&m.stage==='pickup'&&m.good==='panfletos'&&ids.has(m.shopId)).reduce((total,m)=>total+m.quantity,0);
  return Math.max(0,stock-gigs-campaigns);
}

function collectAdvertisingPamphlets(city,company){
  if(!city.logistics?.order)return;
  const depot=city.economy.importDepot,claim=importDepotClaim(depot,company,'panfletos');
  if(!depot||!claim||(company.incoming?.panfletos||0)>0)return;
  const quantity=Math.floor(Math.min(3,claim,depot.inventory.panfletos||0,inventoryFree(company))),
    shipment=quantity>0?city.logistics.order(depot,company,'panfletos',quantity,0,{reserveBalance:2*minimumPosterFee(city),purpose:'advertising'}):null;
  if(shipment){depot.claims[company.id].panfletos-=shipment.quantity;shipment.importDepotClaim={buyerId:company.id,good:'panfletos',quantity:shipment.quantity};}
}

function requestAdvertisingPamphlets(gigs,company){
  const city=gigs.city;
  if(!city.logistics?.order||availableAdvertisingPamphlets(city)>0||city.minute-(company.lastAdvertisementImportAt??-Infinity)<1440||
    (company.incoming?.panfletos||0)>0||(company.worldIncoming?.panfletos||0)>0||!companySellers(city,company).length)return;
  const quantity=Math.floor(Math.min(3,inventoryFree(company))),reserveBalance=2*minimumPosterFee(city);
  if(!(quantity>0)||(city.accounts.get(company.accountId)?.balance||0)<reserveBalance)return;
  if(orderImport(city,company,'panfletos',quantity,{reserveBalance,purpose:'advertising'}))company.lastAdvertisementImportAt=city.minute;
}

/** Printing demand exists before a supplier has sheets available to sell. */
export function advertisingPamphletDemand(city){
  const installed=(city.justice?.art||[]).filter(piece=>piece.companyId!=null&&piece.commercial&&!piece.entity.destroyed),
    pending=(city.gigs?.jobs||[]).filter(job=>job.advertisement&&active(job)),
    reserved=pending.filter(job=>job.artworkMaterial?.good==='panfletos'&&!job.artworkId).reduce((n,job)=>n+job.artworkMaterial.quantity,0),
    slots=Math.max(0,ADVERTISING_RULES.maxAutomaticAds-installed.length-pending.length),
    minimumFee=minimumPosterFee(city);
  const companies=(city.economy.businesses||[]).filter(company=>company.active&&!company.municipal&&!company.entity.destroyed&&company.ownerId!=null&&
    (city.accounts.get(company.accountId)?.balance||0)>=minimumFee*2&&
    !pending.some(job=>job.advertisement.companyId===company.id)&&installed.filter(piece=>piece.companyId===company.id).length<ADVERTISING_RULES.maxAdsPerCompany);
  const wanted=companies.reduce((n,company)=>n+Math.min(ADVERTISING_RULES.pamphletsPerCompany,ADVERTISING_RULES.maxAdsPerCompany-installed.filter(piece=>piece.companyId===company.id).length),0);
  return Math.min(ADVERTISING_RULES.maxAutomaticAds,reserved+Math.min(slots,wanted));
}

export function advertisingBannerDemand(city){
  const installed=(city.justice?.art||[]).filter(piece=>piece.companyId!=null&&piece.commercial&&!piece.entity.destroyed),
    pending=(city.gigs?.jobs||[]).filter(job=>job.advertisement&&active(job)),
    reserved=pending.filter(job=>job.artworkMaterial?.good==='faixas'&&!job.artworkId).reduce((n,job)=>n+job.artworkMaterial.quantity,0),
    slots=Math.max(0,ADVERTISING_RULES.maxAutomaticAds-installed.length-pending.length);
  const companies=(city.economy.businesses||[]).filter(company=>company.active&&!company.municipal&&!company.entity.destroyed&&company.ownerId!=null&&
    installed.filter(piece=>piece.companyId===company.id).length<ADVERTISING_RULES.maxAdsPerCompany);
  const wanted=companies.reduce((n,company)=>n+Math.min(ADVERTISING_RULES.bannersPerCompany,ADVERTISING_RULES.maxAdsPerCompany-installed.filter(piece=>piece.companyId===company.id).length),0);
  return Math.min(Math.ceil(ADVERTISING_RULES.maxAutomaticAds*.45),reserved+Math.min(slots,wanted));
}

export function advertisingPaintDemand(city){
  const installed=(city.justice?.art||[]).filter(piece=>piece.companyId!=null&&piece.commercial&&!piece.entity.destroyed),
    pending=(city.gigs?.jobs||[]).filter(job=>job.advertisement&&active(job)),
    slots=Math.max(0,ADVERTISING_RULES.maxAutomaticAds-installed.length-pending.length);
  const companies=(city.economy.businesses||[]).filter(company=>company.active&&!company.municipal&&!company.entity.destroyed&&company.ownerId!=null&&
    installed.filter(piece=>piece.companyId===company.id).length<ADVERTISING_RULES.maxAdsPerCompany);
  return Math.min(Math.ceil(ADVERTISING_RULES.maxAutomaticAds*.25),Math.min(slots,companies.length));
}
export function companySellers(city,company){
  return city.citizens.filter(c=>!c.entity.destroyed&&!c.dead&&city.society.isAdult(c)&&(c.id===company.ownerId||c.jobId===company.id));
}
function ownerPayments(city,company,support){
  const owners=advertisementOwners(city,support);
  if(!owners.length||owners.some(owner=>!city.accounts.has(owner.accountId)))return null;
  const area=(support.width||1)*(support.height||1),fee=city.currency.price(ADVERTISING_RULES.initialPermissionFee+Math.ceil(area*50));
  let allocated=0;
  return owners.map((owner,index)=>{
    const amount=index===owners.length-1?fee-allocated:Math.floor(fee*owner.share);allocated+=amount;
    return {accountId:owner.accountId,share:owner.share,amount:owner.accountId===company.accountId?0:amount};
  });
}
export function advertisementQuote(gigs,company,support,format='poster'){
  const city=gigs.city,spec=formats[format];if(!spec||!company||!support)return null;
  const owners=ownerPayments(city,company,support);if(!owners)return null;
  const material=gigs.artworkMaterial(spec.kind,spec.material),supplier=gigs.artworkSupplier(spec.kind,spec.material),color=material.good==='tinta'&&supplier?city.paint.stock(supplier)[0]?.color:null;
  const materialCost=material.good==='tinta'?(supplier?city.paint.quote(supplier,color,material.quantity):city.economy.goods.tinta?.price*material.quantity):Math.ceil(Math.max(city.economy.goods[material.good]?.price||0,supplier?.importedUnitPrice?.[material.good]||0,supplier?.importedUnitPrice?.[material.good]?supplier.inventoryUnitCost?.[material.good]||0:0))*material.quantity;
  const laborFee=city.currency.price(600)+ADVERTISING_RULES.laborMinutes*(city.politics.policy.minimumWage||1),permissionFee=owners.reduce((n,owner)=>n+owner.amount,0),fee=materialCost+laborFee+permissionFee;
  return Number.isSafeInteger(fee)&&fee>0?{fee,laborFee,permissionFee,materialCost,owners,material,supplier,color}:null;
}
export function createAdvertisementOrder(gigs,companyId,{surface='wall',supportKey=null,areaBuildingId=null,format='poster',sellerId=null,text='',posterAngle=null}={},selectedSupport=null){
  const city=gigs.city,company=city.building(companyId),spec=formats[format];
  if(!spec||!company?.active||company.municipal||company.entity.destroyed||!city.accounts.has(company.accountId))return false;
  const sellers=companySellers(city,company),seller=sellerId==null?sellers.find(c=>c.id===company.ownerId)||sellers[0]:sellers.find(c=>c.id===sellerId);
  if(!seller)return false;
  const support=selectedSupport||selectAdvertisementSurface(city,company,{surface,areaBuildingId,format},supportKey),
    area=areaBuildingId==null?company:city.building(areaBuildingId),origin=area?.door||area?.entity;
  // The automatic selector passes its candidate directly. Recheck mutable
  // permissions, access and structure before reserving company money.
  if(!support||!origin||area?.entity?.destroyed||supportKey!=null&&support.key!==supportKey||
    (support.kind==='facade-banner'?'facade':support.surface)!==surface||
    support.buildingId!=null&&city.building(support.buildingId)?.active===false||
    !city.walkable(Math.floor(support.approach.x),Math.floor(support.approach.y))||Math.hypot(support.approach.x-origin.x,support.approach.y-origin.y)>18||
    !advertisementSurfaceExists(city,support)||!advertisementSurfaceAvailable(city,support,{format}))return false;
  const quote=advertisementQuote(gigs,company,support,format);if(!quote)return false;
  const message=String(text||anuncioDoEstabelecimento(city,company)).trim().slice(0,1200);if(!message)return false;
  const job=gigs.reserveOrder(company.accountId,company,{kind:'art-installation',scope:'outdoor',point:{...support.approach},required:ADVERTISING_RULES.laborMinutes,fee:quote.fee});
  if(!job)return false;
  job.advertisement={...advertisementIdentity(city,company,seller),format,areaBuildingId,owners:quote.owners,laborFee:quote.laborFee,permissionFee:quote.permissionFee,authorizedAt:city.minute,duration:ADVERTISING_RULES.duration};
  job.artwork={kind:spec.kind,message,commercial:true,truth:null,purpose:'expression',sponsorId:company.ownerId??seller.id,sponsorAccountId:company.accountId,materialUsed:spec.material,color:quote.color};
  const designSeed=(city.initialSeed||0)+job.id;
  job.artworkFacadeSupport=structuredClone(format==='poster'?wallPosterSupport(support,designSeed,posterAngle):format==='graffiti'?streetGraffitiPaintSupport(support,designSeed,{maxTilt:.2}):support);job.artworkMaterial=quote.material;
  job.waitingReason=quote.supplier?null:`Aguardando ${quote.material.good} em estoque`;
  return job;
}
export function advertisementOrderValid(gigs,job,occupancy=null){
  if(!job.advertisement)return true;
  const city=gigs.city,company=city.building(job.advertisement.companyId);
  const approach=job.artworkFacadeSupport.approach;
  if(!company?.active||company.entity.destroyed||company.accountId!==job.payerAccountId||!advertisementSurfaceExists(city,job.artworkFacadeSupport)||!advertisementSurfaceAvailable(city,job.artworkFacadeSupport,{jobId:job.id,artId:job.artworkId,format:job.advertisement.format,occupancy})||!city.walkable(Math.floor(approach.x),Math.floor(approach.y)))return false;
  const owners=advertisementOwners(city,job.artworkFacadeSupport),expected=job.advertisement.owners;
  return owners.length===expected.length&&owners.every(owner=>expected.some(prior=>prior.accountId===owner.accountId&&prior.share===owner.share)&&city.accounts.has(owner.accountId));
}
export function advertisementFundsReady(gigs,job){
  if(!job.advertisement)return true;
  const {city}=gigs,supplier=gigs.artworkSupplier(job.artwork.kind,job.artwork.materialUsed);if(!supplier)return false;
  const {good,quantity}=job.artworkMaterial,cost=good==='tinta'?city.paint.quote(supplier,job.artwork.color||city.paint.stock(supplier)[0]?.color,quantity):Math.ceil(Math.max(city.economy.goods[good].price,supplier.importedUnitPrice?.[good]||0,supplier.importedUnitPrice?.[good]?supplier.inventoryUnitCost?.[good]||0:0))*quantity;
  return Number.isSafeInteger(cost)&&(city.accounts.get(job.accountId)?.balance||0)>=cost+job.advertisement.permissionFee+job.advertisement.laborFee;
}
export function finishAdvertisement(gigs,job,piece){
  if(!job.advertisement)return true;
  const {city}=gigs,ad=job.advertisement;
  // The reserved account covers material, every owner and the installer. No
  // permission is paid before the physical installation has been completed.
  for(const owner of ad.owners)if(owner.amount>0&&!city.transfer(job.accountId,owner.accountId,owner.amount,'Aluguel de superfície para anúncio',{gigId:job.id,artId:piece.id,companyId:ad.companyId,buildingId:job.artworkFacadeSupport.buildingId??null}))return false;
  const company=city.building(ad.companyId);if(company)company.totalExpenses=(company.totalExpenses||0)+job.fee-(job.artwork.materialSourceId===company.id?job.artwork.materialCost||0:0);
  Object.assign(piece,ad,{permissionPaidAt:city.minute,permissionPaid:ad.permissionFee,expiresAt:city.minute+ad.duration,installationJobId:job.id});
  piece.advertisingPermission={authorized:true,owners:ad.owners.map(owner=>owner.accountId),changedAt:city.minute};
  city.justice.artRevision++;
  return true;
}
export function updateAdvertising(gigs){
  const city=gigs.city;
  for(const piece of city.justice.art)if(piece.companyId!=null&&piece.commercial&&!piece.entity.destroyed&&(city.minute>=piece.expiresAt||!advertisementSurfaceExists(city,piece.support))){piece.entity.destroyed=true;piece.removedAt=city.minute;city.justice.artRevision++;}
  if(city.hour<7||city.hour>=21||city.minute%ADVERTISING_RULES.reviewMinutes!==0||gigs.lastAdvertisingMinute===city.minute)return;
  gigs.lastAdvertisingMinute=city.minute;
  const companies=(city.economy.businesses||[]).filter(b=>b.active&&!b.municipal&&!b.entity.destroyed&&b.ownerId!=null);
  for(const company of companies)collectAdvertisingPamphlets(city,company);
  if(city.justice.art.filter(p=>p.companyId!=null&&p.commercial&&!p.entity.destroyed).length+gigs.jobs.filter(j=>j.advertisement&&active(j)).length>=ADVERTISING_RULES.maxAutomaticAds)return;
  if(!companies.length)return;
  const surfaces=['wall','facade','ground','bench','sign','retaining'],areas=city.buildings.filter(b=>!b.entity.destroyed);
  let occupancy;
  for(let i=0;i<Math.min(ADVERTISING_RULES.maxOrdersPerReview,companies.length);i++){
    if(city.justice.art.filter(p=>p.companyId!=null&&p.commercial&&!p.entity.destroyed).length+gigs.jobs.filter(j=>j.advertisement&&active(j)).length>=ADVERTISING_RULES.maxAutomaticAds)break;
    const cursor=gigs.advertisingCursor||0;gigs.advertisingCursor=cursor+1;const company=companies[cursor%companies.length];
    if(city.minute-(company.lastAdvertisementOrderAt??-Infinity)<ADVERTISING_RULES.companyCooldown||gigs.jobs.some(j=>j.advertisement?.companyId===company.id&&active(j))||city.justice.art.filter(p=>p.companyId===company.id&&!p.entity.destroyed).length>=ADVERTISING_RULES.maxAdsPerCompany)continue;
    requestAdvertisingPamphlets(gigs,company);
    const areaCursor=company.advertisingAreaCursor??city.day;
    company.advertisingAreaCursor=areaCursor+1;
    const index=cursor%2===0?0:1+Math.floor(cursor/2)%(surfaces.length-1),areaBuildingId=areas[areaCursor%areas.length]?.id??null;
    for(let j=0;j<surfaces.length;j++){
      const surface=surfaces[(index+j)%surfaces.length];
      const candidateFormats=surface==='facade'?['banner']:['wall','ground','retaining'].includes(surface)&&cursor%4===3?['graffiti','poster']:['poster'];
      let ordered=false;
      for(const format of candidateFormats){
        const spec=formats[format];
        if(format==='poster'&&availableAdvertisingPamphlets(city)<1)continue;
        if(!gigs.artworkSupplier(spec.kind,spec.material))continue;
        occupancy??=surfaceOccupancyIndex(city);
        const support=selectAdvertisementSurface(city,company,{surface,areaBuildingId,format,occupancy}),quote=support&&advertisementQuote(gigs,company,support,format);
        if(!quote||(city.accounts.get(company.accountId)?.balance||0)<quote.fee*2)continue;
        const job=createAdvertisementOrder(gigs,company.id,{surface,supportKey:support.key,areaBuildingId,format},support);
        if(job){occupancy.add('job',job,job.artworkFacadeSupport);company.lastAdvertisementOrderAt=city.minute;ordered=true;break;}
      }
      if(ordered)break;
    }
  }
}
