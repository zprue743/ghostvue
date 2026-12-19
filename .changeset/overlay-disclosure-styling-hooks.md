---
'@ghostvue/vue': patch
---

Complete the styling hooks in the `@ghostvue/vue` manifests for the Accordion, Collapsible, Drawer, Popover, Slider, Switch and RadioGroup families, checked against what each component renders. `GhostAccordionItem`, `GhostAccordionTrigger` and `GhostAccordionContent` now list their `data-part` and `data-state` values. Collapsible and accordion content list `data-animation="off"`. The drawer's `data-side` and `data-dir` are listed as attributes instead of a `side` value of `data-state`, which the drawer never rendered. Popover content lists `data-placement`, and slider thumbs list `data-thumb-index`. No runtime behavior changes.
