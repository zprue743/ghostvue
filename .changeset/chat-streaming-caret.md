---
'@ghostvue/themes': minor
---

A `GhostChatMessage` with `status="streaming"` now shows a thin bar after its last character, so a reply that pauses does not look finished. It does not blink, moves no text, and is neither read out nor copied. If your app draws its own caret on the bubble's `::after`, check how the two look together. The chat message page has the CSS rule that turns the new one off.
