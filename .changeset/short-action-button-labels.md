---
'@ghostvue/vue': minor
---

`GhostQueryBuilder`'s condition Remove button and `GhostGantt`'s row Edit dates button now show a short visible label ("Remove", "Edit dates") so they no longer wrap or overflow narrow rules and Dates cells. The full text stays the accessible name through `aria-label`, and it starts with the visible label. New message keys `GhostQueryBuilderMessages.removeRuleLabel` and `GanttMessages.editDatesButtonLabel` override the visible text; existing `removeRule` and `editDatesButton` overrides keep naming the buttons. Tests or styles that read the button's text content should read its accessible name instead.
