<script setup lang="ts">
import { GhostDiff } from '@ghostvue/themes'

/*
 * A file saved with Windows line endings, then with Unix ones. Every line
 * reads the same, so the diff says what changed instead of showing nothing.
 */
const after = `retries: 3
timeout: 30
`
const before = after.replaceAll('\n', '\r\n')
</script>

<template>
  <GhostDiff :before="before" :after="after" title="deploy.yml" />
</template>
