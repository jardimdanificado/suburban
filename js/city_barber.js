import {HAIR_STYLES,HAIR_COLORS,citizenHair,setCitizenHair,validHairSelection} from './city_hair.js';
import {invalidateActivitySearch} from './city_activity_search.js';

const WEEK=7*1440;
const isLive=person=>person&&!person.dead&&!person.entity?.destroyed;
const has=Object.prototype.hasOwnProperty;

/** Barbers must be at their workplace; a name on the payroll is not service capacity. */
export function barberStaff(city,b){
 const ids=new Set([...(b?.workers||[]),b?.ownerId].filter(id=>id!=null));
 return [...ids].map(id=>city.society.citizen(id)).filter(person=>isLive(person)&&['work','manage'].includes(person.task)&&!person.path?.length&&person.indoorLocation?.buildingId===b.id&&person.indoorLocation.unitId&&!person.indoorLocation.exiting&&!person.indoorLocation.path?.length);
}
function serviceFailure(city,c,b){
 if(!isLive(c)||!b||b.type!=='barber'||!b.active||b.entity?.destroyed)return 'Barbearia indisponível.';
 if(city.hour<8||city.hour>=17)return 'A barbearia atende das 8h às 17h.';
 if(!barberStaff(city,b).length)return 'Aguardando barbeiro presente na barbearia.';
 return null;
}
function canonicalSelection(c,request={}){
 const current=citizenHair(c),cut=has.call(request,'style'),dye=has.call(request,'color');
 const color=dye?(HAIR_COLORS.find(row=>row.id===request.color)?.color||request.color):current.color;
 return {style:cut?request.style:current.style,color,cut,dye};
}
/** Prices and durations are decided by the simulation, never supplied by the UI. */
export function barberQuote(city,c,b,request={}){
 const selection=canonicalSelection(c,request),{style,color,cut,dye}=selection;
 if(!cut&&!dye||!validHairSelection({style,color}))return {ok:false,description:'Escolha um corte ou uma cor do catálogo.'};
 const price=city.currency.price((cut?1200:0)+(dye?1800:0)),duration=cut&&dye?25:dye?18:12;
 const description=serviceFailure(city,c,b)||(c.balance<price?'Dinheiro insuficiente para o atendimento.':null);
 return {ok:!description,description:description||`${cut&&dye?'Corte e tintura':dye?'Tintura':'Corte'}: ${duration} minutos.`,price,duration,style,color,cut,dye};
}
function requestOptions(request){return {...(request.cut?{style:request.style}:{}),...(request.dye?{color:request.color}:{})};}
function automaticOptions(city,c){
 const current=citizenHair(c),change=(c.id+Math.floor(city.minute/WEEK))%4===0;
 return {style:change?HAIR_STYLES[(c.id+Math.floor(city.minute/WEEK))%HAIR_STYLES.length].id:current.style};
}
export function barberOffer(city,c,b){
 const request=c.barberRequest?.buildingId===b?.id?c.barberRequest:null;
 if(!request){
  if(c.playerControlled||!city.society.isAdult(c)||city.minute-(c.lastBarberAt??-((c.id%7)+1)*1440)<WEEK)return null;
 }
 const quote=barberQuote(city,c,b,request?requestOptions(request):automaticOptions(city,c));
 if(!quote.ok||!request&&c.balance-quote.price<city.currency.price(2500))return null;
 return {...quote,service:'barber'};
}
export function requestBarberVisit(city,c,b,request={}){
 const quote=barberQuote(city,c,b,request);if(!quote.ok)return quote;
 if(c.mobilityTrip||c.ridingVehicleId||c.custody)return {ok:false,description:'Encerre o deslocamento ou a custódia antes do atendimento.'};
 const inside=c.indoorLocation?.buildingId===b.id&&!c.indoorLocation.exiting;
 const path=inside?[]:city.findPath(c.entity,b.door);
 if(path===null)return {ok:false,description:'Não há caminho até a barbearia.'};
 city.furniture?.release(c);
 c.barberVisit=null;c.barberRequest={buildingId:b.id,style:quote.style,color:quote.color,cut:quote.cut,dye:quote.dye,price:quote.price,duration:quote.duration,requestedAt:city.minute};
 c.task='shopping';c.targetId=b.id;c.path=path;c.serviceQueue=null;c.facingTarget=null;c._nextTaskAt=0;c.action='Indo à barbearia';
 return {...quote,description:'Atendimento solicitado na barbearia.'};
}
function clearVisit(city,c,message,{finish=false}={}){
 const buildingId=c.barberVisit?.buildingId??c.barberRequest?.buildingId;
 c.barberVisit=null;c.barberRequest=null;
 if(finish&&c.task==='shopping'&&c.targetId===buildingId){
  const unitId=c.serviceQueue?.unitId||c.indoorLocation?.targetUnitId||c.indoorLocation?.unitId;
  c.task=null;c.targetId=null;c.path=[];c.serviceQueue=null;c.facingTarget=null;
  city.furniture?.release(c);
  const room=city.units.get(unitId);
  if(room?.activityReservedIds?.includes(c.id)){room.activityReservedIds=room.activityReservedIds.filter(id=>id!==c.id);invalidateActivitySearch(city,room.buildingId);}
 }
 if(message)c.action=message;
}
/** Interrupted appointments never retain labor, payment, or a pending visual change. */
export function cancelInvalidBarberVisit(city,c){
 const appointment=c.barberVisit||c.barberRequest;if(!appointment)return;
 if(!isLive(c)||c.task!=='shopping'||c.targetId!==appointment.buildingId){clearVisit(city,c);return;}
 const failure=serviceFailure(city,c,city.building(appointment.buildingId));
 if(failure)clearVisit(city,c,failure,{finish:true});
}
/** Called only through the normal seated shopping task, once per simulation minute. */
export function advanceBarberVisit(city,c,b){
 if(c.task!=='shopping'||c.targetId!==b?.id||b?.type!=='barber')return false;
 cancelInvalidBarberVisit(city,c);
 let request=c.barberRequest;
 if(!request){
  const offer=barberOffer(city,c,b);
  if(!offer){c.task=null;c.targetId=null;c.action='Atendimento de barbearia indisponível';return false;}
  request=c.barberRequest={buildingId:b.id,style:offer.style,color:offer.color,cut:offer.cut,dye:offer.dye,price:offer.price,duration:offer.duration,requestedAt:city.minute};
 }
 const failure=serviceFailure(city,c,b);
 if(failure){clearVisit(city,c,failure,{finish:true});return false;}
 if(c.path?.length||c.indoorLocation?.buildingId!==b.id||!c.indoorLocation.unitId||c.indoorLocation.exiting||c.indoorLocation.path?.length)return false;
 city.furniture?.syncCitizen(c);
 if(!c.seated||!c.furnitureUse?.seated){c.action='Aguardando cadeira de barbearia';return false;}
 if(!c.barberVisit)c.barberVisit={...request,startedAt:city.minute,elapsed:0,lastMinute:city.minute};
 const visit=c.barberVisit,staff=barberStaff(city,b),active=(city.citizens||[]).filter(person=>isLive(person)&&person.barberVisit?.buildingId===b.id&&person.task==='shopping'&&person.targetId===b.id).sort((a,d)=>a.barberVisit.startedAt-d.barberVisit.startedAt||a.id-d.id);
 if(active.indexOf(c)>=staff.length){visit.lastMinute=city.minute;c.action='Aguardando barbeiro livre, sentado';return true;}
 if(city.minute>visit.lastMinute)visit.elapsed+=Math.min(1,city.minute-visit.lastMinute);
 visit.lastMinute=city.minute;c.action=visit.dye?'Recebendo corte ou tintura na barbearia':'Cortando o cabelo na barbearia';
 if(visit.elapsed<visit.duration)return true;
 if(!validHairSelection({style:visit.style,color:visit.color})||!city.transfer(c.accountId,b.accountId,visit.price,visit.cut&&visit.dye?'Serviço: Corte e tintura de cabelo':visit.dye?'Serviço: Tintura de cabelo':'Serviço: Corte de cabelo',{buildingId:b.id,service:'barber',style:visit.style,color:visit.color})){
  clearVisit(city,c,'Atendimento cancelado por falta de dinheiro ou seleção inválida.',{finish:true});return false;
 }
 setCitizenHair(c,{style:visit.style,color:visit.color});c.lastBarberAt=city.minute;c.lastShoppingAt=city.minute;b.lastSaleAt=city.minute;b.completedVisits=(b.completedVisits||0)+1;
 city.history?.record('service',`${c.entity.properties.name} mudou o cabelo em ${b.entity.properties.name}.`,[c.accountId,b.accountId],{buildingId:b.id,service:'barber',amount:visit.price,style:visit.style,color:visit.color});
 clearVisit(city,c,'Atendimento de barbearia concluído.',{finish:true});return true;
}
