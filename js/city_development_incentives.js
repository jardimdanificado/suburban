import {INDUSTRIES} from './city_industries.js';
import {economicPolicy} from './city_economic_policies.js';

export const DEVELOPMENT_SECTORS=Object.freeze({
 agriculture:{label:'Agricultura e recursos renováveis',policy:'agricultureIncentive'},
 industry:{label:'Indústria e transformação',policy:'industryIncentive'},
 commerce:{label:'Comércio local',policy:'commerceIncentive'},
 services:{label:'Serviços de bairro',policy:'serviceIncentive'},
 culture:{label:'Cultura, lazer e turismo',policy:'cultureIncentive'},
});
const agriculture=new Set(['farm','forestry','fiber_farm','herb_farm','rubber_grove','fishery']);
const commerce=new Set(['market','greengrocer','cycle_shop','boat_shop','sports_shop','clothing_store','thrift_store','domestic_trader','import_exporter']);
const culture=new Set(['publisher','newsroom','jeweler','hotel','bar','casino','show_house','theater','library','cinema','bookshop']);
const services=new Set(['builder','carrier','cleaner','waste_collector','recycler','paid_toilet','clinic','utility','leisure','restaurant','lamp_service']);
export function developmentSector(type){if(type==='bank')return null;if(agriculture.has(type))return 'agriculture';if(commerce.has(type))return 'commerce';if(culture.has(type))return 'culture';if(type==='bakery'||type==='mill')return 'industry';const spec=INDUSTRIES[type];if(spec)return Object.keys(spec.outputs||{}).length?'industry':spec.category==='services'?'services':null;return services.has(type)?'services':null;}
export function developmentIncentive(city,type){const sector=developmentSector(type),rate=sector?economicPolicy(city,DEVELOPMENT_SECTORS[sector].policy)||0:0;return {sector,rate,startupMatch:rate*(economicPolicy(city,'startupCapitalMatch')||0)};}
function state(city){const programs=city.politics.developmentPrograms??={day:city.day,spentToday:0,totalSpent:0,startups:0,bySector:{},beneficiaries:[],history:[]};programs.beneficiaries??=[];if(programs.day!==city.day){programs.day=city.day;programs.spentToday=0;}return programs;}
function available(city){const programs=state(city),free=Math.max(0,city.treasury-city.fiscal.reserve()*1.25),share=economicPolicy(city,'developmentSpendingShare')||0;if(programs.budgetDay!==city.day||programs.budgetShare!==share){const report=city.fiscal.report(),revenue=report.operatingIncome/Math.max(1,report.days);programs.dailyBudget=Math.floor((revenue+free*.01)*share);programs.budgetDay=city.day;programs.budgetShare=share;}return Math.max(0,Math.min(free,programs.dailyBudget-programs.spentToday));}
function record(city,b,sector,amount,kind){const programs=state(city);programs.spentToday+=amount;programs.totalSpent+=amount;programs.bySector[sector]=(programs.bySector[sector]||0)+amount;b.developmentSector=sector;if(!programs.beneficiaries.includes(b.id))programs.beneficiaries.push(b.id);if(kind==='startup')programs.startups++;const event=city.log(`${b.entity.properties.name} recebeu incentivo de ${DEVELOPMENT_SECTORS[sector].label.toLowerCase()}.`,'government',[b.ownerId],{kind:'development-incentive',buildingId:b.id,sector,amount,incentiveKind:kind});programs.history.push({minute:city.minute,buildingId:b.id,sector,amount,kind,eventId:event.id});if(programs.history.length>120)programs.history.shift();}
function operationCost(city,b){const recipe=city.vehicles?.recipeFor(b)||INDUSTRIES[b.type],inputs=b.type==='bakery'?{trigo:2}:b.type==='mill'?{girassol:1}:b.type==='farm'?{sementes:4}:recipe?.inputs||{},materials=Object.entries(inputs).reduce((sum,[good,n])=>sum+n*(city.economy.goods[good]?.price||0),0);return Math.ceil(materials*3+Math.max(1,b.workers.length)*Math.max(1,b.wage||city.politics.policy.minimumWage||1)*480*3);}

/** Match an operating founder's own capital once; no premises or goods appear for free. */
export function fundDevelopmentStartup(city,b,{invested=0}={}){
 const {sector,rate,startupMatch}=developmentIncentive(city,b.type);
 if(!sector||!rate||!startupMatch||!b.active||b.entity.destroyed||b.municipal||!b.ownerId||b.developmentStartupGrant||invested<=0||!b.workers.length||city.minute-(b.foundedAt??-Infinity)>1440)return 0;
 const peers=city.economy.businesses.filter(other=>other.id!==b.id&&other.active&&!other.entity.destroyed&&other.type===b.type),diversity=peers.length?1:2,amount=Math.floor(Math.min(invested*startupMatch*diversity,operationCost(city,b),available(city)));
 if(!amount||!city.transfer('treasury',b.accountId,amount,'Incentivo desenvolvimentista: capital de operação inicial',{buildingId:b.id,businessType:b.type,sector,incentiveKind:'startup'}))return 0;
 b.developmentStartupGrant={amount,minute:city.minute,sector};b.developmentLastExpenses=b.totalExpenses||0;record(city,b,sector,amount,'startup');return amount;
}

/** Reimburse a bounded part of costs already paid, prioritizing scarce sectors and small firms. */
export function runDevelopmentPrograms(city){
 const programs=state(city);if(programs.lastRunDay===city.day)return 0;programs.lastRunDay=city.day;available(city);let paid=0;
 const firms=city.economy.businesses.filter(b=>b.active&&!b.entity.destroyed&&!b.municipal&&developmentSector(b.type)),counts=new Map();for(const b of firms)counts.set(b.type,(counts.get(b.type)||0)+1);
 firms.sort((a,b)=>(counts.get(a.type)||0)-(counts.get(b.type)||0)||a.balance-b.balance||a.id-b.id);
 for(const b of firms){const expenses=b.totalExpenses||0,previous=b.developmentLastExpenses??expenses;paid+=fundDevelopmentStartup(city,b,{invested:b.developmentInitialCapital||0});b.developmentLastExpenses=expenses;const spent=Math.max(0,expenses-previous),{sector,rate}=developmentIncentive(city,b.type),needs=city.economy.demands?.some(d=>d.type===b.type&&(!d.crop||d.crop===b.crop)&&d.score>=40),ceiling=city.fiscal.businessReserve(b)*2,room=Math.max(0,ceiling-b.balance);
  if(!rate||!spent||!b.workers.length||!room||!needs&&counts.get(b.type)>2)continue;
  const amount=Math.floor(Math.min(spent*rate,room,operationCost(city,b),available(city)));
  if(amount&&city.transfer('treasury',b.accountId,amount,'Incentivo desenvolvimentista: custos operacionais comprovados',{buildingId:b.id,businessType:b.type,sector,incentiveKind:'operations'})){paid+=amount;b.developmentOperatingSupport=(b.developmentOperatingSupport||0)+amount;record(city,b,sector,amount,'operations');}
 }
 return paid;
}
