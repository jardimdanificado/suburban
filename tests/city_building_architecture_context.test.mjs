import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCHITECTURE_CONTEXTS,architectureFor} from '../js/city_culture.js';
import {setup} from './helpers/city.mjs';

function tryAddResidential(city,candidate){
 return city.addBuilding('residential',candidate.x,candidate.y,{...candidate,floors:2,free:true});
}

test('new buildings persist an explicit region and neighborhood style',()=>{
 const city=setup({starter:true,funded:true,population:8});
 city.world.architectureRegion='sao_luis';
 let pair=null;
 for(const firstSite of city.economy.locateBuilding('residential')){
  const first=tryAddResidential(city,firstSite);if(!first)continue;
  const cellX=Math.floor(firstSite.x/8),cellY=Math.floor(firstSite.y/8);
  for(const secondSite of city.economy.locateBuilding('residential')){
   if(Math.floor(secondSite.x/8)!==cellX||Math.floor(secondSite.y/8)!==cellY)continue;
   const second=tryAddResidential(city,secondSite);if(second){pair=[first,second];break;}
  }
  if(pair)break;
 }
 assert(pair,'fixture should contain two buildable sites in one architectural district');
 const [first,second]=pair;
 assert(first.architectureContext?.district);
 assert.equal(first.architectureContext.region,'sao_luis');
 assert.equal(first.architectureContext.district.key,second.architectureContext.district.key);
 assert.equal(first.architecture.split('_')[2],second.architecture.split('_')[2]);
 assert(ARCHITECTURE_CONTEXTS.sao_luis.forms.some(form=>first.architecture.startsWith(`portuguese_colonial_${form}_`)));
 assert.equal(first.architecture,architectureFor(first.type,first.id,city.initialSeed,first.architectureContext));
});

test('legacy worlds keep their original deterministic selector when built',()=>{
 const city=setup({starter:true,funded:true,population:8});
 const building=city.economy.locateBuilding('residential').map(site=>tryAddResidential(city,site)).find(Boolean);
 assert(building,'fixture should provide a residential site');
 assert.equal(building.architectureContext,undefined);
 assert.equal(building.architecture,architectureFor(building.type,building.id,city.initialSeed));
});
