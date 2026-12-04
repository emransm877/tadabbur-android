# Firebase update alerts

App update push delivery uses Firebase Cloud Messaging and the free Spark plan. No Cloud Functions or paid server deployment is required: GitHub Actions authenticates directly to the FCM HTTP v1 API using a short-lived OAuth token.

Register Android package `app.tadabbur.mushaf` in the Firebase project. Keep the Android configuration in ignored `android/app/google-services.json`, and store an encrypted copy in GitHub Actions secret `GOOGLE_SERVICES_JSON` for future enabled native CI builds. The existing native-build gate remains unchanged.

Use a dedicated service account with the Firebase Cloud Messaging API Admin role and the Cloud Messaging v1 API enabled. Store its JSON credential only in encrypted GitHub Actions secret `FIREBASE_SERVICE_ACCOUNT_JSON`; keep any local key outside the source tree. The sender ignores credential-provided endpoint URLs and uses Google's fixed token and messaging endpoints. It prints only success or HTTP error status, never tokens or private keys.

Run `node scripts/validate-push.cjs <local-key-path>` to validate authorization and message format without delivering a notification. Run `node scripts/update-alert-sender.cjs` for mocked validation of stale releases, untrusted APKs, credential isolation, OAuth signing, publication order and provider failures.

On Android, Enable update alerts explicitly opts into FCM registration after notification permission. Prayer notification permission alone does not opt in. Auto-init and Analytics collection are disabled by default. The app subscribes to `tadabbur-updates` and an installed-version topic, replacing the prior version topic after an update. Turn off push alerts disables auto-init, removes subscriptions and deletes the messaging token. Connection recovery retries pending subscriptions.

Publishing, editing, unpublishing or deleting a release keeps the backup feed synchronized automatically. Only a stable publication sends a push; metadata refresh and withdrawal never send one.

The release-published workflow checks that the event tag is the latest stable release with an official uploaded APK. It updates the backup feed, then sends a notification to opted-in installs except the new version's topic. Data-only pushes trigger an independent verified-release check in both foreground and background. The app verifies explicit opt-in, the installed version and current release before showing a local notification in the App updates channel. Notification taps open the update controls. Push payloads never supply an installation path or trusted download URL. Android still approves every installation.

The workflow can be run manually in validation mode (default) or explicitly rerun to announce the current latest release. Publishing through a human-authenticated GitHub CLI triggers the release event. Releases created by a workflow's default GITHUB_TOKEN do not trigger another workflow automatically; call this sender in that publishing workflow if automating publication that way.

Device notification permission, supported Google Play services and Android delivery conditions apply. Build, browser and credential validation do not substitute for observing push receipt on an installed Android device.

References: [FCM receiving behavior](https://firebase.google.com/docs/cloud-messaging/android/receive-messages), [HTTP v1 authorization](https://firebase.google.com/docs/cloud-messaging/send/v1-api), [GitHub workflow token events](https://docs.github.com/en/actions/concepts/security/github_token).
