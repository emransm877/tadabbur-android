# Build and validation

## Prerequisites

Node.js 20+, npm, JDK 17, Android SDK platform 34 and build-tools 34.0.0 with licenses accepted. Set `JAVA_HOME` and `ANDROID_HOME`. The Gradle 8.2.1 wrapper and Capacitor versions are pinned in the supplied project.

## Build

```powershell
npm ci
npx cap sync android
cd android
.\gradlew.bat assembleRelease lintRelease --no-daemon --console=plain
```

Output: `android/app/build/outputs/apk/release/app-release-unsigned.apk`. Sign this before installation. Use `assembleDebug` for a developer APK instead. The authoritative final application assets are in `www/`.

## Sign

Use Android SDK `zipalign` followed by `apksigner` with the original release keystore. Verify with `apksigner verify --verbose --print-certs`. Keep the keystore and password outside the repository. The initial key was generated for this app and retained locally by the release owner; it is not included in public assets. Back it up securely before changing machines. Replacing it prevents compatible updates.

## Browser smoke check

In one terminal from the project root:

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory www
```

In another:

```powershell
node scripts/smoke.cjs
node scripts/intro-scroll.cjs
node scripts/page-turn.cjs
node scripts/reading-features.cjs
node scripts/arabic-race.cjs
node scripts/search-core.cjs
node scripts/search-ui.cjs
```

The script uses installed Google Chrome; set `CHROME_PATH` for another installation path. It writes screenshots under `docs/screenshots/`. Playwright Core is a development dependency and is not bundled in the APK.

## Validation results

The signed artifact passed compilation, Android lint, APK alignment and signature verification. Chrome checks passed for navigation, page turning, search and responsive layouts. The independent source/data review confirmed the complete local content bundle.

The GitHub Actions workflow builds an unsigned release artifact for build validation. Published installable releases use the app’s dedicated signing identity.

The reading integration check uses a controlled media element and native speech bridge stub to verify surah boundaries, pause/resume/stop, full Arabic payloads and control behavior. The independent source check validates exact excerpts against all 748 occasion reports.

Search verification independently scans 201 bundled content files and compares exact result counts, then checks all six category filters, matching-language previews, script digits, decimal narration references, exact destinations, Juz-boundary loading, expanded source passages, cancellation, Show More and recovery from a simulated source-file failure. Android WebView scrollbars and overscroll are disabled in MainActivity.
