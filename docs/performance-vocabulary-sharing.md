# Shared vocabulary module and catalogue — 6 December 2026

The game loaded `vocabulario.js` through two different module URLs:
`vocabulario.js?v=economic-flow-7` and `vocabulario.js`. Its circular grammar
dependencies reached the unversioned URL even when simulation and naming code
started from the versioned URL. Each JavaScript context therefore evaluated the
8.6 MB source twice, retaining separate vocabulary arrays and lexical caches.
The scene generator also built another full catalogue membership set.

All game entry points now use the same unversioned vocabulary URL. The public
grammar facade and its exports remain compatible. Scene pluralization shares
the vocabulary's existing set through an exact membership function instead of
normalizing and retaining a second set of more than 318,000 distinct keys.
Dictionary entries, word order, grammatical rules and random sampling are
unchanged. Each page or worker still owns its own module instance; this does
not share objects across JavaScript contexts or alter worker snapshots.

## Measurements

Baseline: `70cfc9d`. Node 24.21.0, seed 1337, map 256, 1,024 citizens. Four
fresh processes ran sequentially in candidate/baseline/baseline/candidate
order, with no Chromium or tests running during the final set. Means of two
samples per version:

| Metric | Before | After | Reduction |
| --- | ---: | ---: | ---: |
| Simulation/world module loading | 518.1 ms | 402.4 ms | 22.3% |
| First world/city initialization | 1,558.5 ms | 1,404.8 ms | 9.9% |
| Combined measured startup phases | 2,076.6 ms | 1,807.2 ms | 13.0% |
| Retained JavaScript heap above initial process heap | 121,140,296 B | 96,482,820 B | 20.4% |

The heap reduction is about 24.7 MB (23.5 MiB). Explicit GC ran outside each
timed region. These numbers cover the imported simulation/world modules and
one initialized city in Node. They exclude rendering, browser UI, additional
cities and workers, GPU storage and total process RSS. They do not establish a
whole-game RAM or FPS percentage. This is a startup and retained-data gain,
not a measured improvement to steady simulation throughput.

Chromium validation loaded the same simulation/grammar graph in both a page
and a module worker. Each baseline context recorded two vocabulary resources;
each candidate context recorded one. The decoded vocabulary source bodies
totaled 17,156,462 B before and 8,578,406 B after per context. Worker resource
entries reported zero transfer bytes because resources could be cached; the
decoded sizes do not establish network bandwidth savings. Browser timings in
the raw data are exploratory and are not used for the performance claim.

[Raw measurements and verification results](performance-vocabulary-sharing-results.json).

## Behavior verification

All four final Node startup runs and all four Chromium page/worker runs
retained checksum:

`6dea0e4d41090522f9161ee9fa99d00e60c054dee18633e4a2331ede7e98311d`

The digest includes generated citizen and building names, party data and
7,680 generated sentence/title/slogan/dialogue records across every game
theme and complexity level. Output generation and hashing stay outside the
startup timings and heap measurements.

The new regression test checks evaluated module URLs and shared grammar
function identity. It also checks all 320,370 catalogue entries (318,540
distinct keys) against the former scene membership set, including NFC/trim
invariants and adversarial exact-match inputs.

A separate transferred-state simulation comparison used 1,024 citizens,
660 one-minute warmup updates and 1,800 updates at the 1x cadence. With the
controlled clock and seeded ambient randomness, both versions retained the
same simulation and wildlife hashes:

- Simulation: `cfa4c938fb19b60852102fa2cbdc8536cb480c5c51cd8708e87b1b7e86a0f26d`
- Wildlife: `5ab1aa3203d8658c8035c85647b623291a0483edd4428acad62e11fbdda88717`

The focused test run passed 50 of 51 tests. The failure, `founding banks keep
their vocabulary-generated registered names`, expected two banks and found
one. The same failure was reproduced in baseline `70cfc9d`; that isolated
baseline file passed its other six tests. No banking changes were made.
The full repository suite was not run.

## Reproduction

```sh
node --expose-gc scripts/benchmark-startup.mjs /path/to/checkout

node --test --test-isolation=none --test-reporter=tap \
  tests/vocabulary_module.test.mjs tests/vocabulario_frases.test.mjs \
  tests/vocabulario_qualidade.test.mjs tests/artwork_titles.test.mjs \
  tests/city_names.test.mjs tests/party_spectrum.test.mjs \
  tests/city_graffiti_text.test.mjs tests/company_identity.test.mjs

SUBURBAN_BENCH_POPULATION=1024 SUBURBAN_BENCH_SPEED=1 \
SUBURBAN_BENCH_CITY_MINUTES=120 SUBURBAN_BENCH_WARMUP_MINUTES=660 \
SUBURBAN_BENCH_CONTROLLED=1 \
node scripts/benchmark-fast-simulation.mjs /path/to/checkout
```

For browser checks, serve both checkouts under the same origin and open
`tests/vocabulary_startup_benchmark.html?root=/before/`, then `?root=/after/`.
Add `&worker=1` to exercise a module worker. Results appear in the page and
in `window.result`; `window.benchmarkCity` or `window.benchmarkWorker` keeps
the measured context alive for optional debugger inspection. Reload between
versions to avoid sharing an evaluated module graph.
