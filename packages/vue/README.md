# @ghostvue/vue

Headless, accessible Vue 3 components and `useGhost*` composables. Components
handle behavior, ARIA, IDs, and keyboard support and ship no CSS: style them
with your own classes or through their `ghost-*` classes and `data-part` /
`data-state` hooks. For a styled default, add
[`@ghostvue/themes`](https://www.npmjs.com/package/@ghostvue/themes).

## Install

```bash
pnpm add @ghostvue/vue
```

Vue `^3.5.30` is a peer dependency.

## Usage

A settings form: `GhostForm` validates with your schema, each `GhostField`
wires its label, control, and error message together (`id`, `aria-invalid`,
`aria-describedby`), and the submit button reports progress while the request
runs. No plugin or `app.use()` call is needed; import components where you use
them. The schema here uses Zod 4 (`pnpm add zod`).

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { z } from 'zod'
import {
  GhostButton,
  GhostCheckbox,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostForm,
  GhostInput,
  type GhostFormSubmitPayload,
} from '@ghostvue/vue'

// Any Standard Schema validator works: Zod, Valibot, ArkType, Yup.
const schema = z.object({
  email: z.email('Enter a valid email address.'),
  digest: z.boolean(),
})

const values = reactive({ email: '', digest: true })

function save({
  output,
  waitUntil,
}: GhostFormSubmitPayload<z.output<typeof schema>, typeof values>): void {
  // Runs only after validation passes. The button stays busy until the
  // request settles.
  waitUntil(
    fetch('/api/settings', { method: 'PUT', body: JSON.stringify(output) }),
  )
}
</script>

<template>
  <GhostForm
    v-slot="{ isSubmitting }"
    :schema="schema"
    :values="values"
    @submit="save"
  >
    <GhostField name="email" required>
      <GhostFieldLabel>Email</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput v-bind="field" v-model="values.email" type="email" />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>

    <GhostField name="digest">
      <GhostFieldLabel associate="wrap">
        <GhostFieldControl v-slot="field">
          <GhostCheckbox v-bind="field" v-model="values.digest" />
        </GhostFieldControl>
        Email me a weekly digest
      </GhostFieldLabel>
    </GhostField>

    <GhostButton type="submit" :loading="isSubmitting">Save</GhostButton>
  </GhostForm>
</template>
```

On an invalid submit the email input gets `aria-invalid="true"`, the error
text appears and is announced, and focus moves to the input. The components
ship no CSS, so style them through their classes and state attributes:

```css
.ghost-input[aria-invalid='true'] {
  border-color: crimson;
}
.ghost-field [data-part='error'] {
  color: crimson;
}
.ghost-button[data-state='loading'] {
  opacity: 0.6;
}
```

For styled components instead, install `@ghostvue/themes`, import one theme
stylesheet, and import the same component names from `@ghostvue/themes`. Its
README shows the setup.

`@ghostvue/vue/resolver` exports `GhostVueResolver()` for
`unplugin-vue-components` and `ghostVueImports` for `unplugin-auto-import`, and `@ghostvue/vue/manifest.json` is a
machine-readable collection of the component contracts.

## Documentation

[ghostvue.dev](https://ghostvue.dev): see
[Getting started](https://ghostvue.dev/getting-started) and the
[component docs](https://ghostvue.dev/components/).
