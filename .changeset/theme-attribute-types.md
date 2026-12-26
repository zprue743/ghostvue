---
'@ghostvue/themes': minor
---

All theme attributes are typed on plain elements and on GhostVue components: `data-ghost-theme`, `data-ghost-mode`, `data-ghost-density`, `data-elevation`, `data-motion` and `data-interactive`, next to `data-gradient` and `data-material`. With `vueCompilerOptions.strictTemplates`, templates that use them no longer need a workaround.

`data-ghost-theme`, `data-gradient` and `data-material` accept any string for values you add. The other attributes accept only the values the theme's CSS knows, so `data-ghost-mode="system"` or `data-motion="bounce"` is a type error now, also without `strictTemplates`. If you declared one of these attributes yourself, remove your declaration.
