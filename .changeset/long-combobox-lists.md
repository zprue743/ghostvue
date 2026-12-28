---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostComboboxVirtualOptions` for comboboxes with thousands of options. It
takes the options as `items` and puts only those near the visible ones in the
page, while the arrow keys, `Home`, `End`, screen reader positions and the
announced count cover the whole list. When options come and go, the options in
view stay where they are, however often that happens.

The `virtualized` prop of `GhostCombobox`, which never had an effect, is
deprecated and logs a warning in development. Remove it. It will be removed no
earlier than 1.0.
