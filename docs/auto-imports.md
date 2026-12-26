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

| Option        | Default      | Effect                                                                                                                                                                       |
| ------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components`  | `'headless'` | `'headless'`: tags resolve to `@ghostvue/vue`. `'themed'`: tags resolve to `@ghostvue/themes`. `false`: none.                                                                |
| `composables` | `true`       | Auto-import the `useGhost*` composables from `@ghostvue/vue`.                                                                                                                |
| `css`         | `[]`         | Theme stylesheets to inject: any of `'default'`, `'calm'`, `'vibrant'`, `'mono'`, `'tokens'` (`@ghostvue/themes/*.css`). `'auto'`: [only what the app uses](#nuxt-css-auto). |
| `links`       | `false`      | `true`: `GhostLink`s inside the app [use `NuxtLink`](#nuxt-links).                                                                                                           |
| `theme`       | none         | `{ palette, mode, density, colorMode }`: [theme attributes](#nuxt-theme) in the server HTML. `colorMode: true`: [the visitor's choice](#nuxt-color-mode).                    |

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
    css: 'auto',
    theme: { palette: 'calm' },
  },
})
```

This loads the palette, the shared base and the recipes of the components you
use, and puts the theme on `<html>`.

#### `css: 'auto'` {#nuxt-css-auto}

- Each tag brings its own recipe and the recipes it depends on, for example the
  calendar's for a date picker. Nuxt splits them by page like any other style.
- The base stylesheet and the palette are on every page, so a page without a
  themed component still has the right font and background.
- It needs `components: 'themed'`. Tags with an opt-in recipe, such as
  `<GhostBoard>`, stay the component from `@ghostvue/vue` and get their recipe
  too.
- Without `theme`, the palette is `'default'`.
- It covers the tags in your templates. If you import a component by name,
  import it from `@ghostvue/themes/components` and load its recipe yourself. The
  main entry `@ghostvue/themes` would add `default.css`, which contains every
  recipe.
- To load every recipe up front instead, list the stylesheets:
  `css: ['default', 'calm']` is the base stylesheet with all recipes, then the
  palette. Keep `'default'` in that list. Nuxt loads each page's styles on
  demand, so without it a page that uses no themed component keeps the browser's
  font and background.

#### `theme` {#nuxt-theme}

The module writes the theme on `<html>` in the server response, so the page does
not flash in other colors:

| Setting   | Attribute             | Values                                       |
| --------- | --------------------- | -------------------------------------------- |
| any       | `class="ghost-theme"` |                                              |
| `palette` | `data-ghost-theme`    | `'default'`, `'calm'`, `'vibrant'`, `'mono'` |
| `mode`    | `data-ghost-mode`     | `'light'`, `'dark'`                          |
| `density` | `data-ghost-density`  | `'compact'`, `'comfortable'`, `'spacious'`   |

- Without `mode`, the page follows the visitor's system. For a choice your app
  stores, see [color mode](#nuxt-color-mode). Without `density`, it
  has the palette's own.
- Classes and attributes you set in `app.head.htmlAttrs` stay. If you set one of
  these attributes there, your value wins and the module logs a warning.
- `css` has to load the palette, or the build stops. It may be empty when your app
  loads its own file. Do that for a palette made with
  [`defineTheme`](./themes/define-theme.md): load its file and set its attribute
  in `app.head`.
- To change the palette or density while the app runs, use Nuxt's `useHead`, and
  list every palette it can switch to in Nuxt's own `css`.
- **Keep the theme host on `<html>`.** Dialogs, drawers, menus, tooltips and
  toasts teleport to `<body>`. With `data-ghost-theme` on an element in
  `app.vue`, they lose the palette and render without colors, spacing or
  position.
- If you write the attributes yourself, keep `class="ghost-theme"`. It paints the
  page background, text color and font, and the
  [opt-in recipes](./themes/default.md#recipe-imports), such as the data grid's,
  do nothing without it.

#### Color mode {#nuxt-color-mode}

The server does not know which mode a visitor picked last time. The
[`@nuxtjs/color-mode`](https://color-mode.nuxtjs.org) module stores the choice and
applies it before the first paint. `colorMode: true` makes it write
`data-ghost-mode`:

```bash
pnpm add @nuxtjs/color-mode
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@ghostvue/nuxt', '@nuxtjs/color-mode'],
  ghostvue: {
    components: 'themed',
    css: 'auto',
    theme: { palette: 'calm', colorMode: true },
  },
})
```

```vue
<script setup lang="ts">
const colorMode = useColorMode()
</script>

<template>
  <GhostSegmentedControl v-model="colorMode.preference" aria-label="Color mode">
    <GhostSegmentedControlItem value="light">Light</GhostSegmentedControlItem>
    <GhostSegmentedControlItem value="dark">Dark</GhostSegmentedControlItem>
    <GhostSegmentedControlItem value="system">System</GhostSegmentedControlItem>
  </GhostSegmentedControl>
</template>
```

- Change the mode through `useColorMode().preference`, not on the element. The
  module would not know about it and would write its own value again.
- Version 4 of `@nuxtjs/color-mode` is required, in any order in `modules`. The
  build stops when it is missing.
- GhostVue only sets its `dataValue` option. The build stops when your app sets
  another one. Storage, the default and a mode forced per page work as that module
  documents.
- Do not use it together with `theme.mode`, which is one fixed mode for everyone.

#### Which component a tag is

Resolution is explicit and one layer per tag:

- Each `Ghost*` name registers exactly once. With `components: 'themed'`, a
  name resolves to the themed wrapper when `@ghostvue/themes` exports one.
  Headless-only utilities, such as `GhostPortal` and `GhostVisuallyHidden`, and
  components with an opt-in recipe, such as `GhostBoard`, keep resolving to
  `@ghostvue/vue`.
- To mix layers, keep the mode you use most and import the other component
  with a named import, for example
  `import { GhostButton as GhostUnstyledButton } from '@ghostvue/vue'`.
- If your app or a layer also defines a component with the same name (for
  example `components/GhostButton.vue`), Nuxt keeps yours and the module logs a
  warning naming both sources instead of switching silently.
- Without `css: 'auto'`, a themed tag also loads the base theme stylesheet with
  every recipe, as `@ghostvue/themes` does outside Nuxt. `css` adds a flagship or
  token stylesheet on top. The module
  adds `@ghostvue/themes` to `build.transpile` so those CSS imports also work
  during SSR.
- Opting in without `@ghostvue/themes` installed fails the build with an
  install hint, and unknown modes or stylesheet names fail with the accepted
  values.

### Links {#nuxt-links}

`GhostLink` renders a plain `<a>`, which reloads the page. With `links: true`,
links inside your app use `NuxtLink`:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@ghostvue/nuxt'],
  ghostvue: { links: true },
})
```

```vue
<GhostLink href="/settings">Settings</GhostLink>
<GhostLink href="/files/plan.pdf" as="a">Plan</GhostLink>
```

- It applies to each `href` that starts with `/`, but not with `//`. Links with
  `as`, `external`, `target`, `download` or `disabled` stay as they are.
- A file or a server route also starts with `/`. Give such a link `as="a"`, or
  Nuxt looks for a page with that address.
- `NuxtLink` adds `app.baseURL`, so leave it out of `href`. A link with `as="a"`
  needs the complete address.
- A [config provider](./components/config-provider.md#links) with its own
  `resolveLink` wins. If your app calls `provideGhostConfig` for the whole
  application in a Nuxt plugin, that call replaces the one of `links: true`. Leave
  the option off and set `resolveLink` there.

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
- The opt-in recipes, such as `board.css` and `line-chart.css`, work the other
  way: they style the headless component, so its auto-imported tag is the right
  one. See [which import each recipe needs](./themes/default.md#recipe-imports).

## Vite and other bundlers

Outside Nuxt, [`unplugin-vue-components`](https://github.com/unplugin/unplugin-vue-components)
imports components and
[`unplugin-auto-import`](https://github.com/unplugin/unplugin-auto-import)
imports composables. GhostVue has a resolver or preset for each. The plugins
are optional: install the ones you use.

### Themed components with their CSS {#themed-resolver}

`GhostVueThemesResolver()` imports a component and only the stylesheets it
needs:

```bash
pnpm add @ghostvue/vue @ghostvue/themes
pnpm add -D unplugin-vue-components
```

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'
import { GhostVueThemesResolver } from '@ghostvue/themes/resolver'

export default defineConfig({
  plugins: [vue(), Components({ resolvers: [GhostVueThemesResolver()] })],
})
```

```ts
// main.ts: the palette stays your choice
import '@ghostvue/themes/calm.css'
```

```html
<!-- index.html -->
<html lang="en" class="ghost-theme" data-ghost-theme="calm"></html>
```

`<GhostDatePicker>` in a template then brings the shared base and the dialog,
calendar and date picker recipes, in that order.

| Tag                                                                                                | Imported from                 | CSS                                      |
| -------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------- |
| Has a themed component                                                                             | `@ghostvue/themes/components` | Base, the recipes it depends on, its own |
| Headless only, with an [opt-in recipe](./themes/default.md#recipe-imports), such as `<GhostBoard>` | `@ghostvue/vue`               | Base, the recipes it depends on, its own |
| Any other headless component                                                                       | `@ghostvue/vue`               | None                                     |
| Anything else, including your own `Ghost*` components                                              | Not resolved                  | None                                     |

- **Without a palette the components have no colors.** The resolver cannot know
  which one the page uses, so it never imports one.
- **Some recipes come along although you may not need them.** `GhostLink` brings
  the button recipe for `appearance="button"`, because the resolver sees the tag
  and not its props.
- **The resolver sees tags in templates.** A component that you import by name, or
  pass as a value such as `:as="GhostButton"`, gets no CSS from it. Import the
  recipe yourself:

  ```ts
  import '@ghostvue/themes/recipes/button.css'
  ```

- **Styles that no tag asks for stay yours to import:** the
  [progress ring](./components/progress.md#ring), `layout.css` and `prose.css`.

- **Moving from `@ghostvue/themes`?** Remove every remaining import from the main
  entry. A single one loads all recipes again. Import from
  `@ghostvue/themes/components` instead.
- **You load `default.css` yourself?** Use `GhostVueThemesResolver({ css: false })`.
  The [opt-in recipes](./themes/default.md#recipe-imports) are not part of
  `default.css`, so import those you use.
- Server rendering with Vite needs no extra configuration.

### Headless components {#headless-resolver}

`GhostVueResolver()` from `@ghostvue/vue/resolver` imports the unstyled
components and no CSS:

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

It resolves only names that `@ghostvue/vue` exports as components. Other names,
including your own `Ghost*` components, fall through to the next resolver. Use
one of the two resolvers: with both, the first in the list wins for every tag.

### Composables {#composables-preset}

`ghostVueImports` is a preset for `unplugin-auto-import` with every public
`useGhost*` composable, the same set that the Nuxt module registers:

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import { defineConfig } from 'vite'
import { ghostVueImports } from '@ghostvue/vue/resolver'

export default defineConfig({
  plugins: [vue(), AutoImport({ imports: ['vue', ghostVueImports] })],
})
```

### TypeScript {#unplugin-types}

Both plugins write their types next to `vite.config.ts`. A project from
`create-vite` type-checks only `src`, so there `vue-tsc` reports auto-imported
composables as unknown names and does not check the props of auto-imported
components. Write the files into `src`:

```ts
Components({
  dts: 'src/components.d.ts',
  resolvers: [GhostVueThemesResolver()],
})
AutoImport({
  dts: 'src/auto-imports.d.ts',
  imports: ['vue', ghostVueImports],
})
```

The plugins write them when Vite runs, so commit both files or run the build
before the type check.

## Supported versions

| Integration               | Supported      | Tested with         |
| ------------------------- | -------------- | ------------------- |
| Nuxt                      | `^4.6.0`       | 4.6.0, 4.6.4, 4.7.1 |
| `unplugin-vue-components` | 32.x resolvers | 32.0.0, 32.1.0      |
| Vue                       | `^3.5.0`       | 3.5.30 to 3.5.48    |

- **Use Vue 3.5.30 or newer.** Older 3.5 releases install, but have problems:
  before 3.5.19 the browser console shows Vue warnings, before 3.5.28 a dialog
  that the server rendered open can fail to unmount, and on some of them
  TypeScript reports errors in templates.
- **Vite** 5.4, 6.4, 7.3 and 8.4 build and server-render every example.
- **TypeScript 5.6 to 6.0** checks every example. The packages' own types need
  5.4 or newer. `vue-tsc` does not run on TypeScript 7 yet.
