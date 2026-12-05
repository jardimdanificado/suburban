# Compact citizen draw buffers — 5 December 2026

Citizen meshes repeated vertices with identical positions, normals, canonical
coordinates, UVs and morph derivatives. Each batch then cloned the full static
attributes again. A 1,024-person crowd exposed a larger opportunity than another
small simulation-loop adjustment.

`citizenDrawGeometry` builds an immutable indexed draw surface when a source is
first used. It hashes every Float32 input and resolves collisions with exact bit
comparisons. Vertices with different UVs, normals, morphs or signed zeros stay
separate. Triangle order is preserved. Source geometry stays in anatomical face
order for garment cuts, combination building and existing consumers.

Draw surfaces are cached weakly by source geometry. Batches share their static
attributes and indices, while each owns its mutable instance attributes. Bounds
and combined-surface metadata survive the conversion. Capacity growth reuses
the compact static surface. No pose, garment, triangle or visual detail is removed.

## Results

Baseline: `0cd7797`. Node 24.21.0, real Three.js 0.160.0, seed 1337, map 256,
1,024 generated citizens with their initial wardrobes. Normal 12-pose preload,
30 initial assembly frames and 1,200 changing-position/activity frames.
CPU runs used before/after/after/before order, sequentially, without Chromium
or tests running. Means of two samples per version:

| Crowd draw storage/work | Before | After | Reduction |
| --- | ---: | ---: | ---: |
| Distinct referenced vertices, weighted by instance count | 1,215,042 | 700,379 | 42.4% |
| Unique static draw attribute payload | 6,439,560 B | 3,156,668 B | 51.0% |
| Static draw payload including conservatively counted indices | 6,439,560 B | 3,321,728 B | 48.4% |

These bytes cover the final active batch geometries, deduplicating attribute
objects. Index bytes are counted per mesh, even where shared. They exclude
retained source surfaces, compact-cache metadata, instance attributes, total
JavaScript heap and driver allocations. This is not a whole-game RAM reduction.
Vertex counts describe available reuse, not measured hardware shader invocations.

The CPU samples averaged 341.6 to 237.4 ms for initial assembly, 66.7 to 51.5 ms
for the first frame, and 8,478.5 to 7,219.7 ms across the 1,200 frames. However,
the first baseline sample was substantially slower during JIT warmup. Do not
interpret the aggregate 14.8% reduction as an established CPU gain. The last
600 frames averaged 3,702.8 versus 3,570.2 ms; those samples suggest no warm
assembly regression, but do not establish a large CPU improvement.

A separate Chromium WebGL comparison used the exact same static scene with
indexed and expanded draw geometries, eight blocks in ABBA/ABBA order, 24 frames
per block, with a 1×1 `readPixels` after each frame to force completion.
SwiftShader software rendering averaged 3,303.7 versus 3,106.1 ms per block,
about 6.0% lower synchronized render time. Both versions rendered 405,014
triangles in 317 calls. This excludes simulation and per-frame model assembly;
it is not hardware GPU timing or a whole-game FPS claim. Earlier `gl.finish`
submission timings were misleading and are not used as performance evidence.

[Raw measurements](performance-citizen-index-results.json).

## Preservation checks

All four real-Three.js runs retained identical instance, source-asset and
expanded-draw attribute fingerprints. The benchmark expands compact indices
before hashing static inputs and normalizes random material UUIDs in batch keys.
Older stub instance fingerprints retain their format.

All 59 focused tests passed. Catalogue verification covers all 291 supplied
poses and their garment combinations/accessories, comparing every expanded
Float32 shader input bit by bit. Tests also cover UV/morph seams, signed zero,
large indices, cache reuse and independent instance attributes. A real Three.js
ownership probe confirmed shared static inputs and independent instance data.

The same-scene indexed/expanded pixel control produced zero differing channel
bytes and no shader errors. Separately built before/after scenes differed by six
channel bytes; the same difference remained after expanding the candidate scene,
so that discrepancy is not attributed to compact indices.

Syntax checks and `git diff --check` passed. The full repository test suite was
not run. Existing lazy-outfit experiment changes were preserved.

## Reproduction

Serve the repository, baseline source tree and local Three.js module. Open
`tests/citizen_index_benchmark.html?before=/before/&after=/after/&three=/three.mjs`.
The fixture exposes `window.result` and prints the results after completion.

```sh
SUBURBAN_BENCH_CITY_CROWD=1 SUBURBAN_BENCH_LAZY=1 \
SUBURBAN_BENCH_FRAMES=1200 SUBURBAN_BENCH_THREE=/absolute/path/to/three.mjs \
node scripts/benchmark-citizen-render.mjs /path/to/source

node --test --test-isolation=none tests/citizen_index.test.mjs \
  tests/citizen_models.test.mjs tests/citizen_shading.test.mjs \
  tests/citizen_skirts.test.mjs tests/clothing_patterns.test.mjs \
  tests/head_flag_support.test.mjs tests/company_identity.test.mjs
```
