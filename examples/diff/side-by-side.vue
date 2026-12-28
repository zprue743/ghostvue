<script setup lang="ts">
import { nextTick, ref, useId } from 'vue'

import {
  GhostButton,
  GhostDiff,
  GhostDiffSideBySide,
  GhostDiffWords,
} from '@ghostvue/themes'

/*
 * Both components take the same props and slots, so one button in the header
 * changes the view. An app also remembers the choice.
 *
 * Two sides from 560 pixels instead of 720, because these lines are short.
 */
const before = `# Returns

You can return any item within 14 days of delivery.
Items must be unused and in their original packaging.
We refund the purchase price to your original payment method.
Shipping costs are not refunded.

To start a return, write to our support team.
Sale items cannot be returned.
`
const after = `# Returns

You can return any item within 30 days of delivery.
Items must be unused.
We refund the purchase price to your original payment method.

To start a return, open the order in your account.
Choose the items, then print the label we send you.
Sale items cannot be returned.
`

const sideBySide = ref(true)
const reviewed = ref<number[]>([])
const switchId = useId()

/** The other component renders a new header, so its button takes the focus. */
async function switchView(): Promise<void> {
  sideBySide.value = !sideBySide.value
  await nextTick()
  document.getElementById(switchId)?.focus()
}

function toggle(change: number): void {
  reviewed.value = reviewed.value.includes(change)
    ? reviewed.value.filter((index) => index !== change)
    : [...reviewed.value, change]
}
</script>

<template>
  <component
    :is="sideBySide ? GhostDiffSideBySide : GhostDiff"
    :before="before"
    :after="after"
    title="returns.md"
    v-bind="sideBySide ? { minWidth: 560 } : { wrap: true }"
  >
    <template #actions>
      <GhostButton
        :id="switchId"
        size="sm"
        variant="outline"
        :aria-pressed="sideBySide"
        @click="switchView"
      >
        Side by side
      </GhostButton>
    </template>
    <template #line="{ line }"><GhostDiffWords :line="line" /></template>
    <template #belowLine="{ hunk }">
      <GhostButton
        v-if="hunk"
        size="sm"
        variant="outline"
        :aria-pressed="reviewed.includes(hunk.index)"
        :aria-label="`Reviewed change ${hunk.index + 1}`"
        @click="toggle(hunk.index)"
      >
        Reviewed
      </GhostButton>
    </template>
  </component>
</template>
