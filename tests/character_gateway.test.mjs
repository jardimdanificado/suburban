import test from 'node:test';
import assert from 'node:assert/strict';
import {createSuburbanRuntime} from '../server/character_gateway.mjs';

test('character gateway exposes the real city and routes input into its player simulation',{timeout:30000},()=>{
  const runtime=createSuburbanRuntime({seed:1337,population:24,terrain:1,size:128});
  const initial=runtime.snapshot({includeTerrain:true});
  assert.equal(initial.city.seed,1337);
  assert.equal(initial.city.population,24);
  assert.equal(initial.city.terrain.tiles.length,128*128);
  assert.ok(initial.buildings.length>0);
  assert.ok(initial.npcs.length>0);
  assert.equal(initial.player.id,String(runtime.player.id));
  assert.equal(runtime.city.characterGame.mode,'play');

  assert.equal(runtime.command('move',{direction:{x:1,z:0}}).ok,true);
  assert.deepEqual(runtime.city.characterGame.input,{x:1,y:0,run:false});
  const startingMinute=runtime.city.minute;
  runtime.advance(.1);runtime.advance(.1);runtime.advance(.1);
  assert.ok(runtime.city.minute>startingMinute,'the same Suburban clock continues advancing');
  assert.equal(runtime.snapshot().city.population,24);
  assert.equal(runtime.command('move',{direction:{x:5,z:0}}).ok,false,'out-of-range input is rejected');
});
