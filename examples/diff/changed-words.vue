<script setup lang="ts">
import { GhostDiff, GhostDiffWords } from '@ghostvue/themes'

/*
 * An edited message where only a few words of each line changed. The word marks
 * are an import of their own, so a page that does not use them does not load
 * them.
 */
const before = `Hi Maya,

Your invoice INV-1048 is due on March 14. We will charge the card ending in 4242.
Reply to this email if you have questions.
`
const after = `Hi Maya,

Your invoice INV-1048 is due on March 21. We will charge the card ending in 1881.
Reply to this email if you have a question about your invoice.
`
</script>

<template>
  <GhostDiff
    :before="before"
    :after="after"
    title="invoice-reminder.txt"
    :context-lines="Infinity"
    wrap
  >
    <template #line="{ line }">
      <GhostDiffWords :line="line" />
    </template>
  </GhostDiff>
</template>
