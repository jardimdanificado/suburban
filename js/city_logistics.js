import {moveGarments} from './city_clothing.js?v=party-apparel-1';
import { carryCapacity } from './city_markets.js?v=market-one-pass-1';
import { inventoryFree, initializeInventory } from './city_inventory.js';
import { MAX_CARGO_CAPACITY } from './city_vehicles.js?v=shared-crossings-1';
import { ensureImportDepot, importDepotClaim, importDepotClaimUnitCost } from './city_external_trade.js';
import {reducedCadence} from './city_fast_forward.js';

const INTERRUPTIBLE_GIG_TASKS=new Set(['leisure','walk','social','sit','outdoor_leisure']);
const freelancePoolCache=new WeakMap();
export const BASE_SHIPMENT_LIMIT=24;
function averageUnitCost(stock,unitCost,quantity,cost){
 return (stock*(Number.isFinite(unitCost)?Math.max(0,unitCost):0)+Math.max(0,cost))/(stock+quantity);
}
/** Cargo is reserved in escrow and follows a citizen over actual walkable paths. */
// Urgent food and housing start ahead, while waiting freight gains priority over time.
export function shipmentPriority(s,minute,hour){
 const base=s.purpose==='public-meals'?-5:s.purpose==='work-meals'?-4:['super_popular_housing','popular_housing','popular_luxury_housing'].includes(s.buyer?.type)?-4:s.buyer?.type==='office_tower'&&s.buyer?.productionChain?-3.5:s.purpose==='sanitation'?-3:s.purpose==='lamp-refill'?(s.buyer.lampPost?.fuel<=0&&(hour<6||hour>=18)?-3:-2):s.purpose==='critical-infrastructure'||s.purpose==='lighting-input'?-2:s.purpose==='lamp-construction'?-1:(s.purpose?.endsWith('lighting')&&minute-s.createdAt<12*60?1:0);
 return base-Math.min(12,Math.floor(Math.max(0,minute-(s.createdAt??minute))/360));
}

