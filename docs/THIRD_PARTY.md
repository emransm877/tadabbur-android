# Third-party materials

The project packages application code, fonts, metadata and notices. The online-only local candidate fetches reading datasets through the named public JSON/image endpoints; original reading files are retained only in ignored test snapshots outside `www`. Publication and API delivery do not relicense the underlying content.

- Capacitor Android/core, App and Local Notifications: preserve the licenses in their upstream npm distributions.
- Adhan calculations: `www/lib/adhan.umd.min.js` and `www/lib/adhan-LICENSE.txt`.
- Geomagnetic calculations: `www/lib/geomag.js`; preserve its source notices.
- Amiri Qur’an: `www/fonts/AmiriQuran.woff2` and supplied `www/fonts/Amiri-OFL.txt`.
- Other fonts: Plus Jakarta Sans, JetBrains Mono, Noto Naskh Arabic and Noto Sans Bengali retain their upstream rights.
- Qur’an, translations, hadith, occasions, tafsir and duas: preserve the application’s edition/source attribution. Separate rights may apply to each dataset and translation.
- EveryAyah audio, HadeethEnc and public Qur’an/hadith/tafsir API services retain their respective rights and terms.
- AndroidX WorkManager 2.10.5 and Firebase Cloud Messaging 24.1.2 use Apache-2.0; notices are included in About. Firebase Messaging is pinned to preserve Android API 22 compatibility.
- Playwright Core is development-only tooling and is excluded from the APK.

Each third-party work keeps its upstream attribution and applicable license terms.

The current in-app About screen renders complete library/font notices from `www/data/app-notices.json`. Online Quran pronunciation and Bengali hadith editions retain their named source and edition attribution. Source verification is documented in `docs/reviews/content-source-review.md`; exact online delivery and provider evidence are in `docs/reviews/online-api-source-map.md`.

Public API availability and source attribution do not themselves establish redistribution permission. Affirmative permission/license evidence for underlying religious content remains a publication-review task. No new license is asserted over third-party religious texts or pronunciation plates.

The Qibla software is strongly fingerprint-matched to Natural Atlas geomagnetism 0.2.0 (Apache-2.0), with the full license at `www/lib/geomag-LICENSE.txt` and copyright/modification notices in the bundle and About screen. NOAA’s [WMM page](https://www.ncei.noaa.gov/products/world-magnetic-model) and [legal FAQ](https://www.ncei.noaa.gov/products/geomagnetism-frequently-asked-questions) state that WMM information/source material is public domain. Government model material and the separately licensed JavaScript adaptation are distinguished in About; the required government-material attribution is retained.

Dua recordings use the publisher URLs from HisnMuslim chapter APIs. No MP3 is packaged in `www`; requested recordings enter the bounded device cache. Published Latin-letter guides retain source wording; known misfiled item 125 is excluded. See [the source review](reviews/dua-pronunciation-audio-source-review.md) for the 267 recording mappings and pronunciation gaps.
