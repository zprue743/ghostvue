---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostLink` and `GhostBreadcrumbLink` (headless and themed) type their `as` target. `as` is now a type parameter (`TTarget`), so with `vueCompilerOptions.strictTemplates` the props of a component target are checked: `<GhostLink :as="RouterLink" to="/settings">` types `to`, and a missing or mistyped required prop of the target is a compile-time error. Attributes of the anchor that the target does not declare (`aria-label`, `@click`) are still accepted. An element target admits that element's attributes, so `GhostBreadcrumbLink as="button"` no longer accepts anchor-only attributes such as `href`. `GhostLink` sets `href` only on a native anchor, as before, so `href` is now a type error with a component target. Default usage and `as="a"` are unchanged, and nothing changes at runtime.

`@ghostvue/vue` exports `GhostAsAttributes`, the attribute type that follows an `as` target. The headless `GhostLink` slots (`default`, `externalIndicator`) are typed as optional, which they always were at runtime. Both components' manifests list the `as` prop type as `GhostLinkElement | TTarget` (`GhostBreadcrumbLinkElement | TTarget`).
