---
'@ghostvue/vue': patch
---

Clear a rejected date's error in `GhostDatePickerInput` when Enter or Escape is pressed after the text is back to the committed date. Before, the error stayed until the field lost focus, and Enter could not submit the form.
