---
'@ghostvue/themes': patch
---

The themed `GhostContextMenuTrigger` now renders a `<span>` when `as` is omitted, the same element as the headless `GhostContextMenuTrigger` from `@ghostvue/vue`. It previously rendered a `<button>` (or a `<div>` with `focusTarget="descendant"`), so swapping the import changed the element and list rows picked up user-agent button styling. The trigger keeps `tabindex="0"`, `aria-haspopup="menu"`, and its right-click, long-press, `Shift+F10`, and `ContextMenu` key behavior; descendant mode still adds no tab stop. To keep the previous element, pass `as="button"` (or `as="div"` for a composite such as `GhostListbox`, as the docs already show).
