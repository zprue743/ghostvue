---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostPagination` can show your own icons and can be made of links. The `first`, `previous`, `next` and `last` slots replace the arrow glyphs and keep the accessible names. `getPageHref` takes a page number and returns its address: every control is then a link that opens in a new tab, can be shared and works with Back. Links go through the `resolveLink` of `GhostConfigProvider` where one is set, emit no `update:modelValue`, and mark only the current page. Without these the pager renders the same buttons as before. If your own CSS selects `button` inside the pager, add `a` when you use links.
