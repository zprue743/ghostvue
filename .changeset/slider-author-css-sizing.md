---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Headless `GhostSlider` can now be sized and hidden from ordinary CSS. The root no longer sets `display`, `inline-size` or `block-size` inline (it keeps only `position: relative`, and adds `contain: layout` so the root is its own formatting context), so an `inline-size`, `block-size` or `display` from a consumer class or media query applies without `!important`. The default size now comes from empty, `aria-hidden` boxes inside the root: 12rem by 2.5rem (2.5rem by 12rem when vertical), capped at the root's size. Default-slot content still starts at the top of the root and shares that box.

**Migration (headless only).** With no consumer CSS, the root is now a `block` box: in block flow a horizontal slider is as wide as its container instead of 12rem, and a vertical slider spans its container's width with the rail centered. It is still 12rem long in a flex row. To keep the previous box, give the root `display: inline-block` or an explicit `inline-size`. CSS you already set on the root without `!important` now takes effect.

The themed `GhostSlider` in `@ghostvue/themes` renders as before: the recipe now sets `display: inline-block` at zero specificity instead of relying on the headless inline style, so a consumer class can also change or hide it.
