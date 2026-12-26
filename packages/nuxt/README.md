# @ghostvue/nuxt

Nuxt module for GhostVue. By default it auto-imports every headless `Ghost*`
component and public `useGhost*` composable from
[`@ghostvue/vue`](https://www.npmjs.com/package/@ghostvue/vue) and adds no CSS.
Themed wrappers and theme stylesheets from
[`@ghostvue/themes`](https://www.npmjs.com/package/@ghostvue/themes) are an
explicit opt-in.

## Install

```bash
pnpm add @ghostvue/vue @ghostvue/nuxt
```

Nuxt `^4.6.0` is a peer dependency. Add `@ghostvue/themes` only if you opt in
to themed components or CSS.

## Usage

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@ghostvue/nuxt'],
})
```

To use themed components with only the styles they need:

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

`theme` writes the class and attributes on `<html>` in the server response.
Dialogs, menus, tooltips and toasts teleport to `<body>`, so they would be
unstyled with the attributes on an element inside the app.

Two more options, both off by default:

- `theme: { colorMode: true }` hands the color mode to
  [`@nuxtjs/color-mode`](https://color-mode.nuxtjs.org) 4, an optional peer
  dependency, so a stored choice applies before the first paint.
- `links: true` renders each `GhostLink` inside the app as a `NuxtLink`.

## Documentation

[ghostvue.dev](https://ghostvue.dev): see
[Nuxt and auto-imports](https://ghostvue.dev/auto-imports) for every option.
