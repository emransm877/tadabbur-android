# Online-only content migration — local candidate

Completed 4 December 2026, Asia/Dhaka. Changes are in local source and browser preview only. No Android compilation, Capacitor sync, phone installation, app publication or GitHub push occurred. No permission emails were sent; the owner cancelled them.

## Content preservation

All 206 original JSON files were fetched from the already-public project snapshot at commit `ef592ee9e807ba962cba094fec61277f2124e4b1` and matched local bytes exactly (75,359,327 bytes). This retains the original Arabic Quran, Saheeh International English, Muhiuddin Khan Bengali, verse/page/Juz mapping, all ten original hadith collections and grades/references, full original abridged English Ibn Kathir, and verse-linked occasion/hadith reports. The mirror is a delivery endpoint, not a new religious authority or license.

New Bengali hadith uses the named hadith-api editions with a source-preserving response adapter; existing source coverage gaps remain explicit. English pronunciation loads per Juz from AlQuran Cloud with a whole-Quran endpoint fallback and no generated wording. Guides update in place, independently of Quran rendering. Bengali pronunciation uses exact published PNG pixels from the verified CORS-capable mirror, with an intact-image fallback to the Ministry's observed official URL. The official endpoint lacks CORS, so its fallback is displayed without canvas reflow.

## Package and runtime behavior

Moved 6,449 reading/image files (176,784,138 uncompressed bytes) out of `www/data` into ignored `test-fixtures/content/data`. Those snapshots are never a runtime fallback and are outside Capacitor's configured `webDir`. This number is raw content size, not a measured APK size. The remaining `www` tree has application code, fonts, metadata, notices and local tools.

Content is fetched on demand. JSON remains in session memory, not an offline library in app storage. A fresh session needs a connection; normal browser/provider HTTP image caching may apply. The local interface, saved choices, city data, prayer calculation, Qibla mathematics and tasbih remain local. Scheduling new verse/hadith reminders needs source retrieval; Android retains already scheduled notification bodies.

Search preserves exact source fields/counts and processes at most five chunks per batch. The worker keeps its 12 MiB cache and handles stale-query cancellation, errors and retry. A first all-library search can transfer substantial content; category selection reduces the requested corpus.

Loading notices, bounded requests, JSON endpoint failover and Retry replace silent blank loading failures. Missing provider texts are reported; no text is invented to fill them.

## Verification

- [All 206 original snapshot comparisons](online-original-snapshot-verification.json).
- [18-suite source/fixture/browser result](final-browser-results.json), explicitly separated from real-network evidence. All 15 app-wide design directions also passed their deeper-page checks.
- [Actual public-provider browser integration](online-content-live-results.json): Quran 5:1 core translations and English guide exact; Abu Dawud 392 Bengali exact alongside English/Arabic; Ibn Kathir 1:1 exact response and the full rendered passage through its last continuation; Bengali PNG decoded with readable canvas pixels.
- [Transport/outage report](online-content-transport-results.json): no packaged corpus, source hashes, coalescing, failover, timeout, offline Home usability and retry recovery.
- `scripts/online-pronunciation-recovery.cjs`: Quran renders while the guide request is held; a simulated per-Juz failure recovers the exact guide from the whole-Quran API without reloading.
- `scripts/online-image-fallback.cjs`: failed mirror displays the intact official PNG without CORS-dependent cropping.
- Hash-checked fixture provisioning works with `node scripts/prepare-content-fixtures.cjs --all`; snapshots remain outside the app bundle. Fresh CI provisions original snapshots before source search checks, inside the existing disabled native-build guard.

The live service checks are time-specific. One repeated live run exposed an intermittent per-Juz English guide failure; the nonblocking rendering and whole-Quran fallback were added and independently exercised before the final live check passed. No scanner, source test or API switch establishes a store/Play Protect verdict or overrides provider terms.

The local privacy candidate and in-app credits now describe online reading. The already hosted policy still covers the old published app and was not republished during this local-only change. Update it with a future authorized release. Native signing/device/store checks and API/edition terms remain separate release tasks.
