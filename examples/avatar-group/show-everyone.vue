<script setup lang="ts">
import {
  GhostAvatar,
  GhostAvatarGroup,
  GhostButton,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
} from '@ghostvue/themes'

const reviewers = [
  { id: 'priya', name: 'Priya Patel', role: 'Design' },
  { id: 'marcus', name: 'Marcus Chen', role: 'Engineering' },
  { id: 'lena', name: 'Lena Vogel', role: 'Accessibility' },
  { id: 'omar', name: 'Omar Said', role: 'Product' },
  { id: 'ines', name: 'Ines Duarte', role: 'Engineering' },
]
</script>

<template>
  <GhostAvatarGroup :items="reviewers" :max="3" aria-label="Reviewers">
    <!-- The slot replaces the hidden label too, so the button has a name. -->
    <template #overflow="{ hiddenItems, hiddenCount, label }">
      <GhostPopover>
        <GhostPopoverTrigger
          :as="GhostButton"
          class="reviewers__more"
          variant="soft"
          tone="neutral"
          :aria-label="`Show ${label}`"
        >
          +{{ hiddenCount }}
        </GhostPopoverTrigger>
        <GhostPopoverContent
          aria-label="More reviewers"
          placement="bottom-start"
          :offset="8"
        >
          <ul class="reviewers__list">
            <li
              v-for="reviewer in hiddenItems"
              :key="reviewer.id"
              class="reviewers__item"
            >
              <GhostAvatar :name="reviewer.name" size="sm" aria-hidden="true" />
              <span>{{ reviewer.name }}, {{ reviewer.role }}</span>
            </li>
          </ul>
        </GhostPopoverContent>
      </GhostPopover>
    </template>
  </GhostAvatarGroup>
</template>

<style scoped>
.reviewers__more {
  border-radius: var(--ghost-radius-pill);
}

.reviewers__list {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.reviewers__item {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}
</style>
