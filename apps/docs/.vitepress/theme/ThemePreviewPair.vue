<script setup lang="ts">
import ThemeSpecimen from './ThemeSpecimen.vue'

/*
 * The same specimen under one theme, light and dark. Each pane is its own
 * `.ghost-theme` host with a pinned `data-ghost-mode`, so the pair reads the
 * same whatever theme or appearance the docs chrome has selected.
 * `ghost-example__preview` opts each pane into the docs demo reset
 * (docs-demo-compat.css) and its subtle canvas fill.
 */
const props = defineProps<{
  /** `data-ghost-theme` value for both panes. */
  theme: string
  /** One-line intent shown under the theme name. */
  intent?: string
}>()

const modes = ['light', 'dark'] as const
</script>

<template>
  <figure
    class="theme-preview-pair"
    data-testid="theme-preview-pair"
    :data-preview-theme="props.theme"
  >
    <figcaption class="theme-preview-pair__caption">
      <code>{{ props.theme }}</code>
      <span v-if="props.intent">{{ props.intent }}</span>
    </figcaption>
    <div
      v-for="mode in modes"
      :key="mode"
      class="ghost-theme ghost-example__preview theme-preview-pair__pane"
      role="group"
      :aria-label="`${props.theme}, ${mode}`"
      :data-ghost-theme="props.theme"
      :data-ghost-mode="mode"
      data-testid="theme-preview-pane"
    >
      <span class="theme-preview-pair__mode">{{ mode }}</span>
      <ThemeSpecimen />
    </div>
  </figure>
</template>

<style>
.theme-preview-pair {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  display: grid;
  margin: 0;
  min-inline-size: 0;
  overflow: hidden;
}

.theme-preview-pair__caption {
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  font-size: 0.875rem;
  gap: 0.25rem 0.5rem;
  line-height: 1.4;
  padding: 0.625rem 0.875rem;
}

.theme-preview-pair__caption span {
  color: var(--vp-c-text-2);
}

/* Keeps the docs example canvas fill (`--ghost-surface-subtle-bg`). */
.theme-preview-pair__pane.ghost-example__preview {
  border-block-start: 1px solid var(--vp-c-divider);
  display: grid;
  gap: 0.5rem;
  padding: 0.875rem;
}

.theme-preview-pair__mode {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-weight: var(--ghost-type-weight-semibold);
  letter-spacing: 0.04em;
  line-height: var(--ghost-type-line-tight);
  text-transform: uppercase;
}
</style>
