import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const config=source.slice(source.indexOf('const profiling ='),source.indexOf('const PROFILER_STALL_THRESHOLD_MS'));
const configuration=new Function('window','urlParams',`${config};return {profiling,profileCitizenDetails};`);
const formatSource=source.slice(source.indexOf('function formatPerformanceLines('),source.indexOf('\nfunction profileCityMeshes('));
const format=new Function(`${formatSource};return formatPerformanceLines;`)();

test('citizen detail requires the explicit option together with the profiler',()=>{
  const options=search=>configuration({location:{search}},new URLSearchParams(search));
  assert.deepEqual(options(''),{profiling:false,profileCitizenDetails:false});
  assert.deepEqual(options('?profile'),{profiling:true,profileCitizenDetails:false});
  assert.deepEqual(options('?profileCitizenDetails=1'),{profiling:false,profileCitizenDetails:false});
  for(const value of ['','0','true','2'])assert.equal(options(`?profile&profileCitizenDetails=${value}`).profileCitizenDetails,false);
  assert.deepEqual(options('?profile&profileCitizenDetails=1'),{profiling:true,profileCitizenDetails:true});
});

test('profiler displays unavailable citizen measurements separately from measured zero',()=>{
  assert.deepEqual(format({sceneParts:{citizenDetails:'off (profileCitizenDetails=1)',citizenClassMs:null,entityLoopMs:0,entitiesMs:9.1234}}),[
    'sceneParts.citizenDetails: off (profileCitizenDetails=1)',
    'sceneParts.citizenClassMs: n/d',
    'sceneParts.entityLoopMs: 0',
    'sceneParts.entitiesMs: 9.12',
  ]);
  assert.deepEqual(format({sceneParts:{citizenDetails:'enabled',citizenClassMs:0}}),[
    'sceneParts.citizenDetails: enabled',
    'sceneParts.citizenClassMs: 0',
  ]);
});
