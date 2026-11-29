<script setup lang="ts">
import {
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from '@ghostvue/themes'
</script>

<template>
  <GhostTabs
    orientation="vertical"
    activation-mode="manual"
    default-value="overview"
  >
    <div class="review-sections">
      <GhostTabsList aria-label="Release review">
        <GhostTabsTrigger value="overview">Overview</GhostTabsTrigger>
        <GhostTabsTrigger value="checks">Release checks</GhostTabsTrigger>
        <GhostTabsTrigger value="changes">Recent changes</GhostTabsTrigger>
      </GhostTabsList>
      <GhostTabsContent value="overview">
        Review the release candidate before publishing.
      </GhostTabsContent>
      <GhostTabsContent value="checks">
        Two checks remain before this release can be approved.
      </GhostTabsContent>
      <GhostTabsContent value="changes">
        The candidate includes updated onboarding translations.
      </GhostTabsContent>
    </div>
  </GhostTabs>
</template>

<style scoped>
.review-sections {
  display: grid;
  gap: var(--ghost-space-gap-md);
  /* The renderless root leaves the relationship of list and panel to the app. */
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
  align-items: start;
}
</style>
