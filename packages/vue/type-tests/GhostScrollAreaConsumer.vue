<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import { GhostScrollArea, type GhostScrollAreaExposed } from '../src'

import { markUsed } from './mark-used'

const following = ref(true)
const log = useTemplateRef<GhostScrollAreaExposed>('log')

function jumpToLatest() {
  log.value?.scrollToBottom({ behavior: 'smooth' })
  const root: HTMLElement | undefined = log.value?.element
  markUsed(root)
}

function handleStuck(stuck: boolean) {
  markUsed(stuck)
}

markUsed(jumpToLatest)
</script>

<template>
  <GhostScrollArea
    ref="log"
    v-model:stuck="following"
    stick-to-bottom
    label="Build output"
    @update:stuck="handleStuck"
  >
    <p>Line</p>
  </GhostScrollArea>
</template>
