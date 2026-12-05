# On-demand citizen clothing experiment — 5 December 2026

## Decision

Rejected. The experiment substantially reduced prepared geometry, but increased
CPU use during the crowd workload and moved work into the first visible frame.
The product and test changes were restored byte-for-byte to baseline `0cd7797`.
The earlier accepted pose-local geometry sharing remains in place.

This was a structural candidate: stop preparing every garment and every
upper-body/skirt combination for every loaded animation pose. It was not another
change to the simulation's arithmetic or per-frame packing loops.

## Candidate and preservation boundary

Each loaded pose retained a factory for its garment cuts. Body rendering prepared
only the requested outfit and skirt combination; fitted accessories prepared
their own cut. A non-idle cut first prepared its matching idle cut so canonical
body coordinates, dirt mapping and garment UVs remained unchanged. Source cuts
still shared geometry within one pose, and mutable instance attributes still
used independent clones.

Skirts and dresses were built on demand as well. The experiment kept animation
clips, poses, cuts, materials, visual detail and simulation rules. There was no
fallback frame with missing clothes: requested cuts were created synchronously
before their first use. That synchronous work was included in crowd timings.

Three variants were measured:

1. Direct lazy lookups in the body and accessory paths, with 240 assembly frames.
2. Preparation only on a pose/appearance cache miss, with 1,200 assembly frames.
3. The same cold preparation, with factories in an external `WeakMap` rather
   than another model-instance field, also with 1,200 frames.

The second variant produced variable warm timings; the third still regressed.
These experiments do not establish a specific V8 or object-layout cause.

## Final comparison

Baseline: `0cd7797`. Node 24.21.0. Each variant ran in
baseline/candidate/candidate/baseline order, sequentially. The final comparison
used 1,024 generated citizens and their actual starting wardrobes, seed 1337,
map 256, the normal 12-pose preload, 30 initial assembly frames, then 1,200 frames
of changing positions and activities. City initialization was outside timers.
This remains a controlled CPU assembly workload, not a live game or GPU test.

The table reports the means of two runs per version from the final variant.

| Measured CPU region | Baseline | Candidate | Change |
| --- | ---: | ---: | ---: |
| Local pose fetch, parsing and preparation | 305.0 ms | 94.8 ms | −68.9% |
| First 30 crowd frames | 226.9 ms | 262.2 ms | +15.6% |
| Following 1,200 crowd frames | 7,212.4 ms | 8,084.1 ms | +12.1% |
| Last 600 frames, with no new outfit records | 3,564.8 ms | 3,965.0 ms | **+11.2%** |

First crowd-frame wall time rose from 32.2 ms to 63.6 ms. This figure is a CPU
assembly frame, not a browser frame duration or FPS measurement. A loading-only
timer would have reported a large gain while missing the later cost.

| Source attribute payload | Baseline | Candidate |
| --- | ---: | ---: |
| After preload, before any crowd | 17.85 MB | 0.77 MB |
| After the generated crowd workload | 17.91 MB | 7.17 MB |

The crowd scenario retained 257 source geometries instead of 569, and 102 prepared
outfits instead of 276. Source attribute payload fell **60.0%** after the crowd.
These figures exclude retained factory inputs, per-batch clones, JavaScript heap,
browser overhead and GPU memory. They are not a measured RAM or GPU saving.
The experiment was rejected despite this potential reduction.

[Raw results for all three variants](performance-lazy-citizen-outfits-experiment.json)
include every before/after sample and the changing loading/assembly costs.

## Functional checks

All 54 baseline focused tests passed. The experimental gate passed 56 tests,
including the same existing checks and two new checks for deferred cuts, skirt
combinations, first-use accessories, clear/reuse and later clip loading. The
experimental tests were removed with their reverted implementation.

Instance checksums and the complete static attributes of rendered batches matched
baseline in every recorded paired run. After timing, the benchmark forced all
outfits and skirt combinations for all 12 loaded poses and matched the complete
named-geometry checksum as well. Both versions retained 91 body batches and 94
accessory batches. The no-new-outfit check compares the outfit-record count at
the start and end of the last 600 frames.

The focused catalogue tests exercise all 291 supplied poses; the complete
before/after asset checksum here covers the 12 poses loaded by the normal preload.
The full repository suite and browser/GPU checks were not run. No FPS gain is
claimed, and no experimental product change was kept.

## Benchmark improvements kept

`scripts/benchmark-citizen-render.mjs` now supports generated-city wardrobes,
reports initial and warm assembly costs separately, records source assets before
and after the crowd, and fingerprints static batch geometry as well as instances.
Named asset checksums now sort geometry labels, so they remain comparable when
preparation order differs. Those sorted asset hashes differ from older reports;
the existing instance hash format is unchanged.

```sh
SUBURBAN_BENCH_CITY_CROWD=1 SUBURBAN_BENCH_LAZY=1 SUBURBAN_BENCH_FRAMES=1200 SUBURBAN_BENCH_VERIFY_ALL=1 node scripts/benchmark-citizen-render.mjs /path/to/source
```

`SUBURBAN_BENCH_EAGER_OUTFITS=1` requests complete outfit preparation before crowd
timing when testing a source tree with the experimental `outfitFor` entry point.
`SUBURBAN_BENCH_VERIFY_ALL=1` requests that preparation after timing for catalogue
parity checks. With the current eager loader, both use its already prepared
catalogue and validate that every expected cut exists. The rejected candidate is
not present in the current source tree.
