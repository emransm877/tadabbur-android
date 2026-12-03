# Tadabbur — Play Data safety and publication worksheet

Prepared 4 December 2026. This is a source-backed working sheet, not a submitted declaration. It covers the current candidate, package `app.tadabbur.mushaf`; reconcile all distributed versions and the eventual Play build before answering in Console. No hosting, account changes or submission has occurred.

## Policy candidate and contact decision

`privacy-policy.html` is a self-contained static policy candidate with no external fonts, scripts, tracking or placeholder email/company. It identifies Tadabbur and its actual GitHub project maintainer, discloses network services and offers the actual public issue tracker for inquiries. The date is its preparation date; confirm content/date when publishing.

[Google's User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en) allows a privacy inquiry mechanism and identification by app name. A monitored GitHub tracker plausibly meets that wording; approval is unverified. It requires a GitHub account and is public, so it is unsuitable for confidential details. A private contact route is recommended. The policy does not pretend one exists.

Separately, [Play's app-setup instructions](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en) require an app contact email. The owner must supply a real, monitored address in Console. A GitHub handle or issue URL cannot fill that email field. Complete the applicable account identity/contact verification with authentic details; a policy identifying the app does not replace account verification.

The owner must choose/authorize a public static hosting destination, deploy the policy, verify its live URL without sign-in or geographic restrictions, and enter it in Console. Google requires a public non-PDF policy and in-app policy link or text. Existing About text is useful, but connect the final hosted policy during an authorized app update. Do not assume an uncreated GitHub Pages URL is live.

## Source evidence map

| Data or behavior | Source observation | Candidate declaration / remaining evidence |
|---|---|---|
| Reading position, design, reminders | Local storage in `www/index.html` and `www/lib/companion.js` | Local-only processing: no off-device collection identified for these stored fields. OS backup is disclosed separately. |
| City and coordinates | Manual city selection or user-requested geolocation; local calculations | No deliberate coordinate transmission identified. Permission presence alone does not determine Data safety collection. Verify final native runtime traffic. |
| Content request choices | HTTPS EveryAyah, HadeethEnc, jsDelivr and GitHub-hosted data requests | Providers see connection metadata and selected resource. Determine actual provider logging, inferred location, identifiers and purpose classifications; do not assume purely ephemeral processing. |
| Update checks | Automatic launch/manual requests to public GitHub API; version compared locally | No token, reading-history, location or reminders attached. GitHub receives IP/request metadata. Verify applicable data categories, mandatory/optional status and sharing classification. Automatic checks have no current in-app opt-out. |
| Arabic speech | Arabic passage passed to installed TTS engine; network voices possible | Audit provider/voice behavior and applicable on-device-app transfer rules. Do not claim all speech is offline or declare no sharing without evaluating this path. No microphone recording identified. |
| Support submissions | User opens external GitHub issues | Public, voluntary external submission. GitHub account/profile and issue contents follow GitHub practices. Do not solicit sensitive content publicly. |
| Ads / analytics / crash SDK | None added in reviewed npm dependencies/source | No such purposes identified. Verify full release dependency inventory before final answers. |
| App account | No Tadabbur sign-up/account service | No Tadabbur account-deletion flow applies to this source. Local-data deletion instructions are in the policy. External GitHub accounts are distinct. |

## Form decisions to finalize

Use the [official Data safety form guidance](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en). Local-only processing is excluded from off-device collection; off-device transmission and transfers to other apps require evaluation. IP-derived location must be categorized if inferred. Do not assume a sharing exception or ephemeral retention without evidence.

1. **Any collection/sharing? Pending provider/runtime review.** Do not prefill a blanket “No” while GitHub/content/TTS flows remain unresolved.
2. **Per-category purpose and optionality:** app functionality is the observed purpose. Separately investigate provider security, diagnostics or other use. Content and speech are user-triggered; launch update checks are automatic.
3. **Encrypted in transit:** configured app endpoints are HTTPS, cleartext/mixed content disabled. Confirm redirects, native SDKs and speech-provider paths before selecting a universal “Yes.”
4. **Deletion:** device settings can clear local data. Confirm a practical private inquiry route and provider deletion procedures before claiming an off-device deletion mechanism.
5. **Independent security review:** no qualifying certification is established by this source review or npm audit.

## Owner-controlled actions that remain

- Confirm the final policy reflects actual intended distribution, monitoring of the GitHub inquiry mechanism and any real private contact added.
- Supply the real Play contact email and authentic account-verification information; no value is fabricated here.
- Approve a hosting destination and publish the policy; verify the live policy and contact links.
- Obtain provider evidence and authorized final-artifact/runtime evidence; complete the actual Console form from those results.
- Implement/test the Play update route if a Play build is planned. Current update channel is GitHub; no external self-installation is implemented.

No Android compilation, Capacitor sync, installation, phone changes, GitHub push or publication is authorized/performed by this worksheet.

## Completed contact and hosting follow-up

The owner supplied `emransm877@gmail.com` for support/privacy on 4 December 2026. The policy includes this address and the real project identity. The policy alone was published publicly through Sites at [https://tadabbur-privacy.superannotat-0952.chatgpt.site](https://tadabbur-privacy.superannotat-0952.chatgpt.site); Site access is public and native deployment returned succeeded. An identical offline copy is bundled at `www/privacy.html`, and About links to the public policy and email. Earlier preparation-only notes above describe the initial review state. No Android app release was published. Owner account identity verification and actual Play Console entry remain separate.
