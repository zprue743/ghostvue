---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

34 more components move from `experimental` to `beta`: `GhostAlertDialog`, `GhostAvatarGroup`, `GhostBulletChart`, `GhostCarousel`, `GhostCitation`, `GhostColorPicker`, `GhostColorSwatch`, `GhostComboChart`, `GhostCopyButton`, `GhostDateTimePicker`, `GhostEditable`, `GhostFieldset`, `GhostFloatingActionBar`, `GhostFormErrorSummary`, `GhostIcon`, `GhostInputGroup`, `GhostMention`, `GhostMeter`, `GhostNavigationMenu`, `GhostNavigationShell`, `GhostPasswordInput`, `GhostPieChart`, `GhostPinInput`, `GhostPromptComposer`, `GhostRating`, `GhostReasoning`, `GhostSparkline`, `GhostSplitter`, `GhostTag`, `GhostTimePicker`, `GhostToolCall`, `GhostTour`, `GhostTransfer` and `GhostTreeSelect`. Their parts and themed versions move with them. Nothing changes in how they work. From now on, a breaking change to one of them comes with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No screen reader review was done for this step.

`GhostScheduler` stays `experimental` because its contract is still changing. `GhostBarChart`, `GhostBoard`, `GhostDiff`, `GhostHeatmap` and `GhostScatterChart` stay `experimental` because their specifications ask for manual checks first.

The manifest of the themed `GhostSplitter` now lists `unsplit`, which the component already accepted.
