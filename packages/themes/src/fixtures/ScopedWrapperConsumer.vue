<script setup lang="ts">
// A consumer's scoped template: each wrapper gets a class that a scoped rule
// in this file would target. Compiled by @vitejs/plugin-vue, so the scope id
// comes from the real SFC pipeline, not a hand-set `__scopeId`.
import { GhostButton } from '../ghost-button'
import { GhostRadioGroup } from '../ghost-radio-group'
import { GhostTable } from '../ghost-table'
</script>

<template>
  <div class="layout">
    <GhostRadioGroup class="plans" name="plan" />
    <GhostButton class="save">Save</GhostButton>
    <GhostTable class="grid" />
  </div>
</template>

<style scoped>
.plans,
.save,
.grid {
  gap: 0;
}
</style>
