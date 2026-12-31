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
      <GhostTabsList aria-label="Release review" class="review-sections__list">
        <GhostTabsTrigger value="overview">Overview</GhostTabsTrigger>
        <GhostTabsTrigger value="checks">Release checks</GhostTabsTrigger>
        <GhostTabsTrigger value="changes">Recent changes</GhostTabsTrigger>
      </GhostTabsList>
      <GhostTabsContent value="overview" class="review-sections__panel">
        Review the release candidate before publishing.
      </GhostTabsContent>
      <GhostTabsContent value="checks" class="review-sections__panel">
        Two checks remain before this release can be approved.
      </GhostTabsContent>
      <GhostTabsContent value="changes" class="review-sections__panel">
        The candidate includes updated onboarding translations.
      </GhostTabsContent>
    </div>
  </GhostTabs>
</template>

<style scoped>
.review-sections {
  /*
   * The renderless root leaves the relationship of list and panel to the app:
   * side by side, or one above the other where the panel gets too narrow.
   */
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--ghost-space-gap-md);
}

.review-sections__list {
  flex: 0 1 11rem;
}

.review-sections__panel {
  flex: 1 1 14rem;
}
</style>
