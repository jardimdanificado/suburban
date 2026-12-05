// Synthetic prey searches only; excludes animal movement, rendering and FPS.
// Optional first argument selects a comparison checkout. Trials alternate order.
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {ANIMAL_SPECIES} from '../js/animal_catalog.js';

const current = fileURLToPath(new URL('../', import.meta.url));
const baseline = process.argv[2] ? resolve(process.argv[2]) : current;
const load = async root => (await import(pathToFileURL(resolve(root, 'js/city_fauna.js')).href)).CityFauna;
const Before = await load(baseline), After = await load(current);
const iterations = 10000;
function setup(Type, spread) {
  const width = 128, height = 128;
  const map = Array.from({length: height}, (_, y) => Array.from({length: width}, (_, x) => x >= 16 && x < 112 && y >= 16 && y < 112 ? 2 : 0));
  const fauna = new Type({world: {width, height, map, revision: 1, getTile: (x, y) => map[y]?.[x] ?? 0}});
  let id = 1;
  for (const [species, spec] of Object.entries(ANIMAL_SPECIES)) {
    for (let n = 0; n < (spec.maxWild || 4); n++) {
      const animal = {id: id++, species, x: (n * 17 % 31) * spread, y: (n * 7 % 31) * spread, category: 'wild', entity: {destroyed: false}};
      fauna.animals.set(animal.id, animal);
    }
  }
  return fauna;
}
function run(fauna, count) {
  const choices = [], predator = {species: 'onca', x: 0, y: 0};
  const started = process.threadCpuUsage();
  for (let i = 0; i < count; i++) {
    predator.species = ['onca', 'garca', 'robalo', 'jacare'][i % 4];
    predator.x = i % 100; predator.y = i % 73;
    const prey = fauna.findPrey(predator);
    choices.push(prey ? [prey.animal.id, prey.dist] : null);
  }
  const cpu = process.threadCpuUsage(started);
  return {threadCpuMs: (cpu.user + cpu.system) / 1000, checksum: createHash('sha256').update(JSON.stringify(choices)).digest('hex')};
}
for (const spread of [1, 10]) {
  const before = setup(Before, spread), after = setup(After, spread), trials = [];
  run(before, 1000); run(after, 1000);
  for (let i = 0; i < 4; i++) {
    const trial = {};
    for (const name of i % 2 ? ['after', 'before'] : ['before', 'after']) trial[name] = run(name === 'before' ? before : after, iterations);
    if (trial.before.checksum !== trial.after.checksum) throw Error('Prey choices changed');
    trials.push(trial);
  }
  console.log(JSON.stringify({baseline, current, animals: before.animals.size, spread, iterations, trials}));
}
