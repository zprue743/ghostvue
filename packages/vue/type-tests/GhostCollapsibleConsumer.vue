<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
  type GhostCollapsibleSlotProps,
} from '../src'

import { markUsed } from './mark-used'

const expanded = ref(true)

function handleOpenChange(open: boolean) {
  markUsed(open)
}

function useSlotProps(props: GhostCollapsibleSlotProps) {
  const isOpen: boolean = props.open
  props.toggle()
  markUsed(isOpen)
}

markUsed(useSlotProps)
markUsed(handleOpenChange)
</script>

<template>
  <GhostCollapsible v-model:open="expanded" @update:open="handleOpenChange">
    <template #default="{ open, toggle }">
      <GhostCollapsibleTrigger>Details</GhostCollapsibleTrigger>
      <GhostCollapsibleContent v-if="open">
        <p>Expanded: {{ open }}</p>
        <button type="button" @click="toggle()">Collapse</button>
      </GhostCollapsibleContent>
    </template>
  </GhostCollapsible>
</template>
