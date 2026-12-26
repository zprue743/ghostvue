<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/themes'

/*
 * Browser fixture for `disabled` on the roots of GhostTooltip and
 * GhostHoverCard (tests/e2e/hover-root-disabled.spec.ts). Alt+D turns both off
 * or on without moving focus or the pointer. The card is portaled, so it needs
 * a listener of its own.
 */
const disabled = ref(new URLSearchParams(location.search).has('disabled'))
const clicks = ref(0)
</script>

<template>
  <div
    class="hover-root-disabled"
    @keydown.alt.d.prevent="disabled = !disabled"
  >
    <h1>Hover root disabled</h1>
    <GhostTooltip :disabled="disabled" :delay-duration="50">
      <GhostTooltipTrigger @click="clicks += 1">Invoices</GhostTooltipTrigger>
      <GhostTooltipContent>All open invoices</GhostTooltipContent>
    </GhostTooltip>
    <GhostHoverCard :disabled="disabled" :open-delay="50">
      <GhostHoverCardTrigger @click="clicks += 1">Ada</GhostHoverCardTrigger>
      <GhostHoverCardContent @keydown.alt.d.prevent="disabled = !disabled">
        <a href="#profile">Profile</a>
      </GhostHoverCardContent>
    </GhostHoverCard>
    <output data-testid="clicks">{{ clicks }}</output>
    <output data-testid="disabled">{{ disabled }}</output>
  </div>
</template>

<style>
.hover-root-disabled {
  display: grid;
  gap: 8rem;
  justify-items: start;
  padding: 2rem;
}
</style>
