<script setup lang="ts">
import { ref } from 'vue'

import { GhostEditable, type GhostEditableSize } from '../src/components'

const title = ref('Q3 launch')
const editing = ref(false)
const size: GhostEditableSize = 'lg'
</script>

<template>
  <GhostEditable
    v-model="title"
    v-model:editing="editing"
    label="Title"
    :size="size"
    block
    maxlength="80"
    @cancel="({ draft }) => draft.trim()"
  >
    <template #display="{ value }">{{ value.toUpperCase() }}</template>
  </GhostEditable>
  <!-- @vue-expect-error The field has three sizes. -->
  <GhostEditable label="Title" size="xl" />
</template>
