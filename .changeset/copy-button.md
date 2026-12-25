---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostCopyButton`, a button that copies one text and tells everyone whether it worked: `<GhostCopyButton :text="inviteLink">Copy invite link</GhostCopyButton>`. Screen readers announce the result while focus stays on the button, pressing again after a failure retries, and a slow older copy can't overwrite newer feedback. Pass a function as `text` for values that are expensive to build, and use `copySettled` to react to the result. The themed version takes the button's `variant`, `tone`, `size`, `block` and `iconOnly`, and draws a copy, check or cross mark for the current state.
