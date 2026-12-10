---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

The overlay, menu and disclosure triggers type their `as` target, headless and themed: `GhostDialogTrigger`, `GhostDrawerTrigger`, `GhostPopoverTrigger`, `GhostTooltipTrigger`, `GhostHoverCardTrigger`, `GhostDropdownMenuTrigger`, `GhostContextMenuTrigger`, `GhostMenubarTrigger`, `GhostCollapsibleTrigger` and `GhostAccordionTrigger`. `as` is now a type parameter (`TTarget`), as on `GhostLink`, so with `vueCompilerOptions.strictTemplates` a trigger composed onto a component checks that component's props: `<GhostDialogTrigger :as="GhostButton" variant="soft" size="sm">` types `variant` and `size`, and a missing or mistyped required prop of the target is a compile-time error. A trigger's own props (`disabled`, and `longPressDelay` and `focusTarget` on the context menu trigger) keep their types. Attributes of the default element that the target does not declare (`aria-label`, `@click`) are still accepted. An element target admits that element's attributes, so `as="div"` no longer accepts button-only attributes such as `type` or `form`. Default usage is unchanged, and runtime defaults and behavior are the same.

The themed `GhostContextMenuTrigger` declares `longPressDelay` (default `500`, as on the unstyled trigger) and forwards it, so the prop stays in its public type. The manifests of the converted headless triggers list the `as` prop type as `Ghost…TriggerElement | TTarget`.
