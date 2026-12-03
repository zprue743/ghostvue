<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { GhostVisuallyHidden, useGhostClipboard } from '@ghostvue/vue'
import { GhostButton, GhostInput } from '@ghostvue/themes'

/*
 * useGhostClipboard outside a code block. The button's text and name stay
 * "Copy invite link" in every state; the result is announced through the
 * keyed child of a polite live region that is rendered from the start. When
 * the write fails (an insecure origin, denied permission, an embedded frame),
 * the app does what the helper leaves to its caller: it selects the link so
 * the reader can copy it by hand, and shows why.
 */
const inviteLink = 'https://app.example.com/join/7f3c-team-design'

const { state, announcement, liveRegionProps, copy } = useGhostClipboard({
  messages: {
    copied: 'Invite link copied',
    failed: 'Copy failed. The link is selected; copy it with Ctrl+C or ⌘C.',
  },
})

const field = useTemplateRef<{ element: HTMLInputElement | null }>('field')

// Only the latest attempt may select the link: an older write that fails
// late must not take over a selection the reader made since.
let latestAttempt = 0

function copyInvite(): void {
  const attempt = ++latestAttempt
  // Called straight from the click handler, so the write starts inside the
  // user gesture.
  void copy(inviteLink).then((ok) => {
    if (!ok && attempt === latestAttempt) field.value?.element?.select()
  })
}
</script>

<template>
  <div class="invite-link">
    <label class="invite-link__label" for="invite-link-field">
      Team invite link
    </label>
    <div class="invite-link__row">
      <GhostInput
        id="invite-link-field"
        ref="field"
        class="invite-link__field"
        :model-value="inviteLink"
        readonly
        block
      />
      <GhostButton variant="outline" @click="copyInvite">
        Copy invite link
      </GhostButton>
    </div>
    <p v-if="state === 'failed'" class="invite-link__error">
      {{ announcement.text }}
    </p>
    <GhostVisuallyHidden v-bind="liveRegionProps">
      <span :key="announcement.key">{{ announcement.text }}</span>
    </GhostVisuallyHidden>
  </div>
</template>

<style scoped>
.invite-link {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr);
}

.invite-link__label {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
}

.invite-link__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.invite-link__field {
  flex: 1 1 16rem;
  min-inline-size: 0;
}

.invite-link__error {
  color: var(--ghost-text-danger);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
