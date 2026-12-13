---
'@ghostvue/themes': minor
---

Add an opt-in shared palette sheet for apps that load several palettes.
`@ghostvue/themes/palettes/shared.css` holds the tokens every palette shares,
and `@ghostvue/themes/palettes/<name>.css` (`default`, `calm`, `vibrant`,
`mono`) holds the rest of each palette, which roughly halves palette CSS
transfer for four or more palettes. `defineTheme` returns the same split as
`paletteCss` (CLI `--palette-only`), stamped with the shared sheet's content
hash; `sharedSheetHash`, `checkPaletteSheet`, and the CLI's `--check` detect
a sheet generated for another shared sheet. `base.css` now starts with the
`ghostvue-theme.shared, ghostvue-theme.palette` layer order statement. Full
palette sheets and `defineTheme().css` are unchanged.
