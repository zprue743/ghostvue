<script setup lang="ts">
// Group 1: native attributes and listeners that every component forwards to
// its root element. They are not declared props, so strictTemplates reports
// them as unknown unless the component's public type admits them.
import {
  GhostButton as GhostHeadlessButton,
  GhostInput as GhostHeadlessInput,
  GhostLink as GhostHeadlessLink,
} from '@ghostvue/vue'

import {
  GhostButton,
  GhostCard,
  GhostInput,
  GhostLink,
} from '../src/components'

function onClick(event: MouseEvent): void {
  void event
}
</script>

<template>
  <GhostHeadlessButton id="save" aria-label="Save" @click="onClick" />
  <GhostHeadlessInput name="email" placeholder="you@example.com" />
  <GhostHeadlessLink href="/docs">Docs</GhostHeadlessLink>

  <GhostButton id="save-themed" aria-label="Save" @click="onClick" />
  <GhostInput name="email" placeholder="you@example.com" />
  <GhostLink href="/docs">Docs</GhostLink>
  <GhostCard id="summary" role="region" aria-label="Summary" />
</template>
