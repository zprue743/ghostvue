# GhostToggleGroup

`GhostToggleGroup` groups toggle buttons that share `aria-pressed` state for
single-choice or multi-choice toolbars—table density pickers, layout switches,
and formatting controls. It is **not** a radio group: a pressed item in single
mode can be toggled off. Keyboard arrow keys rove among items via
`useRovingFocus`; selection uses `useControllableState`.

See the [specification](/specs/toggle-group) for the accessibility contract.

<GhostExample id="toggle-group/editor-toolbar" />

The announcement composer pairs a `multiple` formatting `GhostToggleGroup`
with a `single` alignment `GhostToggleGroup`, updating the live preview text.

## Examples

### Single selection

Use the composer's **Text alignment** group when only one option can be active.
Press the selected option again to clear it. The preview aligns to the start
when the group has no selection.

### Multiple selection

Use the **Text formatting** group when choices can coexist. Move focus from
**Bold** to **Italic** with `ArrowRight`. Press `Space` to toggle the
focused format while preserving the other active formats.

### Themed segmented control

<GhostExample id="toggle-group/themed" />

### Size {#size}

<GhostExample id="toggle-group/size" />

Set `size` to `sm`, `md` (the default) or `lg` on the themed root to match a
`GhostButton` or `GhostInput` of the same size. The track takes its height from
`control.size.<size>`, its label size and item padding follow, and every item
uses the root size. Each density changes those tokens, and on touch screens
every size keeps a 44px item.

### Vertical

<GhostExample id="toggle-group/vertical" />

Set `orientation="vertical"` to stack the items. ArrowDown and ArrowUp move
focus, and ArrowLeft and ArrowRight are ignored. The root renders
`data-orientation="vertical"` for styling and no `aria-orientation`, which ARIA
does not allow on `role="group"`.

## Usage

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { GhostToggleGroup, GhostToggleGroupItem } from '@ghostvue/themes'

const layout = ref<'list' | 'grid' | undefined>('list')
</script>

<template>
  <GhostToggleGroup v-model="layout" aria-label="Layout">
    <GhostToggleGroupItem value="list">List</GhostToggleGroupItem>
    <GhostToggleGroupItem value="grid">Grid</GhostToggleGroupItem>
  </GhostToggleGroup>
</template>
```

Label the group with `aria-label` or `aria-labelledby`. Each item is named by its
slot content or `aria-label`.

### Model type {#model-type}

The `v-model` type follows `type` and the values in use:

| `type`     | `update:modelValue`  | Bind to                                |
| ---------- | -------------------- | -------------------------------------- |
| `single`   | `Value \| undefined` | `ref<'list' \| 'grid' \| undefined>()` |
| `multiple` | `Value[]`            | `ref<('bold' \| 'italic')[]>([])`      |

A plain `ref<string | undefined>` or `ref<string[]>` works too. The items' `value`
stays a `string`: a value outside your union is not an error in the template.
The type is exported as `GhostToggleGroupModelValue<Type, Value>`.

## Advanced: headless composition

Use the parts from `@ghostvue/vue` when your application supplies the layout
and pressed styles. These previews keep the same single and multiple selection
behavior.

<GhostExample id="toggle-group/basic" />

<GhostExample id="toggle-group/multiple" />

## API

### `GhostToggleGroup`

<!-- @generated docs-api:vue/ghost-toggle-group begin -->

<!-- Source: packages/vue/manifests/ghost-toggle-group.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                                            | Default        | Description                                                                                                |
| -------------- | ----------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------- |
| `as`           | `GhostToggleGroupElement`                       | `"div"`        | Root host element.                                                                                         |
| `defaultValue` | `readonly string[] \| string`                   | —              | Initial selection when `modelValue` is omitted.                                                            |
| `dir`          | `'ltr' \| 'rtl'`                                | —              | Explicit text direction for horizontal arrow keys. When omitted, they follow the computed CSS `direction`. |
| `disabled`     | `boolean`                                       | `false`        | Disables every item.                                                                                       |
| `modelValue`   | `readonly Value[] \| Value`                     | —              | Controlled selection; shape follows `type`.                                                                |
| `orientation`  | `'horizontal' \| 'vertical'`                    | `"horizontal"` | Arrow-key roving layout.                                                                                   |
| `type`         | `GhostToggleGroupType` `'multiple' \| 'single'` | `"single"`     | `single` presses at most one item, `multiple` any number. Sets the `update:modelValue` payload.            |

| Slot      | Slot props | Description         |
| --------- | ---------- | ------------------- |
| `default` | —          | Toggle group items. |

<!-- @generated docs-api:vue/ghost-toggle-group end -->

<!-- @generated docs-api:themes/ghost-toggle-group begin -->

<!-- Source: packages/themes/manifests/ghost-toggle-group.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostToggleGroup` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                                                                                                                                                                |
| ------ | ---------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Track height, label size, and item padding from `control.size.<size>`, matching a GhostButton or GhostInput of the same size. Items take the root size. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-toggle-group end -->

