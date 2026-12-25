---
'@ghostvue/vue': patch
---

Keep keyboard focus in the parent dialog when a nested dialog that was open on the first render closes. Focus goes to the nested dialog's trigger, or to a control in the parent when that trigger is missing or disabled. Before, it dropped to the page.
