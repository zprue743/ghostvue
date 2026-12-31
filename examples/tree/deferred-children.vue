<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostCard,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/themes'

const months = ['January', 'February', 'March', 'April', 'May', 'June']

const days = Array.from({ length: 28 }, (_, index) => String(index + 1))

const selected = ref('February/14')
</script>

<template>
  <GhostCard class="backups">
    <template #header>
      <h2 class="backups__title">Backups</h2>
    </template>

    <GhostTree v-model="selected" aria-label="Backups">
      <GhostTreeItem
        v-for="month in months"
        :key="month"
        v-slot="{ expanded }"
        :value="month"
      >
        <GhostTreeTrigger>
          <span
            class="backups__mark"
            aria-hidden="true"
            :data-open="expanded"
          ></span>
          {{ month }}
        </GhostTreeTrigger>
        <!-- The group stays, so the item is a branch. Its rows come and go. -->
        <GhostTreeGroup disable-animation>
          <template v-if="expanded">
            <GhostTreeItem
              v-for="day in days"
              :key="day"
              :value="`${month}/${day}`"
            >
              <GhostTreeTrigger>
                <span class="backups__mark" aria-hidden="true"></span>
                {{ month }} {{ day }}
              </GhostTreeTrigger>
            </GhostTreeItem>
          </template>
        </GhostTreeGroup>
      </GhostTreeItem>
    </GhostTree>

    <template #footer>
      <p class="backups__status" role="status">
        Selected: {{ selected.replace('/', ' ') }}
      </p>
    </template>
  </GhostCard>
</template>

<style scoped>
.backups {
  inline-size: 100%;
  max-inline-size: 22rem;
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.backups__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.backups__mark {
  block-size: var(--ghost-action-icon-size);
  flex: none;
  inline-size: var(--ghost-action-icon-size);
}

/* The chevron of the themed selects, turned to the inline end while closed. */
.backups__mark[data-open] {
  background: currentcolor;
  clip-path: polygon(50% 78%, 12% 39%, 21% 30%, 50% 59%, 79% 30%, 88% 39%);
  /* Forced colors replace backgrounds, and this one is the mark. */
  forced-color-adjust: none;
  rotate: -90deg;
}

[data-dir='rtl'] .backups__mark[data-open='false'] {
  rotate: 90deg;
}

.backups__mark[data-open='true'] {
  rotate: 0deg;
}

.backups__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  margin: 0;
}
</style>
