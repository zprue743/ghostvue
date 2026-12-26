<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostIcon,
  GhostInput,
  GhostInputGroup,
  GhostInputGroupText,
} from '@ghostvue/themes'

const host = ref('status.example.com')
const message = ref('')

async function copy(): Promise<void> {
  const address = `https://${host.value}`
  try {
    await navigator.clipboard.writeText(address)
    message.value = `Copied ${address}`
  } catch {
    message.value = 'Copying is blocked. Select the address and copy it.'
  }
}
</script>

<template>
  <div class="site-address">
    <GhostField>
      <GhostFieldLabel>Status page</GhostFieldLabel>
      <GhostFieldDescription>
        Use a domain that points to your account.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field" block>
          <GhostInputGroupText>https://</GhostInputGroupText>
          <GhostInput
            v-bind="control"
            v-model="host"
            name="host"
            inputmode="url"
            autocomplete="off"
            spellcheck="false"
          />
          <GhostButton
            variant="ghost"
            tone="neutral"
            size="sm"
            icon-only
            aria-label="Copy address"
            @click="copy"
          >
            <GhostIcon :path="['M9 9h11v11H9z', 'M5 15H4V4h11v1']" />
          </GhostButton>
        </GhostInputGroup>
      </GhostFieldControl>
    </GhostField>
    <p class="site-address__message" role="status">{{ message }}</p>
  </div>
</template>

<style scoped>
.site-address {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 24rem;
  min-inline-size: 0;
}

.site-address__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  overflow-wrap: anywhere;
}

/* No gap below the field until there is a message to read. */
.site-address__message:empty {
  position: absolute;
}
</style>