**Emits:** `update:modelValue` with one value or `undefined` for `single`, and
an array for `multiple`. See [Model type](#model-type).

**Exposed:** `{ element, focus(), blur() }`. Type a template ref with
`GhostToggleGroupExposed`.

### `GhostToggleGroupItem`

<!-- @generated docs-api:vue/ghost-toggle-group-item begin -->

<!-- Source: packages/vue/manifests/ghost-toggle-group-item.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                                     | Default    | Description                                       |
| ---------- | ---------------------------------------- | ---------- | ------------------------------------------------- |
| `as`       | `GhostToggleGroupItemElement \| TTarget` | `"button"` | Tag name or component for the toggle control.     |
| `disabled` | `boolean`                                | `false`    | Disables toggling and roving focus for this item. |
| `value`    | `string`                                 | Required   | Stable value for this item in the group model.    |

| Slot      | Slot props | Description                                                                            |
| --------- | ---------- | -------------------------------------------------------------------------------------- |
| `default` | —          | Visible item label, which also names the button; icon-only items need an `aria-label`. |

<!-- @generated docs-api:vue/ghost-toggle-group-item end -->

**Exposed:** `{ element, focus(), blur() }`.

### Stable styling hooks

- Classes: `ghost-toggle-group`, `ghost-toggle-group-item`
- Attributes: `data-ghost-toggle-group`, `data-ghost-toggle-group-value`,
  `data-part`, `data-state` (`on` / `off`), `data-orientation`
  (`horizontal` / `vertical`, always present on the root)

Themed styles ship from `@ghostvue/themes` (`GhostToggleGroup`,
`GhostToggleGroupItem`).

<!-- @generated docs-api:styling/ghost-toggle-group begin -->

<!-- Source: styling in packages/vue/manifests/ghost-toggle-group.manifest.json, packages/vue/manifests/ghost-toggle-group-item.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component              | Hook                                         | Description                                                                                                                            |
| ---------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostToggleGroup`     | `data-part="root"`                           | Group host with role=group; carries aria-disabled="true" while the whole group is disabled.                                            |
| `GhostToggleGroup`     | `data-orientation`: `horizontal`, `vertical` | Resolved orientation on the root. Always present. The root renders no `aria-orientation`, which ARIA does not allow on `role="group"`. |
| `GhostToggleGroupItem` | `data-part="item"`                           | Toggle button control.                                                                                                                 |
| `GhostToggleGroupItem` | `data-state="on"`                            | Pressed (aria-pressed true).                                                                                                           |
| `GhostToggleGroupItem` | `data-state="off"`                           | Not pressed.                                                                                                                           |

The components on this page also set `[aria-pressed]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-toggle-group end -->

## Accessibility

- Root: `role="group"` with an accessible name.
- Items: native `button` (default) with `aria-pressed="true" | "false"`.
- Arrow keys move focus among enabled items; `Home` / `End` jump to ends.
- Tab enters the group at the primary pressed item (or the first item).

Do not use `radiogroup` semantics for exclusive layout pickers when deselection
should be allowed; use `GhostRadioGroup` when a permanent single choice is
required.
