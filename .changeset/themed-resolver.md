---
'@ghostvue/themes': minor
'@ghostvue/vue': minor
---

Vite apps can auto-import themed components with only the CSS they need. `GhostVueThemesResolver()` from `@ghostvue/themes/resolver` works with `unplugin-vue-components`: a `<GhostDatePicker>` in a template also loads the dialog and calendar styles it is built from, in the right order. A page with one badge then ships about 7 kB of compressed CSS instead of 52 kB. `ghostVueImports` from `@ghostvue/vue/resolver` does the same for composables with `unplugin-auto-import`.

If you import `@ghostvue/themes/base.css` and single recipes, a component no longer changes its look when lazy pages load those files in another order.
