# Build and validation

## Prerequisites

Node.js 22.17+ (CI uses Node 22), npm, JDK 17 and Android SDK platform 36 with licenses accepted. Set `JAVA_HOME` and `ANDROID_HOME`. The source pins Gradle 8.11.1 with its distribution checksum, Android Gradle Plugin 8.10.1, and Capacitor core/Android/CLI 6.2.4.

On 2026-12-04 the owner authorized compilation and release preparation for version 1.1.0 (version code 4), superseding the earlier compilation hold. Phone installation remains a separate action. SDK 36 is available at `D:/DevEnvironments/MovieBoxAndroidTV/sdk`; JDK 17 is installed locally. Build/signing results are recorded separately when completed.

## Build

```powershell
npm ci
npm run sync
cd android
.\gradlew.bat assembleRelease lintRelease --no-daemon --console=plain
```

Output: `android/app/build/outputs/apk/release/app-release-unsigned.apk`. Sign this before installation. Use `assembleDebug` for a developer APK instead. The authoritative final application assets are in `www/`.

## Sign

Use Android SDK `zipalign` followed by `apksigner` with the original release keystore. Verify with `apksigner verify --verbose --print-certs`. Keep the keystore and password outside the repository. The initial key was generated for this app and retained locally by the release owner; it is not included in public assets. Back it up securely before changing machines. Replacing it prevents compatible updates.

## Browser smoke check

In one terminal from the project root:

```powershell
python -m http.server 8767 --bind 127.0.0.1 --directory www
```

In another (first provision ignored test snapshots on a fresh clone; this does not build or package Android):

```powershell
node scripts/prepare-content-fixtures.cjs --all
node scripts/online-content.cjs
node scripts/online-image-fallback.cjs
node scripts/online-pronunciation-recovery.cjs
node scripts/smoke.cjs
node scripts/intro-scroll.cjs
node scripts/page-turn.cjs
node scripts/reading-features.cjs
node scripts/search-core.cjs
node scripts/search-ui.cjs
node scripts/reminders.cjs
node scripts/quran-pronunciation.cjs
node scripts/pronunciation-languages.cjs
node scripts/hadith-languages.cjs
node scripts/mushaf-opening.cjs
node scripts/ui-directions.cjs
node scripts/design-settings.cjs
node scripts/app-updates.cjs
node scripts/update-designs.cjs
```

The script uses installed Google Chrome; set `CHROME_PATH` for another installation path. It writes screenshots under `docs/screenshots/`. Playwright Core is a development dependency and is not bundled in the APK.

## Validation results

Browser/Node checks cover navigation, page turning, search, responsive layouts, source-backed pronunciation, offline Bengali hadith, reminder scheduling with a mocked native bridge, saved design selection and update checks. See the dated review checklist for the actual results.

Version 1.1.0/code 4 now passes release compilation and APK alignment. App lint has zero errors and 27 warnings; the notification plugin has zero errors and 12 warnings after a reproducible permission guard. Eight existing Capacitor core baseline findings remain documented. The unsigned APK is 4,368,289 bytes, has no ELF libraries, and contains all 56 current web assets byte for byte. Signing, actual-device runtime checks, installation/update behavior and store/browser reputation checks remain unverified. The original private signing key is unavailable, so no compatible signed update has been published. See [the build review](reviews/native-build-review.md) and [machine receipt](reviews/native-build-receipt.json).

The GitHub Actions workflow builds an unsigned release artifact for build validation. Published installable releases use the app’s dedicated signing identity.

The reading integration check uses a controlled media element to verify surah boundaries and pause/resume/stop. Full hadith/tafsir read-aloud receives the unchanged source Arabic, while generated letter-based transliteration has been removed. The independent source check validates exact excerpts against all 748 occasion reports.

Search verification independently scans 201 bundled content files and compares exact result counts, then checks all six category filters, matching-language previews, script digits, decimal narration references, exact destinations, Juz-boundary loading, expanded source passages, cancellation, Show More and recovery from a simulated source-file failure. Android WebView scrollbars and overscroll are disabled in MainActivity.

## Online candidate verification

The current source excludes the reading corpus from `www` and loads the original editions online. Archived test snapshots live outside the APK web directory. `node scripts/final-review.cjs` runs 22 explicit source/fixture/transport browser suites. To verify actual providers separately in PowerShell, set `$env:RUN_LIVE_INTEGRATION="1"` and run `node scripts/online-content.cjs`. Keep real-network results separate from fixture passes; image/source service availability may change. New pronunciation fallback checks run through `scripts/online-image-fallback.cjs` and `scripts/online-pronunciation-recovery.cjs`. Nothing in these commands compiles, syncs or installs Android.
