---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

`GhostTabs` renders no element, so a `class`, `style` or other attribute passed to it is dropped. In development it now logs one [GHOST122](https://github.com/zprue743/ghostvue/blob/master/docs/warnings.md#ghost122) warning per instance that names the dropped attributes and says to put them on `GhostTabsList` or a wrapper element, instead of Vue's generic extraneous-attributes warning. The same applies to the themed `GhostTabs`. Production behavior is unchanged.
