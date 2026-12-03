# Tools and remaining release evidence

Checked 2026-12-04. These are tool findings and prepared configuration, not scanner pass certificates.

| Need | Tool / official guidance | Current result |
| --- | --- | --- |
| JavaScript and Java security analysis | [GitHub CodeQL](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/manage-your-configuration/codeql-for-compiled-languages) | Prepared manual-only `.github/workflows/source-security.yml`, with `build-mode: none`, security-extended queries and commit-pinned actions. Not pushed or run. No Kotlin source was found; Java supports analysis without compilation. |
| Android source/package security inspection | [MobSF](https://github.com/MobSF/Mobile-Security-Framework-MobSF) | Supports Android source/package inspection, including hybrid applications. Not installed or run. Prefer a local instance for unpublished artifacts. |
| License and copyright inventory | [ScanCode Toolkit](https://github.com/aboutcode-org/scancode-toolkit) | Available upstream; not installed or run. Detects notices, but cannot grant underlying publication redistribution rights. |
| Signing verification | [apksigner](https://developer.android.com/tools/apksigner) | Already installed under Android SDK build-tools 35.0.0. A signed artifact for these changes is still required. |
| Manifest, package and alignment inspection | [APK Analyzer](https://developer.android.com/tools/apkanalyzer), [16 KB page guidance](https://developer.android.com/guide/practices/page-sizes) | `apkanalyzer.bat` and `zipalign.exe` already installed. Artifact checks remain pending; no new app compiled. |
| Public privacy notice hosting | [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) | A suitable static hosting option. Draft exists locally; nothing published. |
| Privacy identity/contact requirements | [Google Play user-data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en) | Policy permits identifying the app and requires developer information plus a privacy contact or inquiry mechanism. Existing GitHub support is real; no invented email/company. Owner details and an active policy URL still need completion. |
| Warning diagnosis / review | [Play Protect developer guidance](https://developers.google.com/android/play-protect/warning-dev-guidance) | Distinguishes warnings and provides review guidance. No scanner guarantees Google Play, Play Protect or Chrome acceptance. |

Connected plugin searches for MobSF and Google Play Console did not return a suitable scanner or console connector. Installing unrelated plugins would not resolve these gates. Local inventory found Java, Python, adb and Android SDK inspection utilities; Docker, MobSF, ScanCode and CodeQL CLI were not on PATH.

## Arabic references: completed correspondence check

All **248 nonempty local Arabic dua reference fields match** the [compiler's pinned Arabic dataset](https://github.com/asellam/HisnElMuslim/blob/872764ca013116c905f7fc9c3dc972c27cd37d4a/hisn.json), after NFC and whitespace normalization. There are **19 empty local reference fields**, and zero nonempty mismatches. The compiler describes transcription from a printed edition followed by comparison with another copy. The [compiler's MIT license](https://github.com/asellam/HisnElMuslim/blob/872764ca013116c905f7fc9c3dc972c27cd37d4a/LICENSE.md) covers that contribution as offered; it does not establish rights to unrelated translations, pronunciation images or recordings.

Full per-entry receipt: [arabic-reference-verification.json](arabic-reference-verification.json). This establishes dataset correspondence, not independent scholarly validation of every printed volume/page citation or publisher JSON API origin. No religious text or reference was filled in or rewritten.

## Prepared safeguards and remaining gates

The source scan is manual-only and contains no Gradle build step. The existing Android workflow now skips its native build unless the owner explicitly sets `TADABBUR_NATIVE_BUILDS_ENABLED=true`. No remote settings were changed and neither workflow was run.

Still needed: authoritative handling of the 19 absent references where applicable; publication-specific redistribution evidence; real release-owner details and hosted privacy notice; a future authorized signed build; device verification; and actual distribution review. No compilation, phone installation, publication, or third-party artifact upload occurred in this research step.
