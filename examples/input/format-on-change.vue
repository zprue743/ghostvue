<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

/** Twelve letters or digits in groups of four, or null for anything else. */
function formatSerial(text: string): string | null {
  const plain = text.replace(/[\s-]/g, '').toUpperCase()
  if (!/^[A-Z0-9]{12}$/.test(plain)) return null
  return `${plain.slice(0, 4)}-${plain.slice(4, 8)}-${plain.slice(8)}`
}

const serial = ref('')
const registered = ref('')
// Errors wait until the reader leaves the field, then follow the text.
const checked = ref(false)

const formatted = computed(() => formatSerial(serial.value))
const invalid = computed(() => checked.value && formatted.value === null)

// `change` fires on leaving the field and on Enter, never while typing.
function format(): void {
  checked.value = true
  if (formatted.value !== null) serial.value = formatted.value
}

async function register(event: SubmitEvent): Promise<void> {
  // Read the form now: `currentTarget` is cleared once the handler returns.
  const form = event.currentTarget
  format()
  if (formatted.value === null) {
    registered.value = ''
    // `aria-invalid` lands on the next render, so wait before looking for it.
    await nextTick()
    if (form instanceof HTMLFormElement)
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }
  registered.value = `Registered ${formatted.value}.`
}
</script>

<template>
  <form class="register-sensor" novalidate @submit.prevent="register">
    <GhostField :invalid>
      <GhostFieldLabel>Serial number</GhostFieldLabel>
      <GhostFieldDescription>
        12 letters and digits from the label on the sensor. Spaces and dashes
        are fine.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostInput
          v-bind="field"
          v-model="serial"
          name="serial"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          block
          @change="format"
        />
      </GhostFieldControl>
      <GhostFieldError v-if="invalid">
        Enter all 12 letters and digits, like AB12-CD34-EF56.
      </GhostFieldError>
    </GhostField>
    <div class="register-sensor__actions">
      <GhostButton type="submit">Register sensor</GhostButton>
      <p class="register-sensor__status" role="status">{{ registered }}</p>
    </div>
  </form>
</template>

<style scoped>
.register-sensor {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 24rem;
  min-inline-size: 0;
}

.register-sensor__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.register-sensor__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
