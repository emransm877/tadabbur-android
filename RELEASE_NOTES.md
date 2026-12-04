# Tadabbur 1.1.0

A refreshed reading interface with fast on-device caching, published pronunciation guides and full-Dua recordings.

- Fifteen app themes, updated Home and Tasbih screens, original Quran cover artwork and a smoother opening transition.
- Source-preserving online Quran, hadith and tafsir editions. Previously opened JSON, pronunciation images and requested Dua recordings use a bounded 64 MiB device cache. New uncached content needs a connection.
- Quran pronunciation in English and Bengali from published sources; Bengali and English hadith translations where supplied. No generated religious text or generated transliteration.
- Full-Dua Arabic recordings, published Latin-letter guides where supplied, and source Quran guides for mapped Quran readings.
- One Dua card at a time with left/right swipe, accessible navigation buttons and a short perspective transition. Longer passages scroll inside their card. Full pill search and audio buttons.
- Compact glowing loading ring; Retry recovers the current screen without reloading the app or replaying the intro.
- Prayer and daily reminder controls, source notices, support contact and privacy information.
- Official GitHub update checks at startup, resume, periodically while active, and manually in About. Newer stable releases with verified official APK downloads show a required themed notice. Download and installation remain user-controlled through Android.

## Updating existing installations

Package: `app.tadabbur.mushaf`. Version name: `1.1.0`. Version code: `4`.

Install the signed 1.1.0 APK over versions 1.0.0–1.0.2 for a compatible update using the original signing identity. Those older binaries predate the update checker, so this first migration uses the release download. Version 1.1.0 includes the required-update checker for future stable APK-ready releases when it checks online.

Release assets include the signed APK, source archive, SHA-256 checksums and release notes. Source attribution and publisher terms remain attached to the reading content.
