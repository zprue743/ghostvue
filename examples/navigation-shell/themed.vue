<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
} from '@ghostvue/themes'

const pages = [
  { id: 'inbox', title: 'Inbox', summary: '4 orders need a reply today.' },
  { id: 'orders', title: 'Orders', summary: '128 orders shipped this week.' },
  {
    id: 'customers',
    title: 'Customers',
    summary: '36 new customers this month.',
  },
  {
    id: 'reports',
    title: 'Reports',
    summary: 'The November report is ready to send.',
  },
]

const currentId = ref('orders')
const currentPage = computed(() =>
  pages.find((page) => page.id === currentId.value),
)
</script>

<template>
  <GhostNavigationShell class="shop">
    <GhostNavigationShellPanel label="Shop" class="shop__nav">
      <ul class="shop__links">
        <li v-for="page in pages" :key="page.id">
          <!-- In an app, use RouterLink or NuxtLink. Both set aria-current. -->
          <a
            class="shop__link"
            :href="`#${page.id}`"
            :aria-current="page.id === currentId ? 'page' : undefined"
            @click="currentId = page.id"
          >
            {{ page.title }}
            <GhostBadge v-if="page.id === 'inbox'" size="sm">4</GhostBadge>
          </a>
        </li>
      </ul>
    </GhostNavigationShellPanel>

    <GhostNavigationShellContent>
      <header class="shop__header">
        <GhostNavigationShellTrigger
          :as="GhostButton"
          variant="outline"
          tone="neutral"
          size="sm"
        >
          Menu
        </GhostNavigationShellTrigger>
        <strong>Harbor Supply</strong>
      </header>
      <section v-if="currentPage" class="shop__page">
        <h2>{{ currentPage.title }}</h2>
        <p>{{ currentPage.summary }}</p>
      </section>
    </GhostNavigationShellContent>
  </GhostNavigationShell>
</template>

<style scoped>
/*
 * This demo sits inside a page, so it gives up the full-height shell and the
 * sticky rail. An app keeps them: leave out these two rules.
 */
.shop {
  align-content: stretch;
  min-block-size: 18rem;
}

.shop__nav {
  block-size: auto;
  position: static;
}

.shop {
  --ghost-navigation-shell-rail-size: 12rem;

  background: var(--ghost-surface-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  color: var(--ghost-surface-fg);
  font-family: var(--ghost-type-family-sans);
}

.shop__links {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.shop__link {
  align-items: center;
  border-radius: var(--ghost-radius-md);
  color: var(--ghost-surface-fg);
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
  min-block-size: var(--ghost-control-size-md-min);
  padding-inline: var(--ghost-space-inset-sm);
  position: relative;
  text-decoration: none;
}

.shop__link:hover {
  background: var(--ghost-surface-subtle-bg);
}

.shop__link[aria-current='page'] {
  background: var(--ghost-surface-muted-bg);
  font-weight: var(--ghost-type-weight-semibold);
}

.shop__link[aria-current='page']::before {
  border-inline-start: 3px solid var(--ghost-action-primary-bg);
  content: '';
  inset-block: var(--ghost-space-gap-sm);
  inset-inline-start: 0;
  position: absolute;
}

@media (forced-colors: active) {
  .shop__link[aria-current='page']::before {
    border-color: Highlight;
  }
}

.shop__link:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

.shop__header {
  align-items: center;
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
  display: flex;
  gap: var(--ghost-space-gap-sm);
  min-block-size: var(--ghost-control-size-md-min);
  padding: var(--ghost-space-inset-sm) var(--ghost-space-inset-md);
}

.shop__page {
  padding: var(--ghost-space-inset-md);
}

.shop__page h2 {
  font-size: var(--ghost-type-size-lg);
  margin: 0 0 var(--ghost-space-gap-xs);
}

.shop__page p {
  color: var(--ghost-text-muted);
  margin: 0;
}
</style>
