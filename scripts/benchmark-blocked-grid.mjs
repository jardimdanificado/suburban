// Collision-cache CPU only. Full-city benchmarks are needed to assess gameplay.
// Optional first argument selects a baseline checkout; trial order alternates.
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

const current = fileURLToPath(new URL('../', import.meta.url));
const baseline = process.argv[2] ? resolve(process.argv[2]) : current;
const load = async root => (await import(pathToFileURL(resolve(root, 'js/city_simulation.js')).href)).CitySimulation;
const Before = await load(baseline), After = await load(current);
const iterations = 2000000;

function fixture(Type) {
  return Object.assign(Object.create(Type.prototype), {
    world: {width: 256, height: 256},
    obstacleRevision: 0,
    occupied: new Set(Array.from({length: 1024}, (_, i) => `${i % 32},${Math.floor(i / 32)}`)),
    nature: {plants: new Map(Array.from({length: 256}, (_, i) => [i, {x: 64 + i % 16, y: Math.floor(i / 16), entity: {destroyed: false, properties: {tree: true}}}]))},
    furniture: {benches: Array.from({length: 128}, (_, i) => ({x: 96.5 + i % 16, y: Math.floor(i / 16) + 0.5}))},
  });
}

function run(city, count, changing) {
  let sum = 0;
  const started = process.threadCpuUsage?.() || process.cpuUsage();
  for (let i = 0; i < count; i++) {
    if (changing && i % 4096 === 0) city.obstacleRevision++;
    sum += city._ensureBlockedGrid()[i % 65536];
  }
  const cpu = process.threadCpuUsage ? process.threadCpuUsage(started) : process.cpuUsage(started);
  const checksum = createHash('sha256').update(city._ensureBlockedGrid()).update(String(sum)).digest('hex');
  return {threadCpuMs: (cpu.user + cpu.system) / 1000, checksum};
}

for (const changing of [false, true]) {
  const before = fixture(Before), after = fixture(After), trials = [];
  run(before, 100000, changing); run(after, 100000, changing);
  for (let trial = 0; trial < 4; trial++) {
    const result = {};
    for (const name of trial % 2 ? ['after', 'before'] : ['before', 'after']) {
      result[name] = run(name === 'before' ? before : after, iterations, changing);
    }
    if (result.before.checksum !== result.after.checksum) throw Error('Collision grids changed');
    trials.push(result);
  }
  console.log(JSON.stringify({baseline, current, iterations, changing, trials}));
}
