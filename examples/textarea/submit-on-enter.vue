<script setup lang="ts">
import { ref, useId } from 'vue'

import { GhostButton, GhostTextarea } from '@ghostvue/themes'

const hintId = useId()
const draft = ref('')
const sending = ref(false)
const sent = ref<string[]>([])

function send(): void {
  const text = draft.value.trim()
  // Submitting is the form's decision: an empty draft does nothing.
  if (!text || sending.value) return
  // Read-only while the request is in flight, so a second Enter cannot resend.
  sending.value = true
  setTimeout(() => {
    sent.value.push(text)
    draft.value = ''
    sending.value = false
  }, 400)
}
</script>

<template>
  <form class="composer" @submit.prevent="send">
    <ul v-if="sent.length" class="composer__sent" aria-label="Sent comments">
      <li v-for="(comment, index) in sent" :key="index">{{ comment }}</li>
    </ul>
    <div class="composer__row">
      <GhostTextarea
        v-model="draft"
        submit-on-enter
        auto-resize
        :rows="1"
        :max-rows="6"
        :readonly="sending"
        enterkeyhint="send"
        aria-label="Comment"
        :aria-describedby="hintId"
      />
      <GhostButton type="submit" :loading="sending">Send</GhostButton>
    </div>
    <p :id="hintId" class="composer__hint">
      Enter to send, Shift+Enter for a new line
    </p>
  </form>
</template>

<style scoped>
.composer {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  margin: 0;
  max-inline-size: 32rem;
}

.composer__row {
  align-items: end;
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr) auto;
}

.composer__sent {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  margin: 0;
  padding-inline-start: 1.25rem;
  white-space: pre-wrap;
}

.composer__hint {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
