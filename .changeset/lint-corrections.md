---
'@ghostvue/eslint-plugin': patch
---

The rules now offer corrections. A misspelled prop, slot, event, `v-model` or value gets the closest declared name, in the message and as an editor suggestion. A themed prop on a component from `@ghostvue/vue` gets a suggestion that imports the component from `@ghostvue/themes`. `eslint --fix` corrects `loading="false"` to `:loading="false"` and `@keyDown` to `@keydown`; both change what the app does, so look through the result.
