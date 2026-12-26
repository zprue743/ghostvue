---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Select and combobox lists now fade out when they close, like popovers and menus. The value, form data, focus and ARIA still change right away. A combobox list keeps the options it showed while it fades, so it no longer changes length when a choice changes the query. A test that expects a list to be hidden right after it closes must wait for it. Without exit motion in your CSS nothing changes.
