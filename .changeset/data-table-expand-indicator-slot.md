---
'@ghostvue/vue': minor
---

`GhostDataTablePreset` adds an opt-in `#expandIndicator` layout slot with `{ expanded }` props. List `expandIndicator` in `layoutSlots` to replace the expand button's `▸` / `▾` glyph with your own artwork; the preset wraps it in an `aria-hidden` `data-part="expand-indicator"` span, so the button keeps its `rowExpansionLabel` name. Without the opt-in, a column with the id `expandIndicator` keeps its cell slot. The default glyph span now also carries `data-part="expand-glyph"`; its text, `aria-hidden`, and position are unchanged.
