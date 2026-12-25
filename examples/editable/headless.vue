<script setup lang="ts">
import { ref } from 'vue'

import { GhostEditable } from '@ghostvue/vue'

const nickname = ref('')
</script>

<template>
  <GhostEditable
    v-model="nickname"
    class="nickname"
    label="Nickname"
    placeholder="Add a nickname"
    autocomplete="nickname"
  >
    <template #display="{ value }">@{{ value }}</template>
  </GhostEditable>
</template>

<style scoped>
.nickname :deep([data-part='trigger']),
.nickname :deep([data-part='input']) {
  background: none;
  border: 0;
  border-block-end: 2px dashed currentColor;
  color: inherit;
  font: inherit;
  min-block-size: 2rem;
  padding: 0;
}

.nickname :deep([data-part='input']) {
  border-block-end-style: solid;
}
</style>
