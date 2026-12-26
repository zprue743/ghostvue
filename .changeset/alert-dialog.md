---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostAlertDialog`, a confirmation that runs its own action: `<GhostAlertDialog title="Delete workspace?" description="This cannot be undone." confirm-label="Delete workspace" :action="deleteWorkspace">`. It waits for the promise your action returns, ignores a second press, and can't be closed by the user meanwhile. When the action fails, the dialog stays open, says so and can be retried. Focus starts on Cancel, and `returnFocus` sends it somewhere useful when the action removed the button that opened the dialog. `GhostDialogContent` with `role="alertdialog"` works as before.
