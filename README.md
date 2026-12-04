# Tadabbur for Android

A Qur’an reading and reflection app with a 604-page Mushaf, English and Bengali translations, verse-linked occasions of revelation, hadith and tafsir, using Capacitor.

**Version 1.1.6** focuses the current and next prayer inside the original six-card prayer strip. The existing purple and gold highlights stay in view when you open Home or the prayer changes; manual swiping remains under your control. Overnight Isha and Fajr stay adjacent with their correct times.

Includes the full animated intro, exact reading resume, dedicated surah reading and persistent Dua playback introduced in 1.1.4.

[Download the APK](https://github.com/emransm877/tadabbur-android/releases/latest) · [Release notes](RELEASE_NOTES.md) · [Build instructions](docs/BUILD.md)

## Google Play edition

A separate Play submission build uses version 1.1.6/code 10 and Google Play In-App Updates. It excludes the GitHub APK installer, installer permission and Firebase update registration. The GitHub edition uses 1.1.6/code 10. See [the Play submission package](docs/release/play-store/README.md) for build evidence, listing assets and account submission steps.

## Install

1. Open the latest release and download **Tadabbur-1.1.6.apk** from **Assets**.
2. Open it on your Android phone. Allow installation from your browser or file manager if Android asks.
3. Launch **Tadabbur**. Choose a city for local prayer calculations and Qibla direction. Grant optional location and notification permissions when using those features.

Built for **Android 5.1 / API 22 or newer**, using Android System WebView. Download the signed APK for direct installation.

## Features

| Area | Included |
| --- | --- |
| Qur’an | 114 surahs, 6,236 verses and 604 pages; 3D page turns with paper sound, compact icon controls, surah/Juz navigation, reading view and remembered position |
| Translations | The original Saheeh International English and Muhiuddin Khan Bengali fetched from pinned public JSON; extra translations through public APIs |
| Verse context | Source-excerpt occasion synopses with full reports underneath, verse-linked Bukhari narrations and abridged English Tafsir Ibn Kathir |
| Hadith | 36,108 narrations across 10 online collections, with Arabic source text, references and available grading information |
| Search | Qur’an, hadith, tafsir, occasions, duas and the 99 Names; verse/page shortcuts |
| Prayer | Current/next focus in the original prayer strip, full daily schedule, calculation method and madhab settings, and local notification reminders |
| Daily tools | Qibla direction, Hijri calendar, duas and adhkar, tasbih counter and the 99 Names |
| Continue reading | A 3D home card with reading-specific progress, exact Quran/hadith/Dua/context positions and recent activity shortcuts |
| Preferences | Translation modes, text size, light/dark/system themes and reciter selection |
| Design themes | Fifteen app-wide designs with visual previews, immediate application and a saved selection |
| Pronunciation | Published Quran guides in বাংলা, English, Both or Off, independent of the translation language |
| Bengali hadith | Eight source editions fetched through the public API; বাংলা / English / Both inside each narration |
| Updates | Installed-version comparison with the official GitHub release, an after-intro notice for a newer APK-ready release, and manual checks in About |

## Screenshots

The bundled interface rendered in Chrome at a 393 × 852 phone viewport.

| Home | Mushaf | Prayer |
| --- | --- | --- |
| ![Home](docs/screenshots/home-phone.png) | ![Mushaf](docs/screenshots/mushaf-phone.png) | ![Prayer](docs/screenshots/prayer-phone.png) |

| Hadith | Duas | Tasbih |
| --- | --- | --- |
| ![Hadith](docs/screenshots/hadith-phone.png) | ![Duas](docs/screenshots/duas-phone.png) | ![Tasbih](docs/screenshots/tasbih-phone.png) |

| 99 Names | Calendar | Qibla |
| --- | --- | --- |
| ![99 Names](docs/screenshots/names-phone.png) | ![Calendar](docs/screenshots/calendar-phone.png) | ![Qibla](docs/screenshots/qibla-phone.png) |

| Occasions | Arabic hadith |
| --- | --- |
| ![Occasions](docs/screenshots/occasions-phone.png) | ![Hadith Arabic](docs/screenshots/hadith-arabic-phone.png) |

![Current and next focus in the prayer strip](docs/screenshots/current-next-prayer.png)

## Search the online library

Search Arabic, English and Bengali words across the Qur’an and its core translations, all ten hadith collections, abridged Tafsir Ibn Kathir, occasion reports, duas and the 99 Names. Dua search also includes supplied chapter titles and transliterations. All entered words are matched against the selected source fields, with Arabic vowel-mark normalization and Arabic/Bengali digit support.

Use references such as `2:255`, `page 42`, `Juz 3`, `Bukhari 1` or `Tirmidhi 3604.02`. Category chips scope the results. Each group shows its full match count and offers **Show more** to browse beyond the first forty results. Previews show the matching source language, and selecting a result opens the specific verse, narration, report, dua or name. Occasion reports expand to their matched passage; tafsir matches reveal the relevant paragraph in the searched original edition.

The phone search screen has a Close button, scrollable category chips and a clear result status. Search fetches the selected collections online, with progress, cancellation and Retry. It processes five source chunks at a time and keeps a bounded 12 MiB session cache in the worker. A first full-library search may download substantial data; select a category to narrow it.

| Search | Arabic hadith matches |
| --- | --- |
| ![Search](docs/screenshots/search-phone.png) | ![Arabic search](docs/screenshots/search-arabic-phone.png) |

## Online content and local tools

Quran reading text, both core translations, the original Ibn Kathir edition, verse-linked occasion/hadith reports, all hadith collections, duas, names and pronunciation guides load from public JSON APIs/image endpoints. The 206 original JSON files were checked byte for byte against the pinned public snapshot to preserve wording and links. They are no longer inside `www`, the APK web bundle. See [the exact source map](docs/reviews/online-api-source-map.md).

The interface, fonts, navigation/layout metadata, preferences, city lookup, prayer calculation code, Qibla calculations and tasbih controls remain local. Uncached content requires a connection. Fetched JSON, pronunciation images and requested Dua recordings are stored in a bounded 64 MiB payload cache on the device and reused across sessions. Pinned original editions are cache-first; moving source responses revalidate after 24 hours with cached content remaining available. Least-used content is evicted as needed. Recorded Quran recitation still streams online.

The prior corpus was moved unchanged into ignored `test-fixtures/content/data/`, outside Capacitor's web directory. These snapshots are for explicit tests only, never a runtime fallback. For a fresh clone, provision them with `node scripts/prepare-content-fixtures.cjs --all`; source hashes must match before tests accept them.

Quran pronunciation uses published source editions, not a generated letter conversion. Bengali guides retain the publisher’s original image pixels and reflow them for phone reading. Full hadith and tafsir Arabic passages retain device read-aloud; labels, grades, collectors and counters have no injected audio controls. Device speech is distinct from recorded Quran recitation. Dua cards include published Latin-letter guides where supplied, and source Quran pronunciation in English/Bengali for mapped Quran readings. Full-Dua recordings come from HisnMuslim chapter APIs; only requested recordings are downloaded and cached. Missing or misfiled pronunciation is never filled with generated text.

The app checks the official GitHub release at launch, resume, reconnect, periodically while active and manually in About. Android also schedules connected background checks every hour, retained across reboots. With notification permission, updates and verified completed downloads appear in the dedicated App updates notification channel. A notification tap opens update controls, including when the app is already running. Android controls background timing.

Newer stable APK-ready releases show a required themed notice, update badges and an update banner. Tap Download update for an Android-managed download with progress and connection recovery, then Install update to approve installation through Android. The app verifies APK size, optional published SHA-256, package, version name/code and the installed signing identity. Release availability is checked again before installation. A browser download and shareable official release link are also available.

Enable update alerts in About to opt into Firebase Cloud Messaging. Publishing a stable official APK release automatically updates the backup feed and sends a data-only push to older opted-in installs. The app checks the actual current release before showing its notification. Turn off push alerts removes messaging registration; background polling remains available. Firebase registration and Android configuration are kept in encrypted GitHub Actions secrets. See [Firebase setup and delivery](docs/release/FIREBASE-UPDATES.md).

Checks use GitHub release metadata with an owner-controlled backup release feed when the API is unavailable. Download URLs must match the official repository and release tag. Keep `www/data/latest-release.json` synchronized with published stable assets; update or withdraw it together with a release.

For installations of 1.0.0–1.0.2, download and install 1.1.6 once over the existing app. Those earlier binaries predate the update checker. Once the checker is installed, newer stable APK-ready releases can request the next update in the app when it checks online. Browser design previews remain dismissible.

See [the review checklist](docs/REVIEW-CHECKLIST.md), [source review](docs/reviews/content-source-review.md) and [security/release review](docs/reviews/security-release-review.md) for evidence and pending release gates.

Enable local prayer notifications for a rolling seven-day schedule, refreshed when the app opens or relevant settings change. Qibla tools combine your selected location with supported device compass sensors.

## Privacy and permissions

Start reading directly. Reading preferences and location selections are stored locally. The manifest declares internet, location, notifications, vibration, wake lock, boot reception, user-approved APK installation and exact-alarm scheduling for the corresponding features. Online content and audio connect to the named third-party services.

## Sources and rights

The interface attributes Qur’an text/page metadata, English/Bengali translations, authenticated/classical Asbab al-Nuzul sources, hadith editions, abridged Tafsir Ibn Kathir, Hisn al-Muslim duas, HadeethEnc explanations and EveryAyah audio. Occasion reports are distinguished by source/strength; grading terms and references are shown where available.

Third-party texts, datasets, fonts and libraries retain their respective rights and attribution. See [third-party notes](docs/THIRD_PARTY.md).

## Validation

Android release build and lint completed successfully. APK alignment and v1/v2/v3 signatures passed verification. An independent source/data review confirmed all 206 JSON files, 6,236 unique verses, 114 offline tafsir files, hadith chunks, fonts and libraries. Chrome checks passed for phone navigation, Mushaf page turning, verse search and responsive widths. See [build and validation details](docs/BUILD.md).

Retry now recovers content in the current screen without reloading the document or replaying the intro. The completed intro is skipped on returning startup. The repeated unavailable-transliteration notice was removed from hadith/tafsir controls; original Arabic speech remains available.
