import {washWardrobe} from './city_clothing.js';
import {INDUSTRIES,KITCHEN_RECIPES} from './city_industries.js';

const service=(label,skill,effect,minutes,minSkill=0,types=null)=>Object.freeze({label,skill,effect,minutes,minSkill,types});
// Temporary demand uses the same rooms, recipes, inventory and escrow as regular work.
export const GIG_SERVICES=Object.freeze({
 masonry:service('Pedreiro','construction','repair',32,4),
 carpentry:service('Carpinteiro','construction','repair',30,6),
 plumbing:service('Encanador','maintenance','repair',28,8),
 electrical:service('Eletricista','maintenance','repair',32,12),
 roofing:service('Reparo de telhado','construction','repair',36,8),
 painting:service('Pintura e acabamento','construction','repair',28,3),
 sewing:service('Conserto de roupas','maintenance','sewing',24,6),
 laundry:service('Lavagem de roupas','cleaning','laundry',24),
 childcare:service('Babá','care','care',40,8),
 'elder-care':service('Acompanhante de idosos','care','care',40,10),
 tutoring:service('Professor de reforço','teaching','teaching',60,15,['school']),
 'substitute-teacher':service('Professor substituto','teaching','teaching',90,15,['school']),
 'kitchen-assistant':service('Ajudante de cozinha','baking','production',30,0,['kitchen']),
 'baking-assistant':service('Auxiliar de padaria','baking','production',32,0,['bakery']),
 'harvest-assistant':service('Trabalhador de colheita e cultivo','agriculture','production',36,0,['farm']),
 'sewing-assistant':service('Costureiro por encomenda','commerce','production',36,8,['tailor']),
 'printing-assistant':service('Auxiliar de gráfica','maintenance','production',36,5,['publisher','newsroom','paper_mill']),
 'workshop-assistant':service('Ajudante de oficina','maintenance','production',32,3,['toolmaker','artisan','pottery','furniture','shoemaker']),
 'textile-assistant':service('Auxiliar de tecelagem','maintenance','production',36,5,['weaving']),
 'food-processing':service('Processamento de alimentos','baking','production',30,0,['cannery','flour_mill','juice_bar']),
 'hygiene-production':service('Produção de sabão','maintenance','production',32,3,['soapworks']),
 'recycling-assistant':service('Triagem e reciclagem','recycling','production',30,0,['composting']),
 'bicycle-repair':service('Conserto de bicicleta','maintenance','vehicle',28,10),
 'appliance-repair':service('Conserto de equipamento','maintenance','equipment',28,10),
});
const active=job=>job.status==='open'||job.status==='working';
const productionByType=new Map();
for(const [kind,spec] of Object.entries(GIG_SERVICES))if(spec.effect==='production'){
 for(const type of spec.types)if(!productionByType.has(type))productionByType.set(type,kind);
}
const live=c=>c&&!c.entity.destroyed&&!c.dead;
export const gigServiceLabel=job=>GIG_SERVICES[job?.kind]?.label||({repair:'Pequeno reparo',gardening:'Jardinagem','household-care':'Cuidados domiciliares','equipment-repair':'Reparo de equipamento','vehicle-wash':'Lavagem de veículo','public-cleaning':'Limpeza pública','art-installation':'Instalação artística','art-removal':'Retirada de arte','art-cleaning':'Limpeza de arte','street-resale':'Revenda ambulante consignada'})[job?.kind]||(job?.scope==='frontage'?'Faxina da frente':'Faxina interna');
function payerCitizen(city,accountId){const c=city.accounts.get(accountId);return c?.entity?.properties?.citizen?c:city.citizens.find(person=>person.accountId===accountId);}
function vehicles(city,accountId){return [...(city.vehicles?.units?.values()||[])].filter(v=>v.ownerAccountId===accountId&&v.active&&!v.scrapped&&(v.condition??100)<75&&['bicicleta','bicicleta_carga','bicycle','cargo_bicycle'].includes(v.type||v.good||v.kind));}
function present(city,c,b){return live(c)&&!c.custody&&!c.path?.length&&!c.indoorLocation?.path?.length&&!c.indoorLocation?.exiting&&(c.indoorLocation?.buildingId===b.id||!c.indoorLocation&&Math.hypot(c.entity.x-b.door.x,c.entity.y-b.door.y)<1);}
function productionReady(city,b){
 if(b.type==='farm')return (b.fields||[]).some(field=>field.plantedAt!=null||b.seedStock>0);
 if(b.type==='bakery')return b.inventory.trigo>=2&&b.inventory.pao<36;
 const recipes=b.type==='kitchen'?KITCHEN_RECIPES:[INDUSTRIES[b.type]].filter(Boolean);
 return recipes.some(recipe=>Object.entries(recipe.inputs||{}).length&&Object.entries(recipe.inputs).every(([good,n])=>(b.inventory[good]||0)>=n)&&Object.keys(recipe.outputs||{[recipe.good]:1}).some(good=>(b.inventory[good]||0)<36));
}
export function serviceNeeded(city,b,kind,payerAccountId,beneficiaryId=null){
 const spec=GIG_SERVICES[kind];if(!spec||!b||b.entity.destroyed||['production','teaching'].includes(spec.effect)&&!b.active||spec.types&&!spec.types.includes(b.type))return false;
 const payer=['sewing','laundry','equipment','care'].includes(spec.effect)?payerCitizen(city,payerAccountId):null;
 switch(spec.effect){
  case 'repair':return b.constructionKind!=='open-air'&&(b.condition??100)<85;
  case 'sewing':return !!payer?.wardrobe?.some(g=>g.condition>0&&g.condition<65);
  case 'laundry':return !!payer?.wardrobe?.some(g=>(g.dirt||0)>=20);
  case 'equipment':return Object.values(payer?.equipment||{}).some(item=>item&&Number.isFinite(item.condition)&&item.condition<70);
  case 'vehicle':return vehicles(city,payerAccountId).length>0;
  case 'care':{
   const beneficiary=city.society.citizen(beneficiaryId)||payer;
   return present(city,beneficiary,b)&&!city.urgentNeed(beneficiary)&&Math.min(beneficiary.needs.social,beneficiary.needs.leisure)<65&&(kind==='childcare'?city.society.age(beneficiary)<6:city.society.age(beneficiary)>=65);
  }
  case 'teaching':return city.hour>=8&&city.hour<14&&city.citizens.some(c=>live(c)&&c.education?.schoolId===b.id&&!city.society.isAdult(c)&&(c.education?.day!==city.day||(c.education.dailyMinutes||0)<240));
  case 'production':return productionReady(city,b);
 }
 return false;
}
export function createServiceOrder(gigs,payerAccountId,buildingId,kind,{beneficiaryId=null,fee=null}={}){
 const city=gigs.city,b=city.building(buildingId),spec=GIG_SERVICES[kind];
 if(spec?.effect==='care'&&beneficiaryId==null)beneficiaryId=payerCitizen(city,payerAccountId)?.id??null;
 if(!spec||!serviceNeeded(city,b,kind,payerAccountId,beneficiaryId))return false;
 const owner=city.society.citizen(b.ownerId),tenant=b.units?.some(u=>[u.ownerId,u.tenantId,u.occupantId].includes(payerAccountId));
 if(payerAccountId!=='treasury'&&payerAccountId!==b.accountId&&payerAccountId!==owner?.accountId&&!tenant)return false;
 // One job per effect prevents simultaneous repairs or duplicate production shifts.
 if(gigs.jobs.some(job=>active(job)&&job.buildingId===b.id&&(job.serviceEffect===spec.effect||spec.effect==='repair'&&job.kind==='repair')&&(spec.effect==='care'?job.beneficiaryId===beneficiaryId:['sewing','laundry','equipment','vehicle'].includes(spec.effect)?job.payerAccountId===payerAccountId:true)))return false;
 const amount=fee??Math.ceil(Math.max(city.currency.price(350),spec.minutes*Math.max(b.wage||0,city.politics.policy.minimumWage||5)*1.25));
 const balance=city.accounts.get(payerAccountId)?.balance||0,reserve=payerAccountId==='treasury'?(city.fiscal?.reserve?.()||0):0;
 if(balance-reserve<amount)return false;
 const beneficiary=city.society.citizen(beneficiaryId),unit=(beneficiary?.indoorLocation?.buildingId===b.id&&city.units.get(beneficiary.indoorLocation.unitId))||b.units?.find(u=>['service','workspace','office'].includes(u.roomType))||b.units?.[0];
 if(!unit)return false;
 const job=gigs.reserveOrder(payerAccountId,b,{kind,scope:'interior',unitId:unit.id,fee:amount,required:spec.minutes});
 if(job){job.serviceEffect=spec.effect;job.beneficiaryId=beneficiaryId;job.expiresAt=spec.effect==='teaching'?Math.min(city.minute+360,Math.floor(city.minute/1440)*1440+14*60):city.minute+360;}
 return job;
}
export function serviceWork(gigs,job,b,worker){
 const city=gigs.city,spec=GIG_SERVICES[job.kind];if(!spec)return true;
 if(spec.effect==='production'){
  const worked=city.economy.productionWork(b,worker);
  if(worker.workCell?.buildingId===b.id)job.unitId=worker.workCell.unitId;
  return worked&&!worker.path?.length&&!worker.indoorLocation?.path?.length;
 }
 if(spec.effect==='care'){
  const recipient=city.society.citizen(job.beneficiaryId);if(!present(city,recipient,b))return false;
  const from=worker.indoorLocation?.position||worker.entity,to=recipient.indoorLocation?.position||recipient.entity;if(Math.hypot(from.x-to.x,from.y-to.y,(from.z||0)-(to.z||0))>3)return false;
  recipient.needs.social=Math.min(100,recipient.needs.social+.25);recipient.needs.leisure=Math.min(100,recipient.needs.leisure+.2);
 }
 return true;
}
export function settleServiceWages(gigs,job,completed=false){
 const city=gigs.city,shares=Object.entries(job.contributions||{}).filter(([id,n])=>n>0&&city.accounts.has(`citizen:${id}`)),total=shares.reduce((sum,[,n])=>sum+n,0);
 if(!total||job.wagesSettled)return 0;
 const balance=city.accounts.get(job.accountId)?.balance||0,earned=completed?balance:Math.min(balance,Math.floor(job.fee*Math.min(1,job.progress/job.required)));let paid=0;
 for(let i=0;i<shares.length;i++){
  const [id,n]=shares[i],amount=i===shares.length-1?earned-paid:Math.floor(earned*n/total);
  if(amount&&city.transfer(job.accountId,`citizen:${id}`,amount,`Pagamento por bico de ${job.kind}`,{gigId:job.id,buildingId:job.buildingId,partial:!completed}))paid+=amount;
 }
 const payer=city.accounts.get(job.payerAccountId);
 if(paid&&payer?.entity?.properties?.cityBuilding)payer.totalExpenses=(payer.totalExpenses||0)+paid;
 job.wagesSettled=true;job.paidWages=paid;return paid;
}
export function finishService(gigs,job,b){
 const city=gigs.city,spec=GIG_SERVICES[job.kind],payer=payerCitizen(city,job.payerAccountId);if(!spec)return true;
 switch(spec.effect){
  case 'repair':b.condition=Math.min(100,(b.condition??65)+25);b.repairNeeded=b.condition<70;break;
  case 'sewing':{const item=payer?.wardrobe?.filter(g=>g.condition>0&&g.condition<65).sort((a,b)=>a.condition-b.condition)[0];if(!item)return false;item.condition=Math.min(100,item.condition+30);break;}
  case 'laundry':if(!payer?.wardrobe?.some(g=>(g.dirt||0)>=12))return false;washWardrobe(payer,city.minute,'lavadeira autônoma');break;
  case 'equipment':{const item=Object.values(payer?.equipment||{}).find(item=>item&&Number.isFinite(item.condition)&&item.condition<70);if(!item)return false;item.condition=Math.min(100,item.condition+35);break;}
  case 'vehicle':{const vehicle=vehicles(city,job.payerAccountId)[0];if(!vehicle)return false;vehicle.condition=Math.min(100,vehicle.condition+35);break;}
 }
 return true;
}
export function postServiceDemand(gigs){
 const city=gigs.city,unemployed=city.citizens.filter(c=>live(c)&&city.society.isAdult(c)&&!c.jobId&&!c.businessIds?.length&&!city.politics.officeHolder(c));
 if(!unemployed.length)return 0;
 const cap=Math.min(32,Math.max(6,unemployed.length*2)),initialActive=gigs.jobs.filter(active).length;if(initialActive>=cap)return 0;
 const residents=new Map();for(const c of city.citizens){const id=city.units.get(c.homeUnitId)?.buildingId;if(id==null||!live(c))continue;let list=residents.get(id);if(!list)residents.set(id,list=[]);list.push(c);}
 const buildings=city.buildings,limit=Math.min(8,Math.max(2,Math.ceil(unemployed.length/3))),start=(gigs.serviceCursor||0)%Math.max(1,buildings.length);let posted=0,visited=0;
 for(;visited<buildings.length&&posted<limit;visited++){
  if(initialActive+posted>=cap)break;
  const b=buildings[(start+visited)%buildings.length];if(b.entity.destroyed||!b.active&&!residents.has(b.id)||city.minute-(b.lastServiceGigAt??-Infinity)<90)continue;
  const owner=city.society.citizen(b.ownerId),payer=b.type==='school'&&b.municipal?'treasury':b.accountId;
  const cash=city.accounts.get(payer)?.balance||0,household=residents.get(b.id)||[];
  let kinds=[];
  if((b.condition??100)<80)kinds.push(['masonry','carpentry','plumbing','electrical','roofing','painting'][b.id%6]);
  if(b.type==='school'&&(b.workers?.length||0)<b.jobs)kinds.push('substitute-teacher');
  const production=productionByType.get(b.type);
  if(production&&((b.workers?.length||0)+(owner?1:0)<(b.jobs||1)||city.minute-(b.lastSaleAt??-Infinity)<180))kinds.push(production);
  for(const kind of kinds){
   const spec=GIG_SERVICES[kind],cost=Math.ceil(Math.max(city.currency.price(350),spec.minutes*Math.max(b.wage||0,city.politics.policy.minimumWage||5)*1.25));
   if(payer!=='treasury'&&cash<cost*3)continue;
   if(createServiceOrder(gigs,payer,b.id,kind)){b.lastServiceGigAt=city.minute;posted++;break;}
  }
  if(posted>=limit)break;
  let dependents;
  for(const c of household){
   const floor=city.welfare?.subsistenceFloor?.(c)||city.currency.price(1500);if(c.balance<floor*2+city.currency.price(1000))continue;
   const requests=[['sewing',null],['laundry',null],['bicycle-repair',null],['appliance-repair',null]];
   if(!dependents){
    dependents=[];
    for(const person of household){
     const age=city.society.age(person);
     if(age<6||age>=65)dependents.push({person,kind:age<6?'childcare':'elder-care'});
    }
   }
   for(const {person,kind} of dependents)if(person!==c)requests.push([kind,person.id]);
   for(const [kind,id]of requests){if(!createServiceOrder(gigs,c.accountId,b.id,kind,{beneficiaryId:id}))continue;b.lastServiceGigAt=city.minute;posted++;break;}
   if(posted>=limit||b.lastServiceGigAt===city.minute)break;
  }
 }
 gigs.serviceCursor=(start+visited)%Math.max(1,buildings.length);return posted;
}
