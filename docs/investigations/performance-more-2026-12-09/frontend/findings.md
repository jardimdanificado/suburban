# Harbor watercraft render churn

`syncCityWatercraft` built a boat before searching for a valid mooring. When the port's shoreline slots were exhausted, the newly built group was absent from `liveVessels` and disposed at the end of the same call. The next frame repeated both the exhaustive water search and model construction.

The reproducer uses the real `World`, `CitySimulation`, `WorldNetCoordinator` and Three.js 0.160.0. Seed 1337, preset 1, 128×128 map, population 24, and a welcome with 32 cities produces 992 world vessels. The observed port has 31 municipal vessels but only 17 valid shoreline moorings, alongside 14 local boat visuals. The 14 municipal vessels with no slot previously rebuilt and disposed their models every frame.

## Result

Five samples of 40 frames follow eight warmup frames. CPU is the current Node thread's user+system time, divided by frame count. These are CPU-side renderer measurements; they do not measure browser GPU time or total game FPS.

| Cities | Warm CPU before (ms/frame) | After | Tile reads before → after | Extrudes before → after |
| --- | ---: | ---: | ---: | ---: |
| 4 | 0.150 | 0.125 | 33 → 33 | 0 → 0 |
| 8 | 0.150 | 0.150 | 41 → 41 | 0 → 0 |
| 16 | 0.225 | 0.200 | 57 → 57 | 0 → 0 |
| 32 | 27.716 | 0.374 | 91,915 → 61 | 28 → 0 |

The 32-city CPU median falls 98.7%. `ShapeGeometry` constructor calls fall 14→0 and geometry disposals fall 616→0 per warm frame. Geometry constructor counts include temporary geometry created during static mesh merging. Rendered vessel counts remain 17/21/29/31 and mooring counts 3/7/15/17. Hashes of visual IDs/classes/positions/angles and cached mooring positions match before and after in every scenario.

Removing one occupying municipal vessel causes a previously waiting vessel to acquire that slot and appear on the next call. Only the newly visible model is built (two extrusions and one shape), preserving prompt retry when occupancy changes.

## Patch and preservation

The renderer now creates a boat model after it has a valid position. Its optional search cache retains only exhaustive failures, at most eight radius entries, and copies exact occupied x/y/radius values. A failed search is reusable only while world/map/getTile identities, all terrain revisions, dimensions, berth coordinates, requested radius, and occupied values match. Finite `world.revision` is required; unversioned worlds bypass and discard prior cached state. Ordinary `World.setTile` increments this revision, including shoreline walkability changes that leave water topology unchanged. Direct tile mutation must continue to follow the world's revision contract.

Successful searches and existing saved mooring behavior are unchanged. Four-argument calls, including `CityVehicles`, retain the original search path. The cache belongs to the renderer; it is not shared between worlds or simulation callers.

## Proof

The new regression file fails twice against the pre-change modules: unchanged failed searches still read terrain, and a boat model is built without any valid position. The patched file passes tests for slot removal, same-size occupancy movement, occupant radius, requested radius, mutable berth, shoreline edits, world/map/getTile identity, dimensions, terrain revisions, and versionless fallback.

The focused gate passes all 44 tests:

```sh
node --test --test-isolation=none --test-reporter=spec \
  tests/harbor_mooring_cache.test.mjs tests/harbor_services.test.mjs \
  tests/boat_boarding.test.mjs tests/boat_flags.test.mjs \
  tests/boat_rider_motion.test.mjs tests/boat_sails.test.mjs \
  tests/boat_trip_routine.test.mjs tests/boat_visual_state.test.mjs \
  tests/boat_waterline.test.mjs tests/world_net.test.mjs
```

An expanded gate also ran `boat_crossings` and `boat_towing`: 42 of those 45 tests pass. The three failures reproduce with the pre-change harbor modules: `boat_crossings.test.mjs:79` (retained workers) and `boat_towing.test.mjs:271` / `:300` (commute relocation). They do not involve this renderer change and were left outside its scope.

## Reproduction

`benchmark-watercraft.mjs` accepts a repository root, the local real Three.js module, and frames per sample. The before/after roots were identical source snapshots except that the two harbor modules in `before` came from `git show HEAD:js/<module>`. Both snapshots therefore include identical unrelated working changes. Timing results are in `watercraft-before.json` and `watercraft-after.json`.

```sh
node docs/investigations/performance-more-2026-12-09/frontend/benchmark-watercraft.mjs \
  /path/to/checkout /tmp/suburban-three-0.160.0.mjs 40
```
