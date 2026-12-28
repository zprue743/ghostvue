---
'@ghostvue/themes': patch
---

Keep text readable under Spotlight in the `vibrant` theme and in themes made with `interactivity: 'expressive'`. The glow keeps its large size, and its peak opacity goes from 0.75 to 0.32, so it looks lighter. Muted text went down to about 2.5:1 before. To get the old look, set `--ghost-interactive-spotlight-opacity: 0.75` and check the contrast of your text.
