---
name: ghostvue
description: Builds Vue and Nuxt interfaces with GhostVue (@ghostvue/vue, @ghostvue/themes). Use when an app has GhostVue installed and the task adds, changes, styles or reviews Ghost* components, such as forms, dialogs, menus, tables or date pickers, or sets up a GhostVue theme.
license: MIT
---

# GhostVue

GhostVue has headless components in `@ghostvue/vue` and themed ones, with
`variant`, `tone` and `size` props, in `@ghostvue/themes`. Import every part of
a component from one package. Look components up before you write them: names
from other UI libraries often do not exist here.

## 1. Set up the theme once

Skip this step when the app already loads a GhostVue stylesheet, or styles the
headless components itself.

```ts
// src/main.ts
import { createApp } from 'vue'
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import App from './App.vue'

createApp(App).mount('#app')
```

```html
<!-- index.html -->
<html lang="en" class="ghost-theme" data-ghost-theme="calm"></html>
```

- Keep the class and the attribute on `<html>`. Dialogs, menus and toasts open in
  `<body>` and have no colors when the theme sits on an element inside the app.
- Palettes: `default`, `calm`, `vibrant`, `mono`. Load the stylesheet of the one
  that the attribute names; `default` needs only `default.css`.
- Nuxt: use the `@ghostvue/nuxt` module, see
  `npx ghostvue-mcp get-doc /auto-imports`.

## 2. Look up before you write

Run these in the project, with `@ghostvue/mcp` installed there. They need no
network and print JSON. When the
`ghostvue` MCP server is connected, call its tools instead: they have the same
names with underscores, such as `get_component`.

```bash
# Find components by name or purpose
npx ghostvue-mcp list-components --query "date picker"
# Import, stylesheets, props, v-model, events, slots and accessibility, with all parts
npx ghostvue-mcp get-component GhostDialog --package @ghostvue/themes
# Several components at once
npx ghostvue-mcp get-component --names GhostField --names GhostSelect --package @ghostvue/themes
# Titles of the examples, then the source of the one that fits
npx ghostvue-mcp get-examples --component GhostSelect
npx ghostvue-mcp get-examples --id form/async-validation
# Guides and design tokens
npx ghostvue-mcp search-docs "dark mode"
npx ghostvue-mcp get-tokens --prefix space
```

- Use only the props, slots, models and events in the answer.
- `notExported` and `styles` matter: some components exist only in
  `@ghostvue/vue` and need a stylesheet that `default.css` lacks.
- Read one example by id. Do not load the source of all of them.
- An answer describes the version of `@ghostvue/mcp`. If `ghostvue.version`
  differs from the installed `@ghostvue/vue`, say so instead of guessing.
- Do not read files in `node_modules/@ghostvue/mcp/dist/assets`.

## 3. Write

A themed form with a label, native checks, an error from the server and a
button that stays busy while it saves:

```vue
<!-- src/App.vue -->
<script setup lang="ts">
import { reactive, ref } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostForm,
  GhostInput,
  type GhostFormSubmitPayload,
} from '@ghostvue/themes'

interface Invite {
  email: string
}

const values = reactive<Invite>({ email: '' })
const status = ref('')

// Replace with the request of your app.
async function sendInvite(invite: Invite): Promise<boolean> {
  return Promise.resolve(invite.email !== 'taken@example.com')
}

function invite(payload: GhostFormSubmitPayload<Invite, Invite>): void {
  const { output, setFieldErrors, waitUntil } = payload
  waitUntil(
    sendInvite(output).then((sent) => {
      status.value = sent ? `Invited ${output.email}.` : ''
      if (!sent) setFieldErrors('email', ['This person is already a member.'])
    }),
  )
}
</script>

<template>
  <GhostForm
    v-slot="{ isSubmitting }"
    class="invite"
    :values="values"
    @submit="invite"
  >
    <GhostField v-slot="{ control }" name="email" label="Work email" required>
      <GhostInput v-bind="control" v-model="values.email" type="email" />
    </GhostField>
    <GhostButton type="submit" :loading="isSubmitting">Invite</GhostButton>
    <p role="status">{{ status }}</p>
  </GhostForm>
</template>

<style scoped>
.invite {
  display: grid;
  gap: var(--ghost-space-stack-lg);
  max-inline-size: 24rem;
}
</style>
```

- Put every control in a `GhostField` with a label. Give a button that shows only
  an icon an `aria-label`.
- For messages in the page instead of the browser's own, pass a `schema`: any
  Standard Schema validator, such as Zod.
- Restyle with `--ghost-*` custom properties, `data-part` and `data-state`, not
  with internal class names. `get-component` lists them with `--detail styling`.

## 4. Check

Run the app's type check and lint, such as `npx vue-tsc --noEmit` and
`npx eslint .`. With `@ghostvue/eslint-plugin`, fix `ghostvue/*` errors instead
of turning the rules off. Then use the result with the keyboard: Tab, Enter,
Escape and the arrow keys.
