---
'@ghostvue/vue': patch
---

Fix typing Japanese, Chinese or Korean text in a `GhostTextarea` whose text the app changes, for example to uppercase or to a maximum length. The field now leaves the text alone while an input method composes it, and shows the app's version once the composition ends. `v-model` still updates with each step. `GhostPromptComposer` and `GhostMention` with a text area get the same fix.
