<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostCopyButton,
  GhostInput,
  type GhostCopyButtonCopySettledEvent,
} from '@ghostvue/themes'

const inviteLink = 'https://app.example.com/join/7f3c-team-design'

const field = useTemplateRef<{ element: HTMLInputElement | null }>('field')
const failed = shallowRef(false)

/*
 * A write can fail: an insecure origin, denied permission, an embedded frame.
 * The button announces that. Only the app knows where the link is shown, so it
 * moves to the link, selects it, and says what to do next.
 */
function onCopySettled({ ok }: GhostCopyButtonCopySettledEvent): void {
  failed.value = !ok
  if (ok) return
  // Browsers differ on whether `select()` also moves focus, and the copy
  // shortcut needs both.
  field.value?.element?.focus()
  field.value?.element?.select()
}
</script>

<template>
  <div class="invite-link">
    <label class="invite-link__label" for="copy-button-invite-link">
      Team invite link
    </label>
    <div class="invite-link__row">
      <GhostInput
        id="copy-button-invite-link"
        ref="field"
        class="invite-link__field"
        :model-value="inviteLink"
        readonly
        block
      />
      <GhostCopyButton
        :text="inviteLink"
        :messages="{
          copied: 'Invite link copied',
          failed: 'Copy failed. The link is selected.',
        }"
        @copy-settled="onCopySettled"
      >
        Copy invite link
      </GhostCopyButton>
    </div>
    <p v-if="failed" class="invite-link__error">
      Copy failed. The link is selected; copy it with Ctrl+C or ⌘C.
    </p>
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
