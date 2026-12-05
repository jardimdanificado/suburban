# Citizen motion packet packing — 5 December 2026

The worker previously scanned citizens separately for ground positions, indoor
positions and needs. Needs packing also looked up each field dynamically. The
new packer fills the same three independent `Float64Array` buffers in one pass,
using direct reads for the fixed needs schema. Graph snapshots request only the
position buffers because the graph encoder already packs needs.

`CITY_NEED_FIELDS` now lives beside the packer and remains exported through
`city_state.js`. Its identity, order and public import path are preserved. No
packet layout, acknowledgment rule, transfer behavior, update interval or
simulation rule changed.

## Measurements

Baseline: commit `0bb60a9`. Each isolated trial packs 2,000 frames. Four trials
per version alternate execution order. Synthetic citizens include indoor,
climbing and bridge states and 80 unrelated fields to represent wide records.
The baseline executes the packing loops extracted from its actual worker.

| Citizens | Buffers | Baseline thread CPU | Current thread CPU | Reduction |
| --- | --- | ---: | ---: | ---: |
| 512 | Positions and interiors | 103.2 ms | 90.2 ms | 12.6% |
| 1,024 | Positions and interiors | 213.8 ms | 189.1 ms | 11.5% |
| 512 | Positions, interiors and needs | 338.0 ms | 133.7 ms | 60.4% |
| 1,024 | Positions, interiors and needs | 649.8 ms | 297.4 ms | 54.2% |

The integrated comparison runs the real worker handlers with seed 1337, a
256×256 archipelago, 512 citizens and 240 city minutes at 1×. A deterministic
16 ms clock makes both versions perform equal work. Structured cloning and
buffer transfers are included; acknowledgments are immediate. Planner clocks
remain fixed inside each callback and asynchronous catalogue warmup is disabled.
Initialization and final export are outside the measured region.

In baseline/current/current/baseline order, mean worker thread CPU decreased
from 12,417.7 ms to 12,271.1 ms, a 1.2% reduction. Final state hashes and message
counts matched in all runs. This is a modest overall gain. It is not a measure
of UI rendering, realtime worker scheduling, network latency or FPS.

[Raw results](performance-citizen-motion-results.json). The raw integrated
message counts include initialization and final export; the public benchmark
reports only messages from the measured region.

## Reproduction

```sh
node scripts/benchmark-citizen-motion.mjs /path/to/baseline
SUBURBAN_BENCH_POPULATION=512 SUBURBAN_BENCH_SPEED=1 SUBURBAN_BENCH_CITY_MINUTES=240 node scripts/benchmark-worker-packets.mjs
node --test --test-isolation=none tests/citizen_motion.test.mjs tests/ff_worker.test.mjs tests/background_city_worker.test.mjs tests/character_game_worker.test.mjs tests/worker_state_export.test.mjs tests/compact_state_sync.test.mjs tests/state_field_tail_patches.test.mjs tests/city_bridge_checkpoint.test.mjs
```

The worker benchmark accepts an optional comparison checkout after its script
name. Use the same benchmark script against both source trees.

## Verification

All 19 focused tests passed. Five new tests check the shared field schema,
byte-for-byte buffer equality for outdoor/indoor/climbing/bridge states, numeric
conversion including signed zero and nonfinite values, omission of needs in
snapshot position packing, empty cities, state preservation and independent
transferable buffers.

Existing tests cover real worker fast-forward controls, background-city
checkpoints, character possession and input, resumable exports, compact state,
field-tail patches and checkpoint synchronization. A short run of the public
benchmark against both trees also matched final hashes and message counts.
The full repository suite was not run.
