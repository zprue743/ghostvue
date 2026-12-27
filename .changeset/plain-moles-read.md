---
'@ghostvue/themes': patch
---

In forced colors (contrast themes), muted and subtle text now uses the normal
text color instead of the disabled gray, so descriptions, hints and table
headings no longer look disabled. Disabled parts, placeholders and empty field
values stay gray. This also applies to themes made with `defineTheme`.
