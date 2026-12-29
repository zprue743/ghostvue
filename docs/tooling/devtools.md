# See parts and tokens in Vue DevTools

`connectGhostDevtools` adds a "GhostVue" group to the state that
[Vue DevTools](https://devtools.vuejs.org/) shows for a component: its parts, the
theme tokens that style them, and its warnings. They are the same values that
[X-Ray](./x-ray.md) shows on the page.

It is for development, and experimental in this release: names can still change.

## Connect it {#connect}

You need Vue DevTools 8, as a browser extension or as the Vite plugin, and the
package that connects a library to it:

```sh
pnpm add -D @vue/devtools-api
```

Then call it for your application:

```ts
// main.ts
import { connectGhostDevtools } from '@ghostvue/vue/devtools'
import { createApp } from 'vue'
import App from './App.vue'

const app = createApp(App)
connectGhostDevtools(app)
app.mount('#app')
```

In Nuxt, use a plugin that runs only in the browser:

```ts
// plugins/ghost-devtools.client.ts
import { connectGhostDevtools } from '@ghostvue/vue/devtools'

export default defineNuxtPlugin((nuxtApp) => {
  connectGhostDevtools(nuxtApp.vueApp)
})
```

A production build leaves out the whole function, also without a condition around
the call. A page that is open without Vue DevTools does nothing with it.

If the build says that `setupDevtoolsPlugin` is not exported by
`@vue/devtools-api`, the package is not installed.

## Read the group {#read}

Select a component in the tree. The group has one entry for each part, named like
`button · root`: the component and the value of `data-part`.

| Entry              | Content                                                                               |
| ------------------ | ------------------------------------------------------------------------------------- |
| `element`          | The element on the page                                                               |
| `count`            | How often the component renders this part, when more than once. The first is shown.   |
| `states`           | The `data-*` attributes, to use in a selector such as `[data-state='open']`           |
| `aria`             | `role` and the `aria-*` attributes                                                    |
| `tokens`           | Each `--ghost-*` token that a style rule uses, with its value, "not set" or "missing" |
| `rules`            | The selectors of the rules that use a token                                           |
| `unreadableSheets` | How many stylesheets from another origin the browser keeps closed, when there are any |

`warnings`, next to the parts, lists the [GhostVue warnings](../warnings.md) that the
component raised. All values are read-only.

## Good to know {#rules}

- **No group** means that the component renders no part itself. `GhostDialog`, for
  example, only holds state: select `GhostDialogContent`.
- **A token that is "missing"** is set by nothing, and a rule needs it. The guide to X-Ray
  lists the [usual causes](./x-ray.md#rules). **"not set"** is no error: it is an optional
  setting, and the rules have a fallback for it.
- **Each call is for one application.** Call it once for each application on the
  page that you want to inspect.
