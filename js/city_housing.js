import {economicPolicy} from './city_economic_policies.js';
import {urbanBusinessFloors} from './city_urbanism.js';
import {reducedCadence} from './city_fast_forward.js';
import {colorAffinity,buildingColor} from './city_colors.js';
import {DEVELOPMENT_RULES} from './city_development.js?v=road-network-cache-1';
import {settlementConnected} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {architecturePlanFor} from './city_architecture_plans.js';
export const HOUSING_RULES = { roomPrice: 120000, roomRent: 120, livingReserve: 3000, defaultDays: 3, unsoldRentalAfter: 1440 };
export const SOCIAL_HOUSING_TYPES = Object.freeze(['super_popular_housing','popular_housing','popular_luxury_housing']);
export const HOUSING_TYPES = Object.freeze(['residential',...SOCIAL_HOUSING_TYPES,'luxury_housing']);
const NO_RESIDENTS=Object.freeze([]);
function resetHousingSleep(c){
  // Moving into a home should redirect sleep, but must not discard an active
  // delivery, informal job, appointment or other unrelated commitment.
  if(c.task==='energy'&&!c.deliveryId&&!c.cleaningJobId&&!c.informalJobId&&!c.mobilityTrip&&!c.ridingVehicleId){c.task=null;c.targetId=null;c.path=[];}
}
const roomRoll=(b,u,salt=0)=>{let value=(b.id*2654435761^u.x*2246822519^u.y*3266489917^u.z*668265263^salt)>>>0;value^=value>>>16;return value%100;};
function configureRoomWindow(b,u){const roll=roomRoll(b,{...u,z:0},5);u.hasWindow=u.roomType==='bedroom'||u.roomType==='dining'||u.roomType==='laundry'||u.roomType==='plenary'||u.roomType==='treatment'||u.roomType==='office'&&roll<78||u.roomType==='workspace'&&roll<58||u.roomType==='service'&&roll<42;u.windowStyle=['sash','tall','picture','round','shuttered'][roomRoll(b,{x:0,y:0,z:0},11)%5];}

