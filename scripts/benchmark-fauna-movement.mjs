// Isolates movement arithmetic and collision retries on wide animal records.
// Collision checks are stubs; use benchmark-worker-packets.mjs for whole-worker cost.
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const current = fileURLToPath(new URL('../', import.meta.url));
const baseline = process.argv[2] ? resolve(process.argv[2]) : current;
const load = async root => (await import(pathToFileURL(resolve(root, 'js/city_fauna.js')).href)).CityFauna;
const Before = await load(baseline), After = await load(current);
const iterations = 200000;

function setup(Type, rejected) {
  const fauna = new Type({});
  let attempts = 0;
  fauna.canOccupy = () => attempts++ >= rejected;
  const animal = {id: 1, species: 'coelho', entity: {x: 1, y: 1}, x: 1, y: 1, targetX: 100, targetY: 90};
  for (let i = 0; i < 80; i++) animal[`extra${i}`] = i;
  return {fauna, animal, reset: () => { attempts = 0; }};
}

function run(context, count) {
  const {fauna, animal} = context;
  let sum = 0;
  const started = process.threadCpuUsage();
  for (let i = 0; i < count; i++) {
    context.reset();
    animal.x = 16 + i % 17;
    animal.y = 8 + i % 13;
    sum += fauna.moveTowards(animal, 100, 90, 1, 0.016) ? 1 : 0;
    sum += animal.x + animal.y + (animal.angle || 0);
  }
  const cpu = process.threadCpuUsage(started);
  return {
    threadCpuMs: (cpu.user + cpu.system) / 1000,
    checksum: createHash('sha256').update(JSON.stringify([sum, animal])).digest('hex'),
  };
}

for (const rejected of [0, 4, 7]) {
  const before = setup(Before, rejected), after = setup(After, rejected), trials = [];
  run(before, 20000); run(after, 20000);
  for (let i = 0; i < 4; i++) {
    const trial = {};
    for (const name of i % 2 ? ['after', 'before'] : ['before', 'after']) {
      trial[name] = run(name === 'before' ? before : after, iterations);
    }
    if (trial.before.checksum !== trial.after.checksum) throw Error('Animal movement changed');
    trials.push(trial);
  }
  console.log(JSON.stringify({baseline, current, rejected, iterations, trials}));
}
