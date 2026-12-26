<script setup lang="ts">
/*
 * Browser fixture for `data-layout="corner"` (tests/e2e/layout-recipe.spec.ts).
 * It has its own view (`?view=corner`) so the main layout fixture's screenshots
 * do not move. Every indicator is placed on a plain box and on a themed
 * button, at the top and at the bottom, with and without an inset. The photo is
 * served by the test, which decides whether it loads.
 */
import { ref, type Component } from 'vue'

import {
  GhostAvatar,
  GhostBadge,
  GhostButton,
  GhostSpinner,
} from '@ghostvue/themes'
import {
  GhostBadge as GhostUnstyledBadge,
  GhostVisuallyHidden,
} from '@ghostvue/vue'

interface Indicator {
  name: string
  component: Component | string
  props?: Record<string, unknown>
  text?: string
}

const indicators: Indicator[] = [
  {
    name: 'themed-badge',
    component: GhostBadge,
    props: { variant: 'solid', tone: 'danger' },
    text: '12',
  },
  { name: 'dot', component: GhostBadge, props: { dot: true, tone: 'accent' } },
  { name: 'headless-badge', component: GhostUnstyledBadge, text: '12' },
  { name: 'span', component: 'span', text: '12 new' },
  { name: 'spinner', component: GhostSpinner, props: { label: 'Saving' } },
  {
    name: 'avatar',
    component: GhostAvatar,
    props: { name: 'Ada Lovelace', size: 'sm' },
  },
]
const insets = [undefined, '15%', '6px'] as const
const presses = ref(0)
</script>

<template>
  <div class="layout-corner-page">
    <div v-for="corner in ['start', 'end'] as const" :key="corner" class="row">
      <template v-for="indicator in indicators" :key="indicator.name">
        <span
          v-for="inset in insets"
          :key="inset"
          data-layout="corner"
          :data-layout-corner="corner === 'start' ? undefined : corner"
          :style="{ '--ghost-layout-corner-inset': inset }"
          data-testid="corner"
          :data-indicator="indicator.name"
        >
          <span class="host" />
          <component :is="indicator.component" v-bind="indicator.props">{{
            indicator.text
          }}</component>
        </span>
      </template>
    </div>

    <div class="row">
      <span data-layout="corner" data-testid="button">
        <GhostButton @click="presses += 1">Inbox</GhostButton>
        <GhostBadge variant="solid" tone="danger" size="md">12</GhostBadge>
      </span>
      <output data-testid="presses">{{ presses }}</output>

      <!-- The inner corner starts at 0 again. -->
      <span
        data-layout="corner"
        style="--ghost-layout-corner-inset: 10px"
        data-testid="outer"
      >
        <span data-layout="corner" data-testid="inner">
          <span class="host" />
          <GhostBadge dot />
        </span>
        <GhostBadge dot tone="danger" />
      </span>

      <!-- The indicator is absent until there is something to say. -->
      <span data-layout="corner" data-testid="alone">
        <span class="host" />
      </span>
    </div>

    <div class="row">
      <span
        v-for="size in ['sm', 'md', 'lg'] as const"
        :key="size"
        data-layout="corner"
        data-layout-corner="end"
        style="--ghost-layout-corner-inset: 15%"
        data-testid="presence"
      >
        <GhostAvatar src="/presence-photo.svg" alt="Ada Lovelace" :size="size">
          <template #fallback>
            <span aria-hidden="true">AL</span>
            <GhostVisuallyHidden>Ada Lovelace</GhostVisuallyHidden>
          </template>
        </GhostAvatar>
        <GhostBadge dot tone="success">Online</GhostBadge>
      </span>
    </div>

    <!-- A stretched parent does not make the wrapper larger than its host. -->
    <div class="stretch" data-testid="stretch">
      <span data-layout="corner">
        <span class="host" />
        <GhostBadge dot />
      </span>
    </div>
  </div>
</template>

<style scoped>
.layout-corner-page {
  display: grid;
  gap: 2rem;
  padding: 2rem;
  color: var(--ghost-surface-fg);
}

.row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
}

.host {
  background: var(--ghost-surface-muted-bg);
  block-size: 40px;
  display: block;
  inline-size: 64px;
}

.stretch {
  block-size: 8rem;
  display: grid;
}
</style>
