# Inline scalar encoding — rejected experiment, 5 December 2026

The profile at `fe0cc66` recorded approximately 526 ms of self samples in the
graph encoder's `reference` helper. A candidate encoded primitive object fields
inline, calling the existing helper only for object references. It retained
the same escaping, packed-field exclusions, traversal and delta comparisons.

## Encoder measurements

`scripts/benchmark-state-encode.mjs` restores two cities from the same initial
packet and advances each with its own deterministic random stream. Execution
order alternates each round. Both versions use compact needs, positions and
paths with field-tail patches. The baseline is commit `fe0cc66`; timings below
exclude initialization and are mean thread CPU per encode.

| Citizens | Warmup city minutes | Rounds | Baseline | Candidate | Change |
| --- | ---: | ---: | ---: | ---: | ---: |
| 512 | 240 | 12 | 110.3 ms | 108.0 ms | 2.0% lower |
| 1,024 | 660 | 30 | 236.8 ms | 237.5 ms | 0.3% higher |

Final city hashes matched within both comparisons. The small initial gain did
not persist in the larger night scenario, so the product change was rejected.
No FPS improvement is claimed. The complete repository suite was not run.

The raw results include both encoder trials and a real-worker comparison. The
worker comparison uses 512 citizens, seed 1337, a 256×256 archipelago and 240
city minutes at 1×. It includes cloning and transfers, immediate acknowledgments
and a deterministic 16 ms clock. Initialization, final export, UI work and real
thread scheduling are excluded. Planner deadlines remain fixed inside each
callback and catalogue warmup is disabled.

In baseline/candidate/candidate/baseline order, worker thread CPU increased
from 12,129.0 ms to 12,307.8 ms, a 1.5% regression. Final
state hashes and message counts matched in all four runs. This supplied no
reason to retain the candidate.

[Raw results](performance-scalar-inline-experiment.json).

## Reproduction and regression coverage

```sh
SUBURBAN_BENCH_POPULATION=512 SUBURBAN_BENCH_WARMUP_MINUTES=240 SUBURBAN_BENCH_ROUNDS=12 node scripts/benchmark-state-encode.mjs /path/to/baseline
SUBURBAN_BENCH_POPULATION=1024 SUBURBAN_BENCH_WARMUP_MINUTES=660 SUBURBAN_BENCH_ROUNDS=30 node scripts/benchmark-state-encode.mjs /path/to/baseline
SUBURBAN_BENCH_POPULATION=512 SUBURBAN_BENCH_SPEED=1 SUBURBAN_BENCH_CITY_MINUTES=240 node scripts/benchmark-worker-packets.mjs /path/to/source
node --test --test-isolation=none tests/state_scalar_encoding.test.mjs tests/state_array_visits.test.mjs tests/state_field_tail_patches.test.mjs
```

The removed candidate is described above; the source retains the original
encoder. New scalar-contract tests cover numeric edge cases, BigInt, callback
exclusion, literal strings resembling wire tokens, changed children, cycles,
reference/scalar transitions and schema changes.

This round also rejected an [unchanged-field early exit](performance-primitive-skip-experiment.md)
and [wildlife movement changes](performance-fauna-movement-experiment.md). Their
isolated or inferred savings did not establish a reliable overall improvement.

## Final verification

32 distinct focused tests passed across the combined gate and a targeted scalar
rerun. The gate passed 31 of 32; a new test incorrectly expected receiver key
insertion order to follow source reordering. It now checks transmitted field
order, and all three scalar tests passed the targeted rerun. Values, child
identity and cycles remain covered. The fauna suite separately retained its
three baseline failures, documented in the wildlife experiment. Syntax checks
passed for the new benchmark and test files. No runtime change was retained.
