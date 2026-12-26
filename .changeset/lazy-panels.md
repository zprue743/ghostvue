---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `lazy` to `GhostTabsContent`, `GhostCollapsibleContent` and `GhostAccordionContent`: `<GhostTabsContent value="usage" lazy>`. The panel's content is created when the panel is first selected or opened and kept after that, so a dashboard with a chart on each tab builds only the charts that are looked at. The panel element is always rendered. Without `lazy` nothing changes. The Tabs guide has two new examples: tabs that open and close, and tabs in the address.
