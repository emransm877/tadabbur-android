# Tadabbur request checklist

Reviewed 4 December 2026, Asia/Dhaka. Status applies to **source and the live browser preview**, with separate historical APK evidence. The installed phone app and published APK release have not changed. No Android compilation, installation or app update push/publication was performed. The privacy policy alone was published publicly through Sites.

## Implemented and checked

- [x] Located the GitHub project and preserved original content in verified test snapshots outside the app bundle.
- [x] Created the first five app directions plus ten additional directions: 15 total.
- [x] Baked all 15 into Settings → Design theme, with previews, immediate application, saved choice and independent light/dark mode.
- [x] Applied the designs across Home, Quran introduction/reader, prayer, hadith, duas, tasbih, Qibla, calendar, names, explained hadith, reminders, About and deeper source/detail/end sections.
- [x] Kept the original Quran cover artwork and 3D identity.
- [x] Replaced the Home-card opening’s separate cover stage and 1.3-second hold with one approximately 480 ms flight into the actual saved Arabic page. Checked repeated taps and reduced motion.
- [x] Removed injected word/label audio controls from tasbih, names, grades, collectors and unrelated snippets.
- [x] Retained original Quran recitation; verified surah boundaries and pause/resume/stop. Retained source-Arabic device read-aloud for full hadith/tafsir passages.
- [x] Removed the old automatic letter-based transliteration function completely. Passages without a published guide say so; no replacement pronunciation is invented.
- [x] Added visible Quran pronunciation under each verse, in reading view and on the daily verse card.
- [x] Added বাংলা / English / Both / Off pronunciation choices, separate from translation language; checked persistence and Al-Fatihah numbering.
- [x] Preserved Bengali pronunciation source pixels, with readable reflow, clipping checks and an intact-image fallback.
- [x] Fixed Bengali hadith loading and migrated eight verified source editions to live API delivery. Abu Dawud 392 matches the actual published Bengali narration.
- [x] Added visible বাংলা / English / Both buttons inside hadith detail, with saved selection and explicit source-coverage gaps.
- [x] Put explained-hadith grade and collector in a spaced, divided, raised two-column row. Verified real Bengali API content in the browser with no overlap.
- [x] Replaced the tafsir selector with searchable wrapping rows, frosted backdrop/surface, smooth opening/closing, keyboard/Escape support and focus restoration. Real Arabic tafsir selection matches its published API passage.
- [x] Redesigned Home with reading, next-prayer and tools cards; removed duplicate empty-location prompts.
- [x] Redesigned the tasbih instrument, target/count/total/reset interactions and phrase selector; no injected pronunciation/audio controls remain there.
- [x] Explained Juz as 30 reading portions in the navigation.
- [x] Added default-on local verse 08:00, hadith 20:00, Friday 09:00 and Ramadan/Eid-eve 18:00 reminders in phone local time, alongside prayer alerts. Tested permission gating, source text, IDs, destinations and preference persistence using a native-bridge mock.
- [x] Added About, source credits, full library/font notices and a privacy notice; prepared the separate privacy-policy draft. Used the real repository support link rather than an invented email or company.
- [x] Added real official-GitHub update checks using installed native version, numeric version comparison, stable-release/APK-ready checks and a popup after the intro.
- [x] Added manual update checks in About, 15-minute automatic-check caching, conditional requests, provider-limit cooldown, truthful error states and a fixed official-release fallback link.
- [x] Added ten update-popup styles, randomly assigned per release and retained for the same release, with previews in Settings → Update popup style, with distinct 3D geometry/top-icon motions and interactive non-installing previews.
- [x] Added the requested bell-like rocking effect and gold sparkle; animations settle and respect reduced motion.
- [x] Fixed update/picker focus and event-bubbling issues; checked keyboard focus, Escape, native-back source handling and small-screen labels.
- [x] Updated vulnerable npm packages/tooling. Full npm audit reports zero known vulnerabilities; cleartext/mixed content remain disabled.
- [x] Narrowed FileProvider directories. Documented target API 36/toolchain changes without running a native build.
- [x] Identified the geomagnetic JavaScript dependency, included its full Apache-2.0 notice, copyright and modifications, and documented NOAA’s separate public-domain WMM attribution.
- [x] Completed HQ UI/motion, content-integrity and security/privacy/release reviews. Ran 18 source/fixture/browser suites successfully, plus all-direction/deep-page tests and live public API checks. Provider live limits are recorded separately from test results.

## Source evidence

