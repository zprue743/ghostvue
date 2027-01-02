---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

The styling hooks that the component pages and manifests list now have the names that the components render. Attributes such as `data-orientation`, `data-disabled` and the `data-*` hooks of the charts were listed as `data-state` values, and names such as `disabled`, `horizontal` or `block` stood for a `data-*` attribute of their own. Components render what they rendered before.
