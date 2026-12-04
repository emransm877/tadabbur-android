# Tadabbur Google Play submission package

The Play edition is version **1.1.6**, version code **10**, package `app.tadabbur.mushaf`, minimum API 22 and target API 36. It uses Google Play In-App Updates and contains no direct APK installer, GitHub update scripts or Firebase messaging SDK. The GitHub edition remains version 1.1.6/code 10 with its existing update mechanisms.

## Included material

- Signed Android App Bundle and public upload certificate in the downloadable submission ZIP.
- English title, short/full descriptions and release notes under `listing/en-US`.
- 512-pixel icon, 1024 × 500 feature graphic and five 1080 × 1920 phone screenshots under `graphics`.
- Public edition-specific privacy policy, regression results, artifact receipt, content-rights register and Data safety preparation notes.

The 1.1.6 release checks cover mobile reading/resume, all fifteen themes, persistent Dua playback controls, update delivery, native compilation, lint and signed-artifact verification. The owner separately confirmed phone behavior. Play installation/update ownership and store delivery require an internal Play test after upload; browser bridge tests do not claim to exercise that service.

## Upload and signing

1. Create/select the app in the owner's verified Play Console account. Use the accurate account identity, `emransm877@gmail.com` support address and the target audience/content rating chosen by the owner.
2. Enroll in Play App Signing. To preserve in-place compatibility with existing GitHub installs, arrange to use the original Tadabbur app-signing key. Google may request an encrypted PEPK export using a Console-provided encryption key. The included public certificate is safe to upload; the private signing key is never included in this package. Choosing a different app-signing key changes cross-channel compatibility.
3. Upload `Tadabbur-1.1.6-play.aab` to **Internal testing** first. Verify the Play-delivered build, updater ownership, reminders, speech, audio and location permissions through that track. Complete the pre-launch report and address actionable failures.
4. Enter listing text and images, the live Play privacy URL, ads declaration, app access, content rating, target audience and Data safety answers based on actual provider practices and owner confirmations.
5. For personal accounts subject to Google's closed-testing requirement, complete the required twelve continuous opted-in testers for fourteen days, then apply for production access. Console eligibility and review decide when production becomes available.
6. Use a staged production rollout after access is granted, and retain an increasing version code and the app-signing identity for future releases.

Public policy URL: https://emransm877.github.io/tadabbur-android/privacy-play.html

Content availability on a public API does not itself establish distribution permission. `CONTENT-RIGHTS.csv` inventories the app's existing notices so the owner can attach licenses/permissions; no permission or legal attestation is fabricated by the build process. The support/privacy contact was supplied previously by the owner.

References: [App bundles](https://developer.android.com/guide/app-bundle), [Play update behavior and disclosure](https://developer.android.com/guide/playcore/in-app-updates), [Play testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465), [Data safety guidance](https://support.google.com/googleplay/android-developer/answer/10787469).
