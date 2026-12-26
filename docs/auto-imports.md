# Nuxt and auto-imports

Named imports from `@ghostvue/vue` and `@ghostvue/themes` stay the primary API.
Auto-imports are an optional convenience on top of them, and they default to
the headless layer: nothing themed and no CSS reaches your app until you opt in.

## Nuxt

Install the [Nuxt module from npm](https://www.npmjs.com/package/@ghostvue/nuxt)
alongside the headless package:

```bash
pnpm add @ghostvue/vue @ghostvue/nuxt
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@ghostvue/nuxt'],
})
```

With no options, every headless `Ghost*` component and every public
`useGhost*` composable is auto-imported from `@ghostvue/vue`, and no GhostVue
stylesheet is added. Templates can use `<GhostButton>` or `useGhostId()`
without an import. Lower-level helpers such as `useFocusScope` stay named
imports, so they cannot shadow composables of your own.

### Options

Configure the module under the `ghostvue` key.

| Option        | Default      | Effect                                                                                                                   |
| ------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `components`  | `'headless'` | `'headless'`: tags resolve to `@ghostvue/vue`. `'themed'`: tags resolve to `@ghostvue/themes`. `false`: none.            |
| `composables` | `true`       | Auto-import the `useGhost*` composables from `@ghostvue/vue`.                                                            |
| `css`         | `[]`         | Theme stylesheets to inject: any of `'default'`, `'calm'`, `'vibrant'`, `'mono'`, `'tokens'` (`@ghostvue/themes/*.css`). |

### Themed components and CSS (opt-in)

Themed wrappers and theme CSS need `@ghostvue/themes`, an optional peer of the
module. Opt in explicitly:

```bash
pnpm add @ghostvue/themes
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@ghostvue/nuxt'],
  ghostvue: {
    components: 'themed',
    // The base stylesheet, then the palette.
    css: ['default', 'calm'],
  },
  app: {
    head: {
      htmlAttrs: { class: 'ghost-theme', 'data-ghost-theme': 'calm' },
    },
  },
})
```

- **Keep the theme host on `<html>`.** Dialogs, drawers, menus, tooltips and
  toasts teleport to `<body>`. With `data-ghost-theme` on an element in
  `app.vue`, they lose the palette and render without colors, spacing or
  position.
- **Keep `class="ghost-theme"`.** It paints the page background, text color and
  font, and the
  [opt-in recipes](./themes/default.md#recipe-imports), such as the data grid's,
  do nothing without it.
- **Keep `'default'` in `css`.** Nuxt loads each page's styles on demand, so
  without it a page that uses no themed component keeps the browser's font and
  background.

Resolution is explicit and one layer per tag:

- Each `Ghost*` name registers exactly once. With `components: 'themed'`, a
  name resolves to the themed wrapper when `@ghostvue/themes` exports one.
  Headless-only utilities (for example `GhostPortal`, `GhostVisuallyHidden`,
  `GhostTooltipProvider`, `GhostConfigProvider`, and the `GhostTable*` parts the themed `GhostTable`
  styles) keep resolving to `@ghostvue/vue`.
- To mix layers, keep the mode you use most and import the other component
  with a named import, for example
  `import { GhostButton as GhostUnstyledButton } from '@ghostvue/vue'`.
- If your app or a layer also defines a component with the same name (for
  example `components/GhostButton.vue`), Nuxt keeps yours and the module logs a
  warning naming both sources instead of switching silently.
- Importing a themed wrapper loads the base theme stylesheet, as it does
  outside Nuxt. `css` adds a flagship or token stylesheet on top. The module
  adds `@ghostvue/themes` to `build.transpile` so those CSS imports also work
  during SSR.
- Opting in without `@ghostvue/themes` installed fails the build with an
  install hint, and unknown modes or stylesheet names fail with the accepted
  values.

### Themed imports in headless mode

The module only configures `@ghostvue/themes` when `components: 'themed'` or
`css` asks for it. An app that keeps the headless default and imports a few
themed components by hand configures the package itself. What it needs
depends on the entry it imports from:

- **`@ghostvue/themes` (main entry).** This entry imports `default.css`, which
  Node cannot load during server rendering. Add the package to
  `build.transpile` so Vite handles that import:

  ```ts
  // nuxt.config.ts
  export default defineNuxtConfig({
    modules: ['@ghostvue/nuxt'],
    build: { transpile: ['@ghostvue/themes'] },
  })
  ```

- **`@ghostvue/themes/components`.** This entry exports the same components
  without importing any CSS, and Node loads it directly, so no transpile entry
  is needed. Add the theme stylesheets yourself, for example with Nuxt's `css`
  option (`css: ['@ghostvue/themes/default.css']`) or the base, palette, and
  recipe files described in
  [Opt-in theme CSS](./themes/default.md#opt-in-theme-css).

### SSR

Components render deterministic markup and IDs on the server and hydrate
without mismatches. The repository builds a Nuxt fixture in both modes and
checks the server HTML, hydration console output, interactivity, and injected
CSS in a browser (`pnpm test:nuxt`).

### One themed component in a headless app {#one-themed-component}

In the default headless mode, an auto-imported tag is the unstyled component
from `@ghostvue/vue`. Adding a recipe such as
`@ghostvue/themes/recipes/select.css` does not change that: the recipe styles
the themed parts, so the headless `<GhostSelectTrigger>` stays unstyled and
nothing warns you. To theme one component and keep every other tag headless,
load the palette, the shared base, and the recipe, then import that component
by name.

Install `@ghostvue/themes`, then add the stylesheets and the palette host:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@ghostvue/nuxt'],
  // The palette. `components` stays 'headless'.
  ghostvue: { css: ['calm'] },
  css: [
    // The shared base every recipe needs.
    '@ghostvue/themes/base.css',
    // One recipe per themed component.
    '@ghostvue/themes/recipes/select.css',
  ],
  // On <html>, so the select's teleported list gets the palette too.
  app: { head: { htmlAttrs: { 'data-ghost-theme': 'calm' } } },
})
```

```vue
<!-- app/components/PlanSelect.vue -->
<script setup lang="ts">
import { ref } from 'vue'

// Named imports win over the headless auto-imports in this file only.
import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes/components'

const plan = ref<string | undefined>('team')
</script>

<template>
  <GhostSelect v-model="plan">
    <GhostSelectTrigger aria-label="Plan">
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption value="solo">Solo</GhostSelectOption>
      <GhostSelectOption value="team">Team</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>
</template>
```

- Import from `@ghostvue/themes/components`, not `@ghostvue/themes`. The main
  entry also loads `default.css`, which contains every recipe.
- The palette can go in Nuxt's own `css` list instead of `ghostvue.css`, for
  example `'@ghostvue/themes/calm.css'`. Both work during server rendering.
  See [Themed imports in headless mode](#themed-imports-in-headless-mode).
- `ghostvue.css` accepts `'tokens'` for the default palette. Do not use
  `'default'` here, because `default.css` already contains every recipe.
- The board, data grid, Gantt, query builder, and scheduler recipes work the
  other way: they style the headless component, so its auto-imported tag is the
  right one. See
  [which import each recipe needs](./themes/default.md#recipe-imports).

## Vite and other bundlers: `unplugin-vue-components`

For non-Nuxt apps, `@ghostvue/vue/resolver` exports `GhostVueResolver()` for
[`unplugin-vue-components`](https://github.com/unplugin/unplugin-vue-components):

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'
import { GhostVueResolver } from '@ghostvue/vue/resolver'

export default defineConfig({
  plugins: [vue(), Components({ resolvers: [GhostVueResolver()] })],
})
```

- It resolves only names that `@ghostvue/vue` exports as components, always to
  `@ghostvue/vue` (headless). Other names, including your own `Ghost*`
  components, fall through to the next resolver.
- It does not auto-import composables or themed wrappers. Import themed
  components from `@ghostvue/themes` by name.
- `@ghostvue/vue` declares `unplugin-vue-components` `^32.0.0` as an optional
  peer, so it is never installed for you; install the plugin yourself. The
  resolver matches its resolver contract structurally and does not import it.

## Supported versions

| Integration               | Supported      | Tested with |
| ------------------------- | -------------- | ----------- |
| Nuxt                      | `^4.6.0`       | 4.6.4       |
| `unplugin-vue-components` | 32.x resolvers | 32.1.0      |
| Vue                       | `^3.5.0`       | 3.5.45      |
