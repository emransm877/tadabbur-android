# Google Play Data safety preparation

Scope: the separately packaged Play edition 1.1.2/code 6. This is a source-backed worksheet for the owner's Console declarations, not a submitted form or a blanket "no collection" declaration.

| Feature | Verified behavior | Form preparation |
|---|---|---|
| App account | No app account or sign-in service | No Tadabbur account creation/deletion workflow is present. |
| Reading/settings | Local position, design, reminder choices and bounded content cache | Local-only storage is distinct from off-device collection. Android backup may retain settings. |
| Location | Manual city selection or optional foreground location, used for local prayer/Qibla calculation | No intentional coordinate upload to content/update endpoints was found. No background-location permission is requested. |
| Prayer/reminder notifications | Capacitor local notifications and local schedule | Permission is optional; notification content can appear on the lock screen. |
| Reading content/audio | HTTPS requests to the named public publishers/CDNs; request paths identify selected material | Providers receive IP/request metadata and resource choices. The owner must classify provider retention/use and any applicable sharing exceptions accurately; source code alone does not establish ephemeral processing. |
| Arabic speech | Original passage passed to the user's chosen device TTS provider | A selected network voice can process text off device. No microphone permission or recording feature is present. Review provider behavior and Android transfer exceptions before final answers. |
| Play updates | Google Play In-App Updates; no GitHub installer or Firebase messaging SDK in this edition | Google documents device/app/update metadata handled by Play processes. Use Google's SDK disclosure guidance rather than treating the SDK as proof of zero processing. |
| Advertising/analytics | No advertising or analytics SDK in the inspected Play runtime dependency inventory | No advertising or analytics purpose was added by this build. This does not eliminate other providers' connection metadata. |
| Support | User opens email or GitHub issues externally | The user controls what is sent; retain the private email route for privacy inquiries. |

Configured content endpoints use HTTPS, Android cleartext/mixed content is disabled and local data can be cleared through Android storage settings. Do not assert universal encryption or provider deletion guarantees for external speech/web providers without evidence. The app has no qualifying independent security-review certification.

Use the public Play-edition policy, exact final artifact/dependency inventory, provider terms and the owner's final declarations when completing Console. Any distributed Play variant or SDK change requires reviewing the form again.
