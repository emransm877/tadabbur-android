# Tadabbur 1.1.1 release verification

Package `app.tadabbur.mushaf`, version code 5, minimum Android API 22, target/compile API 36. Uses the original release signing identity.

The update implementation includes foreground checks, connected periodic WorkManager checks, a separate notification channel, cold/warm notification routing, a user-started DownloadManager transfer, progress, metadata and APK validation, and Android's user-approved installer. No installer or download is started by a worker. Firebase Cloud Messaging adds explicit opt-in data-only push delivery through the verified-release worker. The release-published GitHub workflow updates the backup feed and sends the alert using an encrypted service-account credential; no paid Cloud Functions deployment is used.

The installation boundary rechecks the official current release, requires it to match the downloaded metadata, and validates package, version code/name, file size, signing certificates and optional published SHA-256. The download receiver requires Android's signature-protected completion sender permission. The FileProvider shares only the app's update directory.

Browser checks cover required and optional notices, untrusted releases, withdrawal and cache invalidation, resume/reconnect, API rate limits and backup feed, download/install bridge integration, progress, notification controls, a stale native version and installation-permission guidance. Native unit tests cover version ordering and official URL validation. Eleven mocked sender scenarios cover credential isolation, signed short-lived OAuth tokens, latest-release enforcement, official APK enforcement, dry-run behavior and provider errors. Independent specialist review identified and corrected stale-release installation, displayed/native version mismatch, guidance repaint, notification routing and receiver delivery issues.

Compile, lint, unit tests, APK alignment/signing and packaged web-asset comparisons are recorded in signed-build-1.1.1.json. Browser bridge tests use mocks. No connected Android device was available for DownloadManager, permission, notification or installer execution; those platform flows are not represented as device-tested.

Publish and verify APK release assets before updating the public backup feed. Future publications must keep increasing the version code, retain the signing identity and synchronize both GitHub latest release and the backup feed when publishing or withdrawing a version.
