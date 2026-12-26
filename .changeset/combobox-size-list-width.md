---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

The themed `GhostComboboxInput` and `GhostComboboxTrigger` accept `size` (`sm`, `md` or `lg`, exported as `GhostComboboxSize`), so a combobox lines up with small and large buttons and inputs. Set it on both parts.

An open themed combobox list is now at least as wide as its input and lines up with its start edge, instead of being centered at the width of its longest option. Pass `placement="bottom"` to `GhostComboboxContent` to center it again. The unstyled `GhostComboboxContent` keeps its placement and sets `--ghost-combobox-input-width` while open, for your own CSS.

- **Type break:** `size` on the themed `GhostComboboxInput` no longer sets the native width in characters, so `:size="20"` is a type error. The themed input fills its container, so the native width had no visible effect.
