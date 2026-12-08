import {readFileSync,writeFileSync} from 'node:fs';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
const packet=JSON.parse(readFileSync(process.argv[2]||'/tmp/suburban-developed-512/developed-state.json'));
for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
const graph=new CityStateGraph(),state=graph.apply(packet);bindCityState(state.city);
graph.encode(state,{packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,stateRevision:1});
const paths=new Map([[graph.ids.get(state),'root']]),queue=[graph.ids.get(state)];
for(let at=0;at<queue.length;at++){
 const id=queue[at],node=graph.previous.get(id),path=paths.get(id);if(!node||node.kind==='CityHistory')continue;
 const data=node.data;
 for(let i=0;i<data.length;i++){
  const token=data[i];if(typeof token!=='string'||!/^@\d+$/.test(token))continue;
  const child=Number(token.slice(1));if(paths.has(child))continue;
  const key=node.kind==='Array'||node.kind==='FrozenArray'?i:i%2===1?data[i-1]:i;
  paths.set(child,`${path}.${key}`);queue.push(child);
 }
}
const groups=new Map();
for(const [id,node]of graph.previous){if(node.kind!=='Object')continue;const object=graph.objects.get(id),keys=Object.keys(object),shape=keys.join('|');let row=groups.get(shape);if(!row)groups.set(shape,row={count:0,fields:keys.length,keys,examples:[]});row.count++;if(row.examples.length<3)row.examples.push({id,path:paths.get(id),preview:Object.fromEntries(keys.slice(0,6).filter(key=>object[key]===null||typeof object[key]!=='object').map(key=>[key,object[key]]))});}
const rows=[...groups.values()].sort((a,b)=>b.count*b.fields-a.count*a.fields);
const result={minute:state.city.minute,objects:graph.objects.size,objectShapes:groups.size,rows:rows.slice(0,50)};
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(result,null,2));console.log(JSON.stringify(result));
