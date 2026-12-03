# Existing public APK review — Tadabbur 1.0.2

Reviewed on 2026-12-04. This is a read-only examination of the **previously published public APK**, downloaded from the [v1.0.2 GitHub release](https://github.com/emransm877/tadabbur-android/releases/tag/v1.0.2). It is not a build of the currently modified workspace.

The public APK passes Android signature verification and APK ZIP alignment verification. Its packaged manifest is not debuggable. It contains no packaged native libraries or ELF files. These results establish useful historical artifact evidence; they do not validate the current source, an Android installation/update, or a store submission.

## Artifact identity and acquisition

| Field | Observed value |
| --- | --- |
| Release | `v1.0.2`, not draft, not prerelease |
| Release publication | `2026-12-03T13:31:33Z` |
| Public asset | `Tadabbur-1.0.2.apk` |
| GitHub asset ID | `827328830` |
| Bytes | `21,856,460` |
| APK SHA-256 | `30ee3f275e446b2f4a5a76713a65d157ae66fb65eae704217c4b19136bd79811` |
| Integrity comparison | Local SHA-256 equals the digest returned by GitHub release metadata |
| Local copy | `D:/LOCO/tadabbur-design-drafts/existing-release-review/Tadabbur-1.0.2.apk` |

Metadata was read from the [official repository latest-release API](https://api.github.com/repos/emransm877/tadabbur-android/releases/latest). The APK was acquired from its [public release asset URL](https://github.com/emransm877/tadabbur-android/releases/download/v1.0.2/Tadabbur-1.0.2.apk). Matching the release metadata identifies the downloaded asset; it is not an independent publisher-trust or malware verdict.

## Installed inspection tools

The tools were already installed; none was installed or upgraded for this review.

| Tool | Used installation |
| --- | --- |
| Android `apksigner` | `D:/UserData/android-sdk/build-tools/35.0.0/apksigner.bat` |
| Android `zipalign` | `D:/UserData/android-sdk/build-tools/35.0.0/zipalign.exe` |
| Android `apkanalyzer` | `D:/UserData/android-sdk/cmdline-tools/latest/bin/apkanalyzer.bat`; package revision `12.0` |
| Java | Microsoft OpenJDK `17.0.20.101-hotspot` |
| REA | Connected `inspect_apk_signature`, static summary only |
| ZIP inventory | Python 3.12 standard-library `zipfile` and `hashlib` |

Additional build-tools installations were located at `D:/UserData/android-sdk/build-tools/34.0.0`, `D:/DevEnvironments/MovieBoxAndroidTV/sdk/build-tools/36.0.0`, and `D:/SkinFieldnotes-control/A01-environment/sdk/build-tools/36.0.0`. They were not used to build this project. Build-tools availability does not establish that the current project's platform/dependency/toolchain requirements are met.

## Signature and certificate checks

Executed:

```text
apksigner verify --verbose --print-certs Tadabbur-1.0.2.apk
```

Result: `Verifies`, exit code `0`.

| Check | Result |
| --- | --- |
| v1 / JAR signature | Verified |
| v2 APK signature | Verified |
| v3 APK signature | Verified |
| v3.1 | Not verified/present in this inspection |
| v4 | Not verified; no detached `.idsig` was acquired |
| Source stamp | Not verified/present |
| Signers | One |
| Certificate subject | `CN=Tadabbur, OU=Android, O=Tadabbur` |
| Key | RSA, 3072 bits |
| Certificate SHA-256 | `22188b8bd9e3edd2a11609bf5608994448fbd47539acfc516fa1626898dabfcb` |
| Certificate SHA-1 | `b25e04328730e19a87d41e556a8d447b8f333f21` |
| Public-key SHA-256 | `e063152c33bc958e3afd59424768598731d422f989c3c9e75571847cb3ef0a53` |

`apksigner` emitted warnings about v1/JAR coverage of AndroidX/Gradle/Kotlin metadata and service entries under `META-INF`. These warnings are preserved verbatim in the evidence log. The same invocation verified v2 and v3 successfully; the warnings do not turn this result into a v1-only APK. Do not delete or rewrite entries in this already signed artifact.

REA independently found v1, v2 and v3 records declaring the same certificate fingerprint, matching content digests, no declared rotation lineage, and no source stamp. Its summary reported four uninterpreted bytes outside known signing fields. REA explicitly does **not** perform cryptographic signature verification; the cryptographic verification result above comes from Android `apksigner`. REA evidence IDs are `ev_0f70b79e5296788dad031402d98bc8d3bd316d8fb2fe2d7cfeeee8e0ed2a6396` (retained original) and `ev_94090eb1425fe1057580a7e59ab8f8d601b87ddf38a9f4cfc6e9a34358f1fa9a` (summary).

No prior APK certificate, device-installed certificate, signing keystore, or Play App Signing certificate was compared. Consequently, signing-key continuity across releases and compatibility with an installed copy remain unverified.

## Packaged manifest

The binary manifest was decoded using Android `apkanalyzer manifest print`. A separate `manifest debuggable` invocation returned `false`.

| Field | Published APK value |
| --- | --- |
| Package | `app.tadabbur.mushaf` |
| Version name / code | `1.0.2` / `3` |
| Minimum SDK | `22` |
| Target SDK | `34` |
| Compile SDK metadata | `34` |
| Debuggable | `false` |
| `allowBackup` | `true` |
| `extractNativeLibs` | `true` |
| `usesCleartextTraffic` | Not explicitly declared in this APK's application element |

Declared permissions:

- `android.permission.INTERNET`
- `android.permission.WAKE_LOCK`
- `android.permission.VIBRATE`
- `android.permission.RECEIVE_BOOT_COMPLETED`
- `android.permission.SCHEDULE_EXACT_ALARM`
- `android.permission.POST_NOTIFICATIONS`
- `android.permission.ACCESS_FINE_LOCATION`
- `android.permission.ACCESS_COARSE_LOCATION`
- `app.tadabbur.mushaf.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` (also declared with signature protection level `0x2`)

The launcher activity is explicitly exported. The FileProvider, AndroidX startup provider and notification restore receiver are explicitly not exported. AndroidX's profile installation receiver is exported with `android.permission.DUMP`. The decoded manifest is retained for exact declarations; this list is not a runtime permission or component penetration test. `allowBackup=true` should remain part of the intended backup/privacy review rather than being silently treated as disabled.

The published phone APK targets API 34. Google's [current target API policy](https://support.google.com/googleplay/android-developer/answer/11926878), checked on the review date, requires ordinary new phone apps and updates to target API 36 from August 31, 2026, with its stated extension date already past. Thus this old API-34 artifact is not a current phone-app submission candidate under that requirement. This finding is about the old APK; the workspace currently declares target/compile SDK 36.

## Native libraries and 16 KB evidence

Executed:

```text
zipalign -c -P 16 -v 4 Tadabbur-1.0.2.apk
```

Result: `Verification succesful`, exit code `0`.

An exhaustive ZIP inventory examined all **721** members, including each member's first four decompressed bytes:

- No `lib/` ABI entries.
- No `.so` members anywhere in the archive.
- No member beginning with the ELF magic bytes.
- Two DEX members: `classes.dex` (6,249,204 bytes) and `classes2.dex` (2,772 bytes).
- ZIP CRC verification completed without a failing entry.

There is therefore no packaged native shared library against which to report ELF `PT_LOAD` alignment. The `-P 16` ZIP check passed, but with zero packaged `.so` files it does not demonstrate a native-library loading exercise. Android's [16 KB guidance](https://developer.android.com/guide/practices/page-sizes) says Java/Kotlin-only applications already support 16 KB devices and still recommends testing in a 16 KB environment. This package inventory is consistent with that case; a 16 KB emulator/device execution was not performed, and system WebView/runtime behavior was not tested.

## Separation from the current workspace

Archive inspection proves this public APK does not contain the new workspace files:

- `assets/public/lib/design-settings.js`
- `assets/public/lib/update-designs.js`
- `assets/public/lib/app-updates.js`
- `assets/public/lib/bengali-pronunciation.js`

The APK's `assets/public/index.html` is present but its SHA-256 differs from the current `www/index.html`. The workspace also now declares target/compile SDK 36 and explicitly sets `usesCleartextTraffic=false`; those source declarations are not the manifest of this historical APK.

No signing, packaged manifest, size, 16 KB, install, performance or device result for the currently modified source follows from this historical review. Its eventual release must also address version-code progression from the already published code `3`; the workspace still declares code `3` at the time of this review.

## Evidence retained locally

All acquisition and tool evidence is in `D:/LOCO/tadabbur-design-drafts/existing-release-review/`:

- `release-metadata.json`
- `Tadabbur-1.0.2.apk`
- `apksigner-verify.txt`
- `zipalign-16k.txt`
- `AndroidManifest.xml`
- `package-inventory.json`
- `rea-apk-signature.json`

## Honest completion checklist

- [x] Download existing public release locally and match its published SHA-256.
- [x] Verify that artifact's APK signatures and record certificate fingerprints.
- [x] Decode that artifact's permissions, SDK levels and debuggable state.
- [x] Inventory packaged native/ELF members and run static 16 KB ZIP alignment verification.
- [x] Establish that the old artifact differs from the modified source.
- [ ] Build/sign/analyze the **current** source artifact: not performed; compilation remains prohibited.
- [ ] Install/update/device and 16 KB runtime tests: not performed; phone mutation remains prohibited.
- [ ] Compare the signing identity with an installed copy or Play App Signing certificate.
- [ ] Google Play submission/review, Play Protect or Chrome download-reputation verdict: no upload or publication performed, and none is established by these local checks.

No compilation, signing mutation, APK rewriting, installation, ADB device mutation, upload or publication occurred.
