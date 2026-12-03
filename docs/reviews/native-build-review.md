# Tadabbur1.1.0 unsigned Android build review

Current source was synced and compiled under the user?s later authorization. No APK was signed, installed or published. The original signing-key backup remains unavailable.

## Result

- `npm run sync` passed using the repository-local tar8 compatibility wrapper and pinned notification guard.
- `assembleRelease lintRelease --no-daemon` passed through Git Bash; final guarded build completed in16seconds,218tasks.
- Artifact: `android/app/build/outputs/apk/release/app-release-unsigned.apk`; **4,368,289bytes**.
- SHA-256: `5c0d1004f3f41a63664adb31f8e66d4d7969048407793f52394b2665df5cfa70`.
- Package `app.tadabbur.mushaf`; version **1.1.0**, code **4**; minSDK22, compile/targetSDK36; debuggable **false**.
- `zipalign -c -P16 4` passed. The package contains no ELF/native shared libraries. This supports Java/Kotlin-only16KB applicability; no16KB-device runtime test was performed.
- All **56current www files** match their packaged bytes exactly, including the current index, Dua reader/deck, media mapping, cache and update assets. Only generated `cordova.js` and `cordova_plugins.js` are additional web assets.
- No original reading corpus, test fixtures or MP3 bodies are packaged. Online/cache behavior remains as designed.

## Toolchain and reproducible fixes

JDK17.0.20.101-hotspot; existing SDK36 at `D:/DevEnvironments/MovieBoxAndroidTV/sdk`; Build Tools35.0.0 was installed by Gradle using that SDK?s accepted license. Gradle8.11.1 and AGP8.10.1 match [official compatibility requirements](https://developer.android.com/build/releases/agp-8-10-0-release-notes).

CapacitorCLI6.2.4?s default tar import failed with patched tar8.1.1. `scripts/sync-android.cjs` supplies CLI-process-only CommonJS/ESM interop; npm sync and CI use this reproducible launcher. No security downgrade or node_modules-only tar fix was made.

Local Notifications is now pinned to the compatible official6.1.3 patch. That release retained the immediate notification permission lint error. `scripts/patch-local-notifications.cjs` therefore validates the exact package version and original/patched SHA-256 of both Java sources, validates both before any write, and is idempotent. It runs before sync. Both immediate and scheduled delivery check API33+ `POST_NOTIFICATIONS`, skip/log denial, catch `SecurityException` during notify, and emit received events only after successful delivery. No background permission request or lint suppression was added. Original MIT terms remain unchanged; About includes a local-modification notice.

Full npm audit after the upgrade reports **0vulnerabilities**. This does not audit every Gradle dependency or prove absence of unknown vulnerabilities.

## Lint findings

| Module | Unsuppressed errors | Warnings / other |
|---|---:|---|
| app | 0 | 27 Warning |
| capacitor-core | 0 | 2 Hint |
| capacitor-app | 0 | 2 Warning |
| local-notifications | 0 | 12 Warning |
| cordova-bridge | 0 | 2 Warning |

App warnings remain: UnusedAttribute(1), ManifestOrder(1), GradleDependency(3), UnusedResources(7), IconLauncherShape(5), MonochromeLauncherIcon(2), IconDipSize(1), IconDuplicatesConfig(1), IconLocation(1), IconDuplicates(5).

Notification plugin warnings remain: MissingPermission(3), SimpleDateFormat(3), UnusedAttribute(1), ManifestOrder(1), AndroidGradlePluginVersion(1), GradleDependency(1), UnsafeProtectedBroadcastReceiver(1), ObsoleteSdkInt(1). Its3remaining MissingPermission warnings concern exact-alarm calls, not the fixed notify permission error. The existing native code checks exact-alarm availability and falls back to inexact alarms. Device permission/revocation/timing behavior remains untested.

### Existing Capacitor core baseline

The upstream baseline still filters **8existing errors**; it was not edited. Lint also identifies4unmatched baseline entries: DefaultLocale, SetJavaScriptEnabled and2StaticFieldLeak. The12original entries and lint messages are preserved in the machine receipt and copied XML reports. The following8 are identified by excluding the3entries for removed Splash.java and the explicitly unmatched SetJavaScriptEnabled entry. Locations are recorded upstream baseline locations, not a claim that current source line numbers are identical.

| ID | Recorded baseline location |
|---|---|
| DefaultLocale | `src/main/java/com/getcapacitor/BridgeWebChromeClient.java:474` |
| DefaultLocale | `src/main/java/com/getcapacitor/util/HostMask.java:110` |
| DefaultLocale | `src/main/java/com/getcapacitor/util/HostMask.java:110` |
| DefaultLocale | `src/main/java/com/getcapacitor/WebViewLocalServer.java:327` |
| SimpleDateFormat | `src/main/java/com/getcapacitor/BridgeWebChromeClient.java:511` |
| SimpleDateFormat | `src/main/java/com/getcapacitor/PluginResult.java:44` |
| Recycle | `src/main/java/com/getcapacitor/BridgeFragment.java:84` |
| Overdraw | `src/main/res/layout/fragment_bridge.xml:5` |

## Signing and release limit

This is a reviewable **unsigned** artifact. A compatible update requires the original private key whose public certificate SHA-256 is `22188b8bd9e3edd2a11609bf5608994448fbd47539acfc516fa1626898dabfcb`. No unrelated/debug key was substituted. An installed APK or public certificate cannot supply that private key.

No phone installation, OS notification/TTS testing, Google Play approval, Play Protect clearance or Chrome download-reputation verdict is established. Publishing the unsigned APK as an installable update is not an acceptable substitute for the missing key.

Evidence: [machine receipt](native-build-receipt.json), [APK metadata](native-apk-badging.txt), [npm audit](native-npm-audit.json), copied reports in `native-lint/`.
