---
'@ghostvue/vue': patch
---

Avatar initials now skip punctuation inside a word, so "(John) Smith" gives "JS" instead of "(S" and "O'Brien" gives "OB". Flags, joined emoji, skin tones and accents stay whole. The initials are uppercased the same way everywhere, so a server and a browser with different languages no longer disagree. This applies to `GhostAvatar`, `useGhostAvatar` and `deriveGhostAvatarInitials`.
