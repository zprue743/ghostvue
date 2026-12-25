---
'@ghostvue/vue': patch
---

`GhostNumberInput` and `useGhostNumberInput` work with input methods. Enter and the arrow keys no longer commit or step while text is being composed, and full-width digits, signs and separators such as `１２．５` are read as numbers instead of being discarded.
