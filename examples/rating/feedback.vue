<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostRating } from '@ghostvue/themes'

const score = ref<number | null>(null)
const sent = ref('')

function send(event: Event): void {
  const data = new FormData(event.target as HTMLFormElement)
  sent.value = `Sent: ${data.get('score') as string} out of 5.`
}
</script>

<template>
  <form class="rating-feedback" @submit.prevent="send" @reset="sent = ''">
    <span id="support-rating">How was our support?</span>
    <GhostRating
      v-model="score"
      name="score"
      required
      aria-labelledby="support-rating"
    />
    <div class="actions">
      <GhostButton type="submit" size="sm">Send feedback</GhostButton>
      <GhostButton type="reset" size="sm" variant="outline">Reset</GhostButton>
    </div>
    <p role="status">{{ sent }}</p>
  </form>
</template>

<style scoped>
.rating-feedback {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.actions {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.rating-feedback p {
  margin: 0;
  min-block-size: 1lh;
}
</style>
