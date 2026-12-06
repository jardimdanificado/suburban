// Fresh-process module loading and first-city initialization. Run with
// --expose-gc to report retained JavaScript heap outside the timed regions.
// Optional first argument selects a comparison checkout.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'.');
const population=Number(process.env.SUBURBAN_BENCH_POPULATION)||1024;
const seed=Number(process.env.SUBURBAN_BENCH_SEED??1337);
let randomState=seed>>>0;
Math.random=()=>((randomState=(Math.imul(randomState,1664525)+1013904223)>>>0)/4294967296);
const load=name=>import(pathToFileURL(resolve(root,'js',name)).href);
const phases={};
function retainedHeap(){globalThis.gc?.();return process.memoryUsage().heapUsed;}
async function measure(name,run){
  const cpu=process.threadCpuUsage(),at=performance.now();
  const result=await run();
  const ms=performance.now()-at,usage=process.threadCpuUsage(cpu);
  phases[name]={ms,threadCpuMs:(usage.user+usage.system)/1000,heapBytes:retainedHeap()};
  return result;
}
const initialHeapBytes=retainedHeap();
const [{CitySimulation},{World}]=await measure('imports',async()=>[
  await load('city_simulation.js'),await load('world.js'),
]);
let nextId=1;
const city=await measure('firstCity',()=>{
  const city=new CitySimulation({world:new World(1,seed,256),population,seed,
    createEntity:data=>({id:nextId++,destroyed:false,...data})});
  city.initialize();return city;
});
// Keep output verification outside the timing and heap measurements. Exercise
// names, party names and the grammar APIs used by the game with fixed randomness.
const grammar=await load('gerador_frases.js'),{TEMAS_DO_JOGO}=await load('vocabulario.js');
const digest=createHash('sha256');
digest.update(JSON.stringify({seed:city.seed,
  people:city.citizens.map(c=>[c.id,c.entity.properties.name,c.needs,c.balance,c.wardrobe,c.bodyWeightKg,c.bodyHeightCm]),
  buildings:city.buildings.map(b=>[b.id,b.entity.properties.name]),parties:city.politics.parties}));
for(const tema of TEMAS_DO_JOGO)for(const complexidade of ['simples','variada','complexa'])for(let i=0;i<40;i++){
  const options={tema,complexidade,random:Math.random};
  digest.update(JSON.stringify([
    grammar.gerarFrase(options),grammar.gerarTituloTematico(tema,options),
    grammar.gerarSloganPartidario(options),grammar.gerarDialogoTematico(tema,options),
  ]));
}
console.log(JSON.stringify({root,population,seed,gc:!!globalThis.gc,initialHeapBytes,phases,
  startupMs:phases.imports.ms+phases.firstCity.ms,
  retainedHeapBytes:phases.firstCity.heapBytes-initialHeapBytes,checksum:digest.digest('hex')}));
