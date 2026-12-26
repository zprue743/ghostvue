---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
'@ghostvue/mcp': patch
---

Add `GhostPromptComposer`, `GhostPromptComposerInput`, `GhostPromptComposerSubmit` and `GhostPromptComposerStop`, a chat input that owns one draft of text and files. It sends each draft once, keeps the next draft while a reply is on its way, and shows Stop as a button of its own. Files can be chosen, dropped or pasted, and the existing file upload parts work inside it. The `prompt-composer/mentions` example, also served by `get_examples`, suggests documents and commands while someone writes.
