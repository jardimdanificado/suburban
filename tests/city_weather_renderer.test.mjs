import test from 'node:test';
import assert from 'node:assert/strict';
import {addWeatherWetnessShader,buildRainLayout,cityWeatherVisualState,weatherRainBudget} from '../js/city_weather_renderer.js';

test('rain budget scales with the rendered area and stays within mobile and desktop caps',()=>{
  assert.equal(weatherRainBudget({width:100,height:100}),720);
  assert.equal(weatherRainBudget({width:4,height:4,mobile:true}),72);
  assert.ok(weatherRainBudget({width:20,height:12,mobile:true})<weatherRainBudget({width:20,height:12}));
});

test('rain layout is deterministic, bounded, and skips covered cells',()=>{
  const options={minX:0,maxX:8,minZ:0,maxZ:6,count:80,seed:12,surfaceAt:(x,z)=>x<4?3:1,exposedAt:(x,z,height)=>x>=4&&height<2};
  const first=buildRainLayout(options),again=buildRainLayout(options);
  assert.deepEqual(first,again);
  assert.equal(first.length,80);
  assert.ok(first.every(drop=>drop.x>=4&&drop.height===1));
});

test('weather state clamps effect inputs and is neutral without a city',()=>{
  assert.deepEqual(cityWeatherVisualState(null),{rain:0,clouds:0,wetness:0,windX:0,windY:0});
  assert.deepEqual(cityWeatherVisualState({weather:{rain:3,clouds:-1,wetness:.6,windX:2,windY:-2}}),{rain:1,clouds:0,wetness:.6,windX:1,windY:-1});
});

test('wet ground shader composes with an existing shader hook and shares its uniform',()=>{
  const material={isMaterial:true,userData:{},customProgramCacheKey:()=> 'ground',onBeforeCompile(shader){shader.vertexShader+='\n// prior vertex';shader.fragmentShader+='\n// prior fragment';}};
  const uniform={value:.7};
  assert.equal(addWeatherWetnessShader(material,uniform),true);
  assert.equal(material.customProgramCacheKey(),'ground:city-weather-wet-ground-v1');
  const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.uCityWeatherWetness,uniform);
  assert.match(shader.vertexShader,/vCityWeatherWorldPosition/);
  assert.match(shader.fragmentShader,/cityWeatherSoak/);
  assert.match(shader.fragmentShader,/prior fragment/);
  assert.equal(addWeatherWetnessShader(material,uniform),false);
});
