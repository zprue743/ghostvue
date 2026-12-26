# Themed component resolver and composable preset

**Status:** Approved by @zprue743 on 2026-12-25 as merged in
[PR #1098](https://github.com/zprue743/ghostvue/pull/1098). Built as
[`GhostVueThemesResolver`](../auto-imports.md#themed-resolver) and
[`ghostVueImports`](../auto-imports.md#composables-preset).

## Problem

Auto-importing a themed component outside Nuxt is not possible today, and loading
only the CSS it needs is manual work:

- Importing one component from `@ghostvue/themes` loads the recipes of all of
  them.
- The smaller path asks the developer to know each family's recipe, which recipes
  belong together, and their order. A date picker without `calendar.css` opens an
  unstyled calendar, and nothing warns about it.

The headless `GhostVueResolver` in `@ghostvue/vue/resolver` covers neither case,
and it must not: `vue` may not depend on `themes`.

## Contract

### Components

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { GhostVueThemesResolver } from '@ghostvue/themes/resolver'

export default defineConfig({
  plugins: [vue(), Components({ resolvers: [GhostVueThemesResolver()] })],
})
```

```ts
// main.ts: the palette stays the application's choice
import '@ghostvue/themes/calm.css'
```

```ts
export interface GhostVueThemesResolverOptions {
  /**
   * Import the recipes a component needs. Set `false` when the application loads
   * `default.css` itself.
   * @default true
   */
  css?: boolean
}

export interface GhostVueThemesComponentResolver {
  readonly type: 'component'
  readonly resolve: (name: string) =>
    | {
        readonly name: string
        readonly from: '@ghostvue/themes/components' | '@ghostvue/vue'
        /** Stylesheets in loading order. Missing when `css` is `false`. */
        readonly sideEffects?: readonly string[]
      }
    | undefined
}

export function GhostVueThemesResolver(
  options?: GhostVueThemesResolverOptions,
): GhostVueThemesComponentResolver
```

Each `Ghost*` tag resolves once, by these rules:

| Tag                                                                                      | Component from                | CSS, in this order                       |
| ---------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------- |
| Has a themed component                                                                   | `@ghostvue/themes/components` | base, the recipes it depends on, its own |
| Headless only, with an opt-in recipe (board, data grid, gantt, query builder, scheduler) | `@ghostvue/vue`               | base, the recipes it depends on, its own |
| Any other headless component                                                             | `@ghostvue/vue`               | none                                     |
| Anything else, including your own `Ghost*` components                                    | not resolved                  | none                                     |

- A recipe that is needed only sometimes still counts as needed. `GhostLink` brings
  `button.css`, because the resolver cannot see `appearance="button"`.
- The resolver never imports a palette. Without one the components have no
  colors, and it cannot know which one the page uses.
- The opt-in recipes also need `class="ghost-theme"` on the palette host, as they
  do today.

### Composables

`@ghostvue/vue/resolver` also exports `ghostVueImports`, a preset for
`unplugin-auto-import` of type `Record<'@ghostvue/vue', string[]>`. It lists the public `useGhost*` composables, the same set
the Nuxt module registers. Composables have no themed variant, so it lives in the
headless package.

```ts
import AutoImport from 'unplugin-auto-import/vite'
import { ghostVueImports } from '@ghostvue/vue/resolver'

AutoImport({ imports: ['vue', ghostVueImports] })
```

### One source for the dependencies

Which recipe a component needs is recorded once in the component registry and
generated into both `@ghostvue/themes/resolver` and the
[Nuxt module](./nuxt-integration.md). The documentation table is checked against
it. A new themed component cannot be registered without a recipe entry or an
explicit "none".

### Errors and versions

- The resolver has no dependencies and imports neither Vue nor the plugin, as the
  headless one does. `unplugin-vue-components` `^32.0.0` becomes an optional peer
  of `@ghostvue/themes`. `unplugin-auto-import` is used through its documented
  import map and is not a peer.
- An unknown option throws at startup and lists the valid ones.
- Used together with `GhostVueResolver`, the first one in the list wins for a tag.
  The documentation says to use one.
- `@ghostvue/themes` and `@ghostvue/vue` follow the same version rule as today: one
  minor version, and best the same release.

### What it cannot do

A resolver sees tags in templates. A component that is imported by name, or passed
as a value such as `:as="GhostButton"`, gets no CSS from it. The documentation
says so and shows the recipe import for that case.

## Verified before writing

A throwaway resolver with these rules was run against the published 0.8.0
packages, with Vite 8, `unplugin-vue-components` 32 and `unplugin-auto-import` 21.

| Page with one `GhostBadge`, calm palette | CSS       | gzip     |
| ---------------------------------------- | --------- | -------- |
| Every recipe, as with `@ghostvue/themes` | 513.24 kB | 42.69 kB |
| Granular                                 | 95.04 kB  | 8.16 kB  |

JavaScript was the same size in both. Server rendering worked in the Vite
development server and in a production SSR build, without `ssr.noExternal`. In
development, a `GhostDatePicker` imported `base.css`, `calendar.css` and
`date-picker.css` in that order.

## Behavior and evidence

| Invariant                                                                                       | Violating example                                     | Evidence the implementation supplies                                                                                         |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| A component looks the same as with `default.css`, plus its own recipe for the five opt-in ones. | The date picker's calendar has no styles.             | A packed consumer renders every themed family both ways and compares computed styles. Removing one dependency makes it fail. |
| CSS follows the listed order in every chunk.                                                    | A lazy route loads `table.css` after `data-grid.css`. | The same comparison with two lazy routes, in both visiting orders.                                                           |
| One component does not load the others.                                                         | A resolver that imports from `@ghostvue/themes`.      | Size limit on a packed page with one badge; no other recipe's selector in the output.                                        |
| Each name resolves to an export that exists.                                                    | A `GhostTypo` tag becomes a broken import.            | Unit test over the whole registry, plus unknown and kebab-case names.                                                        |
| Works in Vite SSR.                                                                              | Node tries to load a `.css` file.                     | Development and production SSR of a packed consumer.                                                                         |
| `ghostVueImports` equals the public composables.                                                | A new composable is missing.                          | Generated, with the existing drift check.                                                                                    |

There is no keyboard or assistive technology behavior: the output is the same
components.

## Compatibility

Additive minor release for `@ghostvue/themes` and `@ghostvue/vue`.
`GhostVueResolver` and both existing import paths stay as they are. An application
that moves from `@ghostvue/themes` to the resolver must remove its remaining
imports from the main entry, since one of them loads every recipe again. The
documentation names this step.

## Declined

| Capability                            | Reason                                                                                                            |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| A custom tag prefix                   | Every page of the documentation, the ESLint rules and the MCP server use `Ghost*`. A renamed tag loses all three. |
| Choosing or importing a palette       | It is one line, and the host attribute must match it.                                                             |
| Directives                            | GhostVue has none.                                                                                                |
| A themed option on `GhostVueResolver` | `vue` may not name or depend on `themes`.                                                                         |
