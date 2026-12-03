# Online search integration review

2026-12-04. Production scope: `www/lib/search-core.js` and `www/lib/search-worker.js` only. No religious source wording, result matching rules, category order or result schema was changed.

## Behavior

- The worker imports `content-api.js` before `search-core.js`. Recognized relative corpus paths use `TadabburContent.createClient(fetcher).json(path)` and the source configuration owned by that module. Other paths retain the existing base-relative fetch behavior. Custom Node fixture loaders passed directly to `search()` remain supported.
- The search loader retains one LRU cache with the existing 12 MiB serialized-size budget and a pending-request map. The content client's own map retains only in-flight requests, not an additional corpus cache. Online values are accounted using `JSON.stringify(value).length * 2`; this is a serialized-size accounting limit, not an exact JavaScript heap ceiling. Oversized single responses are returned but not retained in the LRU.
- Quran (30 Juz), Tafsir (114 surahs) and Hadith chunks load in batches of five. Batch completions are consumed in original source order, preserving result ranking, exact total counts and progress order. Categories retain their previous sequential order.
- A category fetch/parse/processing error produces `catError` and is included in final `done.errors`; that category does not emit a successful final result. Hadith's existing explicitly partial progress groups can remain visible while the UI reports the incomplete category. Other selected categories continue.
- Cancellation suppresses results once the supplied current-query predicate becomes false and schedules no next batch. Requests already in flight finish under the content client's timeout/fallback behavior; they are not individually aborted by this search change. A task-queue yield between batches allows worker query/cancel messages to run even when all loads hit memory cache.

## Verification

Git Bash ran JavaScript syntax checks for both production files and `node scripts/search-core.cjs`. The original fixture check passed across all 201 searched files with independently scanned query `mercy` totals:

| Category | Matches |
| --- | ---: |
| Quran | 143 |
| Hadith | 559 |
| Tafsir | 450 |
| Occasions | 10 |
| Duas | 24 |
| Names | 0 |

Additional Node checks passed configured online URL routing, request coalescing, small-budget LRU eviction, a maximum of five simultaneous chunk loads, progress in source order, cancellation during a batch, and failed-category reporting while another category completes.

The expanded regression suite was rerun successfully through Git Bash. Deliberately out-of-order network-style completions preserve final counts and item order; `maxConcurrentLoads` is `5` and `cancelledBatchLoads` is `5`. The release test agent is independently checking the worker/browser integration.

Fixture and mocked-network checks establish deterministic behavior; they do not establish production network latency or availability for every corpus request. No approximate search, alternate wording, local corpus fallback, Android compilation, installation or publication was introduced by this change.
