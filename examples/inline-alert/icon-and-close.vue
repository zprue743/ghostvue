<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostIcon,
  GhostInlineAlert,
  type GhostButtonExposed,
} from '@ghostvue/themes'

const warning = ['M12 4 2.5 20h19L12 4Z', 'M12 10v4', 'M12 17h.01']
const megaphone = ['M4 10v4h3l9 5V5L7 10H4Z', 'M19.5 9.5a4 4 0 0 1 0 5']
const close = 'M6 6l12 12M18 6 6 18'

const showStorage = ref(true)
const showExports = ref(true)
const status = ref('')
const restoreButton = useTemplateRef<GhostButtonExposed>('restoreButton')

// The alert does not hide itself, so the app also decides where focus goes
// when the pressed button disappears.
async function dismiss(notice: 'storage' | 'exports'): Promise<void> {
  if (notice === 'storage') showStorage.value = false
  else showExports.value = false
  status.value = 'Notice dismissed.'
  await nextTick()
  restoreButton.value?.focus()
}

function restore(): void {
  showStorage.value = true
  showExports.value = true
  status.value = 'Notices restored.'
}
</script>

<template>
  <div class="notices">
    <GhostInlineAlert v-if="showStorage" :heading-level="2" tone="warning">
      <template #icon><GhostIcon :path="warning" /></template>
      <template #title>You have used 90% of your storage</template>
      <template #message>
        New uploads stop when the workspace reaches 50 GB.
      </template>
      <template #actions>
        <GhostButton
          size="sm"
          variant="outline"
          @click="status = 'Upgrade requested.'"
        >
          Upgrade
        </GhostButton>
        <GhostButton
          data-part="close"
          icon-only
          variant="ghost"
          size="sm"
          aria-label="Dismiss storage notice"
          @click="dismiss('storage')"
        >
          <GhostIcon :path="close" />
        </GhostButton>
      </template>
    </GhostInlineAlert>

    <GhostInlineAlert
      v-if="showExports"
      :heading-level="2"
      variant="solid"
      tone="accent"
    >
      <template #icon><GhostIcon :path="megaphone" /></template>
      <template #title>Scheduled exports are now available</template>
      <template #actions>
        <GhostButton
          data-part="close"
          icon-only
          variant="ghost"
          size="sm"
          aria-label="Dismiss exports notice"
          @click="dismiss('exports')"
        >
          <GhostIcon :path="close" />
        </GhostButton>
      </template>
    </GhostInlineAlert>

    <div class="notices__footer">
      <GhostButton
        ref="restoreButton"
        size="sm"
        variant="outline"
        tone="neutral"
        @click="restore"
      >
        Show all notices
      </GhostButton>
      <span role="status">{{ status }}</span>
    </div>
  </div>
</template>

<style scoped>
.notices {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  max-inline-size: 32rem;
}

.notices__footer {
  align-items: center;
  color: var(--ghost-text-muted);
  display: flex;
  flex-wrap: wrap;
  font-family: var(--ghost-type-family-sans);
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
}
</style>
