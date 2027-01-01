<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostBadge,
  GhostCard,
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
  GhostLink,
} from '@ghostvue/themes'

const open = ref(true)

const steps = [
  { name: 'Install dependencies', duration: '12s' },
  { name: 'Type check', duration: '21s' },
  { name: 'Bundle client and server', duration: '38s' },
  { name: 'Upload to edge cache', duration: '6s' },
] as const
</script>

<template>
  <div class="build-output">
    <GhostCard>
      <template #header>
        <div class="build-output__header">
          <div class="build-output__titles">
            <span class="build-output__title">Build #1482</span>
            <span class="build-output__meta">main · 4 steps · 1m 17s</span>
          </div>
          <GhostBadge tone="success" variant="soft" size="sm">
            Succeeded
          </GhostBadge>
        </div>
      </template>

      <!--
        The card already draws the border and padding, so the panel uses
        variant="plain" instead of drawing a second frame inside it. The
        open and close motion is the same as the framed panel's.
      -->
      <GhostCollapsible v-slot="{ open: isOpen }" v-model:open="open">
        <div class="build-output__body">
          <GhostCollapsibleTrigger data-themed>
            {{ isOpen ? 'Hide build steps' : 'Show build steps' }}
          </GhostCollapsibleTrigger>
          <GhostCollapsibleContent data-themed variant="plain">
            <ol class="build-output__steps">
              <li
                v-for="step in steps"
                :key="step.name"
                class="build-output__step"
              >
                <span class="build-output__step-name">{{ step.name }}</span>
                <span class="build-output__step-time">{{ step.duration }}</span>
              </li>
            </ol>
            <GhostLink href="#build-1482-log">Open the full log</GhostLink>
          </GhostCollapsibleContent>
        </div>
      </GhostCollapsible>
    </GhostCard>
  </div>
</template>

<style scoped>
.build-output {
  container: build-output / inline-size;
  display: grid;
  max-inline-size: 32rem;
}

.build-output__header {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.build-output__titles {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: 0;
}

.build-output__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.build-output__meta,
.build-output__step-time {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

.build-output__body {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.build-output__steps {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  margin: 0 0 var(--ghost-space-gap-sm);
  padding: 0;
  list-style: none;
}

.build-output__step {
  display: flex;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.build-output__step-name {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

@container build-output (min-width: 26rem) {
  .build-output__header {
    align-items: center;
    grid-template-columns: minmax(0, 1fr) auto;
  }
}
</style>
