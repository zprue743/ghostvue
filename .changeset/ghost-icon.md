---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostIcon`, which draws an icon that your app supplies. Pass SVG path data (`<GhostIcon path="M5 12.5 10 17.5 19 7" />`) or put a component from your icon library in the slot. The icon paints in the surrounding text color and is hidden from screen readers until you give it an `aria-label` or `aria-labelledby`, which exposes it as an image. The themed version matches the size of the text, button, badge or link it sits in. GhostVue still ships no icons of its own.
