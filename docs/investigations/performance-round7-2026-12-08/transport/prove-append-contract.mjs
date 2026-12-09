// Diagnostic of the rejected append-only receiver, not production protocol.
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {CityStateGraph} from '../../../../js/city_state.js';

const file=resolve('js/city_state.js'),source=readFileSync(file,'utf8');
const needle="      else if (kind === 'Map') { object.clear(); for (let i = 0; i < data.length; i += 2) object.set(resolve(data[i]), resolve(data[i + 1])); }";
assert(source.includes(needle));
const prototype=source.replace('for (const { id, kind, data, patch, tailPatch } of packet.nodes)', 'for (const { id, kind, data, patch, tailPatch, append } of packet.nodes)').replace(needle,
  "      else if (kind === 'Map') {if(append){const previous=this.previous.get(id);for(let i=0;i<data.length;i+=2)object.set(resolve(data[i]),resolve(data[i+1]));this.previous.set(id,{kind,data:previous.data.concat(data)});continue;} object.clear(); for (let i = 0; i < data.length; i += 2) object.set(resolve(data[i]), resolve(data[i + 1])); }");
const directory=mkdtempSync(join(tmpdir(),'suburban-append-contract-')),candidateFile=join(directory,'candidate.mjs');
writeFileSync(candidateFile,prototype.replace(/from (['"])(\.\/[^'"]+)\1/g,(_whole,quote,path)=>`from ${quote}${new URL(path,pathToFileURL(file)).href}${quote}`));
const {CityStateGraph:Candidate}=await import(pathToFileURL(candidateFile));
for(const interposedEncode of [false,true]){
  const root={city:{world:{map:new Uint8Array(4),revision:0},citizens:[],events:[],ledger:[]},map:new Map([['a',1],['b',2],['c',3],['d',4]])};
  const sender=new CityStateGraph(),legacy=new CityStateGraph(),candidate=new Candidate();
  const initial=sender.encode(root),full=legacy.apply(structuredClone(initial)),compact=candidate.apply(structuredClone(initial));
  const id=sender.ids.get(root.map),prefix=sender.previous.get(id).data.length;
  full.map.set('a','local');compact.map.set('a','local');
  if(interposedEncode){legacy.encode(full);candidate.encode(compact);}
  root.map.set('e',5);
  const packet=sender.encode(root),append=structuredClone(packet),node=append.nodes.find(node=>node.id===id);
  node.data=node.data.slice(prefix);node.append=true;
  legacy.apply(structuredClone(packet));candidate.apply(append);
  assert.equal(full.map.get('a'),1);
  assert.equal(compact.map.get('a'),'local');
  assert.notDeepEqual(compact.map,full.map);
  console.log({interposedEncode,legacy:full.map.get('a'),rejectedPrototype:compact.map.get('a')});
}
