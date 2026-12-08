import {readFileSync,writeFileSync} from 'node:fs';
import {Session} from 'node:inspector';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
const packet=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));for(const n of packet.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
const state=new CityStateGraph().apply(packet),city=state.city;bindCityState(city);city.createEntity=d=>{const e={id:state.nextId++,destroyed:false,...d};state.entities.push(e);return e;};city.fastForward=false;city.fastForward2=false;city.profileDiagnostics=false;
let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
for(let i=0;i<132;i++)city.update(.25);
const office=[],parts={};let row=null;
const original=city.economy.investInOfficeBusiness;
city.economy.investInOfficeBusiness=function(...args){const previous=row;row={calls:{},times:{}};const at=performance.now();try{return original.apply(this,args);}finally{row.ms=performance.now()-at;office.push(row);row=previous;}};
for(const [object,name]of [[city.economy,'useOwnedPremises'],[city.politics,'canOwnBusiness'],[city.bank,'lendForBusiness'],[city.bank,'cancelBusinessLoan']]){
 const original=object[name];object[name]=function(...args){const at=row?performance.now():0;try{return original.apply(this,args);}finally{if(row){row.calls[name]=(row.calls[name]||0)+1;row.times[name]=(row.times[name]||0)+performance.now()-at;}}};
}
const session=new Session();session.connect();const call=(name,args={})=>new Promise((resolve,reject)=>session.post(name,args,(error,value)=>error?reject(error):resolve(value)));
await call('Profiler.enable');await call('Profiler.setSamplingInterval',{interval:50});await call('Profiler.start');
city.profileDiagnostics=true;city.update(.25);
const {profile}=await call('Profiler.stop');session.disconnect();
const nodes=new Map(profile.nodes.map(n=>[n.id,n])),counts=new Map();for(const id of profile.samples)counts.set(id,(counts.get(id)||0)+1);
const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,65).map(([id,count])=>({count,frame:nodes.get(id).callFrame,positionTicks:nodes.get(id).positionTicks}));
const out=process.argv[2]||'/tmp/suburban-round4-office';writeFileSync(`${out}.cpuprofile`,JSON.stringify(profile));
const result={minute:city.minute,scope:'V8 profile and nested wrappers are diagnostic only; timings include instrumentation.',office,investment:city.economy.lastInvestmentSearchProfile,top};writeFileSync(`${out}.json`,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