| Material | Verified evidence |
| --- | --- |
| Quran English pronunciation | All 6,236 verse keys/texts equal the retained published API edition. |
| Bengali hadith | All 35,837 nonempty stored texts match their live API editions and corresponding references. Missing upstream Bengali texts are identified, not generated. |
| Bengali Quran pronunciation | 6,237 original PNG assets inventoried; signatures checked; critical numbering aligned; nine live byte comparisons. Frozen local SHA-256 manifest covers the complete downloaded source set. |
| Original duas | All 267 Arabic, supplied English transliteration/instruction, English and repeat fields supported by the named publisher API. All 267 Bengali texts supported by the publisher’s public HTML. |
| 99 Names | All 99 Arabic names, transliterations and English definitions occur in the cited Arabic/English Tirmidhi API narration; grades/reference match. |
| Occasion excerpts | All 1,822 extracted sentences are substrings of their normalized source reports; full reports remain available. |

The previously blocked 87 Bengali comparisons **now pass** through approved read-only publisher-page verification. Bengali publisher HTML is a published source, **not a Bengali JSON API**. This checklist does not mislabel that format or certify every source word scholastically. All 248 originally nonempty Arabic dua reference fields match a pinned upstream compiler dataset after NFC/whitespace normalization. The 19 originally blank fields now receive source-linked supplementary citations copied from that dataset; original religious wording and original JSON remain unchanged. This is dataset correspondence, not independent scholarly certification.

