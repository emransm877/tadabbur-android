# Tadabbur 1.1.0 signed release

Prepared from the owner's latest pushed source, commit `70717f0`, retaining its reading, caching, theme and Dua changes. Release preparation adds the required-update policy and its regression checks.

- Package: `app.tadabbur.mushaf`.
- Version: `1.1.0`, code `4`; minimum SDK 22; compile/target SDK 36.
- Toolchain: Gradle 8.11.1 with the pinned distribution checksum, Android Gradle Plugin 8.10.1, JDK 17 and Capacitor 6.2.4.
- `npm ci`, `npm run sync`, `assembleRelease` and `lintRelease`: passed.
- Original signing certificate SHA-256: `22188b8bd9e3edd2a11609bf5608994448fbd47539acfc516fa1626898dabfcb`.
- APK alignment, v1/v2/v3 signatures, package/version and packaged web assets are checked against the final source before publication.
- Original private key and password remain outside the source tree and release assets.

Updater browser checks cover required notices, official download URL validation, native version detection through a mocked App bridge, all UI dismissal paths, resume checks, already-open notice refresh, withdrawn releases, cache invalidation and a pending preview-close animation. Optional notices and all existing random-design behavior remain covered by the compatibility suite. Unrelated pronunciation requests are deliberately failed in these updater fixtures so the update checks remain independent of reading-provider availability.

The release keeps the owner's existing source-review evidence. Physical-device installation and background behavior are separate from the compile, signature and browser checks recorded here.

## Update rollout

The same package and signing identity support an in-place update from 1.0.x. Those installed binaries have no updater, so users first install this signed APK from GitHub. Once the new checker is present, it requests later stable APK-ready versions on startup, resume and periodic online checks. Installation is approved through Android.

Publish release assets as a draft, verify their hashes, then publish the release so clients see an APK-ready version. Keep future version codes increasing and reuse the original signing identity.
