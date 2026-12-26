<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostIcon,
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/themes'
import { GhostVisuallyHidden } from '@ghostvue/vue'

const pages = [
  {
    id: 'projects',
    title: 'Projects',
    icon: 'M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z',
  },
  { id: 'traffic', title: 'API traffic', icon: 'M3 12h4l3-8 4 16 3-8h4' },
  { id: 'billing', title: 'Billing', icon: ['M3 6h18v12H3z', 'M3 10h18'] },
]
const railIcon = ['M3 4h18v16H3z', 'M9 4v16']

const currentId = ref('projects')
const currentPage = computed(() =>
  pages.find((page) => page.id === currentId.value),
)

// Read this from a cookie in an app that renders on the server, so that the
// first paint already has the right width.
const collapsed = ref(false)
</script>

<template>
  <GhostNavigationShell
    class="console"
    :style="{
      '--ghost-navigation-shell-rail-size': collapsed ? '4rem' : '16rem',
    }"
  >
    <GhostNavigationShellPanel
      v-slot="{ layout }"
      label="Console"
      class="console__nav"
    >
      <!-- The drawer always shows full text, so it has no button for it. -->
      <GhostButton
        v-if="layout === 'wide'"
        class="console__toggle"
        variant="ghost"
        tone="neutral"
        size="sm"
        aria-label="Collapse navigation"
        :aria-pressed="collapsed"
        @click="collapsed = !collapsed"
      >
        <GhostIcon :path="railIcon" />
      </GhostButton>

      <ul class="console__links">
        <li v-for="page in pages" :key="page.id">
          <GhostTooltip>
            <!--
              `disabled` stops the tooltip only: the link still works. In an
              app, use RouterLink or NuxtLink. Both set aria-current.
            -->
            <GhostTooltipTrigger
              as="a"
              class="console__link"
              :disabled="!collapsed || layout === 'narrow'"
              :href="`#${page.id}`"
              :aria-current="page.id === currentId ? 'page' : undefined"
              @click="currentId = page.id"
            >
              <GhostIcon :path="page.icon" />
              <GhostVisuallyHidden v-if="collapsed && layout === 'wide'">
                {{ page.title }}
              </GhostVisuallyHidden>
              <template v-else>{{ page.title }}</template>
            </GhostTooltipTrigger>
            <!--
              The link already has this name. Hiding the copy keeps a screen
              reader from saying it twice.
            -->
            <GhostTooltipContent placement="right" :offset="12" role="none">
              <span aria-hidden="true">{{ page.title }}</span>
            </GhostTooltipContent>
          </GhostTooltip>
        </li>
      </ul>
    </GhostNavigationShellPanel>

    <GhostNavigationShellContent>
      <header class="console__header">
        <GhostNavigationShellTrigger
          :as="GhostButton"
          variant="outline"
          tone="neutral"
          size="sm"
        >
          Menu
        </GhostNavigationShellTrigger>
        <strong>Northwind Cloud</strong>
      </header>
      <section v-if="currentPage" class="console__page">
        <h2>{{ currentPage.title }}</h2>
        <p>Collapse the navigation to give this page more room.</p>
      </section>
    </GhostNavigationShellContent>
  </GhostNavigationShell>
</template>

<style scoped>
/*
 * This demo sits inside a page, so it gives up the full-height shell and the
 * sticky rail. An app keeps them: leave out these two rules.
 */
.console {
  align-content: stretch;
  min-block-size: 16rem;
}

.console__nav[data-shell-layout='wide'] {
  block-size: auto;
  position: static;
}

.console {
  background: var(--ghost-surface-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  color: var(--ghost-surface-fg);
  font-family: var(--ghost-type-family-sans);
}

/* The icons keep their place when the rail gets narrow. */
.console__nav[data-shell-layout='wide'] {
  padding-inline: var(--ghost-space-inset-xs);
}

.console__toggle {
  margin-block-end: var(--ghost-space-gap-sm);
}

.console__links {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.console__link {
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

.console__link:hover {
  background: var(--ghost-surface-subtle-bg);
}

.console__link[aria-current='page'] {
  background: var(--ghost-surface-muted-bg);
  font-weight: var(--ghost-type-weight-semibold);
}

.console__link:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: calc(-1 * var(--ghost-focus-ring-width));
}

/*
 * The background alone is lost in forced colors. A bar marks the page, because
 * the outline is what shows the focus.
 */
@media (forced-colors: active) {
  .console__link[aria-current='page'] {
    border-inline-start: 4px solid Highlight;
    padding-inline-start: calc(var(--ghost-space-inset-sm) - 4px);
  }
}

.console__header {
  align-items: center;
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
  display: flex;
  gap: var(--ghost-space-gap-sm);
  min-block-size: var(--ghost-control-size-md-min);
  padding: var(--ghost-space-inset-sm) var(--ghost-space-inset-md);
}

.console__page {
  padding: var(--ghost-space-inset-md);
}

.console__page h2 {
  font-size: var(--ghost-type-size-lg);
  margin: 0 0 var(--ghost-space-gap-xs);
}

.console__page p {
  color: var(--ghost-text-muted);
  margin: 0;
}
</style>
