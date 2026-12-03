# Online content source map and preservation verification

Checked 2026-12-04. Research only: no application/script edits, content removal, compilation, installation, publication or external messages. The user authorized an online-only local-source migration; this document supplies verified endpoints and limits for that implementation. Endpoint access is not a redistribution-license grant.

## Exact original-corpus replacement

Pinned original commit: `ef592ee9e807ba962cba094fec61277f2124e4b1` in `emransm877/tadabbur-android`.

Raw static JSON base:

`https://raw.githubusercontent.com/emransm877/tadabbur-android/ef592ee9e807ba962cba094fec61277f2124e4b1/www/data/`

CDN equivalent base:

`https://cdn.jsdelivr.net/gh/emransm877/tadabbur-android@ef592ee9e807ba962cba094fec61277f2124e4b1/www/data/`

Use **raw GitHub first** for the original snapshot. The root agent subsequently observed jsDelivr HTTP 403 for some uncached snapshot paths because the repository package exceeds its size limit. The five successful cached CDN samples below do not establish reliable package-wide CDN coverage. No whole-corpus jsDelivr claim is made.

**All 206 original tracked JSON files were fetched from the raw pinned commit: all returned HTTP 200, parsed as JSON, and matched current original local file bytes exactly. Total matched bytes: 75,359,327; failures: zero.** The inventory came from `git ls-tree -r --name-only HEAD www/data`; HEAD was the full commit above when checked. This verifies every original Quran/hadith/tafsir file, not merely samples. Five CDN samples (`meta.json`, `asbab.json`, `tafsir/1.json`, `hadith/bukhari/0.json`, `juz/30.json`) also returned 200, `Access-Control-Allow-Origin: *`, and exact local bytes. CORS was observed on raw/CDN metadata responses; whole-corpus byte checks were server-side requests, not 206 browser render tests.

Per-file URL/status/byte-count/SHA-256 receipts are retained in `docs/reviews/online-original-snapshot-verification.json`. After live remote/local byte equality was established, SHA-256 was computed from the identical pinned Git blob for each file; the receipt explicitly discloses that raw HTTP bodies were not separately saved.

These are **pinned static JSON API/mirror endpoints of the original app data**. They are not a newly discovered scholarly source. Keep each original edition/compiler attribution. Do not describe this move as new permission, new translation, or independent authentication of the original corpus.

