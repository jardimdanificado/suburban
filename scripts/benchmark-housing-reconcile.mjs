// Deterministic microbenchmark for CityHousing.reconcile; no whole-city FPS claim.
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const currentRoot=resolve(fileURLToPath(new URL('../',import.meta.url)));
const baselineRoot=process.argv[2]?resolve(process.argv[2]):null;
const buildingCount=Number(process.env.SUBURBAN_BENCH_HOUSING_BUILDINGS)||128;
const homesPerBuilding=Number(process.env.SUBURBAN_BENCH_HOUSING_PER_BUILDING)||64;
const rounds=Number(process.env.SUBURBAN_BENCH_HOUSING_ROUNDS)||3;
if(!Number.isInteger(buildingCount)||buildingCount<1||!Number.isInteger(homesPerBuilding)||homesPerBuilding<1||!Number.isInteger(rounds)||rounds<1)throw Error('Benchmark dimensions must be positive integers.');

function scenario(CityHousing){
 const buildings=[],buildingById=new Map(),units=new Map(),facilities=new Map(),homes=new Map();
 const city={minute:60,buildings,units,currency:{price:value=>value},building:id=>buildingById.get(id)||null};
 city.sanitation={facilities,removeFacility:id=>facilities.delete(id),updateFacilityHomeIds:(facility,homeIds)=>{facility.homeIds=homeIds;}};
 for(let buildingId=1;buildingId<=buildingCount;buildingId++){
  const building={id:buildingId,type:'super_popular_housing',width:4,depth:4,layoutRevision:0,sharedBathroomUnitId:`${buildingId}:bath:0`,units:[]};
  for(let bathroomIndex=0;bathroomIndex<2;bathroomIndex++){
   const unit={id:`${buildingId}:bath:${bathroomIndex}`,buildingId,x:bathroomIndex,y:0,z:bathroomIndex,roomType:'bathroom',rent:120,arrears:0,missedDays:0};
   building.units.push(unit);units.set(unit.id,unit);
   facilities.set(`toilet:${unit.id}`,{id:`toilet:${unit.id}`,buildingId,unitId:unit.id,homeIds:['stale']});
  }
  for(let homeIndex=0;homeIndex<homesPerBuilding;homeIndex++){
   const room={id:`${buildingId}:room:${homeIndex}`,buildingId,x:homeIndex%4,y:Math.floor(homeIndex/4),z:homeIndex%3,roomType:'bedroom',rent:120,arrears:0,missedDays:0};
   building.units.push(room);units.set(room.id,room);
   const home={id:`home:${buildingId}:${homeIndex}`,buildingId,unitIds:[room.id],bathroomUnitId:'stale:bathroom',createdAt:0};
   homes.set(home.id,home);
  }
  buildings.push(building);buildingById.set(buildingId,building);
 }
 const housing=new CityHousing(city);housing.rentPolicyVersion=2;
 const nativeEntries=Map.prototype.entries,nativeValues=Map.prototype.values,nativeKeys=Map.prototype.keys,nativeForEach=Map.prototype.forEach;
 let homeVisits=0;
 Object.defineProperties(homes,{
  [Symbol.iterator]:{configurable:true,value:function*(){for(const entry of nativeEntries.call(this)){homeVisits++;yield entry;}}},
  entries:{configurable:true,value:function*(){for(const entry of nativeEntries.call(this)){homeVisits++;yield entry;}}},
  values:{configurable:true,value:function*(){for(const value of nativeValues.call(this)){homeVisits++;yield value;}}},
  keys:{configurable:true,value:function*(){for(const key of nativeKeys.call(this)){homeVisits++;yield key;}}},
  forEach:{configurable:true,value:function(callback,thisArg){return nativeForEach.call(this,(value,key,map)=>{homeVisits++;callback.call(thisArg,value,key,map);});}},
 });
 housing.homes=homes;
 return {housing,homeCount:homes.size,visitCount:()=>homeVisits,nativeValues};
}

async function loadVariant(name,root){
 const moduleUrl=`${pathToFileURL(resolve(root,'js/city_housing.js')).href}?housing-reconcile-benchmark=${encodeURIComponent(name)}`;
 const {CityHousing}=await import(moduleUrl);
 return {name,root,CityHousing};
}

function checksum({housing,nativeValues}){
 const signature={
  buildings:housing.city.buildings.map(building=>[building.id,building.sharedBathroomUnitId,building.layoutRevision,building.units.map(unit=>[unit.id,unit.roomType,unit.hasWindow,unit.windowStyle])]),
  homes:Array.from(nativeValues.call(housing.homes),home=>[home.id,home.buildingId,home.bathroomUnitId,home.unitIds]),
  facilities:Array.from(housing.city.sanitation.facilities.values(),facility=>[facility.id,facility.homeIds]),
 };
 return createHash('sha256').update(JSON.stringify(signature)).digest('hex');
}

async function sample(variant){
 const state=scenario(variant.CityHousing),before=state.visitCount(),started=performance.now();
 state.housing.reconcile();
 const ms=performance.now()-started,homeVisits=state.visitCount()-before;
 return {ms,homeVisits,checksum:checksum(state),homes:state.homeCount};
}

const variants=[];
if(baselineRoot)variants.push(await loadVariant('baseline',baselineRoot));
variants.push(await loadVariant('candidate',currentRoot));
for(const variant of variants)await sample(variant); // isolated warmup; excluded from reported samples
const samples=new Map(variants.map(variant=>[variant.name,[]]));
for(let round=0;round<rounds;round++){
 const order=round%2===0?[...variants]:[...variants].reverse();
 for(const variant of order)samples.get(variant.name).push(await sample(variant));
}
const results=variants.map(variant=>{
 const rows=samples.get(variant.name),sorted=rows.map(row=>row.ms).sort((a,b)=>a-b);
 return {name:variant.name,root:variant.root,samples:rows.map(({ms,homeVisits,checksum})=>({ms,homeVisits,checksum})),medianMs:sorted[Math.floor(sorted.length/2)]};
});
const allChecksums=results.flatMap(result=>result.samples.map(row=>row.checksum));
const checksumMatches=allChecksums.every(value=>value===allChecksums[0]);
if(!checksumMatches)throw Error(`Reconciliation outputs diverged: ${results.map(result=>`${result.name}=${result.samples.at(-1).checksum}`).join(', ')}`);
const report={scenario:{buildingCount,homesPerBuilding,homeCount:buildingCount*homesPerBuilding,rounds,warmupPerVariant:1},checksumMatches,results};
const outputPath=process.env.SUBURBAN_BENCH_HOUSING_OUTPUT;
if(outputPath)await writeFile(resolve(outputPath),`${JSON.stringify(report,null,2)}\n`);
console.log(JSON.stringify(report));
