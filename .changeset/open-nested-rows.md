---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

**Data tables can show rows below other rows**, such as invoices below their customer. The new composable `useGhostDataTableSubRows` turns nested records into the rows of a `GhostDataTable`. It sorts rows among their siblings, keeps the parents of every match when people filter, and gives your button the attributes and the action to open or close a row. It is a separate import, so other tables do not grow.
