# ESLint plugin

`@ghostvue/eslint-plugin` checks how Vue templates use GhostVue components. It
compares each usage against the component manifests that also drive the
[API reference](/reference/) and the
[component docs](../components/index.md), so people and coding agents get the
same contract in the editor that the docs describe.

The rules report only what the manifest proves wrong, and they skip anything
they cannot resolve statically.

| Rule                                                           | Reports                                                                                       |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| [`ghostvue/no-unknown-props`](#no-unknown-props)               | An attribute that is not a declared prop, an attribute of the rendered element, ARIA, or data |
| [`ghostvue/no-unknown-slots`](#no-unknown-slots)               | Slot content for a slot the component does not declare                                        |
| [`ghostvue/no-undeclared-v-model`](#no-undeclared-v-model)     | `v-model` or `v-model:name` that the component does not declare                               |
| [`ghostvue/no-unknown-events`](#no-unknown-events)             | A listener for an event that the component does not emit and no browser sends                 |
| [`ghostvue/no-invalid-literals`](#no-invalid-literals)         | A literal value that the type of the prop excludes                                            |
| [`ghostvue/no-deprecated`](#no-deprecated)                     | A deprecated component or prop                                                                |
| [`ghostvue/require-accessible-name`](#require-accessible-name) | A button without text or label, and a component that needs a label and has none               |

## Setup

Install the plugin next to ESLint and
[eslint-plugin-vue](https://eslint.vuejs.org/), whose flat configs set
`vue-eslint-parser` for `.vue` files. The GhostVue rules need that parser.

```bash
pnpm add -D @ghostvue/eslint-plugin eslint eslint-plugin-vue
```

```js
// eslint.config.js
import ghostvue from '@ghostvue/eslint-plugin'
import vue from 'eslint-plugin-vue'

export default [
  ...vue.configs['flat/recommended'],
  ghostvue.configs.recommended,
]
```

`configs.recommended` registers the plugin under the `ghostvue` namespace and
enables every rule for `**/*.vue`. All are errors except `no-deprecated`, which
warns, because deprecated API still works.

### Contract checks only

`flat/recommended` also turns on eslint-plugin-vue's style and formatting
rules. If your app already has its own formatting rules, or uses a formatter
such as Prettier, start from `flat/base` instead. It sets up
`vue-eslint-parser` for `.vue` files and enables no style rules, so the
GhostVue rules are the only new reports:

```js
// eslint.config.js
import ghostvue from '@ghostvue/eslint-plugin'
import vue from 'eslint-plugin-vue'

export default [
  // ...your existing config
  ...vue.configs['flat/base'],
  ghostvue.configs.recommended,
]
```

With this config, an undeclared prop is reported and nothing else in the file
is:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { GhostCollapsible } from '@ghostvue/themes'

const open = ref(false)
</script>

<template>
  <!-- Error: 'colour' is not a prop of GhostCollapsible from @ghostvue/themes. -->
  <GhostCollapsible v-model:open="open" colour="red">…</GhostCollapsible>
</template>
```

### Choose rules yourself

To pick rules yourself, register the plugin and set rules directly:

```js
export default [
  ...vue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    plugins: { ghostvue },
    rules: { 'ghostvue/no-unknown-props': 'warn' },
  },
]
```

The rules have no options. A `.vue` file that is not parsed by
`vue-eslint-parser` gets one error that names the missing parser instead of
passing silently.

### TypeScript

When `<script setup lang="ts">` uses type syntax, such as `ref<boolean>()` or
`defineProps<Props>()`, set the script parser to the TypeScript parser as
eslint-plugin-vue documents. This works with `flat/base` or
`flat/recommended`:

```js
// eslint.config.js
import ghostvue from '@ghostvue/eslint-plugin'
import vue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'

export default [
  ...vue.configs['flat/base'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  ghostvue.configs.recommended,
]
```

## Fixes and suggestions

Where a report has a likely correction, the message names it and your editor
offers it as a suggestion. `eslint --fix` applies only the two corrections with
one possible answer:

| Problem                                           | Correction                                   | Applied by           |
| ------------------------------------------------- | -------------------------------------------- | -------------------- |
| `loading="false"` on a `boolean` or number prop   | `:loading="false"`                           | `eslint --fix`       |
| `@keyDown`                                        | `@keydown`                                   | `eslint --fix`       |
| A misspelled prop, slot, event, model or value    | The closest declared name, such as `variant` | You, as a suggestion |
| `v-model` on a component with one model, `open`   | `v-model:open`                               | You, as a suggestion |
| A themed prop on a component from `@ghostvue/vue` | The same import from `@ghostvue/themes`      | You, as a suggestion |

A fix changes what the app does: `loading="false"` shows the loading state
today, and `@keyDown` never fires. Look through the changes after a first
`eslint --fix`.

A correction replaces only the name or the value. Expressions, modifiers and
other imports stay as they are. Nothing is offered when two names are equally
close, or when the element already has the prop, slot, model or listener that
was probably meant.

## How components are resolved

A tag is checked only when it resolves to a component export that has a
manifest:

- Imports in a `<script setup>` SFC from `@ghostvue/vue` or `@ghostvue/themes`,
  including aliases (`import { GhostButton as Btn }`) and namespace imports
  (`<Ghost.GhostButton>`). Imports from `@ghostvue/themes/components` (the
  [opt-in theme CSS](../themes/default.md#opt-in-theme-css) entry) use the
  themed contracts and are reported as `@ghostvue/themes`.
- Tags written as the import name, in kebab case (`<ghost-button>`), or in
  PascalCase, matching how Vue's `<script setup>` compiler resolves them.
- The package you import from decides the contract. Themed components accept
  their own visual props (such as `variant` on `GhostButton`) plus the
  headless props, slots, and models they forward. The headless component from
  `@ghostvue/vue` does not accept themed-only props.
- Themed compound parts without their own themed manifest, such as
  `GhostTabsTrigger`, `GhostCollapsibleTrigger`, or `GhostComboboxOption`, use
  the headless manifest they forward to. Diagnostics still name the package
  you imported from. Only names that `@ghostvue/themes` publicly exports
  resolve this way, so a Vue-only component such as `GhostPortal` is not
  treated as a themed import.

These usages are never checked, because they carry no static evidence:

- Components from other packages or local files, and globally registered or
  Options API (`components: {}`) registrations.
- `<component :is>`, lowercase tags without a hyphen (Vue treats them as
  native elements), and type-only imports.
- Exports without a manifest in either package, such as composables and
  helpers.

## no-unknown-props

Reports a static attribute or `v-bind:name` on a resolved component when the
name is not a declared prop and is not an attribute of the element the
component renders.

```vue
<script setup lang="ts">
import { GhostButton } from '@ghostvue/vue'
</script>

<template>
  <!-- Error: 'variant' is a themed prop; import GhostButton from @ghostvue/themes. -->
  <GhostButton variant="soft">Save</GhostButton>

  <!-- Error: the <button> it renders has no 'checked' attribute. -->
  <GhostButton checked>Save</GhostButton>

  <!-- OK: declared prop, native, ARIA, data, and listener attributes. -->
  <GhostButton
    type="submit"
    id="save"
    aria-describedby="hint"
    data-test="save"
    @click="save"
  >
    Save
  </GhostButton>
</template>
```

Allowed without a matching prop:

- Global HTML attributes (`id`, `tabindex`, `title`, and so on), in kebab or
  camel case.
- Attributes of the element that gets them, such as `placeholder` on
  `GhostInput`. The element comes from the [host
  record](../architecture/component-manifest.md#behavior) of the component, or
  from a static `as` tag: `<GhostLink as="button" type="button">` is checked as
  a `<button>`.
- Any HTML and common SVG attribute name when the element is not known. That is
  the case when it depends on props, as for `GhostSeparator`, when an inner
  part gets the attributes, as for `GhostNumberInput`, and when `v-bind="attrs"`
  or `:[name]` could set `as`.
- `aria-*` (and `ariaLabel` style) and `data-*` attributes.
- `class`, `style`, `key`, `ref`, and listener bindings such as `:onClick`.

Skipped: `v-bind="object"` spreads, dynamic arguments (`:[name]`),
`.prop`/`.attr` bindings, and every attribute on an element with a bound `:as`
or an `as` that names a component, such as `as="RouterLink"`. The rendered
component may accept those attributes as props.

A prop that only the themed component has gets its own message, which names
`@ghostvue/themes` as the package to import from.

The rule does not check values. [`no-invalid-literals`](#no-invalid-literals)
checks literal ones; use `vue-tsc` for the rest.

## no-unknown-slots

Reports slot content for a slot the component does not declare: `#name` or
`v-slot:name` on a child `<template>` or on the component itself, and implicit
default content (text, interpolations, or elements) when the component has no
default slot.

```vue
<script setup lang="ts">
import { GhostCard, GhostInput } from '@ghostvue/vue'
</script>

<template>
  <GhostCard>
    <!-- Error: GhostCard declares default, footer, and header. -->
    <template #heading>Title</template>
  </GhostCard>

  <!-- Error: GhostInput has no default slot. -->
  <GhostInput>Email</GhostInput>
</template>
```

Whitespace and comments are not content. Dynamic slot names (`#[name]`) are
skipped, and slot props are not checked. `GhostDataTableTable` and
`GhostDataTablePreset` are skipped too: their slot names are your column ids,
so vue-tsc checks them instead.

## no-undeclared-v-model

Reports `v-model` (the `modelValue` prop) or `v-model:name` when the component
does not declare that model.

```vue
<script setup lang="ts">
import { GhostDialog } from '@ghostvue/themes'
</script>

<template>
  <!-- Error: GhostDialog declares v-model:open, not v-model. -->
  <GhostDialog v-model="isOpen" />

  <!-- OK -->
  <GhostDialog v-model:open="isOpen" />
</template>
```

Dynamic arguments (`v-model:[name]`) are skipped. Modifiers and value types
are not checked.

## no-unknown-events

Reports `@name` when the component does not emit that event and no browser
sends it. A listener for an event that a component does not declare goes to the
element it renders, so native events such as `@click` are always accepted.

```vue
<script setup lang="ts">
import { GhostButton, GhostDialog } from '@ghostvue/themes'
</script>

<template>
  <!-- Error: GhostDialog emits update:open. -->
  <GhostDialog @open-change="save" />

  <!-- Error: native event names are lowercase, so this never fires. -->
  <GhostButton @keyDown="save">Save</GhostButton>

  <!-- OK -->
  <GhostDialog @update:open="save" />
  <GhostButton @click="save" @keydown.enter="save">Save</GhostButton>
</template>
```

Camel case and kebab case are the same event, as in Vue. Skipped:
`v-on="object"`, dynamic names (`@[name]`), `@vue:mounted` and the other vnode
hooks, and an element whose `as` is bound, names a component or can come from
a `v-bind` spread. If you listen for a custom DOM event that bubbles up from
your own content, put the listener on that content or disable the rule for the
line.

## no-invalid-literals

Reports a value written in the template that the type of the prop excludes.

```vue
<script setup lang="ts">
import { GhostButton, GhostProgress } from '@ghostvue/themes'
</script>

<template>
  <!-- Error: accepted are 'solid', 'soft', 'outline' and 'ghost'. -->
  <GhostButton variant="primary">Save</GhostButton>

  <!-- Error: this passes the string "false", which disables the button. -->
  <GhostButton disabled="false">Save</GhostButton>

  <!-- Error: this passes the string "50". Write :max="50". -->
  <GhostProgress max="50" aria-label="Upload" />

  <!-- OK -->
  <GhostButton variant="soft" :disabled="false">Save</GhostButton>
</template>
```

It checks props whose type consists of literals, `boolean` and `number`, also
through a named type such as `GhostButtonType` or the `Placement` of an overlay. The value has to be in the
template itself: `size="lg"`, `:size="'lg'"` or `:loading="true"`. Variables,
conditions, template strings with expressions, `null`, `undefined` and spreads
are left to `vue-tsc`.

## no-deprecated

Reports a component whose manifest status is `deprecated`, and a deprecated
prop set as an attribute, with `v-bind:name` or with `v-model:name`. The
message quotes the description from the manifest, which names the replacement.
See the [deprecation process](../standards/component-stability.md#deprecation).

This version of GhostVue deprecates nothing, so the rule reports nothing until
a release does.

## require-accessible-name

Reports a button that a screen reader can announce only as "button", and a
component that needs a label and has none.

```vue
<script setup lang="ts">
import { GhostButton, GhostMeter } from '@ghostvue/themes'
</script>

<template>
  <!-- Error: nothing names this button. -->
  <GhostButton icon-only><svg viewBox="0 0 16 16" /></GhostButton>

  <!-- Error: "94%" of what? -->
  <GhostMeter :value="94" />

  <!-- OK -->
  <GhostButton icon-only aria-label="Save">
    <svg viewBox="0 0 16 16" />
  </GhostButton>
  <GhostMeter :value="94" aria-label="Disk space used" />
</template>
```

- **Buttons:** `GhostButton`, and `GhostCopyButton` with `icon-only`. Text,
  `aria-label`, `aria-labelledby`, `title`, the `alt` of an image and a
  `<label>` around the button count as a name. Content with
  `aria-hidden="true"` does not.
- **Components that need `aria-label` or `aria-labelledby`:**
  `GhostAvatarGroup`, `GhostBoard`, `GhostCarousel`, `GhostDataGrid`,
  `GhostGantt`, `GhostListbox`, `GhostMeter`, `GhostQueryBuilder`,
  `GhostScheduler`, `GhostSplitterHandle` and `GhostTagGroup`. They also log a
  [development warning](../warnings.md) at runtime.

The rule stays silent when something it cannot read may supply the name: a
`v-bind` spread, a dynamic argument, an expression, a `<slot>`, `v-html`,
`:textContent`, a button with an `id` that a `<label for>` can point to, or a
component in the button other than `GhostIcon`.
`<GhostButton icon-only><SaveIcon /></GhostButton>` is therefore not reported, because `SaveIcon` may render its own text. The
development warning [`GHOST161`](../warnings.md#ghost161) covers that case.

## Limitations

- **Static evidence only.** The rules never report a name they cannot
  resolve. A missing report is not proof that a usage is correct.
- **No type checking.** Apart from literals in the template, prop values, slot
  props, model types and event payloads belong to `vue-tsc`.
- **Not an accessibility check.** `require-accessible-name` finds names that are
  missing in the template. It does not judge whether a name is good, and it
  does not check other requirements. Follow each component's accessibility
  section in the [component docs](../components/index.md).
- **Contract source.** Contracts are compiled from the manifests at build time,
  so a plugin version describes the components released with it. Keep
  `@ghostvue/eslint-plugin` on the same version as `@ghostvue/vue` and
  `@ghostvue/themes`.

Each diagnostic names the component, the package it was imported from, the
accepted props, slots, models, events or values where there are any, and links
to that component's docs page.