- [x] Completed comparison of all nonempty Arabic dua citations: 248 matches, zero nonempty mismatches. Saved per-entry evidence.
- [x] Prepared a manual-only CodeQL source scan requiring no app compilation. Not pushed or run. Existing native workflow is held unless the owner explicitly enables its build variable.
- [x] Located installed signing/package inspection utilities and documented relevant upstream security/license tools.
- [x] Recovered and independently reviewed all 19 missing citation mappings (32 source records). Verified references/source links in their real chapters at 320 px; retained the source's MIT notice.
- [x] Published the [public privacy policy](https://tadabbur-privacy.superannotat-0952.chatgpt.site), using the owner's supplied support/privacy email **emransm877@gmail.com**. Added an offline copy and About links. Fresh unauthenticated browser checks pass; a Python urllib client received HTTP 403, so universal crawler acceptance is unverified.
- [x] Prepared Play Data safety worksheet and source-specific permission-request drafts. The owner cancelled sending; no permission email was sent.
- [x] Checked the existing public 1.0.2 APK: published hash matches, v1/v2/v3 signatures verify, not debuggable, 16 KB ZIP alignment passes and no native/ELF libraries are packaged. This artifact differs from current source.

## Pending / external release gates

- [ ] Independent scholarly review where needed; recovered compiler citations do not certify every explanatory sentence, grade or printed page. No claim of universal “100% API certification.”
- [ ] Fulfill exact HadeethEnc/QuranEnc/Tanzil conditional grants for the applicable editions and obtain unresolved publication-specific permissions. Prepared requests and primary terms are documented; attribution/API availability alone does not grant rights.
- [ ] Complete real Google Play account identity verification, enter the supplied email and hosted policy in Console, and finalize provider/runtime-dependent Data safety answers. Check the live policy against the store's actual validation; browser accessibility is established, universal bot access is not.
- [ ] Install the required Android SDK 36 and perform the future Android build/lint/signing checks. **Held under the user’s no-compilation instruction.**
- [ ] Verify the signed artifact’s signing-key continuity, merged permissions, dependency contents, size and 16 KB compatibility. No current signed artifact exists for these changes.
- [ ] Verify actual phone/WebView performance, native speech, Android back behavior, location/compass, notification delivery, exact/inexact alarms, battery management, reboot and scheduling-horizon behavior. Browser/mock checks do not replace device checks.
- [ ] Submit the actual signed release to the appropriate Google Play/Play Protect/Chrome distribution checks. No source review can guarantee their verdict or remove an OS/browser warning.
- [ ] Publish a new signed versioned release when the owner chooses. GitHub commit pushes alone are not downloadable app updates. Current public release is 1.0.2; the installed phone app cannot acquire these unreleased source changes automatically.
- [ ] Implement/configure a Play-specific update path if distribution later changes to Google Play; the current channel is explicitly GitHub.

GitHub’s live API returned 1.0.2 during connection verification, then rate-limited repeat checks. The final suite validates the error/cooldown/fallback rather than pretending a rate-limited fresh lookup succeeded.

## Review artifacts

- [UI and motion review](reviews/ui-motion-review.md)
- [Content/source review](reviews/content-source-review.md)
- [Recovered 19 citation mappings](reviews/recovered-dua-reference-evidence.json)
- [Content permission terms and gaps](reviews/content-permissions-followup.md)
- [Prepared permission requests](release/permission-request-drafts.md)
- [Existing public APK inspection](reviews/existing-release-artifact-review.md)
- [Privacy publication receipt](release/privacy-publication.json) and [Play Data safety worksheet](release/play-data-safety-worksheet.md)
- [Tool findings and release evidence](reviews/tooling-options.md)
- [Arabic citation comparison receipt](reviews/arabic-reference-verification.json)
- [Security and release review](reviews/security-release-review.md)
- [Final browser results](reviews/final-browser-results.json) and [full test log](reviews/final-browser-checks.log)
- [Live explained-hadith/tafsir evidence](reviews/public-api-evidence.json)
- [Completed Bengali publisher comparisons](reviews/bengali-dua-page-verification.json)
- [Downloaded-source hash manifest](reviews/source-hashes.json)
- [Ten update-popup previews](reviews/update-designs-contact-board.png)
- [Privacy notice draft](PRIVACY-NOTICE-DRAFT.md)

Live app: http://127.0.0.1:8767/#home . Open Settings for the 15 app themes and 10 update styles. The separate design studio remains at http://127.0.0.1:8766/tadabbur-design-drafts/fifteen-ui-studio.html .

## Online-only migration completed locally

- [x] Compared all 206 original JSON files with the pinned public snapshot: every file HTTP 200 and byte-identical, 75,359,327 bytes in total. Kept exact editions and verse links.
- [x] Moved 6,449 reading-content/image files (176,784,138 raw bytes) from `www/data` to ignored test snapshots. No reading corpus is packaged through `www`; metadata, UI, fonts and local calculation code remain.
- [x] Added on-demand online JSON loading, primary/fallback endpoints, bounded timeouts, source-preserving adapters, loading/error notices and retry recovery.
- [x] Added asynchronous per-Juz English pronunciation with whole-Quran API fallback; Quran rendering does not wait for pronunciation. Kept Bengali source-pixel reflow and verified official intact-image fallback.
- [x] Preserved full-library search counts and results, with five-request batches, 12 MiB worker cache, progress, cancellation and retry.
- [x] All 18 source/fixture/browser suites and all 15 UI directions pass. Separate live public-provider browser checks and focused image/pronunciation fallback tests are recorded below.
- [x] Added hash-checked fixture provisioning for fresh clones; guarded CI prepares original test snapshots outside the package before source search checks.
- [x] Updated local privacy/credits for online reading. The existing hosted privacy policy still describes the previously published app; publish the revised candidate policy with a future authorized release.

Local preview: http://127.0.0.1:8767/#home . No Android compilation, sync, installation, app release, GitHub push or new policy publication occurred during this migration. API availability is time-specific; provider terms remain applicable. Permission emails remain cancelled.

Evidence: [API source map](reviews/online-api-source-map.md), [206-file verification](reviews/online-original-snapshot-verification.json), [live browser checks](reviews/online-content-live-results.json), [transport/outage checks](reviews/online-content-transport-results.json), [online search review](reviews/online-search-review.md).

## Fast cached reading and in-place retry follow-up

- [x] Added shared, bounded 64 MiB IndexedDB payload cache for API JSON and pronunciation PNGs, source/schema/commit keys, metadata-only LRU eviction and storage/quota failure fallback. The reading corpus is still excluded from the APK.
- [x] Pinned original editions load cache-first. Moving sources use a 24-hour freshness period with stale content available during quiet background refresh. Additional translation/tafsir/explanation responses also use the cache.
- [x] Replaced full-document Retry with failed-content recovery in the same screen, retaining the narration drawer and scroll position. No intro replay or app reload.
- [x] Completed intro is remembered on the device and skipped on returning startup; first intro duration is reduced.
- [x] Removed the repeated unavailable-transliteration notice from hadith/tafsir controls. Original Arabic audio play/stop remains; no pronunciation text was generated.
- [x] Cache integration test reopened Quran, exact English guide and Bengali source image after document reload with providers blocked: **zero provider requests**, 139 ms in that local browser run. Cached Bengali hadith and original Ibn Kathir remained exact. This is not a phone benchmark.
- [x] Retry integration verifies the same document/time origin/hash, open drawer and scroll, with no intro replay. Native-style returning-window test skips completed intro.

The preview is now **http://127.0.0.1:8767/#home**. Port 8765 belongs to an unrelated local service and was left untouched. Test scripts use port 8767 by default, with `TADABBUR_TEST_URL` override. Source/browser checks remain separate from signed-build and actual-phone verification. No app compilation, installation or publication occurred.

Evidence: [cache unit and IndexedDB checks](../scripts/content-cache.cjs), [cached reading/retry/startup integration](reviews/fast-content-results.json).

Final cache regression: **20 consolidated source/browser suites and 2 focused fallback suites passed**. Latest cached reopening result: 129 ms with zero provider requests in the local browser fixture test; actual phone performance remains unmeasured.


## Compact loading ring and Dua recordings

- [x] Replaced the loading message overlay with a 44 px raised glowing ring, delayed display, nonblocking pointer behavior, reduced-motion handling and accessible in-place Retry.
- [x] Added full-Dua publisher recording controls: listen/pause, stop, seek and elapsed time; stop on page/chapter changes and when another Arabic player starts.
- [x] Matched all 267 recording mappings to HisnMuslim chapter API metadata. Source exceptions 72, 149 and 153 are documented; every selected audio endpoint returned HTTP 200 audio/mpeg in the source review.
- [x] Published Latin-letter pronunciation is visible where supplied. Quran-derived readings use the source Quran English/Bengali guides; instruction-only entries link to the relevant Quran readings where supported. No pronunciation is generated; misfiled source item 125 is suppressed, including search previews.
- [x] Requested recordings enter the bounded device cache; no MP3 is bundled or downloaded automatically. Updated local privacy, About notices and third-party credits. Hosted policy publication remains deferred.
- [x] Actual publisher recording 1 played in Edge through the integrated controls with no runtime error (1,587 ms first uncached playback in this desktop run; not a phone benchmark).

Evidence: [source audit](reviews/dua-pronunciation-audio-source-review.md), [all recording mappings and endpoint checks](reviews/dua-audio-api-evidence.json), [actual integrated playback](reviews/dua-live-playing.json).

- [x] Fixed shrinking Listen/Pause buttons: reserved button width, nonwrapping labels and flexible seek track. Real publisher playback at 320 px measured Pause client/scroll widths both 79 px, with no clipping. Screenshot: `D:/LOCO/tadabbur-design-drafts/dua-pause-fixed-320.png`.

Final Dua/ring regression: **21 consolidated suites and 2 focused fallback suites passed**. The dedicated [Dua browser report](reviews/dua-reader-results.json) includes original text/mapping checks, real MP3 decoding, controls, narrow-screen Pause fit and persisted audio replay with zero audio-provider requests. Uncached unrelated startup guide requests are recorded separately. No Android build, sync, installation, app publication or new hosted-policy publication occurred.


## Swipe Dua reader and Android release preparation

- [x] Full pill-shaped Dua search and audio buttons.
- [x] One card at a time, left/right swipe and Previous/Next buttons, position announcement, boundary disabling, reduced-motion behavior and short perspective transitions.
- [x] Long source text scrolls inside the active card; card navigation stops audio. Search reveals the exact destination card.
- [x] Focused 320/393 px visual/gesture tests, complete Dua text/audio checks, all 19 reference checks and exact search navigation passed.
- [x] Prepared version 1.1.0/code 4 after owner authorized compilation and release on 2026-12-04. Earlier no-compilation instruction is superseded for this build.
- [x] Confirmed published 1.0.2 assets have no update-checker markers; universal retroactive update popups cannot be delivered to that binary.
- [x] Current Android release compilation and alignment: 1.1.0/code 4, target 36, not debuggable; all 56 web assets exact, no reading corpus or recordings packaged. App and notification-plugin lint have zero current errors; existing core baseline findings are documented.
- [ ] Matching original signing certificate and installable release publication: blocked because the original private signing key has not been located. No substitute signing key, phone installation/uninstallation or publication occurred.


Final single-card regression: **22 suites passed**, including gestures at320/393 px, all15 themes and all10 update styles. The deep-theme test now reveals the selected card before inspecting it, matching the single-card interaction; all prior checks were retained. Native build results are recorded separately.

Native results: [build review](reviews/native-build-review.md), [machine receipt](reviews/native-build-receipt.json). Full browser results: [22 suites](reviews/final-browser-results.json). The connected installed app holds only the public certificate; it cannot provide the private release key.
