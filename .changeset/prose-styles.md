---
'@ghostvue/themes': minor
---

Add prose styles: put the `ghost-prose` class on an article and its headings, paragraphs, lists, links, inline code, keys, bare `pre` samples, quotes, tables, and media are styled from semantic tokens, in both color modes and at every density, with no app CSS and no JavaScript. The styles ship in `default.css` and as the opt-in `@ghostvue/themes/recipes/prose.css`. Every rule has zero specificity in the `ghostvue-theme` layer, so any consumer rule wins. Prose stops at `.ghost-not-prose` and at any element with a `data-part` attribute, so GhostVue components inside an article keep their own recipes and only take block spacing; putting the class on or inside a component part restores prose there. Headings read `--ghost-prose-scroll-margin` for sticky headers.

Add the `--ghost-type-family-mono` semantic token (`type.family.mono`), a system monospace stack that prose inline code, `pre`, and `kbd` read. `defineTheme`'s `fontFamily` does not set it, and it is unrelated to the `mono` flagship theme.
