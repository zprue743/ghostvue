---
'@ghostvue/mcp': patch
'@ghostvue/themes': minor
'@ghostvue/vue': minor
---

`GhostBoard` can collapse its columns. With `v-model:collapsedColumns` or `defaultCollapsedColumns`, every column gets a toggle after its heading, and a collapsed column renders only its heading, count and toggle. It stays a destination for Move to… and dragging, nothing expands by itself, and focus that would be on a hidden card goes to the toggle. `messages.columnToggle` and `messages.columnToggleContext` name the toggle. They are new required members of `BoardMessages`: the `messages` prop takes any part of it, but code that builds the whole object has to add them. Without either prop, the markup does not change. The opt-in `recipes/board.css` styles the toggle, makes a collapsed column as narrow as its heading, and shows a drop on its frame. A new `board/columns` example, also served by `get_examples`, collapses columns and changes their order with buttons in the column footer, and `prompt-composer/mentions` suggests documents and commands inside the prompt composer.
