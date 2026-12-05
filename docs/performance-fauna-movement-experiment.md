# Wildlife movement — rejected experiment, 5 December 2026

The worker profile at `fe0cc66` included approximately 247 ms of self samples in
`CityFauna.moveTowards`. A candidate reused one private array of seven movement
offsets and read the animal's starting coordinates once per call. It retained
the same arithmetic, offset order, collision calls and arrival thresholds.

## Measurements

The isolated benchmark uses wide synthetic animal records, 200,000 movements
per trial and four alternating trials per version. Collision checks are stubs.
Each call either accepts the first direction, rejects four directions, or
rejects all seven. Initialization and result hashing are excluded from CPU time.

| Rejected directions | Baseline thread CPU | Candidate thread CPU | Reduction |
| --- | ---: | ---: | ---: |
| 0 | 46.0 ms | 42.0 ms | 8.7% |
| 4 | 100.7 ms | 85.0 ms | 15.6% |
| 7 | 113.0 ms | 100.7 ms | 10.8% |

The real-worker comparison used seed 1337, a 256×256 archipelago, 512 citizens
and 240 city minutes at 1×. It included cloning and buffer transfers with
immediate acknowledgments and a deterministic 16 ms clock. Initialization,
final export, UI work and actual worker scheduling were excluded. Planner
deadlines stayed fixed inside each callback; catalogue warmup was disabled.

In baseline/candidate/candidate/baseline order, mean thread CPU increased from
12,321.8 ms to 12,608.7 ms, a 2.3% regression. Final state hashes and message
counts matched in every run. The isolated gain did not establish a whole-worker
benefit, so the product change was removed. No FPS improvement is claimed.

[Raw results](performance-fauna-movement-experiment.json).

## Verification and reproduction

Three differential tests compare the original movement with the active method
across all species, every collision retry, signed coordinates, arrival
thresholds, default arguments and changing real obstacles. The complete fauna
suite passed 13 of 16 tests on both candidate and baseline. The same three
failures concern ranch industries, pasture grass and fence-perch height.

```sh
node scripts/benchmark-fauna-movement.mjs /path/to/baseline
SUBURBAN_BENCH_POPULATION=512 SUBURBAN_BENCH_SPEED=1 SUBURBAN_BENCH_CITY_MINUTES=240 node scripts/benchmark-worker-packets.mjs /path/to/source
node --test --test-isolation=none tests/fauna_movement.test.mjs tests/fauna_prey.test.mjs
```

The candidate is no longer present. The benchmark and movement-contract tests
remain available for future comparisons. The full repository suite was not run.
