# Nuxt integration: granular CSS, theme attributes and links

**Status:** Approved by @zprue743 on 2026-12-25 as merged in
[PR #1098](https://github.com/zprue743/ghostvue/pull/1098).
`css: 'auto'` and the `theme` attributes are built as `@ghostvue/nuxt`
([guide](../auto-imports.md#nuxt-css-auto)). `colorMode` and `links` are not built
yet. The contract extends the shipped module; it does not replace any option.

## Problem

`@ghostvue/nuxt` registers components and can add whole theme files. Three things
are left to the application, and each has a wrong version that looks right until
production:

- `components: 'themed'` ships every recipe.
- The palette, color mode and density have to be on `<html>` in the server
  response. Set later, the page flashes in the wrong colors.
- Each `GhostLink` needs `:as="NuxtLink"`, or it reloads the page.

## Contract

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@ghostvue/nuxt', '@nuxtjs/color-mode'],
  ghostvue: {
    components: 'themed',
    css: 'auto',
    theme: { palette: 'calm', density: 'compact', colorMode: true },
    links: true,
  },
})
```

| Option       | Type                                        | Default  | Effect                                                                                 |
| ------------ | ------------------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| `components` | as today                                    | as today | Unchanged.                                                                             |
| `css`        | today's list, or `'auto'`                   | `[]`     | `'auto'` loads the palette from `theme` and only the recipes of the components in use. |
| `theme`      | `{ palette?, mode?, density?, colorMode? }` | none     | Writes the theme attributes into the server HTML.                                      |
| `links`      | `boolean`                                   | `false`  | Internal `GhostLink`s use `NuxtLink`.                                                  |

With none of the new options, the module does exactly what it does today.

### `css: 'auto'` {#css-auto}

Each tag resolves by the rules of the [themed resolver](./themed-resolver.md), from
the same generated list: base, then the recipes a component depends on, then its
own. Every file is loaded once.

Nuxt registers a component by file, not by a list of imports. The module therefore
generates a small file per component that imports the CSS and re-exports the
component from `@ghostvue/themes/components`. The files are created in Nuxt's build
folder; nothing appears in the project.

- The base stylesheet and the palette are added for every page, so a page without
  a themed component still has the right font and background.
- `css: 'auto'` needs `components: 'themed'`. With another value the build stops
  and says so.
- Without `theme`, it acts as `theme: { palette: 'default' }`, because no palette has
  colors without its attribute on the page.
- The names of the components, their types and the warning about a component of the
  same name in the application stay as they are.

### `theme` {#theme}

The module writes on `<html>`:

| Setting     | Attribute                                        | Values                                             |
| ----------- | ------------------------------------------------ | -------------------------------------------------- |
| any         | `class="ghost-theme"`                            |                                                    |
| `palette`   | `data-ghost-theme`                               | `'default'`, `'calm'`, `'vibrant'`, `'mono'`       |
| `mode`      | `data-ghost-mode`                                | `'light'`, `'dark'`. Left out: follows the system. |
| `density`   | `data-ghost-density`                             | `'compact'`, `'comfortable'`, `'spacious'`         |
| `colorMode` | `data-ghost-mode`, owned by `@nuxtjs/color-mode` | `true`. Not together with `mode`.                  |

- Classes and attributes the application sets in `app.head.htmlAttrs` stay. If it
  sets one of these attributes itself, its value wins and the module warns once.
- `theme` without `palette` means `'default'`.
- A palette that no `css` entry loads stops the build, unless `css` is empty because
  the application loads its own file. That is also the way to use a palette made with
  `defineTheme`: load its file, and set its attribute in `app.head`.
- An unknown key or value, or `mode` together with `colorMode`, stops the build and
  lists the valid ones.
- To change the palette or density at runtime, the application uses Nuxt's own
  `useHead`, and lists every palette it can switch to in Nuxt's `css`. The module adds
  no state.

### Color mode {#color-mode}

`colorMode: true` uses the `@nuxtjs/color-mode` module, which already solves the
hard part: a small script in the page sets the attribute before the first paint.
GhostVue only configures it, with `dataValue: 'ghost-mode'`, so that it writes
`data-ghost-mode`.

- It is an optional peer, `@nuxtjs/color-mode` `^4.0.0`, and the application lists it
  in `modules`, before or after GhostVue. If it is not installed or not listed, the
  build stops and says which. With `colorMode` off, nothing refers to it.
- That module reads its options in its own setup, so GhostVue passes `dataValue`
  through Nuxt's `moduleDependencies`, which apply before any module runs.
- If the application has set another `dataValue`, the build stops and names both
  values, because one attribute cannot serve two owners.
- The server cannot know the visitor's stored choice. The HTML therefore has no
  `data-ghost-mode` until the script runs, and the components render nothing that
  depends on the mode. Forced modes per page keep working as that module documents.

### `links` {#links}

`links: true` installs a [link resolver](/specs/config-provider#links)
for the application that returns `NuxtLink`. It therefore cannot ship before the
config provider.

- Internal means: starts with `/` but not `//`. Everything else stays a plain
  anchor.
- All exceptions of the resolver apply: `as`, `external`, `target`, `download` and
  `disabled`. `as="a"` opts one link out.
- `app.baseURL` is added by `NuxtLink`, once.
- A `GhostConfigProvider` in the application with its own `resolveLink` wins.

### Supported versions

Nuxt `^4.6.0`, as today. Nuxt 3 reached its end of life on 31 July 2026
([Nuxt roadmap](https://nuxt.com/docs/4.x/community/roadmap)), so support for it is declined
here. Nuxt 5 is an alpha; it is tested when a release candidate exists.

## Behavior and evidence

| Invariant                                                                       | Violating example                                                         | Evidence the implementation supplies                                                                                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Existing configurations build the same output.                                  | `css: ['calm']` starts to load recipes one by one.                        | Plan tests for today's options unchanged; the two existing fixture builds pass.                                                            |
| `css: 'auto'` looks the same as `default.css`.                                  | The calendar in a date picker has no styles after client-side navigation. | Fixture with two pages, compared by computed style, opened directly and by navigation in both orders.                                      |
| Each stylesheet loads once and in order.                                        | `base.css` appears after a recipe.                                        | Check of the built CSS; a wrong order in a test copy fails.                                                                                |
| The first HTML has the palette and density, and hydration does not change them. | Attributes are added by a client plugin.                                  | Raw server response, then the hydrated page, with hydration warnings as failures.                                                          |
| With color mode, the first paint uses the stored choice.                        | A dark-mode visitor sees a white flash.                                   | Browser test that reads the attribute before the application script runs, for light, dark and system, with the two modules in both orders. |
| The module works without color mode installed.                                  | A static import of the optional module.                                   | Packed fixture without it.                                                                                                                 |
| Local choices win over `links`.                                                 | `<GhostLink as="a" href="/file.pdf">` is routed.                          | Table test, plus a browser test that counts page loads for an internal, an external and an opted-out link.                                 |

Links keep the keyboard and assistive technology behavior of the
[link specification](/specs/link): the result is an `<a href>` in every case.

All fixtures install packed tarballs. A workspace link hides missing files and
module duplication.

## Compatibility

Additive minor release for `@ghostvue/nuxt`, with one new optional peer. Moving
from `css: ['default', 'calm']` to `'auto'` is a choice. The defaults do not change
in this release or by this contract.

## Delivery

1. `css: 'auto'`, after the resolver's generated list exists.
2. `theme` and `colorMode`.
3. `links`, after the config provider and the link amendment.

## Declined

| Capability                              | Reason                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------ |
| A custom component prefix               | See the [resolver](./themed-resolver.md#declined).                       |
| An own color mode with cookie or script | The existing module does it, and most Nuxt applications already have it. |
| A palette switcher or stored palette    | Application state. `useHead` covers it.                                  |
| Nuxt 3                                  | End of life. Reopen only for a named consumer.                           |
