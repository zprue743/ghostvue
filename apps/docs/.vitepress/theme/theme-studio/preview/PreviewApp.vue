<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  type Component,
} from 'vue'

import {
  GhostAvatar,
  GhostButton,
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
} from '@ghostvue/themes'

import { themePreviewViews, type ThemePreviewView } from '../preview-theme'

/*
 * Tideline as one app: the screens from the Examples section, an overview and
 * a page with every component. The hash picks the view, so each one has a link
 * and the page around the frame can change it without a message.
 */
const screens: Record<ThemePreviewView, Component> = {
  overview: defineAsyncComponent(
    () => import('../../../../showcases/overview/OverviewApp.vue'),
  ),
  billing: defineAsyncComponent(
    () => import('../../../../showcases/billing-ops/BillingApp.vue'),
  ),
  deployments: defineAsyncComponent(
    () => import('../../../../showcases/deploy-console/DeployApp.vue'),
  ),
  settings: defineAsyncComponent(
    () => import('../../../../showcases/workspace-settings/SettingsApp.vue'),
  ),
  components: defineAsyncComponent(
    () => import('../../../../showcases/components/ComponentsScreen.vue'),
  ),
}

function viewFromAddress(): ThemePreviewView | undefined {
  const id = window.location.hash.slice(1)
  return themePreviewViews.find((view) => view.id === id)?.id
}

const current = ref<ThemePreviewView>(viewFromAddress() ?? 'overview')
const title = computed(
  () => themePreviewViews.find((view) => view.id === current.value)?.title,
)
const heading = useTemplateRef<HTMLHeadingElement>('heading')

/** A new view starts at the top, with focus on its heading as on a new page. */
async function followAddress(): Promise<void> {
  // Any other hash belongs to a link inside the view.
  const next = viewFromAddress()
  if (!next || next === current.value) return
  current.value = next
  await nextTick()
  window.scrollTo(0, 0)
  heading.value?.focus({ preventScroll: true })
}

function onHashChange(): void {
  void followAddress()
}

onMounted(() => {
  window.addEventListener('hashchange', onHashChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', onHashChange)
})
</script>

<template>
  <GhostNavigationShell class="tideline">
    <GhostNavigationShellPanel class="tideline__nav">
      <p class="tideline__brand">Tideline</p>
      <ul class="tideline__links" role="list">
        <li v-for="view in themePreviewViews" :key="view.id">
          <a
            class="tideline__link"
            :href="`#${view.id}`"
            :aria-current="view.id === current ? 'page' : undefined"
            >{{ view.title }}</a
          >
        </li>
      </ul>
    </GhostNavigationShellPanel>

    <GhostNavigationShellContent class="tideline__content">
      <header class="tideline__header">
        <GhostNavigationShellTrigger
          :as="GhostButton"
          variant="outline"
          tone="neutral"
          size="sm"
        >
          Menu
        </GhostNavigationShellTrigger>
        <span class="tideline__workspace">Northstar Studio</span>
        <GhostAvatar name="Maya Okafor" size="sm" />
      </header>
      <main class="tideline__main">
        <h1 ref="heading" class="tideline__title" tabindex="-1">{{ title }}</h1>
        <component :is="screens[current]" :key="current" />
      </main>
    </GhostNavigationShellContent>
  </GhostNavigationShell>
</template>

<style scoped>
.tideline {
  --ghost-navigation-shell-rail-size: 13rem;
}

.tideline__nav {
  background: var(--ghost-surface-subtle-bg);
}

.tideline__brand {
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  padding: var(--ghost-space-inset-sm);
}

.tideline__links {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.tideline__link {
  align-items: center;
  border-radius: var(--ghost-radius-md);
  color: var(--ghost-surface-fg);
  display: flex;
  font-size: var(--ghost-type-size-sm);
  min-block-size: var(--ghost-control-size-md-min);
  padding-inline: var(--ghost-space-inset-sm);
  position: relative;
  text-decoration: none;
}

.tideline__link:hover {
  background: var(--ghost-surface-muted-bg);
}

.tideline__link[aria-current='page'] {
  background: var(--ghost-surface-muted-bg);
  font-weight: var(--ghost-type-weight-semibold);
}

/* A border, not a background, so forced colors keep the marker. */
.tideline__link[aria-current='page']::before {
  border-inline-start: 3px solid var(--ghost-action-primary-bg);
  content: '';
  inset-block: var(--ghost-space-gap-sm);
  inset-inline-start: 0;
  position: absolute;
}

.tideline__link:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: calc(var(--ghost-focus-ring-width) * -1);
}

.tideline__content {
  min-inline-size: 0;
}

.tideline__header {
  align-items: center;
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
  display: flex;
  gap: var(--ghost-space-gap-sm);
  padding: var(--ghost-space-inset-sm) var(--ghost-space-inset-md);
}

.tideline__workspace {
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  margin-inline-end: auto;
}

.tideline__main {
  display: grid;
  gap: var(--ghost-space-stack-lg);
  grid-template-columns: minmax(0, 1fr);
  margin-inline: auto;
  max-inline-size: 80rem;
  padding: clamp(1rem, 3vw, 2rem);
}

.tideline__title {
  font-size: var(--ghost-type-size-2xl);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
  outline: none;
}
</style>
