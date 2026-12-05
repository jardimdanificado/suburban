# Shared citizen garment geometry — 5 December 2026

Character asset preparation created separate geometries for garment styles
that select the same anatomical faces. A full-catalogue probe counted 23,007
source geometries, including 242.6 MB of attribute payloads identical to another
geometry. Normal smoothing was the largest self-sampled function in the asset
and crowd benchmark. This provided a larger target than another small change
inside the simulation loop.

## Change

`CityCitizenModels._processLoadedFrame` now shares garment source geometry by
ordered face indices and UV/back-face mode. The cache lives only for the pose
being built. Matching cuts use the same posed positions, normals, weight morphs,
normal derivatives and canonical coordinates. Procedural garments with custom
attributes retain their separate path. Materials remain independent.

Source geometry is shared; `instancedGeometry` still clones it before adding
mutable instance attributes. The change preserves every animation frame, garment
cut, texture coordinate and shader attribute. It does not change loading cadence,
simulation rules, draw distances or visual detail.

## Measurements

Baseline: `fe0cc66`. Each scenario ran in baseline/current/current/baseline order
using Node 24.21.0 and local asset files. Values below are means of two runs per
version. Timers include fetching local OBJ files, parsing and model preparation;
module imports, result hashing and crowd rendering are outside the loading timer.

| Workload | Baseline build CPU | Shared geometry | Reduction |
| --- | ---: | ---: | ---: |
| Normal renderer preload: idle, walk and run, 12 pose frames | 370.3 ms | 315.3 ms | 14.9% |
| Complete catalogue: 291 pose frames | 6,928.6 ms | 5,312.3 ms | 23.3% |

| Source geometry | Baseline | Shared geometry | Reduction |
| --- | ---: | ---: | ---: |
| Preload geometry objects | 959 | 527 | 45.0% |
| Preload attribute payload | 27.73 MB | 17.85 MB | 35.6% |
| Full-catalogue geometry objects | 23,007 | 12,531 | 45.5% |
| Full-catalogue attribute payload | 669.40 MB | 429.99 MB | 35.8% |

Payload figures sum attribute byte lengths once per source geometry object.
They measure neither browser heap nor GPU memory and exclude per-batch instance
clones. The normal renderer loads clips lazily: it does not prepare all 291 pose
frames at startup. The full-catalogue reduction is 239.4 MB of source attribute
payload when all clips are prepared, not an unconditional game RAM saving.

Every named frame, garment part and accessory has the same complete attribute
fingerprint as baseline in all eight comparisons. These are CPU and geometry
storage measurements, not an FPS or whole-game loading-time claim.

[Raw results](performance-citizen-geometry-sharing-results.json).

## Reproduction

Use the updated benchmark script against both source trees:

```sh
SUBURBAN_BENCH_ASSETS_ONLY=1 SUBURBAN_BENCH_LAZY=1 node scripts/benchmark-citizen-render.mjs /path/to/source
SUBURBAN_BENCH_ASSETS_ONLY=1 node scripts/benchmark-citizen-render.mjs /path/to/source
node scripts/benchmark-citizen-render.mjs /path/to/source
node --test --test-isolation=none tests/citizen_models.test.mjs tests/citizen_shading.test.mjs tests/citizen_skirts.test.mjs tests/clothing_patterns.test.mjs tests/head_flag_support.test.mjs tests/company_identity.test.mjs
```

The additional benchmark fields report loading CPU, loading time, source geometry
counts, payload bytes and a fingerprint of every named source geometry. The
existing crowd checksum continues to cover instance transforms and attributes.

## Verification

All 54 focused tests passed, covering the model catalogue, garment cuts, morph
derivatives, smooth normals, skirts, patterns, head flags and company identity.
The new regression test checks shared source geometry, separate materials and
UV modes, pose-local scope and independent mutable instance clones.

The 1,024-citizen, 240-frame crowd comparison retained the same 32 body batches,
17 accessory batches and complete instance checksum as baseline. Both crowd
runs also retained the same fingerprint for all 291 pose frames and their
garment/accessory geometry. This pair is a functional comparison; it does not
establish a steady-state rendering or FPS gain. No browser/GPU timing was taken.

Syntax checks and `git diff --check` passed. The full repository suite was not
run. Earlier experiment reports and tests present before this round were left
unchanged.
