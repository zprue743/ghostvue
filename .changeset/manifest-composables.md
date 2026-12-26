---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

`@ghostvue/vue/manifest.json` now lists every public composable with its signature, options and result, and both packages list the components they export and the paths to import them from. The options and results of the composables also have descriptions in your editor, and five option and result types you could not import before are exported: `UseGhostBreadcrumbOptions`, `UseGhostFileUploadReturn`, `UseGhostMenubarOptions`, `UseGhostSelectReturn` and `UseGhostSliderOptions`.
