import test from 'node:test';
import assert from 'node:assert/strict';
import {CityStateGraph} from '../js/city_state.js';
import {CityHistory} from '../js/city_history.js';

const fixture=()=>({city:{world:{map:new Uint8Array(4),revision:0},citizens:[],events:[],ledger:[]},stocks:new Map([['a',{quantity:4}]]),links:new Set(),agenda:[{at:5}]});

test('authoritative revisions skip unchanged discovery and synchronize stock, links, agendas and deletions after writes',()=>{
  const root=fixture(),source=new CityStateGraph(),mirror=new CityStateGraph();
  const options={stateRevision:1};
  const copy=mirror.apply(structuredClone(source.encode(root,options)));
  Object.defineProperty(root,'unread',{enumerable:true,configurable:true,get(){throw Error('unchanged graph was traversed');}});
  for(let i=0;i<5;i++){
    const packet=source.encode(root,options);assert.equal(packet.nodes.length,0);mirror.apply(structuredClone(packet));
  }
  delete root.unread;
  const stock=root.stocks.get('a');stock.quantity=2;root.links.add(stock);root.agenda[0].at=10;
  options.stateRevision++;mirror.apply(structuredClone(source.encode(root,options)));
  assert.equal(copy.stocks.get('a').quantity,2);assert.equal([...copy.links][0],copy.stocks.get('a'));assert.equal(copy.agenda[0].at,10);
  delete root.agenda;options.stateRevision++;mirror.apply(structuredClone(source.encode(root,options)));assert.equal('agenda' in copy,false);
});

test('unversioned discovery, explicit reconciliation and periodic reconciliation remain complete',()=>{
  const root=fixture(),source=new CityStateGraph(),mirror=new CityStateGraph(),options={stateRevision:1,reconcileEvery:4};
  const copy=mirror.apply(structuredClone(source.encode(root,options)));
  root.stocks.get('a').quantity=3;mirror.apply(structuredClone(source.encode(root,{...options,reconcile:true})));assert.equal(copy.stocks.get('a').quantity,3);
  root.stocks.get('a').quantity=2;source.encode(root,options);mirror.apply(structuredClone(source.encode(root,options)));assert.equal(copy.stocks.get('a').quantity,2);
  root.stocks.get('a').quantity=1;mirror.apply(structuredClone(source.encode(root)));assert.equal(copy.stocks.get('a').quantity,1);
  const saved=new CityStateGraph().apply(structuredClone(new CityStateGraph().encode(root)));
  assert.equal(saved.stocks.get('a').quantity,1);
});

test('revision cache flushes deferred journal payloads at their sending cadence',()=>{
  const root=fixture();root.city.history=new CityHistory(root.city);
  const source=new CityStateGraph(),mirror=new CityStateGraph(),options={stateRevision:1,historyEvery:4};
  const copy=mirror.apply(structuredClone(source.encode(root,options)));
  root.city.history.record('test','new entry');options.stateRevision++;
  const delayed=source.encode(root,options);mirror.apply(structuredClone(delayed));assert.equal(delayed.histories.length,0);
  source.encode(root,options);
  const due=source.encode(root,options);mirror.apply(structuredClone(due));assert.equal(due.histories.length,1);
  assert.equal(copy.city.history.nextId,root.city.history.nextId);
});