| Relative endpoint under either base | Exact response shape | Verified coverage and use |
| --- | --- | --- |
| `meta.json` | `{surahs,pages,flags,sajda,stats}` | All 114 surahs, page/Juz metadata and original content/link flags. |
| `juz/{1..30}.json` | Array of `[surah,ayah,page,Arabic,English,Bengali]` rows | All 6,236 original Quran verses and original English/Bengali wording. Preserve row positions and numbering; no translation reconstruction. Example: [Juz 1](https://raw.githubusercontent.com/emransm877/tadabbur-android/ef592ee9e807ba962cba094fec61277f2124e4b1/www/data/juz/1.json). |
| `tafsir/{1..114}.json` | `{t:[passageText,...],i:[passageIndexOrMinusOne,...]}` | Every original English abridged Ibn Kathir surah. `i[ayah-1]` maps the verse to an entry in `t`; multiple verses can share a passage. Preserve the mapping and `-1` availability values. Example: [surah 1](https://raw.githubusercontent.com/emransm877/tadabbur-android/ef592ee9e807ba962cba094fec61277f2124e4b1/www/data/tafsir/1.json). |
| `asbab.json` | `{items:[{src,s,a,t},...],map:{verseKey:[itemIndex,...]}}` | All **748** original occasion reports and **677** verse-map keys. `src` distinguishes the original Sahih and Wahidi collections. This is the verified exact online replacement when an independently exact upstream API has not been established. [Pinned endpoint](https://raw.githubusercontent.com/emransm877/tadabbur-android/ef592ee9e807ba962cba094fec61277f2124e4b1/www/data/asbab.json). |
| `hadith.json` | `{items:[{n,bk,bn,i,t},...],map:{verseKey:[itemIndex,...]}}` | All **369** original verse-linked Bukhari narrations and **269** verse-map keys. Preserve explicit citation linkage; do not infer new Quran/hadith associations. |
| `hadith/collections.json` | Collection array with `{key,en,ar,by,count,chunks,sections,graded}` | Ten original collections and their indexing. |
| `hadith/{collection}/{chunkIndex}.json` | Arrays of `[number,English,Arabic,grades,book,inBookNumber]` | All **53** original chunks: Bukhari 11, Muslim 10, Abu Dawud 7, Tirmidhi 7, Nasai 7, Ibn Majah 5, Malik 3, Nawawi 1, Qudsi 1, Dehlawi 1. Preserve fractional identifiers and source grading arrays. |
| `duas.json` | `{source,chapters:[{id,en,bn,items:[{id,ar,tl,en,bn,rep,ref}]}]}` | Original 132 chapter entries / 267 items. Exact published-English API and Bengali HTML correspondence was reviewed separately; this endpoint retains the original combined schema and texts. |
| `names99.json` | `{source,names:[{n,ar,tr,en}]}` | Original 99 names and source/grade metadata; literal upstream correspondence reviewed separately. |
| `quran_editions.json`, `tafsir_editions.json` | Edition arrays | Preserve original labels, author names, language and direction fields. They are catalogs; their presence does not prove every third-party edition endpoint is available. |
| `cities.json` | Original JSON value | Exact original file also verified; geographical metadata, not religious source text. |

## Direct provider endpoints and new content

| Content | Endpoint / response adapter | Verified status and limits |
| --- | --- | --- |
| English Quran pronunciation | [AlQuran Cloud en.transliteration](https://api.alquran.cloud/v1/quran/en.transliteration): `{code,status,data:{edition,surahs:[{number,ayahs:[{numberInSurah,text}]}]}}`. Map only by `surah.number:ayah.numberInSurah`. | Fresh request **200**, CORS `*`; **all 6,236** `text` values exactly match the new bundled guide. Preserve source strings unchanged, including any source markup/punctuation. The old app commit does not contain this new guide. |
| Bengali hadith | `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ben-{key}.json`; keys `bukhari,muslim,abudawud,tirmidhi,nasai,ibnmajah,malik,nawawi`. Response has `metadata` and `hadiths`; each record supplies `hadithnumber,text,reference` and other source fields. | Earlier independent same-session live comparisons verified all **35,837** nonempty texts, no duplicate source numbers, and matching book/hadith references for all covered original rows. Example: [Abu Dawud](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ben-abudawud.json). Retain missing-number availability rather than generate a translation. `@1` is mutable. |
| Bengali Quran pronunciation | `https://quranapibn.sayed.app/images/bengaliP/{surah}/{surah}-{sourceAyah}.png`. | Earlier check: expected **6,237** local PNG names/signatures; **nine** live samples returned exact source bytes. Full live-corpus byte equality was not established here. Local Al-Fatihah 1–6 use source 0–5; local 7 displays source 6 and 7. Surahs 2–114 use their ayah number. These are original source image responses, **not JSON or generated Bengali transliteration**. |
| Supplemental dua references | [Pinned asellam HisnElMuslim JSON](https://raw.githubusercontent.com/asellam/HisnElMuslim/872764ca013116c905f7fc9c3dc972c27cd37d4a/hisn.json): object keyed by source chapter, values include `Adhkar:[{Text,Count,Reference}]`. | Earlier independent review verified all **32** selected records for **19** missing-reference mappings exactly against this pinned source, with chapter/index context. A client still needs the reviewed local-item-ID → source-chapter/index mapping; this dataset does not use the app's numeric IDs. Keep mappings/configuration distinct from religious content. No invented citation fallback. |
| Explained hadith | `https://hadeethenc.com/api/v1/categories/roots/?language={bn|en}` → category array; `hadeeths/list/?language={lang}&category_id={id}&page=1&per_page=20` → `{data,meta}`; `hadeeths/one/?language={lang}&id={id}` → detail fields including `hadeeth,hadeeth_ar,grade,grade_ar,attribution,attribution_ar,explanation,hints,words_meanings`. | Earlier same-session tests: roots/list/detail **200 + CORS `*`** in both languages, and ordinary browser navigation through actual category 1/detail 5907 succeeded. Source text/metadata rendered; no every-entry availability guarantee. [Bengali example](https://hadeethenc.com/api/v1/hadeeths/one/?language=bn&id=5907). |
| Additional tafsir | `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/{edition}/{surah}/{ayah}.json` → `{text,ayah,surah}`. | Arabic `ar-tafsir-al-mukhtasar/1/1.json` and `ar-tafsir-as-saadi/1/1.json`: **200 + CORS `*`**; the Mukhtasar passage was rendered and compared exactly after whitespace normalization. Catalog-wide availability is not established. Production snapshot pinning must be deliberate. |
| Original English Ibn Kathir via provider | [spa5k en-tafisr-ibn-kathir 1:1](https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/en-tafisr-ibn-kathir/1/1.json) → `{text,ayah,surah}`. | Fresh **200 + CORS `*`**; its 51,236-character `text` exactly matches original `tafsir/1.json.t[0]`. This is **one passage**, not complete direct-provider proof of every grouped index. Use the fully verified pinned original files for whole-corpus fidelity. |
| Extra Quran translation | Existing pattern: `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/{edition}/{surah}/{ayah}.json`. | Existing reader consumes the source `text`; edition-specific availability and complete catalog equivalence remain unverified by this report. Do not substitute it for original wording without comparison. |
| Recitation audio | Existing EveryAyah recording URLs selected by the app's reciter configuration. | Already online playback, not bundled source text. This review did not test every recording. Streaming availability and recording permissions remain separate questions. |

## Direct edition names do not establish text identity

Fresh AlQuran Cloud full-edition responses all returned **200**, CORS `*`, and 6,236 verses, but were not byte/text-identical replacements for the original local Quran fields:

| Candidate | Exactly matching original verse strings | Result |
| --- | --- | --- |
| `https://api.alquran.cloud/v1/quran/quran-uthmani` | **8 / 6,236** | Different Unicode/edition formatting or text; differences not individually classified here. |
| `https://api.alquran.cloud/v1/quran/en.sahih` | **484 / 6,236** | Same edition label is insufficient to guarantee original punctuation/wording. |
| `https://api.alquran.cloud/v1/quran/bn.bengali` | **5,397 / 6,236** | Remaining strings differ; no automatic equivalence or correction claim. |

The exact original pinned Juz JSON preserves all original Arabic/English/Bengali strings and verse/page associations. A future move to another direct edition must be reviewed as a content change, not silently folded into an online-only transport change.

## Migration gates and honest residual gaps

1. Point original JSON loads to the full immutable commit before removal; exercise loading/error/retry/search/verse links against those exact response shapes. A successful download test does not prove every UI consumer handles network delay or failure.
2. New guide/hadith/provider data requires explicit schema adapters and source-keyed cache/version handling. The original pinned repository does not contain the later new assets. Avoid any fallback that fabricates religious text, citation or pronunciation when a source fails.
3. Decide the meaning of online-only: browser/WebView HTTP cache is different from shipping religious datasets in the APK or deliberately persisting them in app storage. This research does not assert cache/storage behavior.
4. Full original-corpus endpoint coverage is proven **at check time**; future provider outages, deletion, rate limits and CDN policy changes remain possible. The app should report unavailability clearly.
5. All original occasion and linked-hadith maps have an exact online mirror. An independently exact direct upstream API for all 748 occasion reports was **not established**. Keeping original source attribution and describing the mirror honestly is essential.
6. Rights requests remain outstanding where documented in `content-permissions-followup.md`. Moving the same protected text from an APK to an online JSON endpoint does not itself grant publication/redistribution permission.

### PNG canvas/CORS follow-up

The Bengali pixel reflow uses canvas `getImageData`. A cross-origin image must be requested with `crossOrigin="anonymous"` set **before** `src`, and the image server must return a suitable `Access-Control-Allow-Origin` response. Successful image display alone does not prove canvas-read permission. Preserve an intact-image fallback when decoding/reflow/canvas access fails.

Earlier GET/HEAD checks encountered transient DNS/connect timeouts, and the guessed Ministry `/images/` path was never verified. **A later successful check established the actual publisher URL and response headers:**

- [The mirror's primary API documentation](https://quran.sayed.app/docs/) identifies `https://quranapibn.sayed.app` as the Bengali base, gives `/images/bengaliP/{surah}/{surah}-{ayah}.png`, and states that CORS `*` applies to its JSON/media endpoints.
- Image links on [quran.gov.bd's actual rendered homepage](https://quran.gov.bd/) resolve to `https://quran.gov.bd/quran/bengaliP/1/1-0.png` and `.../1/1-1.png`. The observed official prefix is **`/quran/bengaliP/`**, not the earlier guessed `/images/bengaliP/`.
- Fresh GETs with `Origin: http://localhost:8765` returned **200** for both mirror and official URLs for **five** source plates: `1-0`, `1-6`, `1-7`, `2-255`, `114-6`. Every pair has identical bytes/SHA-256. The mirror returned **`Access-Control-Allow-Origin: *`**; the official Ministry endpoint returned **no ACAO header**.

| Source plate | Both response byte counts | Both response SHA-256 |
| --- | --- | --- |
| `1-0` | 2,606 | `0992d1de3a50f5771d1dd13f7df6b218493b51961d49865c8ed9ceb23b115ccd` |
| `1-6` | 3,179 | `c06e328542db1a716096250fa9373345ea98cc3a9457a8fa8386120101eee9ee` |
| `1-7` | 3,980 | `2be25af24cf4b0800d8ff398a58726f1562a6cf1b201161d9670d79963c53f5e` |
| `2-255` | 29,461 | `74a877898869d28cf053c398ef541cdb7244a5a912b77af9757bef0825540f25` |
| `114-6` | 2,264 | `67390bd56d6fc8f4871ebe3038b25fb2fd7f2bd5fe02ea0948d2b5fb2b62ca53` |

The mirror is therefore a **verified CORS-capable source for those samples**. The official endpoint is a verified same-image **display fallback** for those samples, not a canvas-readable browser fallback. For official fallback display, remove the image's `crossorigin` attribute before assigning the fallback `src`; skip canvas reflow and show the intact image. This research does not implement that behavior or certify browser canvas execution, all 6,237 remote plates, future availability, or native HTTP transport. Preserve the reviewed Al-Fatihah numbering map.

[Mirror acknowledgments](https://quran.sayed.app/acknowledgments/) attribute Arabic, Bengali pronunciation and Bengali translation material to Islamic Foundation Bangladesh via Quran.gov.bd. Those statements support the named-source chain but are not affirmative redistribution permission. No alternate GitHub image repository was established, and none was uploaded or created.

A separate attempted extra-Quran-translation sample also timed out connecting to jsDelivr during this later check. Earlier successful original/CDN and tafsir comparisons are time-specific; provider/network failures must be surfaced and retriable in the app rather than interpreted as nonexistent content.

Only this source-map report was created by this task. No content was removed or rewritten.
