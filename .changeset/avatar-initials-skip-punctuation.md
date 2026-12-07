---
'@ghostvue/vue': patch
---

`GhostAvatar` and `deriveGhostAvatarInitials` now skip words with no letter, number, or emoji when deriving initials, so `name="Lumen & Daughter"` shows `LD` instead of `L&`. A name made only of punctuation derives no initials.