export class CityLogistics {
  constructor(city) { this.city = city; this.shipments = []; this.nextId = 1; this.delivered = 0; }
  capacity(c){if(!c)return 0;return this.city.vehicles?this.city.vehicles.cargoCapacity(c):carryCapacity(c);}
  transportLimit(seller,buyer){
    const city=this.city,ids=new Set([seller?.ownerId,buyer?.ownerId]);
    for(const b of city.economy.businesses.filter(b=>b.type==='carrier'))for(const id of [...b.workers,b.ownerId])ids.add(id);
    if(buyer?.accountId==='treasury'||buyer?.municipal)for(const c of city.citizens)if(!c.jobId&&!c.businessIds.length)ids.add(c.id);
    let capacity=BASE_SHIPMENT_LIMIT;for(const id of ids){const c=city.society.citizen(id);if(c)capacity=Math.max(capacity,this.capacity(c));if(capacity>=MAX_CARGO_CAPACITY)break;}
    if(city.politics?.policy?.transportPolicy==='freight'){const skill=city.politics.secretaries?.find(row=>row.officeId==='transport')?.skill||0;capacity=Math.ceil(capacity*(1.05+Math.min(.2,skill*.002)));}
    return Math.min(MAX_CARGO_CAPACITY,capacity);
  }
  demandMetrics() {
    const city=this.city, shipments=this.shipments.filter(s=>!['delivered','cancelled'].includes(s.status) && city.building(s.carrierId)?.type!=='waste_collector');
    const carriers=city.economy.businesses.filter(b=>b.type==='carrier');
    const drivers=carriers.reduce((n,b)=>n+(b.balance>=b.wage?b.workers.filter(id=>city.society.citizen(id)).length:0)+(city.economy.workingOwner(b)?1:0),0);
    const waiting=shipments.filter(s=>s.status!=='waiting-space' && (!s.driverId || !s.carrierId));
    const oldest=waiting.reduce((n,s)=>Math.max(n,city.minute-s.createdAt),0);
 const lampRequests=city.lighting.posts.filter(p=>p.fuel<=12 && !shipments.some(s=>s.buyer.lampPost===p)).length;
    const work=shipments.reduce((n,s)=>{if(s.status==='waiting-space')return n;const driver=city.society.citizen(s.driverId);const remaining=driver?.deliveryLeg==='delivery'?driver.path.length+4:s.routeLength+(s.pickedUp?0:s.routeLength*.5)+4;return n+Math.max(4,remaining);},0)+lampRequests*30;
    // Only part of a shift is available after pickup, food, rest and personal needs.
    const capacity=drivers*240;
    const shortage=Math.max(0,work-capacity*.5);
    const score=work?Math.min(300,(drivers?0:120)+shortage*.3+waiting.length*12+Math.min(120,oldest/15)+lampRequests*10):0;
    return {waitingSpace:shipments.filter(s=>s.status==='waiting-space').length,pending:shipments.length,waiting:waiting.length,ownHauls:shipments.filter(s=>!s.carrierId).length,oldest,lampRequests,work:Math.ceil(work),capacity,drivers,score};
  }
  splitLoad(s,limit=24){
    if(s.driverId||s.quantity<=limit)return;
    while(s.quantity>limit){const quantity=limit,unitCost=s.cost/s.quantity,cost=Math.round(unitCost*quantity),fee=Math.floor(s.fee*quantity/s.quantity),serviceFees=(s.serviceFees||[]).map(f=>({...f,amount:Math.floor(f.amount*quantity/s.quantity)})),serviceFee=serviceFees.length?serviceFees.reduce((n,f)=>n+f.amount,0):Math.floor((s.serviceFee||0)*quantity/s.quantity),id=this.nextId++,accountId=`shipment:${id}`;
      const part={...s,id,accountId,name:`Frete ${id}`,balance:0,quantity,cost,fee,serviceFee,serviceFees,driverId:null,status:'waiting',position:{...s.position},incoming:{},inventory:{...s.inventory},componentLots:{},inventoryCapacity:limit};part.inventory[s.good]=quantity;
      this.city.accounts.set(accountId,part);if(!this.city.transfer(s.accountId,accountId,cost+fee+serviceFee,'Divisão de carga: equipamento indisponível')){this.city.accounts.delete(accountId);break;}
      part.substanceLots={};part.resourceLots={};this.city.resources?.moveLots(s,part,s.good,quantity);this.city.substances?.moveLots(s,part,s.good,quantity);if(s.good==='tinta')part.paintLots=[];this.city.paint.move(s,part,s.good,quantity);s.quantity-=quantity;s.cost-=cost;s.fee-=fee;s.serviceFee-=serviceFee;s.serviceFees=(s.serviceFees||[]).map((f,i)=>({...f,amount:f.amount-serviceFees[i].amount}));s.inventory[s.good]=s.quantity;if(s.importDepotClaim){part.importDepotClaim={...s.importDepotClaim,quantity};s.importDepotClaim.quantity=s.quantity;}if(s.good==='roupas'){part.garments=[];moveGarments(s,part,quantity);}this.city.publications.moveStock(s,part,s.good,quantity);this.city.vehicles.moveStock(s,part,s.good,quantity);this.shipments.push(part);
    }
  }
  rebalanceWaiting() {
    const city=this.city;
    const carriers=city.economy.businesses.filter(b=>['carrier','lamp_service'].includes(b.type) && (city.economy.workingOwner(b) || b.workers.length && b.balance>=b.wage));
    if(!carriers.length)return;
    const jobs=this.shipments.filter(s=>!['delivered','cancelled','waiting-space'].includes(s.status));
    const load=new Map(carriers.map(b=>[b.id,jobs.filter(s=>s.driverId && s.carrierId===b.id).reduce((n,s)=>n+Math.max(8,s.routeLength),0)]));
    const dispatchPriority=s=>s.purpose==='public-meals'?-5:s.purpose==='work-meals'?-4:s.purpose==='sanitation'?-3:s.purpose==='funeral-procedure'?-2.5:Number(['critical-infrastructure','lighting-input','lamp-refill'].includes(s.purpose))?-2:0;
    for(const s of jobs.filter(s=>!s.driverId && !(s.allowFreelanceUntil>city.minute) && this.city.building(s.carrierId)?.type!=='waste_collector').sort((a,b)=>dispatchPriority(a)-dispatchPriority(b)||a.createdAt-b.createdAt).slice(0,64)) {
      const options=carriers.filter(b=>(s.purpose==='lamp-refill'||b.type==='carrier')&&[...b.workers,b.ownerId].some(id=>this.capacity(city.society.citizen(id))>=s.quantity)&&city.economy.connected(b,{id:`cargo:${s.id}`,door:s.position}));
      options.sort((a,b)=>(s.purpose==='lamp-refill'?Number(b.type==='lamp_service')-Number(a.type==='lamp_service'):0)||(load.get(a.id)||0)/Math.max(1,a.workers.length+(a.ownerId?1:0))-(load.get(b.id)||0)/Math.max(1,b.workers.length+(b.ownerId?1:0))||a.id-b.id);
      const carrier=options[0];if(!carrier)continue;
      if(!s.fee){const fee=city.currency.price(Math.max(120,s.routeLength*12+s.quantity*4));const price=Math.ceil(fee*(s.payerAccountId==='treasury'?1.5:1));if((city.accounts.get(s.payerAccountId)?.balance||0)-price<(s.reserveBalance||0)||!city.transfer(s.payerAccountId,s.accountId,price,'Reserva de transporte por nova prestadora'))continue;s.fee=price;}
      s.carrierId=carrier.id;load.set(carrier.id,(load.get(carrier.id)||0)+Math.max(8,s.routeLength));
    }
  }
  leastLoaded(carriers) {
    if (carriers.length < 2) return carriers[0];
    const loads = new Map();
    for (const shipment of this.shipments) if (!['delivered', 'cancelled'].includes(shipment.status)) loads.set(shipment.carrierId, (loads.get(shipment.carrierId) || 0) + 1);
    let best, load = Infinity;
    for (const carrier of carriers) { const count = (loads.get(carrier.id) || 0) + this.city.reputation.providerPenalty(carrier); if (count < load) { best = carrier; load = count; } }
    return best;
  }
  pendingTo(holder, good) { return holder.incoming?.[good] || 0; }
  publicOrder(s){return s.payerAccountId==='treasury'||s.buyer.accountId==='treasury'||s.buyer.municipal;}
  order(seller, buyer, good, quantity, unitPrice, { payerAccountId = buyer?.accountId, purpose = 'trade', serviceFee = 0, serviceAccountId = null, serviceFees = [], requireCarrier = false,garmentIds=null,reserveBalance=0 } = {}) {
    if(seller?.farmRelocationWaiting||seller?.farmRelocationProjectId||buyer?.farmRelocationWaiting||buyer?.farmRelocationProjectId)return false;
    if(purpose==='trade'&&Number.isSafeInteger(seller?.playerPrices?.[good])&&seller.playerPrices[good]>0)unitPrice=seller.playerPrices[good];
    const city = this.city;
    const directDepotArrival=!!seller?.externalImport&&!!seller?.door&&!!buyer?.importDepot&&!!buyer?.door&&Math.hypot(seller.door.x-buyer.door.x,seller.door.y-buyer.door.y)<.01;
    if(buyer?.importDepot&&!seller?.externalImport)return false;
    if(city.substances&&!city.substances.canTrade(good,seller,buyer,{quantity}))return false;
    if(good==='roupas'&&!garmentIds&&seller?.garments?.some(g=>g.reservedPartyId!=null||g.uniformCompanyId!=null)){garmentIds=seller.garments.filter(g=>g.reservedPartyId==null&&g.uniformCompanyId==null).slice(0,quantity).map(g=>g.garmentId);if(garmentIds.length<quantity)return false;}
    if (!seller || !buyer || seller === buyer || (!seller.active && seller.type !== 'residential' && !(good==='lixo' && purpose==='waste-collection')) || (!buyer.active && buyer.type !== 'residential') || seller.entity?.destroyed || buyer.entity?.destroyed || !(good in seller.inventory) || !(good in buyer.inventory) || !Number.isSafeInteger(quantity) || quantity < 1 || seller.inventory[good] < quantity || inventoryFree(buyer) < quantity || !Number.isSafeInteger(unitPrice) || unitPrice < 0 || garmentIds&&(good!=='roupas'||garmentIds.length!==quantity||new Set(garmentIds).size!==quantity||garmentIds.some(id=>!seller.garments?.some(g=>g.garmentId===id)))) return false;
    // Only oversized orders need a fleet survey. Dispatch still checks the
    // actual capacity of each potential driver, including injuries.
    if(!directDepotArrival&&quantity>BASE_SHIPMENT_LIMIT&&quantity>this.transportLimit(seller,buyer))return false;
    const route = city.findPath(seller.door, buyer.door); if (route === null) return false;
    const carriers = city.economy.businesses.filter(b => (b.type === 'carrier'||purpose==='lamp-refill'&&b.type==='lamp_service') && (city.economy.workingOwner(b) || b.workers.length && b.balance >= b.wage) && city.economy.connected(b, seller));
    const eligibleCarriers=carriers.filter(b=>[...b.workers,b.ownerId].some(id=>this.capacity(city.society.citizen(id))>=quantity));
    let carrier = this.leastLoaded(purpose==='lamp-refill'&&eligibleCarriers.some(b=>b.type==='lamp_service')?eligibleCarriers.filter(b=>b.type==='lamp_service'):eligibleCarriers);
    // Collection firms send their own crews, independently of general freight capacity.
    const wasteOperator=['waste-collection','feces-processing'].includes(purpose)?buyer:purpose==='waste-processing' && seller.type==='waste_collector'?seller:null;
    if(wasteOperator?.active && (city.economy.workingOwner(wasteOperator) || wasteOperator.workers.length && wasteOperator.balance>=wasteOperator.wage))carrier=wasteOperator;
    if(requireCarrier && !carrier)return false;
    // Freight remains a paid offer when no carrier can take it; an idle
    // resident can claim the reserved service fee as an independent hauler.
    let fee = directDepotArrival?0:city.currency.price(Math.max(120, (route.length + (carrier?Math.abs(carrier.door.x-seller.door.x)+Math.abs(carrier.door.y-seller.door.y):0)) * 12 + quantity * 4));
    fee = Math.ceil(fee*(payerAccountId==='treasury'?1.5:1)) + (requireCarrier?city.currency.price(payerAccountId==='treasury'?180:120):0);
    const fees=[...(serviceFee?[{amount:serviceFee,accountId:serviceAccountId}]:[]),...serviceFees].filter(f=>f?.amount>0);if(fees.some(f=>!Number.isSafeInteger(f.amount)||!city.accounts.has(f.accountId)))return false;serviceFee=fees.reduce((n,f)=>n+f.amount,0);
    const cost = quantity * unitPrice;
    const funds = city.accounts.get(payerAccountId)?.balance || 0;
    if (!requireCarrier && carrier && funds < cost + fee + serviceFee + reserveBalance && funds >= cost + serviceFee + reserveBalance) { carrier = null; fee = 0; }
    if (funds < cost + fee + serviceFee + reserveBalance) return false;
    const id = this.nextId++, accountId = `shipment:${id}`;
    const s = { id, accountId, payerAccountId, purpose, requireCarrier, serviceFee, serviceAccountId, serviceFees:fees, reserveBalance, name: `Frete ${id}`, balance: 0, seller, buyer, good, quantity, cost, fee, carrierId: carrier?.id || null, driverId: null, status: 'waiting', pickedUp: false, createdAt: city.minute, routeLength: route.length };
    if(seller.importDepot&&unitPrice===0&&importDepotClaim(seller,buyer,good)>=quantity)s.prepaidUnitCost=importDepotClaimUnitCost(seller,buyer,good);
    initializeInventory(s, city.economy.goods, Math.max(24,quantity)); s.inventory[good] = quantity;
    city.accounts.set(accountId, s);
    if (!city.transfer(payerAccountId, accountId, cost + fee + serviceFee, 'Reserva de compra e frete',{shipmentId:id,purpose,good,essential:purpose==='public-meals'})) { city.accounts.delete(accountId); return false; }
    if(good==='roupas')moveGarments(seller,s,quantity,garmentIds);
    city.publications.moveStock(seller,s,good,quantity);city.vehicles.moveStock(seller,s,good,quantity);city.paint.move(seller,s,good,quantity);
    city.substances?.moveLots(seller,s,good,quantity);city.resources?.moveLots(seller,s,good,quantity);
    seller.inventory[good] -= quantity; buyer.incoming[good] = (buyer.incoming[good] || 0) + quantity;
    // Until pickup the reserved cargo stays at the supplier's entrance.
    s.position = { ...seller.door }; this.shipments.push(s);
    city.economy.recordGoods('dispatch', good, quantity, seller.id, buyer.id, {shipmentId:id});
    city.log(`Frete ${id}: ${quantity} ${city.economy.goods[good].label}, de ${seller.entity?.properties.name || seller.name} para ${buyer.entity?.properties.name || buyer.name}.`, 'transport', [], { kind: 'shipment-ordered', shipmentId: id, projectId:typeof buyer.id==='string' && buyer.id.startsWith('project:')?buyer.id:undefined, buildingIds:[seller.entity?.id,buyer.entity?.id,carrier?.id].filter(id=>id!=null), accounts:[seller.accountId,buyer.accountId,payerAccountId].filter(Boolean), good, quantity, amount:cost, fee });
    return s;
  }
  // Each order retains its inventory, provenance and escrow. Compatible loads
  // share only the journey, so settlement and cancellation remain individual.
  readyForDispatch(s){
    if(s.purpose!=='trade'||s.pickedUp||s.quantity>=8||this.city.minute-s.createdAt>=10||!(s.buyer.inventory[s.good]>0))return true;
    let quantity=0;for(const other of this.shipments)if(!other.driverId&&!other.pickedUp&&other.status==='waiting'&&other.seller===s.seller&&other.buyer===s.buyer&&other.carrierId===s.carrierId&&other.purpose==='trade')quantity+=other.quantity;
    return quantity>=8;
  }
  groupJourney(lead,c){
    if(!lead.carrierId||lead.purpose!=='trade'||lead.pickedUp)return;
    const ids=[lead.id];let quantity=lead.quantity;
    for(const other of this.shipments){
      if(ids.length>=8)break;
      if(other===lead||other.driverId||other.pickedUp||other.status!=='waiting'||other.purpose!=='trade'||other.seller!==lead.seller||other.buyer!==lead.buyer&&Math.abs(other.buyer.door.x-lead.buyer.door.x)+Math.abs(other.buyer.door.y-lead.buyer.door.y)>8||other.carrierId!==lead.carrierId||quantity+other.quantity>this.capacity(c))continue;
      if(this.city.substances&&!this.city.substances.canTrade(other.good,other.seller,other.buyer,{quantity:other.quantity}))continue;
      other.driverId=c.id;other.status='in-transit';ids.push(other.id);quantity+=other.quantity;
    }
    if(ids.length>1){c.deliveryBatchIds=ids;c.deliveryLoad=quantity;for(const s of this.shipments)if(ids.includes(s.id))s.journeyId=lead.id;}
  }
  completeDriver(s){
    const c=this.city.society.citizen(s.driverId),ids=c?.deliveryBatchIds;
    if(!ids?.length){this.releaseDriver(s);return;}
    c.deliveryBatchIds=ids.filter(id=>id!==s.id);c.deliveryLoad=Math.max(0,(c.deliveryLoad||0)-s.quantity);s.driverId=null;
    const remaining=this.shipments.filter(other=>c.deliveryBatchIds.includes(other.id));
    remaining.sort((a,b)=>Math.hypot(a.buyer.door?.x-c.entity.x,a.buyer.door?.y-c.entity.y)-Math.hypot(b.buyer.door?.x-c.entity.x,b.buyer.door?.y-c.entity.y)||a.id-b.id);
    const next=remaining[0];
    if(next){
      const path=next.buyer===s.buyer?[]:this.city.findPath(c.entity,next.buyer.door);
      if(path===null){this.releaseDriver(next);return;}
      c.deliveryId=next.id;c.deliveryLeg='delivery';next.batchReadyAt=this.city.minute+1;c.task='transport';c.path=path;
    }
    else {if(c.boatVehicleId!=null&&this.city.walkable?.(Math.floor(c.entity.x),Math.floor(c.entity.y)))this.city.vehicles.releaseBoatRider?.(c);c.deliveryBatchIds=null;c.deliveryLoad=0;c.deliveryId=null;c.informalHaulId=null;c.task=null;c.path=[];}
  }
  releaseDriver(s) {
    const c = this.city.society.citizen(s.driverId);
    if(c?.deliveryBatchIds?.length){
      const ids=new Set(c.deliveryBatchIds);
      for(const other of this.shipments)if(ids.has(other.id)){if(other.pickedUp)other.position={x:c.entity.x,y:c.entity.y};other.driverId=null;other.status='waiting';}
      c.deliveryBatchIds=null;c.deliveryLoad=0;
    }
    if (c) { if(c.mobilityTrip)this.city.vehicles.releaseTrip(c);if(c.boatVehicleId!=null&&this.city.walkable?.(Math.floor(c.entity.x),Math.floor(c.entity.y)))this.city.vehicles.releaseBoatRider?.(c);this.city.furniture?.release(c);c.deliveryId = null;c.informalHaulId=null; c.task = null; c.path = []; }
    s.driverId = null;
  }
  cancel(s) {
    if (['delivered', 'cancelled'].includes(s.status)) return;
    this.releaseDriver(s);
    if(s.importClaimBuyerId){const claimant=this.city.building(s.importClaimBuyerId);if(claimant?.importIncoming)claimant.importIncoming[s.good]=Math.max(0,(claimant.importIncoming[s.good]||0)-s.quantity);}
    if(s.importDepotClaim){const {buyerId,good,quantity}=s.importDepotClaim;const claims=s.seller.claims??={},claim=claims[buyerId]??={};if(Number.isFinite(s.prepaidUnitCost)){const costs=s.seller.claimUnitCost??={},row=costs[buyerId]??={};row[good]=averageUnitCost(claim[good]||0,importDepotClaimUnitCost(s.seller,s.buyer,good),quantity,s.prepaidUnitCost*quantity);costs[buyerId]=row;s.seller.claimUnitCost=costs;}claim[good]=(claim[good]||0)+quantity;claims[buyerId]=claim;s.seller.claims=claims;}
    s.buyer.incoming[s.good] = Math.max(0, (s.buyer.incoming[s.good] || 0) - s.quantity);
    const hall = this.city.buildings.find(b => b.type === 'townhall' && !b.entity.destroyed);
    const destination = !s.seller.entity?.destroyed && inventoryFree(s.seller) >= s.quantity ? s.seller : hall;
    if (destination && inventoryFree(destination) >= s.quantity) {this.city.substances?.moveLots(s,destination,s.good,s.quantity);this.city.resources?.moveLots(s,destination,s.good,s.quantity);destination.inventory[s.good] += s.quantity;if(s.good==='roupas')moveGarments(s,destination,s.quantity);this.city.publications.moveStock(s,destination,s.good,s.quantity);this.city.vehicles.moveStock(s,destination,s.good,s.quantity);this.city.paint.move(s,destination,s.good,s.quantity);}
    else {this.city.resources?.takeLots(s,s.good,s.quantity);this.city.economy.lost[s.good] += s.quantity;this.city.publications.loseStock(s,s.good,s.quantity);this.city.vehicles.loseStock(s,s.good,s.quantity);}
    s.inventory[s.good] = 0;
    const buyerAccount = this.city.accounts.get(s.payerAccountId || s.buyer.accountId);
    const refund = buyerAccount && !buyerAccount.entity?.destroyed ? (s.payerAccountId || s.buyer.accountId) : this.city.economy.citizen(buyerAccount?.ownerId)?.accountId || 'treasury';
    this.city.transfer(s.accountId, refund, s.balance, 'Estorno de frete cancelado');
    s.status = 'cancelled'; s.completedAt = this.city.minute;
    this.city.log(`Frete ${s.id} cancelado; reserva financeira devolvida.`, 'transport', [], { kind: 'shipment-cancelled', shipmentId: s.id, buildingIds:[s.seller.entity?.id,s.buyer.entity?.id].filter(id=>id!=null), accounts:[s.seller.accountId,s.buyer.accountId,s.payerAccountId].filter(Boolean) });
  }
  reconcileImportDestination(){
    const depot=ensureImportDepot(this.city);if(!depot)return;
    for(const shipment of this.shipments)if(shipment.imported&&!['delivered','cancelled'].includes(shipment.status)&&shipment.buyer?.id!==depot.id)this.cancel(shipment);
  }
  recordReceivedCost(s,previousStock){
    const {buyer,good,quantity}=s,prepaidUnitCost=s.prepaidUnitCost??(s.seller.importDepot&&s.importDepotClaim&&s.cost===0?importDepotClaimUnitCost(s.seller,buyer,good):0),cost=(s.cost||0)+(s.fee||0)+(s.serviceFee||0)+prepaidUnitCost*quantity;
    buyer.inventoryUnitCost??={};buyer.inventoryUnitCost[good]=averageUnitCost(previousStock,buyer.inventoryUnitCost[good],quantity,cost);
    if(s.imported&&buyer.importDepot&&s.importClaimBuyerId&&this.city.building(s.importClaimBuyerId)){
      const claimant=this.city.building(s.importClaimBuyerId),previousClaim=Math.max(0,importDepotClaim(buyer,claimant,good)-quantity),costs=buyer.claimUnitCost??={},row=costs[claimant.id]??={};
      row[good]=averageUnitCost(previousClaim,importDepotClaimUnitCost(buyer,claimant,good),quantity,cost);costs[claimant.id]=row;buyer.claimUnitCost=costs;
    }
  }
  candidates(s) {
    const economy = this.city.economy;
    let carrier = this.city.building(s.carrierId);
    // A closed, unstaffed or insolvent carrier must not trap the cargo and escrow forever.
    const ownerCanHaul = !!economy.workingOwner(carrier)&&this.capacity(economy.workingOwner(carrier))>=s.quantity;
    if (carrier && (!carrier.active || (!ownerCanHaul && (!carrier.workers.some(id => economy.citizen(id)&&this.capacity(economy.citizen(id))>=s.quantity) || carrier.balance < carrier.wage)))) {
      s.carrierId = null; carrier = null;
    }
    let allowFreelance=!s.requireCarrier&&s.fee>0&&(s.allowFreelanceUntil||0)>this.city.minute;
    if(allowFreelance){s.carrierId=null;carrier=null;}
    const ids = carrier?.active ? [...carrier.workers, carrier.ownerId] : [];
    if(carrier&&!s.requireCarrier&&s.fee>0&&this.city.minute-s.createdAt>=30){
      const ready=ids.some(id=>{const c=economy.citizen(id);return c&&!c.entity.destroyed&&this.capacity(c)>=s.quantity&&!c.deliveryId&&!c.cleaningJobId&&!c.informalJobId&&!c.workMeal&&!c.conversation&&!c.mobilityTrip&&!c.ridingVehicleId&&!this.city.urgentNeed(c)&&c.needs.energy>25;});
      if(!ready){s.carrierId=null;carrier=null;ids.length=0;allowFreelance=true;}
    }
    if (!carrier?.active) {
      s.carrierId = null;
      // A cargo bike can be temporarily occupied. Reconsider carriers later instead
      // of permanently turning a large order into an impossible owner-only haul.
      const carriers=[];
      if(!allowFreelance&&(s.requireCarrier||s.fee>0)){
        for(const b of this.city.buildings){
          if(!economy.isBusiness(b)||(b.type!=='carrier'&&!(s.purpose==='lamp-refill'&&b.type==='lamp_service'))||b.balance<b.wage)continue;
          if(this.capacity(economy.citizen(b.ownerId))>=s.quantity||b.workers.some(id=>this.capacity(economy.citizen(id))>=s.quantity))carriers.push(b);
        }
      }
      const next=carriers.length?this.leastLoaded(carriers):null;
      if(next){s.carrierId=next.id;carrier=next;ids.push(...next.workers,next.ownerId);}
      if(s.requireCarrier)return [...new Set(ids)].map(id=>economy.citizen(id)).filter(c=>c && (!c.playerControlled||this.city.characterGame?.intent?.kind==='work') && this.capacity(c)>=s.quantity && !c.deliveryId && !c.mobilityTrip && !c.ridingVehicleId && !c.cleaningJobId && !c.workMeal && !c.conversation && !this.city.urgentNeed(c) && c.needs.energy>25);
      if(!carrier){
        // Owners and temporary public workers can bootstrap an unserved route.
        if(s.fee>0){
          let pool=freelancePoolCache.get(this);if(!pool){pool=this.city.citizens.filter(c=>!c.entity.destroyed&&this.city.society.isAdult(c)&&!c.jobId&&!(c.businessIds?.length)&&!this.city.politics.officeHolder(c)&&(!c.task||INTERRUPTIBLE_GIG_TASKS.has(c.task))&&!c.deliveryId&&!c.cleaningJobId&&!c.informalJobId&&!c.workMeal&&!c.conversation&&!c.mobilityTrip&&!c.ridingVehicleId&&!this.city.urgentNeed(c));freelancePoolCache.set(this,pool);}
          const sorted=pool.length<=16?pool:[...pool].sort((a,b)=>Math.hypot(a.entity.x-s.position.x,a.entity.y-s.position.y)-Math.hypot(b.entity.x-s.position.x,b.entity.y-s.position.y)).slice(0,16);
          for(let i=0;i<sorted.length;i++)ids.push(sorted[i].id);
        }
        ids.push(s.buyer.ownerId, s.seller.ownerId);
        const founder = this.city.development?.ownerCitizen(s.buyer.accountId); if (founder) ids.push(founder.id);
      }
    }
    return [...new Set(ids)].map(id => economy.citizen(id)).filter(c => c && (!c.playerControlled||this.city.characterGame?.intent?.kind==='work') && c.role!=='councilor' && this.capacity(c)>=s.quantity && !c.deliveryId && !c.mobilityTrip && !c.ridingVehicleId && !c.entity.destroyed && this.city.society.isAdult(c) && !c.conversation && !c.workMeal && !c.cleaningJobId && !c.informalJobId && !this.city.urgentNeed(c) && c.needs.energy > 25 && (!carrier || c.id === carrier.ownerId || carrier.balance >= carrier.wage));
  }
  updateMinute() {
    const city = this.city;
    freelancePoolCache.delete(this);
    const depot=ensureImportDepot(city);
    const oversized=[],pending=[];
    for(let i=0;i<this.shipments.length;i++){
      const s=this.shipments[i];
      if(s.status==='delivered'||s.status==='cancelled')continue;
      if(depot&&s.imported&&s.buyer?.id!==depot.id){this.cancel(s);continue;}
      if(!s.driverId&&s.quantity>24)oversized.push(s);
      pending.push(s);
    }
    if(oversized.length){let maxCarry=24;for(const c of city.citizens)if(!c.entity.destroyed){maxCarry=Math.max(maxCarry,this.capacity(c));if(maxCarry>=MAX_CARGO_CAPACITY)break;}for(const s of oversized)if(!(s.imported&&s.buyer?.importDepot&&Math.hypot(s.seller.door.x-s.buyer.door.x,s.seller.door.y-s.buyer.door.y)<.01)&&s.quantity>maxCarry)this.splitLoad(s);}
    if(!pending.length)return;
    // Give fresh food/works priority, but promote old orders so fuel cannot wait forever.
    const priority = s => shipmentPriority(s,city.minute,city.hour);
    pending.sort((a, b) => priority(a) - priority(b) || (a.lastDispatchAttempt || 0) - (b.lastDispatchAttempt || 0) || a.createdAt - b.createdAt || a.id - b.id);
    let dispatchBudget = 32;
    for (const s of pending) {
      if (s.seller.entity?.destroyed || s.buyer.entity?.destroyed || s.buyer.cancelled || (!s.seller.active && s.seller.type !== 'residential' && !(s.good==='lixo' && s.purpose==='waste-collection')) || (!s.buyer.active && s.buyer.type !== 'residential')) { this.cancel(s); continue; }
      if(city.substances&&!city.substances.canTrade(s.good,s.seller,s.buyer,{quantity:s.quantity})){this.cancel(s);continue;}
      if(s.imported&&s.buyer?.importDepot&&Math.hypot(s.seller.door.x-s.buyer.door.x,s.seller.door.y-s.buyer.door.y)<.01){
        s.buyer.incoming[s.good]=Math.max(0,(s.buyer.incoming[s.good]||0)-s.quantity);
        if(inventoryFree(s.buyer)<s.quantity){s.buyer.incoming[s.good]+=s.quantity;s.status='waiting-space';continue;}
        if(s.good==='roupas')moveGarments(s,s.buyer,s.quantity);
        city.publications.moveStock(s,s.buyer,s.good,s.quantity);city.vehicles.moveStock(s,s.buyer,s.good,s.quantity);city.paint.move(s,s.buyer,s.good,s.quantity);
        city.substances?.moveLots(s,s.buyer,s.good,s.quantity);city.resources?.moveLots(s,s.buyer,s.good,s.quantity);
        const previousStock=s.buyer.inventory[s.good]||0;s.buyer.inventory[s.good]+=s.quantity;s.inventory[s.good]=0;
        if(s.importClaimBuyerId){const claimant=city.building(s.importClaimBuyerId);if(claimant){claimant.importIncoming??={};claimant.importIncoming[s.good]=Math.max(0,(claimant.importIncoming[s.good]||0)-s.quantity);const claims=s.buyer.claims??{},claim=claims[claimant.id]??={};claim[s.good]=(claim[s.good]||0)+s.quantity;claims[claimant.id]=claim;s.buyer.claims=claims;}}
        city.transfer(s.accountId,s.seller.accountId,s.cost,`Importação: ${city.economy.goods[s.good].label}`,{good:s.good,quantity:s.quantity,shipmentId:s.id,imported:true,brand:s.importBrand});
        if(s.serviceFees?.length)for(const service of s.serviceFees)city.transfer(s.accountId,service.accountId,service.amount,'Comissão ou tarifa comercial',{shipmentId:s.id,good:s.good,quantity:s.quantity});
        this.recordReceivedCost(s,previousStock);
        const payer=city.accounts.get(s.payerAccountId);if(payer?.entity?.properties.cityBuilding){payer.totalExpenses+=s.cost+(s.fee||0)+(s.serviceFee||0);if(s.purpose==='work-meals')payer.mealPurchaseCost+=s.cost;}
        city.economy.recordGoods('delivery',s.good,s.quantity,s.seller.id,s.buyer.id,{shipmentId:s.id,imported:true});
        city.history.record('sale',`${s.quantity} ${city.economy.goods[s.good].label}: ${city.accountName(s.seller.accountId)} → ${city.accountName(s.payerAccountId)}.`,[s.seller.accountId,s.payerAccountId,s.buyer.accountId],{amount:s.cost,good:s.good,quantity:s.quantity,shipmentId:s.id});
        this.releaseDriver(s);s.status='delivered';s.completedAt=city.minute;this.delivered++;
        city.log(`Importação recebida no depósito municipal: ${s.quantity} ${city.economy.goods[s.good].label}.`,'transport',[],{kind:'import-delivered',shipmentId:s.id,good:s.good,quantity:s.quantity,imported:true,brand:s.importBrand||null});
        continue;
      }
      let c = city.society.citizen(s.driverId);
      if(c&&c.deliveryId!==s.id)continue;
      if(s.batchReadyAt>city.minute)continue;
      if (c?.workMeal) continue;
      if (c && (city.urgentNeed(c) || this.capacity(c)<(c.deliveryLoad||s.quantity) || city.hour < 7 || city.hour >= 20)) { if (s.pickedUp) s.position = { x: c.entity.x, y: c.entity.y }; this.releaseDriver(s); c = null; s.status = 'waiting'; }
      if (!c) {
        s.driverId = null;
        if(!this.readyForDispatch(s))continue;
        const dispatchRetry=city.fastForward?(city.fastForward2?20+(s.id%11):10+(s.id%6)):5;
        if (city.hour < 7 || city.hour >= 20 || s.lastDispatchAttempt!=null&&city.minute-s.lastDispatchAttempt<dispatchRetry || dispatchBudget <= 0) continue;
        s.lastDispatchAttempt = city.minute;
        for (const candidate of this.candidates(s)) {
          if (dispatchBudget-- <= 0) break;
          const path = city.findPath(candidate.entity, s.position); if (path === null) continue;
          c = candidate;c.informalHaulId=!s.carrierId&&!c.jobId&&!(c.businessIds?.length)&&s.fee>0?s.id:null;if(c.informalHaulId){s.informalDriverId=c.id;city.history.record('service',`${c.entity.properties.name} aceitou o frete informal #${s.id}.`,[s.payerAccountId,c.accountId,s.buyer.accountId],{kind:'haul-gig-accepted',shipmentId:s.id,citizenIds:[c.id],good:s.good,quantity:s.quantity,amount:s.fee,minute:city.minute});city.log(`${c.entity.properties.name} aceitou o frete informal #${s.id}.`,'transport',[c.id],{kind:'haul-gig-accepted',shipmentId:s.id,amount:s.fee});}this.city.furniture?.release(c);c.deliveryLeg = 'pickup'; c.task = 'transport'; c.servicePaid = null; c.deliveryId = s.id; c.path = path; s.driverId = c.id; s.status = 'in-transit'; this.groupJourney(s,c); break;
        }
        if (!c) {if(s.carrierId&&!s.requireCarrier&&s.fee>0&&city.minute-s.createdAt>=30){s.carrierId=null;s.allowFreelanceUntil=city.minute+30;}if(s.quantity>24&&city.minute-s.createdAt>=60)this.splitLoad(s,24);continue;}
      }
      const carrierEmployer = city.building(s.carrierId);
      if (carrierEmployer && c.jobId === carrierEmployer.id && carrierEmployer.balance < carrierEmployer.wage) {
        if (s.pickedUp) s.position = { x: c.entity.x, y: c.entity.y };
        this.releaseDriver(s); s.status = 'waiting'; continue;
      }
      if (carrierEmployer && c.jobId === carrierEmployer.id) {
        city.payWage(c,carrierEmployer,carrierEmployer.wage);
        city.economy.practice(c, 'logistics');
      }
      c.task = 'transport';
      if(c.mobilityTrip||c.ridingVehicleId)continue;
      if (!c.path.length) {
        const goal = c.deliveryLeg === 'delivery' ? s.buyer.door : s.position;
        if (Math.hypot(c.entity.x - goal.x, c.entity.y - goal.y) > .9) {
          const path = city.findPath(c.entity, goal);
          if (path === null) { if (s.pickedUp) s.position = { x: c.entity.x, y: c.entity.y }; this.releaseDriver(s); s.status = 'waiting'; continue; }
          c.path = path;
        }
      }
      if (c.path.length) { c.action = `Transportando ${city.economy.goods[s.good].label} / frete ${s.id}`; continue; }
      if (c.deliveryLeg !== 'delivery') {
        s.pickedUp = true;
        const path = city.findPath(c.entity, s.buyer.door);
        if (path === null) { s.pickedUp = false; this.releaseDriver(s); continue; }
        c.path = path; c.deliveryLeg = 'delivery';
        if(c.deliveryBatchIds)for(const other of this.shipments)if(c.deliveryBatchIds.includes(other.id))other.pickedUp=true;
      } else {
        if(s.buyer.lampPost && (s.refillLabor=(s.refillLabor||0)+1)<4) {c.action='Abastecendo lamparina';continue;}
        s.buyer.incoming[s.good] -= s.quantity;
        if (inventoryFree(s.buyer) < s.quantity) { s.buyer.incoming[s.good] += s.quantity; s.status = 'waiting-space'; continue; }
        if(s.good==='roupas'){if(s.purpose==='liquidated-party-caps')for(const g of s.garments||[]){g.ownerHistory??=[];g.ownerHistory.push({ownerId:s.buyer.accountId,ownerName:s.buyer.entity.properties.name,minute:city.minute,event:'compra de boné de partido liquidado'});g.formerPartyId=g.liquidatedPartyId;delete g.liquidatedPartyId;}moveGarments(s,s.buyer,s.quantity);}
        city.publications.moveStock(s,s.buyer,s.good,s.quantity);city.vehicles.moveStock(s,s.buyer,s.good,s.quantity);city.paint.move(s,s.buyer,s.good,s.quantity);
        city.substances?.moveLots(s,s.buyer,s.good,s.quantity);city.resources?.moveLots(s,s.buyer,s.good,s.quantity);
        const previousStock=s.buyer.inventory[s.good]||0;s.buyer.inventory[s.good] += s.quantity; s.inventory[s.good] = 0;
        if(s.imported&&s.importClaimBuyerId){const claimant=city.building(s.importClaimBuyerId);if(claimant){claimant.importIncoming??={};claimant.importIncoming[s.good]=Math.max(0,(claimant.importIncoming[s.good]||0)-s.quantity);const claims=s.buyer.claims??{},claim=claims[claimant.id]??={};claim[s.good]=(claim[s.good]||0)+s.quantity;claims[claimant.id]=claim;s.buyer.claims=claims;}}
        if(s.buyer.lampPost) {s.buyer.inventory.oleo--;s.buyer.lampPost.fuel+=48;s.buyer.lampPost.lit=(city.hour<6||city.hour>=18);s.buyer.lampPost.supplyStatus='Abastecido';city.economy.consumed.oleo++;city.economy.recordGoods('lamp-refill','oleo',1,s.seller.id,s.buyer.lampPost.id);}
        city.transfer(s.accountId, s.seller.accountId, s.cost, `${s.imported?'Importação':'Atacado'}: ${city.economy.goods[s.good].label}`,{good:s.good,quantity:s.quantity,shipmentId:s.id,...(s.imported?{imported:true,brand:s.importBrand}: {})});
        const carrier = city.building(s.carrierId);
        const informal=c.informalHaulId===s.id&&s.fee>0;
        if(!informal)s.informalDriverId=null;
        const freightPayee=carrier?.active?carrier.accountId:c.accountId;
        city.transfer(s.accountId, freightPayee, s.fee, carrier?.active ? 'Frete entregue' : 'Pagamento de frete informal',{shipmentId:s.id,informal});
        if(s.serviceFees?.length){for(const service of s.serviceFees)city.transfer(s.accountId,service.accountId,service.amount,'Comissão ou tarifa comercial',{shipmentId:s.id,good:s.good,quantity:s.quantity});}else if (s.serviceFee) city.transfer(s.accountId, s.serviceAccountId, s.serviceFee, 'Serviço de coleta');
        this.recordReceivedCost(s,previousStock);
        const buyerAccount = city.accounts.get(s.payerAccountId || s.buyer.accountId);
        if (buyerAccount?.entity?.properties.cityBuilding) { buyerAccount.totalExpenses += s.cost + s.fee + (s.serviceFee || 0); if (s.purpose === 'work-meals') buyerAccount.mealPurchaseCost += s.cost + s.fee; }
        if(s.purpose==='waste-collection')city.sanitation.collected+=s.quantity;
        city.economy.recordGoods('delivery', s.good, s.quantity, s.seller.id, s.buyer.id, {shipmentId:s.id});
        city.history.record('sale', `${s.quantity} ${city.economy.goods[s.good].label}: ${city.accountName(s.seller.accountId)} → ${city.accountName(s.payerAccountId)}.`,[s.seller.accountId,s.payerAccountId,s.buyer.accountId],{amount:s.cost,good:s.good,quantity:s.quantity,shipmentId:s.id});
        city.history.record('service',s.buyer.lampPost?'Abastecimento de lamparina concluído.':'Frete entregue.',[carrier?.accountId,s.payerAccountId,c.accountId,s.buyer.accountId],{amount:s.fee+s.serviceFee,shipmentId:s.id,provider:carrier?.entity.properties.name||(informal?'Trabalhador autônomo':'Transporte próprio'),quantity:s.quantity,informal});
        city.reputation.completed(carrier, c, 'entrega concluída', {shipmentId:s.id});
        city.economy.practice(c, 'logistics', 10); this.completeDriver(s);
        s.status = 'delivered'; s.completedAt = city.minute; this.delivered++;
        city.log(`Frete ${s.id} entregue: ${s.quantity} ${city.economy.goods[s.good].label}${s.imported?` importados de ${s.importBrand||s.seller.name}`:''}${carrier?' por transportadora':informal?' por trabalhador autônomo':' por transporte próprio'}.`, 'transport', [c.id], { kind: s.imported?'import-delivered':'shipment-delivered', shipmentId: s.id, buildingIds:[s.seller.entity?.id,s.buyer.entity?.id,carrier?.id].filter(id=>id!=null), accounts:[s.seller.accountId,s.buyer.accountId,s.payerAccountId].filter(Boolean), good:s.good, quantity:s.quantity,informal,imported:!!s.imported,brand:s.importBrand||null });
      }
    }
    // Retain every active load, plus the latest 100 completed records.
    const completed = this.shipments.filter(s => ['delivered', 'cancelled'].includes(s.status));
    for (const s of completed.slice(0, -100)) { this.city.accounts.delete(s.accountId); this.shipments.splice(this.shipments.indexOf(s), 1); }
  }
}
