<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostPinInput,
  type GhostPinInputExposed,
} from '@ghostvue/themes'

const code = ref('')
const status = ref<'idle' | 'checking' | 'wrong' | 'done'>('idle')
const pin = useTemplateRef<GhostPinInputExposed>('pin')

/** Stands in for the request to your server. */
async function isRightCode(value: string): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 600))
  return value === '123456'
}

async function check(value: string): Promise<void> {
  status.value = 'checking'
  if (await isRightCode(value)) {
    status.value = 'done'
    return
  }
  status.value = 'wrong'
  await nextTick()
  pin.value?.clear()
}
</script>

<template>
  <div class="wrong-code">
    <GhostField :invalid="status === 'wrong'">
      <GhostFieldLabel>Code from your app</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPinInput
          v-bind="field"
          ref="pin"
          v-model="code"
          :readonly="status === 'checking' || status === 'done'"
          @complete="check"
        />
      </GhostFieldControl>
      <GhostFieldDescription>
        The 6 digits are checked when the last one is entered. The right code is
        123456.
      </GhostFieldDescription>
      <GhostFieldError>That code is wrong. Enter a new one.</GhostFieldError>
    </GhostField>
    <p class="wrong-code__message" role="status">
      <template v-if="status === 'checking'">Checking the code…</template>
      <template v-else-if="status === 'done'">The code is right.</template>
    </p>
  </div>
</template>

<style scoped>
.wrong-code {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  max-inline-size: 24rem;
  min-inline-size: 0;
}

.wrong-code__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  min-block-size: 1lh;
}
</style>
