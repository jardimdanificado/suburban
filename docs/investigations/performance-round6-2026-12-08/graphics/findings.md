# Grass grazing candidates

The root generator tested every global grazing circle for every accepted root, although most circles belong to distant terrain chunks. The captured developed city has 66 circles and 105 terrain surfaces (42 close, 63 overview). The complete reconstruction produces 2,209,120 roots.

`grassRootSteps` now restricts the circles to those intersecting each triangle's candidate lattice bounds before entering its root loop. These are the existing floor/ceil lattice bounds, so jitter and barycentric edge tolerance remain covered. Non-finite circle parameters retain the original numeric comparisons. Filtering repeats after each triangle yield, preserving changes between incremental steps. Custom `acceptRoot` callbacks retain the original complete-circle path because callbacks may mutate circles during a triangle.

No persistent cache, quality setting, RNG call, renderer scheduling or invalidation rule changed. Both synchronous generation and the module worker use the same function.

## Final comparison

Node v24.21.0; baseline `8d18e67`. ABBA ABBA after two warm-up passes per implementation. The timed operation generates all roots, shapes and shades, including candidate filtering. Capture, hashing, rendering, tinting, simulation and transfer are outside timing.

| Median per reconstruction | Before | Final | Reduction |
|---|---:|---:|---:|
| Thread CPU | 590.116 ms | 413.759 ms | 29.89% |
| Wall | 591.272 ms | 414.788 ms | 29.85% |

All four final samples were below all four baseline samples. Complete binary hashes of roots, shapes and shades match: `a09de35157ad0fd21aca73efadb836d531c8a6893b7ef289557387c4564b07e2`. These are root-generation improvements when constructing/reconstructing lawns, not a measured FPS improvement. Existing root caches still avoid this work on warm terrain.

Runner: `compare-grazing-circles-final.mjs`; raw data: `grazing-circle-final-results.json`. The initial surface-filter prototype (`compare-grazing-circles.mjs`, `grazing-circle-results.json`) excluded filtering from timing and is not the promoted measurement.

The original 3.9 MB capture remains at `/tmp/suburban-real-grass-surfaces.json`. To rerun while the capture is available:

```sh
git show 8d18e67:js/volumetric_grass.js > /tmp/suburban-round7-grass-baseline.js
node docs/investigations/performance-round6-2026-12-08/graphics/compare-grazing-circles-final.mjs /tmp/suburban-real-grass-surfaces.json /tmp/suburban-round7-grass-baseline.js
```

## Verification

34 focused tests passed: grazing scope, volumetric grass, incremental jobs, module worker, coverage and synchronous terrain grass (`grazing-scope-focused.tap`). Four new cases cover recorded original binary outputs across densities/slopes/disconnected surfaces; non-finite circle behavior; changes between yields; and callback mutations.

The broader gate including fauna reports three existing failures (`grazing-scope-gate.tap`): removed ranch industry assertions, pasture tile expectations, and a missing fence perch. All three reproduce using the original grass implementation from `8d18e67` (`fauna-baseline.tap`); the circular grazing geometry assertion itself passes. No claim of a fully passing repository suite.
