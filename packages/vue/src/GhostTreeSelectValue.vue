<script setup lang="ts">
import { inject, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostTreeSelectContextKey,
  type GhostTreeSelectPartExposed,
} from './ghost-tree-select'
import { treeSelectPath } from './tree-select-view'

defineProps</* @vue-ignore */ GhostHostAttributes<'span'>>()

const injected = inject(ghostTreeSelectContextKey)
if (!injected) {
  throw new Error('GhostTreeSelectValue must be used inside GhostTreeSelect')
}
const { value, chosen, chosenLabel, slots, placeholder: emptyText } = injected

const element = useTemplateRef<HTMLElement>('element')

/** Renders the `value` slot of the root, or the label. */
const Choice = () =>
  value.value === undefined
    ? emptyText.value
    : (slots().value?.({
        item: chosen.value?.item,
        value: value.value,
        path: treeSelectPath(chosen.value),
      }) ?? chosenLabel.value)

defineExpose<GhostTreeSelectPartExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <span
    ref="element"
    class="ghost-tree-select-value"
    data-part="value"
    :data-state="value === undefined ? undefined : 'checked'"
    :data-placeholder="value === undefined ? '' : undefined"
  >
    <Choice />
  </span>
</template>
