---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostConfigProvider` takes `resolveLink`: a function that turns the `href` of every plain `GhostLink` below it into your router's link component, so in-app links no longer need `:as="RouterLink"` one by one. Links with their own `as`, and external, disabled, download and new-tab links keep the native anchor. Nothing changes without a provider.

The `as` prop of `GhostLink` now defaults to `undefined` and renders `a` last, so code that reads the default from the component's props object sees `undefined`.
