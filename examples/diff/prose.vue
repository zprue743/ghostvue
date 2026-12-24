<script setup lang="ts">
import { GhostDiff } from '@ghostvue/themes'

/*
 * Prose, where each paragraph is one long line. `wrap` keeps the text readable
 * without scrolling sideways, and `context-lines` shows the whole policy.
 */
const before = `Password policy

Passwords must be at least 8 characters long and changed every 90 days.

Accounts lock after ten failed attempts. An administrator can unlock an account after confirming the owner's identity.
`
const after = `Password policy

Passwords must be at least 15 characters long. Change a password only when there is evidence that it was exposed.

Accounts lock after ten failed attempts. An administrator can unlock an account after confirming the owner's identity.
`
</script>

<template>
  <GhostDiff
    :before="before"
    :after="after"
    title="Password policy"
    :context-lines="Infinity"
    wrap
  />
</template>
