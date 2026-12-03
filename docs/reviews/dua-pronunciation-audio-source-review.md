# Dua pronunciation and recorded-audio source review

Checked 2026-12-04 against the original 267-item input at `test-fixtures/content/data/duas.json`. This review writes only this report and `dua-audio-api-evidence.json`. No application edits, generated religious wording, email, compilation, installation or publication.

## Published API metadata coverage

Both published indexes returned HTTP 200 and contain **132 unique chapter IDs (1–132)**:

- [Arabic index](https://www.hisnmuslim.com/api/ar/husn_ar.json)
- [English index](https://www.hisnmuslim.com/api/en/husn_en.json)

Every local chapter was fetched in both languages: **264 chapter requests, all 200, zero failures**. All **267 local item IDs** were found inside their corresponding chapter in each language. These are 267 item IDs, not 269. Index `AUDIO_URL` is chapter-level audio; item-level playback must use each detail row's **`AUDIO`** field instead.

Examples: [Arabic chapter 1](https://www.hisnmuslim.com/api/ar/1.json), [Arabic chapter 27](https://www.hisnmuslim.com/api/ar/27.json), [Arabic chapter 31](https://www.hisnmuslim.com/api/ar/31.json), [Arabic chapter 132](https://www.hisnmuslim.com/api/ar/132.json).

Each evidence item retains the precise Arabic/English API URL, published `AUDIO` string, source-ID presence, Arabic text hash, local text comparison and selected tested HTTPS URL. API chapter 126 has a malformed outer JSON title; its existing embedded array was parsed without rewriting any words. Chapter 132's alternate Arabic `Text` field was handled explicitly.

## Three source audio-metadata conflicts

| Local ID | Arabic API publishes | English API publishes | Source-backed selection |
| --- | --- | --- | --- |
| **72** | `/audio/ar/72.mp3` | `/audio/ar/73.mp3` | Arabic source's **72.mp3**. English metadata points to another numbered recording. |
| **149** | `/audio/ar/149.mp3` | `/audio/ar/49.mp3` | Arabic source's **149.mp3**. Do not silently reuse the English row's 49.mp3. |
| **153** | `/audio/ar/.mp3` | `/audio/ar/153.mp3` | English source's explicitly published **153.mp3**. Arabic metadata has no filename number. |

Use Arabic item metadata by default, with the documented English-source exception for 153. This is selection between published fields, not fabrication of a recording URL from an ID. The metadata publishes HTTP URLs; the same URLs with HTTPS scheme were individually tested before recommending them.

## Availability and representative playback

All **267 selected HTTPS audio URLs** returned **HTTP 200**, `Content-Type: audio/mpeg`, and **`Access-Control-Allow-Origin: *`** on HEAD requests with a localhost Origin header. No bulk MP3 bodies were downloaded for that coverage check.

Five representative recordings were then tested with an ordinary headless Edge browser from `http://127.0.0.1:8767/`, using `Audio`, `crossOrigin="anonymous"`, metadata preload and a short playback interval. Each loaded finite duration, accepted `play()`, and advanced playback time. The harness enabled autoplay for this check; production should start playback from a user action. Sample playback necessarily requests/buffers media bytes; this was not a full 267-recording download or listening audit.

| ID | Verified HTTPS recording | Browser duration | Short playback |
| --- | --- | --- | --- |
| 1 | [1.mp3](https://www.hisnmuslim.com/audio/ar/1.mp3) | 13.168 seconds | Resolved; time advanced |
| 75 | [75.mp3](https://www.hisnmuslim.com/audio/ar/75.mp3) | 74.823 seconds | Resolved; time advanced |
| 77 | [77.mp3](https://www.hisnmuslim.com/audio/ar/77.mp3) | 53.872 seconds | Resolved; time advanced |
| 115 | [115.mp3](https://www.hisnmuslim.com/audio/ar/115.mp3) | 5.703 seconds | Resolved; time advanced |
| 267 | [267.mp3](https://www.hisnmuslim.com/audio/ar/267.mp3) | 52.775 seconds | Resolved; time advanced |

Recorded Arabic can contain source instructions or a broader passage; it is not necessarily a synthetic reading of precisely the short displayed Arabic field. All local Arabic strings match the English API Arabic fields after outer whitespace trimming. Arabic-language API wording differs for IDs **1, 2, 19, 50, 76, 114, 142**: wrappers/markers/formatting account for several; 19 has orthographic/diacritic variants and 114 combines four actions while the local short Arabic field shows the first. No source wording was substituted. Correspondence here is by published chapter/ID and metadata, not independent acoustic word-for-word certification of every recording.

## Actual supplied pronunciation-guide coverage

All original `tl` values match the English source API's `LANGUAGE_ARABIC_TRANSLATED_TEXT` after outer whitespace trimming. The field name does **not** guarantee phonetic content:

| Category | Count | IDs / handling |
| --- | --- | --- |
| Nonempty fields containing published phonetic Latin text | **219** | Some include English instructions/narrative alongside phonetics. Preserve the complete source field; do not invent a cleaned transcription. This is a field-content classification, not a linguistic-quality certification. |
| Recitation instruction only | **5** | **4, 75, 76, 100, 101**. These tell readers which Quran passage to recite; they are not phonetic pronunciation. Label as a source reading instruction or omit from a pronunciation-only section. |
| English instruction/translation only | **2** | **133, 185**. Neither supplies Latin phonetics. Do not label these as pronunciation. |
| Misfiled English text | **1** | **125**. Its `tl` text is an English translation corresponding to the preceding dua's content, while its Arabic/English main fields concern a different invocation. Preserve the source input for audit but **exclude it from pronunciation presentation**; do not repair it with invented Latin. |
| Empty source `tl` | **40** | Listed below. Show no fabricated pronunciation. Recorded audio can still be offered. |
| Total | **267** | **227 nonempty**, of which **8 are not phonetic guides**. |

Empty-guide IDs: **22, 24, 26, 70, 71, 99, 110, 114, 115, 138, 140, 141, 142, 143, 149, 199, 214, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 231, 238, 239, 242, 244, 248, 249, 251, 252, 253, 266, 267**.

No Bengali phonetic guide is established by these APIs or the original `bn` fields, which are translations. No AI-created Latin/Bengali pronunciation should fill gaps. A concise section-level explanation plus omission of absent guides avoids repetitive warning boxes on every dua. Published recorded audio should be identified separately from device TTS.

## Implementation evidence contract and limits

The production map can be derived from `dua-audio-api-evidence.json` → `items[].audioSelection`, retaining `sourceLanguage`, `publishedUrl` and exact chapter API URL. Keep the three conflicts explicit. A user-visible playback error/retry is appropriate if a provider later fails; do not replace unavailable recordings with generated religious content or present device speech as the published recording.

This task verifies source metadata, text-field correspondence, all selected audio HEAD availability and representative media playback. It does not clear audio redistribution rights, guarantee future service availability, certify every utterance acoustically, or verify native-phone audio focus/background behavior. Existing source-permissions qualifications remain in force.
