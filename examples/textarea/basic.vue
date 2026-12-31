<script setup lang="ts">
import { ref } from 'vue'

import { GhostTextarea } from '@ghostvue/vue'

const notes = ref('Ship the notes field.')
</script>

<template>
  <div class="textarea-demo">
    <label for="notes">Notes</label>
    <GhostTextarea id="notes" v-model="notes" name="notes" />
  </div>
</template>

<style scoped>
.textarea-demo {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
}
</style>
