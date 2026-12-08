import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [beforeRoot,afterRoot,out,order='ABBA',clockMode='natural']=process.argv.slice(2),results=[];
const nativeNow=performance.now.bind(performance);
for(const letter of order){
 const sourceRoot=letter==='A'?beforeRoot:afterRoot;
 const {CityStateGraph,bindCityState}=await import(pathToFileURL(`${sourceRoot}/js/city_state.js`));
 const packet=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));for(const n of packet.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
 const state=new CityStateGraph().apply(packet),city=state.city;bindCityState(city);city.createEntity=d=>{const e={id:state.nextId++,destroyed:false,...d};state.entities.push(e);return e;};city.fastForward=false;city.fastForward2=false;city.profileDiagnostics=false;
 let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
 if(clockMode==='deterministic')performance.now=()=>0;
 for(let i=0;i<132;i++)city.update(.25);
 const at=nativeNow(),cpu=process.threadCpuUsage();city.update(.25);
 const usage=process.threadCpuUsage(cpu),wallMs=nativeNow()-at;
 performance.now=nativeNow;
 // These diagnostic records contain elapsed clocks, not simulated game state.
 city.lastUpdateProfile=null;city.lastStepProfile=null;city.economy.lastInvestmentSearchProfile=null;
 const checkpoint=new CityStateGraph().encode(state),stateHash=createHash('sha256').update(JSON.stringify(checkpoint)).digest('hex');
 results.push({variant:letter==='A'?'before':'after',sourceRoot,minute:city.minute,wallMs,threadCpuMs:(usage.user+usage.system)/1000,stateHash,businesses:city.economy.businesses.length,projects:city.development.projects.length,loans:city.bank.loans.length});
}
const output={node:process.version,order,clockMode,scope:`One update at minute5653 per independently restored city, after132 regular updates. No profiler. ${clockMode==='deterministic'?'Internal elapsed clock fixed at zero to make existing wall-time budgets deterministic; outer timings use the saved native clock. This is an equivalence control, not a natural frame or FPS measurement.':'Wall-clock budgets remain enabled; decisions may differ when those budgets expire.'} Whole checkpoint fingerprint excludes only elapsed diagnostic records.`,results};
if(out)writeFileSync(out,JSON.stringify(output,null,2));console.log(JSON.stringify(output));
