<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostInput,
  GhostToggleGroup,
  GhostToggleGroupItem,
} from '@ghostvue/themes'

const formats = ref<string[]>(['bold'])
const reply = ref('')
</script>

<template>
  <!--
    A compact reply bar: the toggle group, input and button all take
    size="sm", so the row keeps one height.
  -->
  <div class="reply-bar">
    <GhostToggleGroup
      v-model="formats"
      type="multiple"
      size="sm"
      aria-label="Reply formatting"
    >
      <GhostToggleGroupItem value="bold">Bold</GhostToggleGroupItem>
      <GhostToggleGroupItem value="italic">Italic</GhostToggleGroupItem>
      <GhostToggleGroupItem value="code">Code</GhostToggleGroupItem>
    </GhostToggleGroup>
    <GhostInput
      v-model="reply"
      size="sm"
      aria-label="Reply"
      placeholder="Write a reply"
    />
    <GhostButton size="sm">Send</GhostButton>
  </div>
</template>

<style scoped>
.reply-bar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
