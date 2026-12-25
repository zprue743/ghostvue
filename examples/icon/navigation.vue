<script setup lang="ts">
import { ref } from 'vue'

import { GhostIcon } from '@ghostvue/themes'

/*
 * GhostVue ships no artwork, so the app keeps its own map from names to path
 * data. The names stay typed, and unused icons are easy to find and delete.
 */
const icons = {
  projects: [
    'M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z',
    'm4 7.5 8 4.5 8-4.5',
    'M12 12v9',
  ],
  deployments: ['M12 15V4', 'M7.5 8.5 12 4l4.5 4.5', 'M4 15v5h16v-5'],
  traffic: ['M3 12h4l3-8 4 16 3-8h4'],
  billing: ['M3 6h18v12H3z', 'M3 10h18', 'M7 14.5h3'],
} satisfies Record<string, readonly string[]>

const pages: { id: keyof typeof icons; title: string }[] = [
  { id: 'projects', title: 'Projects' },
  { id: 'deployments', title: 'Deployments' },
  { id: 'traffic', title: 'API traffic' },
  { id: 'billing', title: 'Billing' },
]

const currentId = ref<keyof typeof icons>('deployments')
</script>

<template>
  <nav class="rail" aria-label="Workspace">
    <ul class="rail__links">
      <li v-for="page in pages" :key="page.id">
        <!-- In an app, use RouterLink or NuxtLink. Both set aria-current. -->
        <a
          class="rail__link"
          :href="`#${page.id}`"
          :aria-current="page.id === currentId ? 'page' : undefined"
          @click="currentId = page.id"
        >
          <GhostIcon :path="icons[page.id]" class="rail__icon" />
          {{ page.title }}
        </a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.rail {
  font-family: var(--ghost-type-family-sans);
  max-inline-size: 14rem;
}

.rail__links {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.rail__link {
  align-items: center;
  border-radius: var(--ghost-radius-md);
  color: var(--ghost-surface-fg);
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  min-block-size: var(--ghost-control-size-md-min);
  padding-inline: var(--ghost-space-inset-sm);
  text-decoration: none;
}

.rail__link:hover {
  background: var(--ghost-surface-subtle-bg);
}

.rail__link[aria-current='page'] {
  background: var(--ghost-surface-muted-bg);
  font-weight: var(--ghost-type-weight-semibold);
}

.rail__link:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

/* The icon paints with currentColor, so `color` is all it takes to mute it. */
.rail__link:not([aria-current='page']) .rail__icon {
  color: var(--ghost-text-muted);
}
</style>
