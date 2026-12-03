# UI, motion and responsive review

Reviewed 4 December 2026 using Agency HQ UI Designer, UX Architect and QA guidance. Three specialist reviews cover UI/motion, source integrity, and security/release readiness. This report records browser evidence, not Android device certification.

- All 15 directions passed the route/deep-page suite: Home, original Quran cover, reader, verse context, tafsir/source picker, prayer/month, hadith library/books/narration/end, duas/chapter/end, tasbih, Qibla, calendar, names, explained-hadith section, reminders and About/license details.
- Settings applies every theme immediately at 320, 393 and 1280 px. Selections persist; a preview URL can override without corrupting saved choices. Keyboard selection, Escape, focus return and representative light/dark deep pages passed.
- All 10 update appearances passed settings selection, previews, persistence, phone/desktop fitting, safe non-installing preview actions, focus return and finite distinct icon motions. Reduced-motion mode disables decorative motion and preview-button motion.
- The actual saved Quran page emerges directly from the Home book in approximately 480 ms in headless Edge measurements. The intermediate cover route and 1.3-second blank hold are removed. Every sampled flight frame contains the saved Arabic page; repeated taps are guarded.
- Quran pronunciation supports Bengali, English, Both and Off independently of translation. Bengali text pixels come from the original source plates; readable reflow has clipping safeguards and an intact-image fallback. No OCR or generated religious text is used.
- Abu Dawud 392 showed exact source Bengali offline, with visible Bengali/English/Both controls. Its original Arabic/source controls remained present. Search and audio controls passed their separate regression suites.
- Ordinary-browser checks opened real Bengali and English explained hadith and Arabic tafsir. Grade/collector groups do not overlap; long source labels wrap. Source/API evidence is in `public-api-evidence.json`.
- Visual QA inspected representative Home directions, phone pronunciation, narration 392, 320 px deep pages, lower tafsir/dua/hadith content, prayer month, original opening transition, settings pickers and all 10 update notices.

Two confirmed focus/bubbling issues were fixed: manual update checks now retain their triggering button before disabling it; popup/picker click and Escape events no longer close the underlying Settings panel. A cramped Preview label at 320 px was also corrected.

Evidence: [theme picker](design-theme-picker.png), [10 update appearances](update-designs-contact-board.png), `final-browser-results.json`, `final-browser-checks.log`, `final-settings-update-checks.log`.

Limits: no new Android build, installation, native haptic validation, real notification delivery, device performance measurement or exhaustive scholarly certification. Initial live GitHub lookup returned current release 1.0.2. Repeat testing subsequently encountered the provider request limit; caching, cooldown, truthful error status and the official-release fallback are tested separately from fresh provider availability.
