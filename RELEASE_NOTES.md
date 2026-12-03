# Tadabbur 1.0.0 — Android

First signed Android release using the final supplied **Tadabbur.zip** design.

## Download and install

Download **Tadabbur-1.0.0.apk** from the release assets and open it on your phone. Allow installation from your browser or file manager when prompted. **SHA256SUMS.txt** contains the APK checksum; **Tadabbur-1.0.0-source.zip** contains the buildable project source. The release also includes these notes and browser screenshots.

Requires Android 5.1 / API 22 or newer and a working Android System WebView. Package: `app.tadabbur.mushaf`; Android version name: `1.0`; version code: `1`. The download and repository tag use semantic version `1.0.0`.

## What is included

- Final home dashboard, animated Qur’an cover, responsive navigation and bundled fonts.
- 604-page Mushaf with 114 surahs and 6,236 verses; page turning, surah/Juz navigation and remembered reading position.
- Bundled Saheeh International English and Muhiuddin Khan Bengali Qur’an translations.
- Verse-linked occasions of revelation, Bukhari citations and abridged English Tafsir Ibn Kathir.
- Local hadith library: 36,108 narrations in 10 collections, with Arabic, references and available grades.
- Search across Qur’an, hadith, tafsir, occasions, duas and the 99 Names.
- Prayer calculations, city selection, Qibla tools, Hijri calendar, duas, tasbih and the 99 Names.
- Theme, translation, text size and reciter preferences.

## Internet requirements

Enjoy bundled core reading content offline. Connect to the internet for recitation, extra translations/tafsir, Bengali hadith translations and HadeethEnc explanations.

## Validation

- `assembleRelease` and `lintRelease`: passed.
- APK alignment and v1/v2/v3 signatures: verified.
- Data: 206 valid JSON files; 6,236 unique verses; 604 pages; 114 offline tafsir files; all hadith chunks, fonts and libraries present.
- Browser checks at 393 × 852: home, Mushaf opening/page turning, prayer, hadith, duas, tasbih, names, calendar, Qibla navigation and verse-search flow passed without JavaScript errors or missing local assets.
- Responsive checks at widths 360, 393, 768 and 1280: no document horizontal overflow on the checked screen.

## Prayer reminders and screenshots

Enable local prayer notifications for the next seven days, refreshed when the app opens or prayer settings change. Explore the screenshots attached to this release, rendered from the bundled design in Chrome at a phone viewport.

## Integrity

APK SHA-256: `11468f513821e605c1a97b95ce616698dc51d1534694e76673e3ed8f92e220c0`

Signing certificate SHA-256: `22188b8bd9e3edd2a11609bf5608994448fbd47539acfc516fa1626898dabfcb`

Signing keys/passwords are excluded from the repository and release assets. Preserve the original signing key securely for compatible future updates. Third-party materials retain their respective rights; see the repository attribution notes.
