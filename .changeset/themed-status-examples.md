---
'@ghostvue/mcp': patch
'@ghostvue/themes': patch
---

Add the themed `inline-alert/feed-status` example: one mounted `announce="status"` alert whose title and message change in place from checking, to partially unavailable, to up to date while saved readings stay visible. `empty-state/search-results` now announces its result count in a mounted status line and returns focus to the filter after clearing it. `spinner/sync-status` and `skeleton/profile-loading` keep one status line mounted that announces both the pending and the finished state (the sync spinner is now decorative). `inline-alert/billing-notices` no longer uses `announce="alert"` for a notice present on first paint and moves focus to the replacing button after Dismiss or Restore. Headless example IDs and their source are unchanged.
