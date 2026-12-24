---
'@ghostvue/vue': patch
---

Keep `GhostForm` and `useGhostForm` submitting until all work for the current submit settles. When a submit tracked several promises (more than one `waitUntil`, or `waitUntil` plus a promise returned from `onSubmit`), the first rejection cleared `isSubmitting`, `isPending` and `aria-busy` while the others were still running, so a retry could start a duplicate save. Now the form stays busy and further submits return `{ status: 'ignored' }` until every promise settles; `submit()` then rejects with the first failure. The same applies when the submit handler throws after calling `waitUntil`. Later rejections no longer surface as unhandled promise rejections.
