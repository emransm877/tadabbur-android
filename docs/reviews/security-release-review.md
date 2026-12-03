# Security, privacy and Android release review

Review date: 2026-12-04 (Bangladesh local date). Scope: current source, installed npm dependency metadata and selected native/plugin implementation. Applied Agency HQ Application Security Engineer, Data Privacy Officer, Legal Compliance Checker and Mobile Release Engineer guidance. This is a source-readiness review, not a signed-artifact certification or legal opinion.

## Verified in this review

- Full `npm audit --json`, run through Git Bash, exited successfully with zero reported vulnerabilities across 91 dependencies. This does not audit Gradle dependencies or establish absence of unknown vulnerabilities.
- Manifest disables cleartext traffic; Capacitor disables mixed content and uses a local HTTPS scheme.
- FileProvider is unexported. Its formerly broad external/cache root paths have been narrowed to app-specific `Pictures/` and `shared_exports/` cache directories. No application sharing or camera-file UI was found. Capacitor's built-in camera-file handler writes to app-specific Pictures, consistent with the narrowed mapping. See [Android FileProvider guidance](https://developer.android.com/privacy-and-security/risks/file-providers).
- Location is initiated by a user action, allows manual city selection, and is used for local prayer/Qibla calculations in inspected code.
- Reminder scheduling checks notification permission; requests occur through user actions. Cancellation filters app-owned IDs. Preferences alone do not grant Android permission. Local scheduling and mock tests cannot establish device delivery.
- About contains library/font notices and content provenance, including full font-license notices. It discloses operating-system backups, third-party connections, GitHub update checks and speech-engine processing rather than promising exclusively offline speech.
- No automatic APK download, installation, Android compilation, Capacitor sync, ADB installation or publication was performed for this review.

