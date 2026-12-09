import {readFile,writeFile} from 'node:fs/promises';
import * as THREE from '/tmp/suburban-three-0.160.0.mjs';
import {CityAnimalModels} from '../../../../js/city_animal_models.js';
import {instancedDirtGeometry} from '../../../../js/entity_dirt_renderer.js';
import {syncCityWeatherRenderer} from '../../../../js/city_weather_renderer.js';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';

const model=new CityAnimalModels(THREE,new THREE.Group(),{autoLoad:false,fetchAsset:async url=>({ok:true,text:()=>readFile(url,'utf8')})});
const loadAt=performance.now();await model.load();if(!model.ready)throw model.error;
function stats(geometries){const buffers=new Set();let bytes=0;for(const geometry of geometries)for(const attr of Object.values(geometry.attributes)){if(!buffers.has(attr.array.buffer)){buffers.add(attr.array.buffer);bytes+=attr.array.buffer.byteLength;}}return {buffers:buffers.size,bytes};}
const loadMs=performance.now()-loadAt,sourceStats=stats(model.frames.values());
const clones=[...model.frames.values()].map(g=>instancedDirtGeometry(THREE,g,16));
const animal={loadMs,frames:model.frames.size,sourceStats,clonedStats:stats(clones),retainedStats:stats([...model.frames.values(),...clones]),scope:'All actual animation sources cloned once, capacity16. Catalogue ceiling, not observed concurrently visible fauna.'};

const packet=JSON.parse(await readFile('/tmp/suburban-developed-512/developed-state.json','utf8'));
for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
const state=new CityStateGraph().apply(packet);bindCityState(state.city);const city=state.city,world=city.world;
const makeView=()=>({scene:new THREE.Group(),currentWorld:world,renderedMinTx:0,renderedMaxTx:127,renderedMinTy:0,renderedMaxTy:127,mobilePerformanceMode:false,weatherSpeed:0});
const rain=[];
for(const intensity of [0,1]){
 city.weather={rain:intensity,wetness:intensity,clouds:0,windX:0,windY:0};const view=makeView();syncCityWeatherRenderer(view,THREE,city,world,0);
 let elapsed=0;for(let i=0;i<40;i++){city.structureRevision++;const at=performance.now();syncCityWeatherRenderer(view,THREE,city,world,0);elapsed+=performance.now()-at;}
 const position=view.cityWeatherVisual.lines.geometry.attributes.position;const version=position.version;
 const at=performance.now();for(let i=0;i<1000;i++)syncCityWeatherRenderer(view,THREE,city,world,0);const stableMs=performance.now()-at;
 rain.push({intensity,buildings:city.buildings.length,drops:view.cityWeatherVisual.drops.length,rebuildMs:elapsed/40,stableMs:stableMs/1000,pausedPositionUploads:position.version-version});
}
const result={node:process.version,animal,rain,scope:'Node CPU and exact typed-array payload. Real Three r160. No WebGL submission/GPU/FPS measurements. Rain uses restored actual 512-citizen city, forces structural revisions for rebuild diagnostic.'};
await writeFile(new URL('./geometry-and-rain-results.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
