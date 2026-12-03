<script setup lang="ts">
import {
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
  type GhostCollapsibleContentVariant,
  type GhostTabsContentVariant,
} from '../src/components'

// Both panels share one variant union; a dynamic binding accepts either name.
const collapsibleVariant: GhostCollapsibleContentVariant = 'plain'
const tabsVariant: GhostTabsContentVariant = 'framed'
</script>

<template>
  <GhostCollapsible>
    <GhostCollapsibleTrigger>Build steps</GhostCollapsibleTrigger>
    <GhostCollapsibleContent variant="plain">Steps</GhostCollapsibleContent>
    <GhostCollapsibleContent :variant="collapsibleVariant">
      Steps
    </GhostCollapsibleContent>
    <!-- @vue-expect-error `variant` accepts only 'framed' or 'plain'. -->
    <GhostCollapsibleContent variant="boxed">Steps</GhostCollapsibleContent>
  </GhostCollapsible>

  <GhostTabs default-value="pnpm">
    <GhostTabsList aria-label="Package manager">
      <GhostTabsTrigger value="pnpm">pnpm</GhostTabsTrigger>
    </GhostTabsList>
    <GhostTabsContent value="pnpm" variant="plain">pnpm</GhostTabsContent>
    <GhostTabsContent value="pnpm" :variant="tabsVariant">
      pnpm
    </GhostTabsContent>
    <!-- @vue-expect-error `variant` accepts only 'framed' or 'plain'. -->
    <GhostTabsContent value="pnpm" variant="boxed">pnpm</GhostTabsContent>
  </GhostTabs>
</template>
