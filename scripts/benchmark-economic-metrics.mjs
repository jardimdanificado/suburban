// Synthetic-ledger benchmark for the real daily tax collector; excludes fixture setup.
// First argument is the comparison checkout (normally the pre-change HEAD worktree).
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {setup} from '../tests/helpers/city.mjs';
import {CityStateGraph,bindCityState} from '../js/city_state.js';

const current=fileURLToPath(new URL('../',import.meta.url));
const baseline=resolve(process.argv[2]||current);
const population=Number(process.env.SUBURBAN_BENCH_POPULATION||1024);
const loanCount=Number(process.env.SUBURBAN_BENCH_LOANS||8192);
const depositCount=Number(process.env.SUBURBAN_BENCH_DEPOSITS||1024);
const trials=Number(process.env.SUBURBAN_BENCH_TRIALS||3);
const load=async root=>{
  const module=await import(pathToFileURL(resolve(root,'js/city_economic_policies.js')).href);
  if(typeof module.collectEconomicTaxes!=='function')throw Error(`No economic tax collector in ${root}`);
  return module.collectEconomicTaxes;
};
const [before,after]=await Promise.all([load(baseline),load(current)]);

function seedSyntheticLedgers(city){
  // Deliberately use an all-adult cohort to match the 1,024-person stress case.
  for(const c of city.citizens){c.initialAge=30;c._ageValue=30;c.bornAt=city.minute;c._nextBirthdayAt=Infinity;}
  const people=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c));
  const realBusinesses=city.economy.businesses;
  const requestedBusinesses=Number(process.env.SUBURBAN_BENCH_BUSINESSES||64);
  const additions=Array.from({length:Math.max(0,requestedBusinesses-realBusinesses.length)},(_,i)=>{
    const owner=people[i%people.length],accountId=`synthetic-business:${i}`;
    const business={id:`synthetic-business-${i}`,accountId,type:'market',active:true,entity:{destroyed:false},balance:50000+i,units:[],inventory:{pao:i%40},equityShares:[{accountId:owner.accountId,points:10000}],ownerId:owner.id};
    city.accounts.set(accountId,{name:`Synthetic business ${i}`,balance:business.balance});
    return business;
  });
  city.buildings.push(...additions);
  const businesses=city.economy.businesses;
  const bankBusinesses=businesses.filter(b=>b.type==='bank');
  if(!people.length||!businesses.length||!bankBusinesses.length)throw Error('Starter fixture is missing real economic entities');
  const statuses=['active','active','restructured','paid','written-off','foreclosed'];
  city.bank.loans=Array.from({length:loanCount},(_,i)=>({
    id:i+1,bankId:bankBusinesses[i%bankBusinesses.length].id,
    clientId:i%5===0?businesses[i%businesses.length].accountId:people[i%people.length].accountId,
    principal:20000+i%100000,remaining:15000+i%85000,interest:i%1500,
    rate:.0005,dailyPayment:500,dueDay:city.day+1,status:statuses[i%statuses.length],paid:0,
  }));
  city.bank.deposits.clear();
  for(let i=0;i<depositCount;i++){
    const client=people[i%people.length],bank=bankBusinesses[i%bankBusinesses.length],key=`deposit:${bank.id}:${client.accountId}:synthetic:${i}`;
    const deposit={name:`Synthetic savings ${i}`,balance:5000+i%50000,bankId:bank.id,clientId:client.accountId,interestEarned:0};
    city.bank.deposits.set(key,deposit);city.accounts.set(key,deposit);
  }
  // Force the actual daily collector path for every isolated clone.
  city.fiscal.lastEconomicTaxDay=city.day-1;
  return {people,businesses};
}

function signature(city){
  const accounts=[...city.accounts].map(([id,a])=>[id,a.balance]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  const taxDebts=Object.entries(city.fiscal.taxDebts||{}).map(([key,t])=>[key,t.accountId,t.kind,t.due,t.remainder,t.assessed,t.paid]).sort((a,b)=>a[0].localeCompare(b[0]));
  const citizens=city.citizens.map(c=>[c.accountId,c.fiscalIncome?.income,c.fiscalIncome?.dividends,c.fiscalIncome?.rent,c.fiscalIncome?.inheritance]);
  return createHash('sha256').update(JSON.stringify({accounts,taxDebts,arrears:city.fiscal.economicTaxArrears,citizens})).digest('hex');
}

const city=setup({starter:true,population});
const {people,businesses}=seedSyntheticLedgers(city);
const graph=new CityStateGraph(),snapshot=graph.encode({city});
const clone=()=>{const copy=new CityStateGraph().apply(snapshot).city;bindCityState(copy);return copy;};
function run(collector){
  const fixture=clone(),start=performance.now(),cpuStart=process.threadCpuUsage?.();
  collector(fixture);
  const elapsedMs=performance.now()-start,cpu=cpuStart?process.threadCpuUsage(cpuStart):null;
  return {elapsedMs,threadCpuMs:cpu?(cpu.user+cpu.system)/1000:null,checksum:signature(fixture)};
}

const warmupBefore=run(before),warmupAfter=run(after);
if(warmupBefore.checksum!==warmupAfter.checksum)throw Error('Baseline and optimized tax results differ during warmup');
const samples=[];
for(let i=0;i<trials;i++){
  const pair={};
  for(const name of i%2?['after','before']:['before','after'])pair[name]=run(name==='before'?before:after);
  if(pair.before.checksum!==pair.after.checksum)throw Error(`Tax result checksum changed in trial ${i+1}`);
  samples.push(pair);
}
const mean=(key,field)=>samples.reduce((sum,sample)=>sum+sample[key][field],0)/samples.length;
console.log(JSON.stringify({
  mode:'real-tax-collector-synthetic-ledgers',fixture:'CitySimulation starter entities with explicitly synthetic loan/deposit records',
  baseline,current,population,adultTaxpayers:people.length,businesses:businesses.length,loans:loanCount,deposits:depositCount,trials,
  estimatedLegacyLedgerRowReads:{loans:(people.length+businesses.length)*loanCount,deposits:people.length*depositCount},
  expectedSinglePassLedgerRowReads:{loans:loanCount,deposits:depositCount},
  meanElapsedMs:{before:mean('before','elapsedMs'),after:mean('after','elapsedMs')},
  meanThreadCpuMs:{before:mean('before','threadCpuMs'),after:mean('after','threadCpuMs')},
  checksum:warmupAfter.checksum,checksumsMatch:samples.every(sample=>sample.before.checksum===sample.after.checksum),samples,
}));
