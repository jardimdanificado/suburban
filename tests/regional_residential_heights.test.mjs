import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './helpers/city.mjs';

const EXPECTED_AUTO_FLOORS={amsterdam:4,recife:3,new_amsterdam:2,sao_luis:3,legacy:4};

function compactCity(region){
  const city=setup({starter:true,funded:true,population:64});
  city.world.architectureRegion=region;
  const party=city.politics.partyOfId(city.economy.mayorId);
  party.urbanPlan={version:1,style:'compact'};
  city.politics.urbanPlan=null;
  return city;
}

function startProject(city,type='residential',options={}){
  const site=city.development.publicBuildingSite(type);
  assert(site,`fixture should provide a ${type} site`);
  assert(city.development.acquirePublicSite(site),city.lastError);
  const width=options.width??Math.min(4,site.width),depth=options.depth??Math.min(4,site.depth);
  return city.development.beginProject('treasury',site.lot.id,type,{width,depth,...options});
}

test('regional contexts cap only automatic residential height',()=>{
  for(const [region,expected] of Object.entries(EXPECTED_AUTO_FLOORS)){
    const project=startProject(compactCity(region));
    assert(project,`${region}: ${project?.error||'project could not start'}`);
    assert.equal(project.floors,expected,region);
  }
});

test('explicit residential floors and nonresidential high-rise floors are unchanged',()=>{
  const residential=startProject(compactCity('new_amsterdam'),'residential',{floors:4});
  assert(residential);
  assert.equal(residential.floors,4);

  const towerCity=compactCity('new_amsterdam');
  const tower=startProject(towerCity,'office_tower');
  assert(tower);
  assert.equal(tower.floors,4);
});
