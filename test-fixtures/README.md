# Local content verification snapshots

`content/data/` contains the previously bundled reading corpus and pronunciation images, moved unchanged out of `www/` for deterministic source and browser tests. This directory is ignored by Git and excluded from Capacitor's `webDir` (`www`). It is not an app fallback or a runtime endpoint.

Production content loads through `www/lib/content-api.js`. Original editions and verse links use the pinned, already-public project JSON snapshot; Bengali hadith and pronunciation use their named public providers. JSON content is kept in memory during the session and is not written into app storage or an offline cache.

Test fixtures simulate the verified public response formats only when explicitly installed by test scripts. Real-network integration and its availability limits are reported separately. Do not copy these snapshots back into `www` or claim a fixture pass proves live provider availability. To reproduce missing local fixtures, recover original files from the pinned commit and the named source receipts, or use the fetch scripts with their test-fixture destinations.

For a fresh clone, run `node scripts/prepare-content-fixtures.cjs --original` before source search checks. Run it with `--all` before the complete browser/source suite; this explicitly downloads approximately 177 MB of test data and checks every file against the recorded hashes. An upstream change or missing source fails provisioning instead of rewriting the receipt. Existing verified snapshots are reused. The guarded Android workflow provisions only original test snapshots before its source search test; the snapshots are outside `www` and never copied by Capacitor.
