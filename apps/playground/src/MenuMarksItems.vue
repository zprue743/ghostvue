<script setup lang="ts">
import { ref } from 'vue'

import type { MenuMarksKind } from './menu-marks-parts'

/* The items of one menu in MenuMarks.vue: every mark and each way to set it. */
defineProps<{ kind: MenuMarksKind }>()

const wrap = ref(false)
const pinned = ref(true)
const nested = ref(true)
const size = ref('small')

/** Choosing a radio item would close the menu. */
function keepOpen(_value: string, event: Event): void {
  event.preventDefault()
}
</script>

<template>
  <component :is="kind.checkboxItem" v-model:checked="wrap">
    Wrap lines
  </component>
  <component :is="kind.checkboxItem" checked disabled>Locked</component>
  <component :is="kind.checkboxItem" v-model:checked="pinned">
    <span data-part="item-indicator" aria-hidden="true">P</span>
    Own mark
  </component>
  <component :is="kind.checkboxItem" v-model:checked="nested">
    <span><span data-part="item-indicator" aria-hidden="true" />Nested</span>
  </component>
  <component :is="kind.radioGroup" v-model="size" aria-label="Size">
    <component :is="kind.radioItem" value="small" @select="keepOpen">
      Small
    </component>
    <component :is="kind.radioItem" value="large" @select="keepOpen">
      Large
    </component>
  </component>
  <component :is="kind.item">
    <span data-part="item-indicator" aria-hidden="true" />
    Lined up
  </component>
  <component :is="kind.item">Rename</component>
  <component :is="kind.item" tone="danger">Delete</component>
  <component :is="kind.item" tone="danger" disabled>Delete all</component>
</template>
