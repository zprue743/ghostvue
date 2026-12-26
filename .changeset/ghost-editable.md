---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

New component: `GhostEditable` shows a short text, such as a page title, that turns into a text field in place. `Enter` or leaving the field saves, `Escape` restores the text, and focus returns to where it was. With `commitOn="action"` it waits for Save and Cancel buttons instead. `validate` can refuse a draft, and `cancel` reports a draft that was lost, for example because the value changed elsewhere. It fits inside a heading and submits in native forms.
