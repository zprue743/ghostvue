---
'@ghostvue/themes': minor
---

Themed `GhostAccordionTrigger` and the themed data table expand button now show a default chevron. Both are painted in CSS on the control's `::after` in `currentColor` at `--ghost-action-icon-size`, add no text to the accessible name, stay visible in forced colors, and turn only when reduced motion is not requested.

- The accordion chevron points down when closed and up when open, following `data-state`. Headless accordions stay unmarked.
- The data table chevron replaces the preset's `▸` / `▾` glyph. It points to the inline end while collapsed and down while expanded, following `aria-expanded`. A manually composed table under a themed `GhostDataTable` gets it on any button marked `data-part="expand-button"`.

Migration: a themed accordion or data table that already puts its own chevron in the trigger or expand button now shows two marks. Mark your artwork `data-part="expand-indicator"` (a direct child of the control) to turn the default off, use the preset's new `#expandIndicator` slot, or set `content: none` on the control's `::after`.
