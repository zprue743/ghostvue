---
layout: GhostLanding
sidebar: false
---

<script setup>
// The `layout` named above. Only this page loads it: see
// apps/docs/.vitepress/theme/home-layout.ts.
import GhostLanding from '../apps/docs/.vitepress/theme/GhostLanding.vue'

defineOptions({ components: { GhostLanding } })
</script>

# Vue-first, headless-first UI.

Unstyled, accessible Vue 3 primitives in `@ghostvue/vue`. Optional,
contrast-tested OKLCH themes in `@ghostvue/themes`.

## Compare themed and headless components {#adopt-headless-or-themed}

Start styled with `@ghostvue/themes`, for example
`import { GhostTabs } from '@ghostvue/themes'`. Bring your own design system
with `import { GhostTabs } from '@ghostvue/vue'`. Both packages share component
names and accessibility behavior, so you can switch layers one component at a
time.

## Progressive escape hatches

Simple use should look simple; consumers meet complexity only when their interface
requires it. Configuration describes intent—not the library's nested DOM.

## Retheme without rewrites

`defineTheme` compiles a brand colour into independently tuned light and dark
OKLCH ramps and checks its text and background token pairs against WCAG 2 AA at
build time. Theme styles live in
`@layer ghostvue-theme` behind `:where()` selectors, so your application CSS
always wins, and `@ghostvue/vue` has no dependency on `@ghostvue/themes`. See
[Flagships and defineTheme](/themes/define-theme).

## Component catalog

Browse every documented `Ghost*` component in [Components](/components/) or
follow the [Getting started](/getting-started) guide to try GhostVue locally.
For upcoming components and composable exports, see the
[component roadmap](/roadmap).

## Built for agents and tooling

- **Component manifests:** every component ships a JSON
  [manifest](/architecture/component-manifest) of its props, models, events,
  slots, parts, and accessibility contract.
- **MCP server:** [`@ghostvue/mcp`](/tooling/mcp-server) is a local, read-only
  server that lets coding agents list components and fetch manifests, example
  source, docs, and tokens.
- **ESLint plugin:** [`@ghostvue/eslint-plugin`](/tooling/eslint-plugin) checks
  props, slots, and `v-model` bindings in templates against the manifests.
- **Nuxt auto-imports:** [`@ghostvue/nuxt`](/auto-imports) auto-imports the
  headless layer; themed components and CSS are opt-in.

> [!WARNING]
> GhostVue is published on npm and is in active pre-1.0 development. Minor
> releases may include breaking API changes. See [Getting started](/getting-started)
> to install it or read the [release notes](https://github.com/zprue743/ghostvue/releases)
> before upgrading.
