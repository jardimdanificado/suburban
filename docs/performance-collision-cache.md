# Collision-grid cache — 5 December 2026

Movement and routing call `_ensureBlockedGrid` repeatedly. Each call previously
allocated a string containing six cache inputs, even when nothing had changed.
The cache now compares those six values directly and records them only when
rebuilding the grid.

The inputs remain map width, map height, obstacle revision, occupied-cell count,
plant count and bench count. Grid construction, obstacle rules and invalidation
conditions are unchanged. Both the grid and its revision metadata remain local
to each simulation or display instance and are excluded from worker snapshots.

## Measurements

The baseline is commit `07c6d82`, copied before the change. CPU measurements
exclude city initialization. No rendering or FPS is measured.

The isolated benchmark performs two million cache lookups per trial, with
1,024 occupied cells, 256 trees and 128 benches on a 256×256 map. Four trials per
version alternate execution order. The changing-obstacle case forces a rebuild
every 4,096 lookups.

| Cache workload | Baseline thread CPU | Current thread CPU | Reduction |
| --- | ---: | ---: | ---: |
| Unchanged inputs | 396.4 ms | 19.0 ms | 95.2% |
| Periodic invalidation | 445.1 ms | 59.5 ms | 86.6% |

The full-city benchmark uses seed 1337, an archipelago, a 256×256 map and 240 city
minutes at 1×. It seeds ambient randomness and disables wall-clock planner
cutoffs for reproducible comparisons. Each population runs in
baseline/current/current/baseline order. Timings below are means of two runs per
version, excluding initialization.

| Population | Baseline thread CPU | Current thread CPU | Reduction |
| --- | ---: | ---: | ---: |
| 512 | 9,456.9 ms | 9,258.8 ms | 2.1% |
| 1,024 | 18,211.1 ms | 17,482.1 ms | 4.0% |

All compared city-state and wildlife hashes match. The isolated reduction does
not imply an equivalent gameplay speedup. Whole-city gains are modest, and
these scenarios exclude rendering, snapshot transport and prolonged city
growth. [Raw results](performance-collision-cache-results.json).

## Reproduction

```sh
node scripts/benchmark-blocked-grid.mjs /path/to/baseline
SUBURBAN_BENCH_POPULATION=512 SUBURBAN_BENCH_SPEED=1 SUBURBAN_BENCH_CITY_MINUTES=240 SUBURBAN_BENCH_CONTROLLED=1 node scripts/benchmark-fast-simulation.mjs
SUBURBAN_BENCH_POPULATION=1024 SUBURBAN_BENCH_SPEED=1 SUBURBAN_BENCH_CITY_MINUTES=240 SUBURBAN_BENCH_CONTROLLED=1 node scripts/benchmark-fast-simulation.mjs
node --test --test-isolation=none tests/blocked_grid_cache.test.mjs
```

The simulation benchmark accepts an optional comparison checkout after the
script name. Use the same benchmark script for both trees.

## Verification

Five focused tests cover grid contents, cache reuse, all six invalidation inputs,
same-size obstacle changes, missing optional systems, discarded grids, legacy
metadata and snapshot exclusion.

The broader gate covers shared and diagonal pathfinding, tree/bench collisions,
compact state synchronization, field-tail patches, indoor movement and worker
state export. The final gate passes 32 of 35 tests. Three failures also reproduce on the baseline: a resident fails to
finish sitting on a bench; an indoor interpolation fixture lacks state; and the
diagonal movement fixture lacks `citizens`. The full repository suite was not
run.
