import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './helpers/city.mjs';
import {CitySimulation} from '../js/city_simulation.js';
import {World} from '../js/world.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';

const review=city=>{city.economy.updateDemand(true);return structuredClone(city.economy.demands);};
function assertMatchesFullScan(city){
  const cached=review(city),profiles=city.citizens.map(c=>c.foodPreferences);
  // Mutable copies exercise the uncached, complete review with identical data.
  for(const c of city.citizens)if(c.foodPreferences)c.foodPreferences={...c.foodPreferences};
  assert.deepEqual(cached,review(city));
  city.citizens.forEach((c,i)=>{c.foodPreferences=profiles[i];});
  review(city);review(city);
  return cached;
}
function fixture(){
  const city=setup({starter:true,population:16});
  for(const [i,c]of city.citizens.entries())c.foodPreferences=Object.freeze({feijao:i/16,arroz:(16-i)/16});
  review(city);review(city);
  return city;
}

test('demand preference totals follow profile replacement and the ordered active population',()=>{
  const city=fixture();assertMatchesFullScan(city);
  city.citizens[0].foodPreferences=Object.freeze({feijao:800,arroz:-1});assertMatchesFullScan(city);
  city.citizens[0].entity.destroyed=true;assertMatchesFullScan(city);
  city.citizens[0].entity.destroyed=false;assertMatchesFullScan(city);
  city.citizens.reverse();assertMatchesFullScan(city);
  const original=city.citizens[0],newcomer={...original,id:999999,entity:{...original.entity,id:999999},foodPreferences:Object.freeze({feijao:400})};
  city.citizens.push(newcomer);assertMatchesFullScan(city);
  city.citizens.splice(city.citizens.indexOf(original),1);assertMatchesFullScan(city);
});

test('legacy and imported mutable preferences are read again after in-place writes',()=>{
  const city=fixture(),profile=city.citizens[0].foodPreferences={feijao:1,arroz:0};
  const before=assertMatchesFullScan(city);
  profile.feijao=2000;const after=assertMatchesFullScan(city);
  assert.notDeepEqual(after,before);
  delete profile.feijao;profile.arroz=1000;assertMatchesFullScan(city);
});

test('frozen accessors and nested coercions retain live legacy values',()=>{
  const city=fixture();let liking=0;
  city.citizens[0].foodPreferences=Object.freeze({get feijao(){return liking;},arroz:0});
  const before=assertMatchesFullScan(city);liking=1000;
  assert.notDeepEqual(assertMatchesFullScan(city),before);
  const nested={valueOf:()=>liking};city.citizens[0].foodPreferences=Object.freeze({feijao:nested,arroz:0});
  review(city);review(city);liking=2;
  // The original arithmetic coerces the leaf when comparing/adding. Compare
  // another complete scan while preserving that same coercion object.
  const actual=review(city);city.citizens[0].foodPreferences={feijao:nested,arroz:0};
  assert.deepEqual(actual,review(city));
});

test('warm preference totals survive checkpoint restoration and later profile deltas',()=>{
  let nextId=1;const entities=[],world=new World(1,1337,128);
  const city=new CitySimulation({world,population:16,createEntity:data=>{const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;}});
  city.initialize();review(city);review(city);
  const root={city,entities,nextId},source=new CityStateGraph(),mirror=new CityStateGraph();
  const view=mirror.apply(structuredClone(source.encode(root)));bindCityState(view.city);
  assert.deepEqual(review(view.city),review(city));review(view.city);
  city.citizens[0].foodPreferences=Object.freeze({feijao:2000,arroz:0});
  city.sharedFoodProfile=city.citizens[0].foodPreferences;
  const expected=review(city);
  mirror.apply(structuredClone(source.encode(root,{fieldTailPatches:true})));bindCityState(view.city);
  assert.equal(view.city.sharedFoodProfile,view.city.citizens[0].foodPreferences);
  assert.deepEqual(review(view.city),expected);
  const restored=new CityStateGraph().apply(structuredClone(new CityStateGraph().encode(view)));
  bindCityState(restored.city);
  assert.deepEqual(review(restored.city),expected);
  assert.equal(restored.city.sharedFoodProfile,restored.city.citizens[0].foodPreferences);
});