Root follow-up: the identified geomagnetism 0.2.0 copyright, complete Apache-2.0 text and browser/minification modification notice are now shipped in About and `www/lib/geomag-LICENSE.txt`. NOAA’s [WMM product page](https://www.ncei.noaa.gov/products/world-magnetic-model) and [legal FAQ](https://www.ncei.noaa.gov/products/geomagnetism-frequently-asked-questions) confirm public-domain WMM information/source material; government-material attribution is included, separately from the Apache-licensed JavaScript adaptation. This closes the software/model terms documentation item, with the code-provenance confidence limit below retained.

## New GitHub update checker

Reviewed `www/lib/app-updates.js` and `www/data/update-channel.json`. The checker uses a fixed public API repository, no token, omitted credentials, a timeout, error/retry status and installed native version from Capacitor App. It rejects drafts, prereleases and unrecognized version tags, compares three numeric version components, and requires nonempty uploaded APK asset metadata before announcing an update. Release notes and version metadata are rendered with `textContent`; the external release link is constructed from the fixed GitHub repository and encoded tag. The automatic popup waits for intro dismissal. The app opens the official release page; it does not download or install an APK.

No new exploitable issue was identified in this limited checker source review. An uploaded `.apk` asset is only a metadata readiness check: it does not verify APK signature, signing-key continuity, contents, malware safety or installability. Those checks remain pending against the eventual release artifact. The channel is currently GitHub and rejects unsupported channel configuration. A future Play-distributed build must implement and test Play routing before release; merely changing the configuration to `play` currently disables the checker through its configuration error path.

GitHub receives ordinary connection metadata during automatic/manual checks. Keep that disclosure in the hosted policy as well as About; do not claim that the app makes no network connections or that no third party receives any data. See [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

## Release blockers and pending evidence

- **Developer identity and privacy hosting:** a real accountable developer identity, suitable private privacy-contact channel and public hosted privacy-policy URL remain unresolved. A draft/local policy and public GitHub issue tracker do not complete those requirements. Reconcile the policy, listing, actual network behavior and Play Data safety answers before submission. See [Google Play User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en).
- **Redistribution rights:** preserve and verify permission/license evidence for the Bengali pronunciation plates, Bengali hadith editions, Quran translations, other datasets and recordings. Attribution and public download availability do not themselves establish redistribution rights. Geomagnetic software provenance now has a strong `geomagnetism@0.2.0` match documented below; adding the matching Apache license/copyright and modification notices to shipped material remains required. Model-data origin is documented separately below. This review does not conclude that any particular source forbids use; it identifies missing evidence.
- **Current Android build:** source targets/compiles API 36 with the updated toolchain, but local Android SDK 36 is not installed and compilation was expressly prohibited. No current build, Android lint, merged-manifest, signing or installed-app result is claimed. Historical artifact validation cannot validate this modified source.
- **Google Play target policy:** new mobile apps and updates must target API 36 or higher from August 31, 2026; the stated extension ended November 1, 2026. Existing unchanged-app discoverability rules are separate. Source configuration meets the declaration, while artifact compliance remains unverified. See [official target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-en).
- **16 KB compatibility:** no native `.so` files were found in inspected app source/installed Capacitor trees. Complete Gradle-resolved dependencies and the final package remain unchecked. Java/Kotlin-only applications, including all dependencies, already support 16 KB pages; any native libraries require artifact-level compatibility checks and appropriate runtime testing. Do not infer a verified verdict from AGP version alone. See [Android 16 KB guidance](https://developer.android.com/guide/practices/page-sizes).
- **Real-device behavior:** native Arabic TTS/voice availability, plugin lifecycle, notification denial/revocation, reboot, Doze, timezone changes, exact/inexact alarm delivery and lock-screen behavior remain unverified. The app does not check/request exact-alarm settings separately; inspected Capacitor notification code falls back to inexact alarms when exact access is unavailable. A scheduled count does not establish punctual prayer delivery.
- **Artifact and safety verdict:** validate the eventual release APK/AAB, package size/performance with the enlarged offline assets, signatures/key continuity, install/update behavior and permissions. Play Protect, Chrome/download reputation and Google Play review outcomes are pending external verdicts, not guarantees supplied by source review. No warning-bypass behavior is proposed.

## Decision

Source hardening and dependency checks improve readiness. Release approval remains conditional on the unresolved identity/privacy/rights evidence and eventual artifact/device validation. No claim of guaranteed Google Play approval, Play Protect clearance or Chrome download acceptance is made.


## Geomagnetic provenance follow-up

Read-only investigation on 2026-12-04 retrieved the [primary npm version metadata](https://registry.npmjs.org/geomagnetism/0.2.0) and its [published source tarball](https://registry.npmjs.org/geomagnetism/-/geomagnetism-0.2.0.tgz) in memory, without installing a package or modifying app assets. The tarball SHA-1 matched `f47a997d50a4c2b8527b97561e619603298f598e`; its SHA-512 matched the npm integrity record.

Evidence strongly identifies the bundled `www/lib/geomag.js` implementation as derived from Natural Atlas `geomagnetism` 0.2.0 (Apache-2.0):

- All four complete coefficient arrays for each of WMM-2015, WMM-2015v2, WMM-2020 and WMM-2025 matched the published package numerically: 16 full-array matches.
- Model names, the unusual exact validity timestamps, model-selection order and `allowOutOfBoundsModel` behavior match.
- The minified coordinate implementation retains the distinctive upstream `Math.sqr` expression; model/point/declination API behavior and function structure match.

This is strong code/data fingerprint evidence, not a recovered build manifest or a byte-identical rebuild. The local browser wrapper and minification are adaptations; retain an explicit modification notice rather than attributing those adaptations to upstream. The tarball includes no separate NOTICE file. Its README copyright notice is: Copyright ? 2015?2024 Natural Atlas, Inc. & Contributors. Source repository: [naturalatlas/geomagnetism](https://github.com/naturalatlas/geomagnetism). License source: the versioned npm tarball `package/LICENSE`; a readable [upstream LICENSE](https://raw.githubusercontent.com/naturalatlas/geomagnetism/master/LICENSE) is also available.

The WMM coefficients originate from the World Magnetic Model, distinct from copyright in this JavaScript implementation. [NOAA/NCEI's primary WMM page](https://www.ncei.noaa.gov/products/world-magnetic-model) identifies the US/UK producers and NCEI/BGS development, and the WMM2025 release. This investigation did not independently compare every packaged coefficient against the original NOAA coefficient files or establish all model-data terms. Do not label the JavaScript implementation public domain merely because its calculations use government model data. The historical NOAA license URL now redirects to the general product page, so it does not establish a separate license verdict here.

### Published package license, verbatim

```text
                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS
```
