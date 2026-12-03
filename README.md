# Tadabbur for Android

A Qur’an reading and reflection app with a 604-page Mushaf, English and Bengali translations, verse-linked occasions of revelation, hadith and tafsir. This Android release packages the final design supplied in **Tadabbur.zip** using Capacitor.

[Download the APK](https://github.com/emransm877/tadabbur-android/releases/latest) · [Release notes](RELEASE_NOTES.md) · [Build instructions](docs/BUILD.md)

## Install

1. Open the latest release and download **Tadabbur-1.0.2.apk** from **Assets**.
2. Open it on your Android phone. Allow installation from your browser or file manager if Android asks.
3. Launch **Tadabbur**. Choose a city for local prayer calculations and Qibla direction. Grant optional location and notification permissions when using those features.

Built for **Android 5.1 / API 22 or newer**, using Android System WebView. Download the signed APK for direct installation.

## Features

| Area | Included |
| --- | --- |
| Qur’an | 114 surahs, 6,236 verses and 604 pages; 3D page turns with paper sound, compact icon controls, surah/Juz navigation, reading view and remembered position |
| Translations | Bundled Saheeh International English and Muhiuddin Khan Bengali; extra translations through public APIs |
| Verse context | Source-excerpt occasion synopses with full reports underneath, verse-linked Bukhari narrations and abridged English Tafsir Ibn Kathir |
| Hadith | 36,108 narrations across 10 bundled collections, with Arabic audio controls, written transliteration, references and available grading information |
| Search | Qur’an, hadith, tafsir, occasions, duas and the 99 Names; verse/page shortcuts |
| Prayer | City selection, calculation method and madhab settings, prayer times and local notification reminders |
| Daily tools | Qibla direction, Hijri calendar, duas and adhkar, tasbih counter and the 99 Names |
| Preferences | Translation modes, text size, light/dark/system themes and reciter selection |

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

| Occasions | Arabic reading guide | Hadith audio & transliteration |
| --- | --- | --- |
| ![Occasions](docs/screenshots/occasions-phone.png) | ![Arabic guide](docs/screenshots/arabic-guide-phone.png) | ![Hadith Arabic](docs/screenshots/hadith-arabic-phone.png) |

## Search the bundled library

Search Arabic, English and Bengali words across the Qur’an and its core translations, all ten hadith collections, abridged Tafsir Ibn Kathir, occasion reports, duas and the 99 Names. Dua search also includes supplied chapter titles and transliterations. All entered words are matched against the selected source fields, with Arabic vowel-mark normalization and Arabic/Bengali digit support.

Use references such as `2:255`, `page 42`, `Juz 3`, `Bukhari 1` or `Tirmidhi 3604.02`. Category chips scope the results. Each group shows its full match count and offers **Show more** to browse beyond the first forty results. Previews show the matching source language, and selecting a result opens the specific verse, narration, report, dua or name. Occasion reports expand to their matched passage; tafsir matches reveal the relevant paragraph in the searched offline edition.

The phone search screen has a Close button, scrollable category chips and a clear result status. Search reads packaged local content, with a Retry control for a content-loading interruption.

| Search | Arabic hadith matches |
| --- | --- |
| ![Search](docs/screenshots/search-phone.png) | ![Arabic search](docs/screenshots/search-arabic-phone.png) |

## Offline and online

Qur’an text, the two core translations, local tafsir, occasions, hadith library, duas, names, fonts and the interface are packaged in the APK. Reading them does not depend on a remote website. Prayer calculations use the selected location locally.

Connect to the internet to stream EveryAyah recitations through the end of the selected surah and explore extra translations, tafsir, Bengali hadith translations and HadeethEnc explanations. Pause, resume or stop from the player.

For hadith and other Arabic source passages, enable an Arabic voice in Android?s text-to-speech settings, then tap **Listen to Arabic**. The written transliteration guide follows the supplied Arabic letters and vowel marks. Duas and names retain their supplied transliterations. Qur’an verse popups also offer a letter-based guide alongside recorded recitation.

Enable local prayer notifications for a rolling seven-day schedule, refreshed when the app opens or relevant settings change. Qibla tools combine your selected location with supported device compass sensors.

## Privacy and permissions

Start reading directly. Reading preferences and location selections are stored locally. The manifest declares internet, location, notifications, vibration, wake lock, boot reception and exact-alarm scheduling for the corresponding features. Online content and audio connect to the named third-party services.

## Sources and rights

The interface attributes Qur’an text/page metadata, English/Bengali translations, authenticated/classical Asbab al-Nuzul sources, hadith editions, abridged Tafsir Ibn Kathir, Hisn al-Muslim duas, HadeethEnc explanations and EveryAyah audio. Occasion reports are distinguished by source/strength; grading terms and references are shown where available.

Third-party texts, datasets, fonts and libraries retain their respective rights and attribution. See [third-party notes](docs/THIRD_PARTY.md).

## Validation

Android release build and lint completed successfully. APK alignment and v1/v2/v3 signatures passed verification. An independent source/data review confirmed all 206 JSON files, 6,236 unique verses, 114 offline tafsir files, hadith chunks, fonts and libraries. Chrome checks passed for phone navigation, Mushaf page turning, verse search and responsive widths. See [build and validation details](docs/BUILD.md).
