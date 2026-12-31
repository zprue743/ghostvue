<script setup lang="ts">
import { useGhostTextarea } from '@ghostvue/vue'

const { rootProps } = useGhostTextarea({ defaultValue: 'Composable host.' })
</script>

<template>
  <div class="textarea-demo">
    <label for="composable-notes">Notes</label>
    <textarea id="composable-notes" v-bind="rootProps" />
  </div>
</template>

<style scoped>
.textarea-demo {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
}
</style>
