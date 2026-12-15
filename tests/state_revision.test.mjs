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

test('map deltas preserve deferred identities across sweeps and flush without another city step',()=>{
  const root=fixture(),source=new CityStateGraph(),mirror=new CityStateGraph();
  const shared={score:1},career={jobs:[shared]},social={memories:[{text:'first'}]};
  const person={id:1,temporary:true,career,social,entity:{x:2,y:2},task:'walk',needs:{},happiness:50,mood:0};
  root.city.citizens.push(person);
  root.city.history=new CityHistory(root.city);
  root.city.society={relations:new Map([['a',new Set([career])]])};
  root.visible=shared;
  const options={stateRevision:1,packNeeds:true,fieldTailPatches:true};
  const sync=()=>mirror.apply(structuredClone(source.encode(root,options)));
  const copy=sync(),view=copy.city.citizens[0],oldJob=view.career.jobs[0],oldSocial=view.social;
  options.overview=true;
  shared.score=5;person.task='work';person.needs.food=25;career.jobs.push({score:4});
  delete person.temporary;person.pocket={water:2};social.memories[0].text='edited';
  person.substanceState={uses:{coffee:{count:1}},effects:[]};
  root.city.history.record('notice','live');
  for(let i=0;i<3;i++){
    options.stateRevision++;root.transient={i};person.substanceState.effects=[{until:i}];sync();
    assert.equal(view.task,'work');assert.equal(view.needs.food,25);
    assert.equal(copy.city.history.entries.at(-1).message,'live');
    // The second map packet refreshes relations, which also reference career.
    assert.equal(view.career.jobs.length,i===0?1:2);assert.equal(view.pocket,undefined);
    assert.equal([...copy.city.society.relations.get('a')][0],view.career);
    assert.deepEqual(view.substanceState.effects,person.substanceState.effects);assert.equal(view.substanceState.uses,undefined);
    assert.equal(oldJob.score,5);assert.equal(view.social.memories[0].text,'first');
    assert.equal(mirror.objects.get(source.ids.get(social.memories[0])),view.social.memories[0]);
  }
  options.stateRevision++;sync();assert.deepEqual(view.career,career);
  social.memories[0].text='changed again';options.stateRevision++;sync();
  assert.equal(view.social.memories[0].text,'edited');
  options.overview=false;sync();
  assert.equal(view.social,oldSocial);assert.deepEqual(view.social,social);
  assert.equal(view.career.jobs[0],oldJob);assert.deepEqual(view.career,career);
  assert.equal([...copy.city.society.relations.get('a')][0],view.career);
  assert.deepEqual(view.substanceState,person.substanceState);
  assert.deepEqual(view.pocket,person.pocket);
  const id=source.ids.get(social);options.overview=true;options.stateRevision++;person.social={memories:[]};sync();
  assert.equal(view.social,oldSocial);
  options.reconcile=true;sync();assert.deepEqual(view.social,person.social);assert(!mirror.objects.has(id));
});
