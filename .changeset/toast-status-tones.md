---
'@ghostvue/themes': minor
---

Add `success` and `warning` tones to the themed `GhostToast`. They paint the toast from the `--ghost-status-*` tokens, so it matches a `GhostInlineAlert` or `GhostBadge` with the same tone. Choose them in the viewport's `toast` slot. Tone is visual only: `type`, `action`, and `duration` still decide how long a toast stays, and `urgency` still decides how it is announced. The default tone does not change.