/** Interior cells outside the central stair row are usable rooms. */
export function floorCells(b, z) {
  const cells = [],x0=0,y0=0,width=b.width,depth=b.depth,x1=width-1,y1=depth-1;
  const architecturalPlan=architecturePlanFor(b);
  if(architecturalPlan)return architecturalPlan.cellsForFloor(z).map(({x,y})=>({x,y,z}));
  if(['farm','farm_tower'].includes(b.type)&&b.constructionKind==='building'){for(let y=0;y<depth;y++)for(let x=0;x<width;x++)if(x!==Math.floor(width/2))cells.push({x,y,z});return cells;}
  if (b.constructionKind === 'open-air'||b.type==='council_chamber'&&z===0) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells.push({ x, y, z }); return cells; }
  if (width >= 3 && depth >= 3) {
    const stairX = Math.floor(width / 2);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!(x === stairX && y >= 1 && y <= y1 - 1)) cells.push({ x, y, z });
    return cells;
  }
  for (let x = x0; x <= x1; x++) cells.push({ x, y: y0, z });
  for (let y = y0+1; y <= y1; y++) cells.push({ x: x1, y, z });
  if (depth > 1) for (let x = x1 - 1; x >= x0; x--) cells.push({ x, y: y1, z });
  if (width > 1) for (let y = y1 - 1; y > y0; y--) cells.push({ x: x0, y, z });
  return cells;
}
export class CityHousing {
  constructor(city) { this.city = city; this.homes = new Map(); this.rentPolicyVersion=2; this.sharedRoomHousingVersion=1; }
  addFloor(b, z, ownerId) {
    const spec = this.city.buildingTypes[b.type], units = [];
    const housingType = HOUSING_TYPES.includes(b.type);
    const planForFloor=architecturePlanFor(b);
    for (const { x, y } of floorCells(b, z)) {
      const plannedRoomType=planForFloor?.roomTypeForCell?.(z,x,y,b.type);
      const u = { id: `${b.id}:${x}:${y}:${z}`, buildingId: b.id, x, y, z, width: 1, depth: 1, roomType:plannedRoomType|| (b.type==='council_chamber'?(z===0?'plenary':'office'):housingType?'bedroom':'workspace'), homeId: null, ownerId, tenantId: null, occupantId: !housingType && b.active ? b.accountId : null, rent: this.city.currency.price(housingType ? HOUSING_RULES.roomRent * (b.type === 'luxury_housing' ? 2 : 1) : spec.rent), price: this.city.currency.price(housingType ? HOUSING_RULES.roomPrice * (b.type === 'luxury_housing' ? 3 : 1) : spec.price), forSale:ownerId==='treasury'&&!['council_chamber',...SOCIAL_HOUSING_TYPES].includes(b.type), forRent: false, arrears: 0, missedDays: 0 };
      b.units.push(u); this.city.units.set(u.id, u); units.push(u);
    }
    const architecturalPlan=planForFloor;
    if(architecturalPlan){
      b.circulation??=[];
      const existing=new Set(b.circulation.map(({x,y,z:floor})=>`${x},${y},${floor}`));
      for(const cell of architecturalPlan.circulationForFloor(z)){
        const key=`${cell.x},${cell.y},${cell.z}`;
        if(!existing.has(key)){b.circulation.push(cell);existing.add(key);}
      }
    }else if (b.constructionKind !== 'open-air'&&!(b.type==='council_chamber'&&z===0)&&b.width>=3&&b.depth>=3) {
      const stairX=Math.floor(b.width/2);
      for (let y=1;y<b.depth-1;y++)(b.circulation??=[]).push({x:stairX,y,z});
    }
    if (housingType) {
      const shared = b.type==='popular_housing'||b.type==='super_popular_housing';
      const floorGroups=new Map();for(const u of units){let a=floorGroups.get(u.z);if(!a)floorGroups.set(u.z,a=[]);a.push(u);}
      if(b.type==='super_popular_housing'&&units.length&&!b.sharedBathroomUnitId){const bathroom=units[0];bathroom.roomType='bathroom';b.sharedBathroomUnitId=bathroom.id;}
      for(const [floor,floorUnits] of floorGroups){
        const dwellingUnits=architecturalPlan?.kind==='mercantile_sobrado'&&floor===0?[]:floorUnits;
        if(!dwellingUnits.length)continue;
        let bathroom=null,bedrooms=dwellingUnits;
        if(b.type==='popular_housing'){bathroom=dwellingUnits[0];bathroom.roomType='bathroom';bedrooms=dwellingUnits.slice(1);}
        if(b.type==='super_popular_housing')bedrooms=dwellingUnits.filter(u=>u.id!==b.sharedBathroomUnitId);
        if(b.type==='popular_luxury_housing'){
          const rooms=dwellingUnits,id=`home:${rooms[0].id}`;if(rooms[0])rooms[0].roomType='bedroom';if(rooms[1])rooms[1].roomType='bathroom';if(rooms[2])rooms[2].roomType='dining';if(rooms[3]&&roomRoll(b,{...rooms[3],z:0},29)<62)rooms[3].roomType='laundry';
          const home={id,buildingId:b.id,unitIds:rooms.map(u=>u.id),createdAt:this.city.minute};for(const u of rooms)u.homeId=id;this.homes.set(id,home);continue;
        }
        if(b.type==='residential'||b.type==='luxury_housing'){
          const groupSize=b.type==='luxury_housing'?4:2;
          for(let i=0;i<floorUnits.length;i+=groupSize){const rooms=floorUnits.slice(i,i+groupSize),id=`home:${rooms[0].id}`;if(rooms[1])rooms[1].roomType='bathroom';if(groupSize===4&&rooms[2])rooms[2].roomType='dining';if(groupSize===4&&rooms[3]&&roomRoll(b,{...rooms[3],z:0},29)<62)rooms[3].roomType='laundry';const home={id,buildingId:b.id,unitIds:rooms.map(u=>u.id),createdAt:this.city.minute};for(const u of rooms)u.homeId=id;this.homes.set(id,home);}
          continue;
        }
        for(const room of bedrooms){const id=`home:${room.id}`,bathroomUnitId=b.type==='super_popular_housing'?b.sharedBathroomUnitId:bathroom?.id;const home={id,buildingId:b.id,unitIds:[room.id],bathroomUnitId,sharedBathroom:shared,sharedBathroomFloor:floor,createdAt:this.city.minute};room.homeId=id;this.homes.set(id,home);}
      }
    }
    if(b.type==='laundromat'&&units[0])units[0].roomType='laundry';
    else if(b.type==='barber'){
      const serviceRooms=Math.min(Math.max(1,b.jobs||2),Math.max(0,units.length-1));
      for(let i=0;i<serviceRooms;i++)units[i].roomType='service';
      if(units.length>serviceRooms+1)units[serviceRooms].roomType='waiting';
    }
    else if(!housingType&&b.type!=='farm'&&b.constructionKind!=='open-air'&&b.type!=='council_chamber'&&units.length>=6&&roomRoll(b,{...units[0],z:0},37)<22)units[0].roomType='laundry';
    for(const u of units)configureRoomWindow(b,u);
    b.layoutRevision=(b.layoutRevision||0)+1;
    return units;
  }
  units(home) { return home.unitIds.map(id => this.city.units.get(id)).filter(Boolean); }
  homeColor(home){const b=this.city.building(home.buildingId),room=this.units(home).find(u=>u.roomType==='bedroom');return b?.wallColors?.[room?.id]||buildingColor(b);}
  home(c) { return this.homes.get(c.homeId); }
  hasDining(home) { return this.units(home).some(u => u.roomType === 'dining'); }
  invalidateResidents(){this.residentsByHome=null;}
  indexResidents() {
    const city=this.city;
    if(!this.residentsByHome||this.residentsMinute!==city.minute||this.residentsPopulation!==city.citizens.length){
      const index=new Map();for(const c of city.citizens)if(!c.entity.destroyed&&c.homeId){let people=index.get(c.homeId);if(!people)index.set(c.homeId,people=[]);people.push(c);}
      this.residentsByHome=index;this.residentsMinute=city.minute;this.residentsPopulation=city.citizens.length;
    }
    return this.residentsByHome;
  }
  residents(home) {
    this.indexResidents();
    return this.residentsByHome.get(home.id)?.slice()||NO_RESIDENTS;
  }
  residentAccessStatus(home,citizen) {
    const residents=this.indexResidents().get(home.id);if(!residents?.length)return 0;
    for(const resident of residents)if(resident.id===citizen.id)return 2;
    for(const resident of residents){const relation=this.city.relationships.view(resident,citizen);if(relation&&relation.affection>=65&&relation.trust>=50&&relation.resentment<30)return 2;}
    return 1;
  }
  hasBathroom(home) { return !!home?.bathroomUnitId&&this.city.units.get(home.bathroomUnitId)?.roomType==='bathroom'||this.units(home).some(u => u.roomType === 'bathroom'); }
  price(home) { return this.units(home).reduce((n, u) => n + u.price, 0); }
  rent(home, citizen = null) { if(this.isSocial(home))return 0;return this.units(home).reduce((n, u) => n + (citizen && u.ownerId === citizen.accountId ? 0 : u.rent), 0); }
  isSocial(home) {
    const units=home?this.units(home):[];
    return SOCIAL_HOUSING_TYPES.includes(this.city.building(home?.buildingId)?.type) && units.length>0 && units.every(u=>u.ownerId==='treasury');
  }
  configureSocialHousing() {
    for(const home of this.homes.values())if(this.isSocial(home)) {
      const building=this.city.building(home.buildingId);
      for(const unit of this.units(home)) {
        unit.forSale=false;unit.forRent=false;unit.rent=0;unit.arrears=0;unit.missedDays=0;
        if(unit.occupantId===building.accountId)unit.occupantId=null;
      }
    }
  }
  shareHome(c, partner, reason = 'partner') {
    const home=this.home(partner);
    if(!home || partner.homeShareWith===c.id || reason==='friend' && (partner.homeShareWith || !this.city.relationships.canShareHome(partner,c) || this.residents(home).length>=4))return false;
    this.release(c);
    c.homeShareReason=reason;c.homeShareWith=partner.homeShareWith||partner.id;c.homeId=home.id;c.homeUnitId=partner.homeUnitId;
    this.invalidateResidents();
    c.homelessSince=null;resetHousingSleep(c);
    for(const child of this.city.citizens.filter(p=>p.guardianId===c.id && !this.city.society.isAdult(p)))this.houseChild(child,c);
    this.city.history.record('housing',`${c.entity.properties.name} passou a compartilhar moradia com ${partner.entity.properties.name}.`,[c.accountId,this.city.building(home.buildingId)?.accountId],{homeId:home.id,regime:this.isSocial(home)?'social':'shared'});
    return true;
  }
  grantSocialHome(c,home,prevalidatedVacancy=false) {
    const city=this.city,units=this.units(home),building=city.building(home.buildingId);
    if(!city.society.isAdult(c) || !this.isSocial(home) || !this.hasBathroom(home) || !units.some(u=>u.roomType==='bedroom') || units.some(u=>u.tenantId) || !prevalidatedVacancy&&this.residents(home).length)return false;
    // Allocation only needs reachability, not a retained waypoint list. A
    // connected ground component proves a route exists; unknown components
    // and possible skybridge routes fall back to path search without copying.
    if(settlementConnected(city,c.entity,building.door)!==true&&city.findPath(c.entity,building.door,{copy:false})===null)return false;
    this.release(c);
    for(const unit of units){unit.tenantId=c.accountId;unit.occupantId=null;unit.rentPayerId=null;unit.arrears=0;unit.missedDays=0;}
    c.homeId=home.id;c.homeUnitId=units.find(u=>u.roomType==='bedroom').id;c.homelessSince=null;resetHousingSleep(c);
    this.invalidateResidents();
    for(const child of city.citizens.filter(p=>p.guardianId===c.id && !city.society.isAdult(p)))this.houseChild(child,c);
    const partner=city.society.citizen(c.partnerId);if(partner && !partner.homeUnitId)this.shareHome(partner,c);
    const message=`${c.entity.properties.name} recebeu ocupação gratuita em ${building.entity.properties.name}; o imóvel continua público.`;
    city.history.record('housing',message,[c.accountId,building.accountId,'treasury'],{homeId:home.id,regime:'social',amount:0});
    city.log(message,'housing',[c.id],{kind:'social-housing-assigned',homeId:home.id,buildingId:building.id});return true;
  }
  assignSocialHomes() {
    const city=this.city;
    const waiting=city.citizens.filter(c=>!c.entity.destroyed && city.society.isAdult(c) && !c.homeUnitId);
    if(!waiting.length)return;
    for(const c of waiting)c.homelessSince??=city.minute;
    const counts=new Map();for(const person of city.citizens)if(!person.entity.destroyed&&!city.society.isAdult(person))counts.set(person.guardianId,(counts.get(person.guardianId)||0)+1);
    const priorities=new Map(waiting.map(c=>[c.id,{dependents:(counts.get(c.id)||0)+(c.partnerId!==c.id?(counts.get(c.partnerId)||0):0),means:c.balance+city.bank.savings(c.accountId)}]));
    const dependents=c=>priorities.get(c.id).dependents;
    const means=c=>priorities.get(c.id).means;
    waiting.sort((a,b)=>dependents(b)-dependents(a)||means(a)-means(b)||a.homelessSince-b.homelessSince||a.id-b.id);
    const vacant=[...this.homes.values()].filter(h=>this.isSocial(h) && this.hasBathroom(h) && this.units(h).every(u=>!u.tenantId) && !this.residents(h).length);
    for(const c of waiting) {
      if(c.homeUnitId)continue;
      const partner=city.society.citizen(c.partnerId);
      if(partner?.homeUnitId && this.shareHome(c,partner))continue;
      for(let i=0;i<vacant.length;i++)if(this.grantSocialHome(c,vacant[i],true)){vacant.splice(i,1);break;}
    }
  }
  release(c) {
    const home = this.home(c), units = home ? this.units(home) : [this.city.units.get(c.homeUnitId)].filter(Boolean);
    for (const u of units) if (u.tenantId === c.accountId) { u.tenantId = null; u.rentPayerId = null; u.arrears = 0; u.missedDays = 0; }
    c.homeUnitId = null; c.homeId = null; c.homeShareWith = null;c.homelessSince??=this.city.minute;
    if (home) for (const resident of this.city.citizens.filter(p => p.homeId === home.id && (p.guardianId === c.id || p.homeShareWith === c.id))) { resident.homeId = null; resident.homeUnitId = null; resident.homeShareWith = null; }
    this.invalidateResidents();
  }
  rentHome(c, home) {
    const units = this.units(home), payer = this.city.payerFor(c), rent = this.rent(home, c);
    if (this.isSocial(home) || !units.length || !units.some(u => u.roomType === 'bedroom') || units.some(u => u.ownerId !== c.accountId && !u.forRent) || units.some(u => u.tenantId && u.tenantId !== c.accountId) || (this.city.accounts.get(payer)?.balance || 0) < rent) return false;
    if (c.homeId === home.id) return true;
    this.release(c);
    for (const u of units) {
      if (u.ownerId !== c.accountId) this.city.transfer(payer, u.ownerId, u.rent, 'Primeiro aluguel');
      u.tenantId = c.accountId; u.rentPayerId = payer === c.accountId ? null : payer; u.arrears = 0; u.missedDays = 0;
    }
    c.homeId = home.id; c.homeUnitId = units.find(u => u.roomType === 'bedroom').id; resetHousingSleep(c);
    this.invalidateResidents();
    this.city.log(`${c.entity.properties.name} passou a morar em ${home.id}, com ${units.length} cômodos.`, 'housing', [c.id], { kind: 'home-lease', homeId: home.id, rent });
    for (const child of this.city.citizens.filter(p => p.guardianId === c.id && !this.city.society.isAdult(p))) this.houseChild(child, c);
    return true;
  }
  buyHome(c, home) {
    const units = this.units(home), total = this.price(home);
    if (this.isSocial(home) || !units.length || units.some(u => !u.forSale || u.ownerId === c.accountId) || c.balance < total + this.city.currency.price(HOUSING_RULES.livingReserve)) return false;
    for (const u of units) if (!this.city.buyUnit(c.id, u.id)) throw Error('Compra de moradia mudou durante transação síncrona.');
    return true;
  }
  houseChild(child, parent) {
    const home = this.home(parent); if (!home) return false;
    if (child.homeUnitId && child.homeUnitId !== parent.homeUnitId) this.release(child);
    if(child.homeId!==home.id)this.invalidateResidents();
    child.guardianId = parent.id; child.homeId = home.id; child.homeUnitId = parent.homeUnitId; return true;
  }
  market() {
    this.configureSocialHousing();
    for (const home of this.homes.values()) {
      const units = this.units(home), b = this.city.building(home.buildingId); if (!b || !units.length) continue;
      // Municipal residential properties can be rented while still being
      // offered for sale. Social homes remain free and use their own queue.
      if(['residential','luxury_housing'].includes(b.type)&&units.every(u=>u.ownerId==='treasury'))for(const u of units){u.forRent=economicPolicy(this.city,'municipalRentals');if(!u.tenantId){const discount=economicPolicy(this.city,'municipalRentDiscount'),previous=u.municipalRentDiscountApplied||0;if(discount!==previous){u.rent=Math.round(u.rent*(1-discount)/(1-previous));u.municipalRentDiscountApplied=discount;}}}
      const builder = this.city.accounts.get(units[0].ownerId);
      if (builder?.type === 'builder' && units.every(u => u.ownerId === builder.accountId) && this.city.minute - home.createdAt >= HOUSING_RULES.unsoldRentalAfter) for (const u of units) { u.forSale = true; u.forRent = true; }
    }
  }
  assign() {
    if(!reducedCadence(this.city,this,'housing-assignment',120,180,`${this.city.buildings.length}:${this.city.housing?.homes?.size??this.homes.size}:${this.city.units.size}:${this.city.citizens.length}`))return;
    this.market();
    this.assignSocialHomes();
    const candidateHousingOptions=[],optionsByHome=new Map();
    for(const home of this.homes.values()){
      const building=this.city.building(home.buildingId);if(!building)continue;
      const units=this.units(home);if(!units.length)continue;
      const bedroom=units.find(u=>u.roomType==='bedroom'),hasBathroom=!!home.bathroomUnitId&&this.city.units.get(home.bathroomUnitId)?.roomType==='bathroom'||units.some(u=>u.roomType==='bathroom');
      const social=SOCIAL_HOUSING_TYPES.includes(building.type)&&units.every(u=>u.ownerId==='treasury');
      const option={home,building,units,bedroom,hasBathroom,social,price:units.reduce((sum,u)=>sum+u.price,0),color:building.wallColors?.[bedroom?.id]||buildingColor(building)};if(!social)candidateHousingOptions.push(option);optionsByHome.set(home.id,option);
    }
    for (const c of this.city.citizens) {
      if (c.playerControlled || c.entity.destroyed) continue;
      if (!this.city.society.isAdult(c)) { const parent = this.city.society.guardian(c); if (parent) this.houseChild(c, parent); continue; }
      const partner = this.city.society.citizen(c.partnerId), partnerHome = partner && this.home(partner),existingHome=this.home(c);
      if(existingHome&&optionsByHome.get(existingHome.id)?.hasBathroom&&!c.homeShareWith&&!(partnerHome&&c.homeId!==partnerHome.id&&partner.id<c.id))continue;
      if (partnerHome && c.homeId !== partnerHome.id && (!this.home(c) || partner.id<c.id)) this.shareHome(c,partner);
      if(c.homeShareWith){const host=this.city.society.citizen(c.homeShareWith),shared=this.home(c);const permitted=host && shared && host.homeId===c.homeId && (partner?.homeId===c.homeId || this.city.relationships.canShareHome(host,c));if(!permitted){this.release(c);c.homeShareWith=null;}}
      if(!this.home(c))for(const relation of this.city.society.relationsFor(c.id).slice(0,6)){const friend=this.city.society.citizen(relation.a===c.id?relation.b:relation.a);if(friend && this.home(friend) && this.shareHome(c,friend,'friend'))break;}
      const current = this.home(c);
      if (current && this.hasBathroom(current)) continue;
      let best=null,bestHasBathroom=false,bestScore=Infinity;
      const payer=this.city.payerFor(c),payerBalance=this.city.accounts.get(payer)?.balance||0,reserve=this.city.currency.price(HOUSING_RULES.livingReserve),sustainableRentLimit=c.balance-Math.min(1500,c.balance*.25);
      for(const option of candidateHousingOptions){
        const {home,units,bedroom,hasBathroom}=option;
        if(!units.every(u=>!u.tenantId||u.tenantId===c.accountId))continue;
        if(current&&!hasBathroom)continue;
        const owned=units.every(u=>u.ownerId===c.accountId),rent=units.reduce((sum,u)=>sum+(u.ownerId===c.accountId?0:u.rent),0),rentable=!!bedroom&&units.every(u=>u.ownerId===c.accountId||u.forRent)&&payerBalance>=rent;
        const buyable=units.every(u=>u.forSale&&u.ownerId!==c.accountId)&&c.balance>=option.price+reserve;
        if(!rentable||!owned&&!buyable&&rent>sustainableRentLimit)continue;
        const score=rent*(1-.25*colorAffinity(c,option.color));
        if(best===null||Number(hasBathroom)>Number(bestHasBathroom)||hasBathroom===bestHasBathroom&&score<bestScore){best=option;bestHasBathroom=hasBathroom;bestScore=score;}
      }
      if(best){
        const owned=best.units.every(u=>u.ownerId===c.accountId);
        if(owned&&this.rentHome(c,best.home))continue;
        if(!c.playerManaged&&best.price+reserve<=c.balance&&this.buyHome(c,best.home)&&this.rentHome(c,best.home))continue;
        // Keep money for the next meals; a lease must be sustainable beyond its first payment.
        if(this.rent(best.home,c)+Math.min(1500,c.balance*.25)<=c.balance&&this.rentHome(c,best.home))continue;
      }
    }
  }
  invest(initial = false) {
    const city=this.city,investors=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)),homes=[...this.homes.values()],unhoused=investors.reduce((n,c)=>n+Number(!c.homeUnitId),0),demand=unhoused>0,targetRental=Math.max(2,Math.ceil(unhoused/4));
    let rentalUnits=0,vacantRentalHomes=0;
    const ownedHomes=new Map(),homesByOwner=new Map(),availableHomes=[];
    for(const home of homes){
      const units=this.units(home),building=city.building(home.buildingId),social=SOCIAL_HOUSING_TYPES.includes(building?.type)&&units.length>0&&units.every(u=>u.ownerId==='treasury');
      const forRent=units.length>0&&units.every(u=>u.forRent&&!u.tenantId),forSale=units.length>0&&units.every(u=>u.forSale&&!u.tenantId);
      if(!social&&forRent)rentalUnits++;
      if(!social&&units.length>0&&units.every(u=>!u.tenantId&&(u.forRent||u.forSale)))vacantRentalHomes++;
      if(!social&&forSale){availableHomes.push({home,units,price:units.reduce((sum,u)=>sum+u.price,0)});}
      const owners=new Set();
      for(const unit of units)if(unit.ownerId!=='treasury')owners.add(unit.ownerId);
      const owner=[...owners][0];if(owner)ownedHomes.set(owner,(ownedHomes.get(owner)||0)+1);
      for(const accountId of owners)homesByOwner.set(accountId,(homesByOwner.get(accountId)||0)+1);
    }
    const availableHomeIds=new Set(availableHomes.map(option=>option.home.id));
    for (const c of investors) {
      if(c.playerManaged)continue;
      if (!c.homeUnitId) {
        let bestOption=null,best=Infinity;for(const option of availableHomes){const {home,units,price}=option;if(!availableHomeIds.has(home.id)||!units.every(u=>u.ownerId!==c.accountId)||price+60000>=c.balance)continue;const score=price*(1-.25*colorAffinity(c,this.homeColor(home)));if(score<best){best=score;bestOption=option;}}
        if(bestOption&&this.buyHome(c,bestOption.home)){
          availableHomeIds.delete(bestOption.home.id);
          homesByOwner.set(c.accountId,(homesByOwner.get(c.accountId)||0)+1);
          if(this.rentHome(c,bestOption.home)){ownedHomes.set(c.accountId,(ownedHomes.get(c.accountId)||0)+1);vacantRentalHomes--;}
        }
      }
      if(!demand)continue;
      const personHomes=ownedHomes.get(c.accountId)||0;
      const landlord=c.homeUnitId&&(c.rentalPreference>=.76||c.businessIds.length>0||c.landlordSince!=null);
      if(!landlord||personHomes>=6||rentalUnits>=targetRental)continue;
      for (const {home,units,price} of availableHomes) {
        if(!availableHomeIds.has(home.id)||!units.every(u=>u.ownerId!==c.accountId))continue;
        let loan=null;
        if(price+this.city.currency.price(65000)>c.balance){
          const downPayment=Math.ceil(price*.25),needed=price-downPayment,banks=this.city.bank.available();
          if(c.balance<downPayment+this.city.currency.price(HOUSING_RULES.livingReserve))continue;
          for(const bank of banks){loan=this.city.bank.mortgage(bank,c,needed,{homeId:home.id});if(loan)break;}
          if(!loan)continue;
        }
        if(this.buyHome(c,home)){
          for(const u of units){u.forRent=true;u.forSale=false;}
          c.landlordSince??=this.city.minute;c.landlordPortfolio??=[];if(!c.landlordPortfolio.includes(home.id))c.landlordPortfolio.push(home.id);
          ownedHomes.set(c.accountId,personHomes+1);homesByOwner.set(c.accountId,(homesByOwner.get(c.accountId)||0)+1);availableHomeIds.delete(home.id);rentalUnits++;
          this.city.history.record('property',`${c.entity.properties.name} comprou uma moradia para alugar${loan?' com financiamento imobiliário':''}.`,[c.accountId],{kind:'landlord-acquisition',homeId:home.id,buildingId:home.buildingId,amount:price,loanId:loan?.id||null});
          this.city.log(`${c.entity.properties.name} entrou no mercado de aluguel e colocou ${units.length} cômodos disponíveis.`, 'housing',[c.id],{kind:'landlord-acquisition',homeId:home.id,buildingId:home.buildingId,units:units.length,loanId:loan?.id||null});
          break;
        }
        if(loan)this.city.bank.cancelMortgage(loan);
      }
    }
    this.developRentalProperty({homesByOwner,vacantRentalHomes});
  }
  developRentalProperty(profile=null){
    const city=this.city,unhoused=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)&&!c.homeUnitId).length;
    if(!unhoused||this.lastRentalDevelopmentDay===city.day)return false;
    const vacant=profile?.vacantRentalHomes??[...this.homes.values()].filter(h=>!this.isSocial(h)&&this.units(h).every(u=>!u.tenantId&&(u.forRent||u.forSale))).length;
    const planned=city.development.projects.filter(p=>p.type==='residential'&&!p.cancelled&&p.status!=='completed').length;
    if(unhoused<=vacant+planned)return false;
    this.lastRentalDevelopmentDay=city.day;
    let investorHomes=profile?.homesByOwner;
    if(!investorHomes){investorHomes=new Map();for(const home of this.homes.values())for(const owner of new Set(this.units(home).map(u=>u.ownerId).filter(id=>id!=='treasury')))investorHomes.set(owner,(investorHomes.get(owner)||0)+1);}
    const investors=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)&&c.homeUnitId&&(c.landlordSince!=null||c.rentalPreference>=.89||c.businessIds.length&&c.rentalPreference>=.78))
      .filter(c=>!c.playerManaged&&c.creditAllowed!==false&&!city.politics.officeHolder(c)&&(investorHomes.get(c.accountId)||0)<3)
      .sort((a,b)=>((b.skills.management||0)+b.rentalPreference*30+b.balance/100000)-((a.skills.management||0)+a.rentalPreference*30+a.balance/100000)||a.id-b.id);
    const plots=city.development.plots.filter(p=>p.ownerId==='treasury'&&p.forSale&&!p.buildingId&&!p.projectId&&p.width>=2&&p.depth>=2&&p.width<=8&&p.depth<=8&&!['farm','quarry'].includes(p.type)).sort((a,b)=>Math.abs(a.width*a.depth-4)-Math.abs(b.width*b.depth-4)||a.price-b.price);
    for(const owner of investors)for(const plot of plots){
      const width=Math.min(4,plot.width),depth=Math.min(4,plot.depth),floors=urbanBusinessFloors(city,'residential',plot.id,2),cells=width*depth*floors,stone=cells*DEVELOPMENT_RULES.stonePerCell;
      const constructionFee=cells*city.currency.price(DEVELOPMENT_RULES.constructionFeePerCell),materialBudget=stone*city.economy.goods.pedra.price+city.currency.price(24000);
      const budget=plot.price+stone*city.economy.goods.pedra.price+constructionFee+city.currency.price(20000)+materialBudget;
      let loan=null;const deficit=Math.max(0,budget-owner.balance);
      if(deficit){city.bank.developmentBanks();for(const bank of city.bank.available()){loan=city.bank.lendForBusiness(bank,owner,deficit,{type:'residential',score:82,budget});if(loan)break;}if(!loan)continue;}
      if(!city.development.buyPlot(owner.accountId,plot.id)){if(loan)city.bank.cancelBusinessLoan(loan);continue;}
      const project=city.development.beginProject(owner.accountId,plot.id,'residential',{width,depth,floors,sell:false,priority:65});
      if(!project){city.transfer('treasury',owner.accountId,plot.price,'Estorno de terreno: projeto de aluguel não iniciado');plot.ownerId='treasury';plot.forSale=true;if(loan)city.bank.cancelBusinessLoan(loan);continue;}
      project.landlordDevelopment=true;project.priority=65;
      if(loan){loan.projectId=project.id;loan.propertyDevelopment=true;loan.purpose='mortgage';loan.installments=1440;loan.dailyPayment=Math.ceil(loan.remaining/1440);loan.rate=.00015;project.loanId=loan.id;}
      owner.landlordSince??=city.minute;city.history.record('property','Investidor financiou uma construção residencial para oferecer novos aluguéis.',[owner.accountId,loan?.bankId?`business:${loan.bankId}`:null].filter(Boolean),{kind:'landlord-development',projectId:project.id,plotId:plot.id,amount:budget,loanId:loan?.id||null});
      city.log(`${owner.entity.properties.name} financiou um prédio residencial para ampliar a oferta de aluguel.`, 'housing',[owner.id],{kind:'landlord-development',projectId:project.id,plotId:plot.id,loanId:loan?.id||null,floors});return true;
    }
    return false;
  }
  collectRent() {
    const handled = new Set();
    for (const u of this.city.units.values()) {
      if (!u.tenantId || u.ownerId === u.tenantId || u.ownerId === u.rentPayerId) continue;
      const c = this.city.accounts.get(u.tenantId), home = this.home(c || {});
      if (!home) { if(u.rent>0)this.collectSingle(u); continue; }
      if(this.isSocial(home))continue;
      if (handled.has(home.id)) continue; handled.add(home.id);
      const units = this.units(home).filter(r => r.tenantId === c.accountId && r.ownerId !== c.accountId && r.ownerId !== (r.rentPayerId || c.accountId));
      const payer = units[0]?.rentPayerId || c.accountId, due = units.reduce((n, r) => n + r.rent + r.arrears, 0);
      if ((this.city.accounts.get(payer)?.balance || 0) >= due) for (const r of units) { this.city.transfer(payer, r.ownerId, r.rent + r.arrears, 'Aluguel diário'); r.arrears = 0; r.missedDays = 0; }
      else {
        for (const r of units) { r.arrears += r.rent; r.missedDays++; }
        if (units.some(r => r.missedDays >= HOUSING_RULES.defaultDays)) {
          this.city.log(`${c.entity.properties.name} perdeu a moradia por falta de pagamento e está na rua.`, 'housing', [c.id], { kind: 'eviction', homeId: home.id }); this.release(c);
        }
      }
    }
  }
  collectSingle(u) {
    const payer = u.rentPayerId || u.tenantId;
    if (this.city.transfer(payer, u.ownerId, u.rent + u.arrears, 'Aluguel diário')) { u.arrears = 0; u.missedDays = 0; }
    else { u.arrears += u.rent; u.missedDays++; if (u.missedDays >= HOUSING_RULES.defaultDays) { const c = this.city.accounts.get(u.tenantId); if (c) this.release(c); } }
  }
  migrateSharedRooms(){
    const city=this.city,peopleByRoom=new Map();
    for(const c of city.citizens)if(!c.entity.destroyed&&c.homeId&&c.homeUnitId){const key=`${c.homeId}|${c.homeUnitId}`;let people=peopleByRoom.get(key);if(!people)peopleByRoom.set(key,people=[]);people.push(c);}
    for(const home of [...this.homes.values()]){
      const b=city.building(home.buildingId);if(!b||!['super_popular_housing','popular_housing'].includes(b.type))continue;
      const bedrooms=this.units(home).filter(u=>u.roomType==='bedroom');if(bedrooms.length<2)continue;
      const primaryTenant=bedrooms[0].tenantId;
      for(const room of bedrooms.slice(1)){
        const id=`home:${room.id}`;if(this.homes.has(id))continue;
        home.unitIds=home.unitIds.filter(unitId=>unitId!==room.id);
        const residents=peopleByRoom.get(`${home.id}|${room.id}`)||[];
        if(!residents.length&&room.tenantId===primaryTenant){room.tenantId=null;room.rentPayerId=null;room.arrears=0;room.missedDays=0;}
        for(const c of residents)c.homeId=id;
        room.homeId=id;this.homes.set(id,{...home,id,unitIds:[room.id]});
      }
    }
    for(const b of city.buildings){
      if(b.entity.destroyed||!['super_popular_housing','popular_housing'].includes(b.type))continue;
      for(const room of b.units){
        if(room.roomType!=='bedroom'||room.homeId&&this.homes.has(room.homeId))continue;
        const bathroom=b.type==='super_popular_housing'?city.units.get(b.sharedBathroomUnitId):b.units.find(u=>u.z===room.z&&u.roomType==='bathroom');if(!bathroom)continue;
        const id=`home:${room.id}`;room.homeId=id;this.homes.set(id,{id,buildingId:b.id,unitIds:[room.id],bathroomUnitId:bathroom.id,sharedBathroom:true,sharedBathroomFloor:room.z,createdAt:city.minute});
      }
      const homes=[...this.homes.values()].filter(h=>h.buildingId===b.id);
      for(const bathroom of b.units.filter(u=>u.roomType==='bathroom'))city.sanitation.addFacility(b,{unitId:bathroom.id,homeIds:homes.filter(h=>h.bathroomUnitId===bathroom.id).map(h=>h.id),access:'home'});
    }
    this.invalidateResidents();this.sharedRoomHousingVersion=1;
  }
  reconcile() {
    if(this.rentPolicyVersion!==2){for(const home of this.homes.values()){const b=this.city.building(home.buildingId);if(!b||!HOUSING_TYPES.includes(b.type))continue;const cap=this.city.currency.price(HOUSING_RULES.roomRent*(b.type==='luxury_housing'?2:1));for(const unit of this.units(home))if(unit.rent>cap){unit.rent=cap;unit.arrears=0;unit.missedDays=0;}}this.rentPolicyVersion=2;}
    const homesByBuilding=new Map();
    for(const [id,home] of this.homes){
      if(!this.city.building(home.buildingId)){this.homes.delete(id);continue;}
      let homes=homesByBuilding.get(home.buildingId);if(!homes)homesByBuilding.set(home.buildingId,homes=[]);homes.push(home);
    }
    for(const b of this.city.buildings)if(b.type==='super_popular_housing'&&b.units.length){
      const bathroom=b.units.find(u=>u.id===b.sharedBathroomUnitId&&u.roomType==='bathroom')||b.units.filter(u=>u.roomType==='bathroom').sort((a,b)=>a.z-b.z)[0];
      if(!bathroom)continue;b.sharedBathroomUnitId=bathroom.id;
      for(const u of b.units)if(u.roomType==='bathroom'&&u!==bathroom){u.roomType='bedroom';configureRoomWindow(b,u);b.layoutRevision=(b.layoutRevision||0)+1;this.city.sanitation.removeFacility(`toilet:${u.id}`);}
      const homes=homesByBuilding.get(b.id)||[];for(const h of homes)h.bathroomUnitId=bathroom.id;
      const facility=this.city.sanitation.facilities.get(`toilet:${bathroom.id}`);if(facility)this.city.sanitation.updateFacilityHomeIds(facility,homes.map(h=>h.id));
    }
    if(this.sharedRoomHousingVersion!==1)this.migrateSharedRooms();
  }
}
