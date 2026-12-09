# Service queue descriptor churn

## Finding

Tickets that are admitted immediately still install property watchers on the citizen and entity, then remove them as soon as service begins. `trackTicket` watches `task`, `targetId`, `toiletTargetId`, and entity `destroyed` ([city_service_queue.js:32](../../../../js/city_service_queue.js#L32)); `queueService` admits and detaches a ticket ([city_service_queue.js:93](../../../../js/city_service_queue.js#L93)); `removeTicket` calls `untrackTicket`, which restores all watched descriptors when the citizen has no other tickets ([city_service_queue.js:29](../../../../js/city_service_queue.js#L29)). This makes the property interception setup proportional to completed service visits, including the common immediate-admission path. The watchers exist to keep stale tickets out of queues, but an immediately admitted ticket has no waiting interval to monitor.

## Evidence

`queue-watchers.mjs` exercises the real queue implementation with 512 ordinary citizens and an open-air service that is ready immediately. The measured batch makes 102,400 admission calls after warm-up. ABBA order:

| Variant | CPU for 102,400 visits | Fast citizen/entity layouts after batch |
| --- | ---: | ---: |
| Real `watchProperty` | 1,059.9 ms and 1,010.9 ms | 0 / 0 of 512 |
| Isolated copy with only `watchProperty` disabled | 388.8 ms and 390.8 ms | 512 / 512 |

All variants ended with an empty service queue; each citizen retained the same `task` and `targetId`, no `serviceQueue` reference, and no accessor descriptor. In this controlled queue-only loop, the actual watcher path costs about 2.6× the no-watcher control. It measures repeated ticket creation/admission/removal, not a full simulation speedup. The contrast also includes the effect of turning ordinary fixture objects into accessor-backed dictionary objects; it cannot assign the entire delta to `Object.defineProperty` alone.

A separate 240-minute replay of the real developed 512-citizen state observed 10,860 citizen accessor installations, 10,677 restorations, and 3,620 entity accessor installations / 3,559 restorations across the original citizens. Counts were gathered by wrapping `Object.defineProperty`, so its 8.52 s CPU / 8.54 s wall time includes substantial diagnostic overhead and is not a baseline timing claim. The production run ended with 61 citizens still watched and 203 of 512 entities retaining fast properties; initial citizens had no own watched `task` accessor. This demonstrates that setup/removal happens in the live workload and changes object layout, while not quantifying its contribution to total simulation time.

## Scope and follow-up

This is not a claim that every queue call is immediate or that removing watchers is safe. Waiting queues need stale-ticket invalidation when task, destination, toilet target, or entity liveness changes. The synthetic control disables only the watcher, so it is not a proposed implementation. A safe follow-up is to skip watchers for tickets admitted in the same call and keep watching tickets that remain queued, then replay queue cancellation, service completion, restore/bind, and unusual direct mutations. Instrument time spent installing/restoring watchers separately from `queueService` and count immediate admissions in a representative simulation before estimating whole-game impact.

Reproduction (requires V8 intrinsics for shape counts):

```sh
node --allow-natives-syntax docs/investigations/performance-2026-12-09/simulation/queue-watchers.mjs /tmp/suburban-developed-512/developed-state.json
```

The fixture path can be omitted to run the queue-only ABBA control. The checked-in results are in [queue-watchers-results.json](queue-watchers-results.json).

## Separate secondary finding: active advertisement validation rebuilds the search index

The surface enumeration path was optimized previously. The validation path is still different: every active ad calls `advertisementOrderValid` during `CityGigs.updateMinute` ([city_gigs.js:326](../../../../js/city_gigs.js#L326)). It calls `advertisementSurfaceAvailable` without an occupancy index ([city_advertising.js:106](../../../../js/city_advertising.js#L106)), which builds a fresh global index ([city_advertising_surfaces.js:95](../../../../js/city_advertising_surfaces.js#L95)). The builder scans all artworks, citizens, campaign missions, and jobs even though only one support is checked. The job scan includes terminal history; active ads therefore multiply population and history traversal every simulated minute.

The developed fixture has 512 residents, 111 artworks, 206 jobs, and one open advertisement. The isolated ABBA replay of its actual `advertisementOrderValid` call measured 2,106–2,125 ms CPU for 10,000 validations. Passing one prebuilt occupancy index through an isolated copy of that same validation cost 81–105 ms; all 10,000 validations remained true. This control excludes the one-time index build and holds all state immutable, so it is a cost ceiling and cannot be installed as a cache without invalidation for changing art, missions, jobs, or support geometry.

The 240-minute natural replay recorded 251 index builds, of which exactly 240 were from advertisement validation and 11 from other searches; one ad stayed active throughout. Thus the repeated mechanism occurs naturally, but in this fixture it projects to only about 0.2 ms per simulated minute. It is secondary to environmental dirt and other dominant costs, and should not be described as a large whole-game gain. The risk scales with the number of active ads and with artwork/job history. Prefer one validated revision-bound index or direct local support occupancy checks; do not use an unversioned cross-minute cache.

Probe: [advertisement-validation.mjs](advertisement-validation.mjs); data: [advertisement-validation-results.json](advertisement-validation-results.json). Both simulation probes add diagnosis only; no product code was edited.
