# Unchanged primitive fields — rejected experiment, 5 December 2026

A fresh worker profile at `fe0cc66` placed graph traversal among the largest
costs. An experiment skipped reference encoding and delta comparison when an
object field's raw primitive value already matched its previous wire value.
Strings beginning with `@` retained the normal escaping path. Object children
still passed through traversal, preserving descendant updates and reachability.

The real-worker benchmark used seed 1337, a 256×256 archipelago, 512 citizens
and 240 city minutes at 1×. Both versions used the same deterministic 16 ms
clock, immediate acknowledgments and fixed planner deadlines. Packet cloning
and buffer transfers were included. Initialization, final export, UI work and
actual worker scheduling were excluded.

In baseline/experiment/experiment/baseline order, mean thread CPU increased
from 12,101.1 ms to 12,705.3 ms, a 5.0% regression. Final state hashes and
message counts matched in every run. The optimization was removed. An extra
branch on each field did not provide a demonstrated benefit in this workload;
the profile alone was insufficient to justify the change.

[Raw results](performance-primitive-skip-experiment.json).

Reproduce the worker scenario with the same script against each source tree:

```sh
SUBURBAN_BENCH_POPULATION=512 SUBURBAN_BENCH_SPEED=1 SUBURBAN_BENCH_CITY_MINUTES=240 node scripts/benchmark-worker-packets.mjs /path/to/source
```

This result is not an FPS measurement. The removed candidate itself is not
present in the source tree; the description above records the tested change.
