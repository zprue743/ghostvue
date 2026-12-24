---
'@ghostvue/themes': patch
---

Quiet the built-in per-row buttons in the opt-in board, Gantt, query builder and scheduler recipes. Board **Move to…**, Gantt **Edit dates**, query builder **Add condition**, **Add group** and **Remove**, and scheduler **Reschedule** and **Select** now render as neutral outline buttons (transparent fill, neutral border and text, the look of a themed `GhostButton` with `variant="outline"` and `tone="neutral"`) instead of solid neutral buttons, so a page full of rows no longer outweighs its primary action. Dialog Save and the board's Confirm stay solid. The recipes set this only through the button recipe's `--ghost-button-*` input properties at zero specificity, so hover, focus, disabled and forced-colors states are unchanged and a consumer rule on those properties still wins. Markup and component APIs are unchanged.
