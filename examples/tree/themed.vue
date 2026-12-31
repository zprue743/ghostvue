<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
  type GhostTreeDirection,
  type GhostTreeValue,
} from '@ghostvue/themes'

const selected = ref<GhostTreeValue>('components/tree')
const direction = ref<GhostTreeDirection>('ltr')
</script>

<template>
  <GhostCard class="explorer-card" :dir="direction">
    <template #header>
      <div class="explorer-card__header">
        <span class="explorer-card__title">Workspace explorer</span>
        <GhostButton
          type="button"
          variant="ghost"
          size="sm"
          :aria-pressed="direction === 'rtl'"
          @click="direction = direction === 'ltr' ? 'rtl' : 'ltr'"
        >
          Right-to-left
        </GhostButton>
      </div>
    </template>

    <GhostTree
      v-model="selected"
      class="themed-tree"
      aria-label="Library"
      :dir="direction"
      :expand-on-click="false"
      :default-expanded="['components']"
    >
      <GhostTreeItem value="components">
        <template #default="{ expanded }">
          <GhostTreeTrigger action="select">
            <!-- The inner disclosure stops its click before it reaches the select trigger. -->
            <GhostTreeTrigger
              class="folder-toggle"
              action="toggle"
              aria-hidden="true"
              data-testid="components-chevron"
              @click.stop
            >
              <span class="chevron" :data-open="expanded"></span>
            </GhostTreeTrigger>
            <span>Components</span>
          </GhostTreeTrigger>
          <GhostTreeGroup>
            <GhostTreeItem value="components/button">
              <GhostTreeTrigger>
                <span class="chevron-spacer" aria-hidden="true"></span>
                Button
              </GhostTreeTrigger>
            </GhostTreeItem>
            <GhostTreeItem value="components/tree">
              <GhostTreeTrigger>
                <span class="chevron-spacer" aria-hidden="true"></span>
                Tree
              </GhostTreeTrigger>
            </GhostTreeItem>
            <GhostTreeItem value="components/forms">
              <template #default="{ expanded: formsExpanded }">
                <GhostTreeTrigger action="select">
                  <GhostTreeTrigger
                    class="folder-toggle"
                    action="toggle"
                    aria-hidden="true"
                    @click.stop
                  >
                    <span class="chevron" :data-open="formsExpanded"></span>
                  </GhostTreeTrigger>
                  <span>Forms</span>
                </GhostTreeTrigger>
                <GhostTreeGroup>
                  <GhostTreeItem value="components/forms/input">
                    <GhostTreeTrigger>
                      <span class="chevron-spacer" aria-hidden="true"></span>
                      Input
                    </GhostTreeTrigger>
                  </GhostTreeItem>
                  <GhostTreeItem value="components/forms/select" disabled>
                    <GhostTreeTrigger>
                      <span class="chevron-spacer" aria-hidden="true"></span>
                      Select (beta)
                    </GhostTreeTrigger>
                  </GhostTreeItem>
                  <GhostTreeItem
                    value="components/forms/accessibility-checklist"
                  >
                    <GhostTreeTrigger>
                      <span class="chevron-spacer" aria-hidden="true"></span>
                      <span class="filename"
                        >Design system accessibility review checklist.md</span
                      >
                    </GhostTreeTrigger>
                  </GhostTreeItem>
                </GhostTreeGroup>
              </template>
            </GhostTreeItem>
          </GhostTreeGroup>
        </template>
      </GhostTreeItem>
      <GhostTreeItem value="tokens">
        <GhostTreeTrigger>
          <span class="chevron-spacer" aria-hidden="true"></span>
          Tokens
        </GhostTreeTrigger>
      </GhostTreeItem>
    </GhostTree>

    <template #footer>
      <div class="explorer-card__status" role="status" aria-live="polite">
        Selected: {{ selected ?? 'none' }}
      </div>
    </template>
  </GhostCard>
</template>

<style scoped>
.explorer-card {
  inline-size: 100%;
  max-inline-size: 22rem;
}

.explorer-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
}

.explorer-card__title {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
}

.explorer-card__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
}

.themed-tree {
  inline-size: 100%;
}

.folder-toggle,
.chevron-spacer {
  flex: none;
  inline-size: 1.5rem;
}

.folder-toggle {
  justify-content: center;
  min-block-size: 1.5rem;
  padding: 0;
}

.filename {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.chevron {
  block-size: var(--ghost-action-icon-size);
  flex: none;
  inline-size: var(--ghost-action-icon-size);
}

/* The chevron of the themed selects, turned to the inline end while closed. */
.chevron[data-open] {
  background: currentcolor;
  clip-path: polygon(50% 78%, 12% 39%, 21% 30%, 50% 59%, 79% 30%, 88% 39%);
  /* Forced colors replace backgrounds, and this one is the mark. */
  forced-color-adjust: none;
  rotate: -90deg;
}

[data-dir='rtl'] .chevron[data-open='false'] {
  rotate: 90deg;
}

.chevron[data-open='true'] {
  rotate: 0deg;
}
</style>
