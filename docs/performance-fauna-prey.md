# Wildlife prey searches — 5 December 2026

Predators previously counted all wild animals on every search, then checked the
breeding reserve separately for each potential prey animal, including animals
outside sight range. Searches now count animals only after finding a candidate
closer than the current best choice. Reserve eligibility is reused per species
within that synchronous search. A new search recounts the current population.

Diet, size restrictions, sight ranges, nearest-prey selection, insertion-order
ties and breeding reserves are preserved. No update cadence or visual detail
was reduced. No persistent cache or snapshot field was added to the simulation.

## Measurements

The baseline is a copy of the working tree before this optimization, including
the existing uncommitted startup/farm changes. Timings exclude initialization.
Full-city runs use seed 1337, a 256×256 map and 512 citizens. Ambient randomness
is seeded and wall-clock planner cutoffs disabled for reproducible comparisons.
Each scenario ran in baseline/current/current/baseline order.

| Scenario | Baseline thread CPU | Optimized thread CPU | Reduction |
| --- | ---: | ---: | ---: |
| Minimal city, 1×, 240 city minutes | 9,885 ms | 9,648 ms | 2.4% |
| Growing city with founding works, 32×, 720 city minutes | 16,540 ms | 15,936 ms | 3.7% |

These are means of two runs per version. Both the existing city-state hash and
the new wildlife hash matched in every comparison. The wildlife hash includes
animal and nest records, entity positions/destruction, grazing patches and
reproduction state. The standalone search benchmark uses 435 synthetic animals,
four predator species and 10,000 queries per trial, with alternating execution
order. It measures search CPU rather than habitat simulation.

| Isolated search layout | Baseline thread CPU | Optimized thread CPU | Reduction |
| --- | ---: | ---: | ---: |
| Clustered | 395.9 ms | 167.6 ms | 57.7% |
| Dispersed | 407.9 ms | 155.5 ms | 61.9% |

These are means of four trials per version from the final search benchmark.
An additional growing-city verification of the final code took 16,366 ms,
only 1.1% below the baseline mean; both hashes still matched. Full-city timing
varies, so the measured gain should be treated as modest.

[Raw city and isolated-search results](performance-fauna-prey-results.json).
The modest full-city reductions are local measurements, not FPS claims. The
benchmarks exclude rendering, worker transport and long-term city development.

## Reproduction

```sh
node scripts/benchmark-fauna-prey.mjs /path/to/baseline
SUBURBAN_BENCH_POPULATION=512 SUBURBAN_BENCH_SPEED=1 SUBURBAN_BENCH_CITY_MINUTES=240 SUBURBAN_BENCH_CONTROLLED=1 node scripts/benchmark-fast-simulation.mjs
SUBURBAN_BENCH_POPULATION=512 SUBURBAN_BENCH_SPEED=32 SUBURBAN_BENCH_CITY_MINUTES=720 SUBURBAN_BENCH_SETTLEMENT=growing SUBURBAN_BENCH_FOUNDING_WORKS=1 SUBURBAN_BENCH_CONTROLLED=1 node scripts/benchmark-fast-simulation.mjs
node --test --test-isolation=none tests/fauna_prey.test.mjs tests/fishing.test.mjs
```

The simulation benchmark accepts an optional baseline path after the script.
Run the current benchmark script against both trees to compare wildlife hashes.

## Verification

All 17 prey-search and fishing tests passed. The four new tests cover nearest
selection, ties, exact sight boundaries, diets and size limits, deaths,
destruction, category changes, population additions/removals, habitat capacity
changes and protected prey preceding eligible prey.

The full existing fauna suite passed 13 of 16 tests on both versions. The same
three failures concern removed ranch industries, pasture grass and fence perch
height. They predate this change. The full repository suite was not run.
