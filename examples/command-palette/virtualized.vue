<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteEmpty,
  GhostCommandPaletteGroup,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteLabel,
  GhostCommandPaletteList,
  GhostCommandPaletteOverlay,
  GhostCommandPaletteTitle,
  GhostCommandPaletteTrigger,
  type GhostCommandPaletteCommandPayload,
} from '@ghostvue/vue'

// 2,000 generated entries stand in for a large application catalog.
const catalog = [
  {
    name: 'Records',
    limit: 40,
    entries: Array.from({ length: 1960 }, (_, index) => ({
      id: `record-${String(index + 1)}`,
      label: `Open record ${String(index + 1).padStart(4, '0')}`,
    })),
  },
  {
    name: 'Reports',
    limit: 10,
    entries: Array.from({ length: 40 }, (_, index) => ({
      id: `report-${String(index + 1)}`,
      label: `Open report ${String(index + 1).padStart(2, '0')}`,
    })),
  },
]

/*
 * The palette has no `virtualized` prop (C9). Each group renders its first
 * matches only, so the arrow keys, End and the result count agree with what
 * is on screen, and typing is how people reach the rest. The count is part of
 * the group's label, which names the group for screen readers too.
 */
const search = ref('')
const opened = ref('Nothing yet')

const count = (value: number) => value.toLocaleString('en-US')

const groups = computed(() => {
  const query = search.value.trim().toLowerCase()
  return catalog
    .map(({ name, limit, entries }) => {
      const matches = entries.filter(({ label }) =>
        label.toLowerCase().includes(query),
      )
      return {
        name,
        label:
          matches.length > limit
            ? `${name}, ${count(limit)} of ${count(matches.length)}`
            : name,
        shown: matches.slice(0, limit),
      }
    })
    .filter(({ shown }) => shown.length > 0)
})

function onCommand({ id }: GhostCommandPaletteCommandPayload): void {
  opened.value =
    catalog.flatMap(({ entries }) => entries).find((entry) => entry.id === id)
      ?.label ?? id
}
</script>

<template>
  <div>
    <GhostCommandPalette
      v-model:search="search"
      highlight-first
      @command="onCommand"
    >
      <GhostCommandPaletteTrigger>Find an entry</GhostCommandPaletteTrigger>
      <GhostCommandPaletteOverlay class="command-palette-demo__overlay" />
      <GhostCommandPaletteContent class="command-palette-demo">
        <GhostCommandPaletteTitle>Find an entry</GhostCommandPaletteTitle>
        <GhostCommandPaletteInput placeholder="Record or report number" />
        <GhostCommandPaletteList>
          <GhostCommandPaletteGroup v-for="group in groups" :key="group.name">
            <GhostCommandPaletteLabel>{{
              group.label
            }}</GhostCommandPaletteLabel>
            <GhostCommandPaletteItem
              v-for="entry in group.shown"
              :id="entry.id"
              :key="entry.id"
            >
              {{ entry.label }}
            </GhostCommandPaletteItem>
          </GhostCommandPaletteGroup>
          <GhostCommandPaletteEmpty>No entries match.</GhostCommandPaletteEmpty>
        </GhostCommandPaletteList>
      </GhostCommandPaletteContent>
    </GhostCommandPalette>
    <p>
      Opened: <output>{{ opened }}</output>
    </p>
  </div>
</template>

<style>
/*
 * Headless GhostCommandPalette ships behavior only: the overlay and content
 * are portaled to <body> with no position, surface or item states. This
 * consumer CSS is unscoped on purpose, so the block can be copied into an app
 * stylesheet as is, and prefixed so it cannot collide with page styles. Parts
 * below the content are reached through `data-part`.
 *
 * Colors read GhostVue semantic tokens when a theme is loaded and fall back
 * to CSS system colors, which follow light and dark on their own. Rows keep
 * fixed geometry: highlight and disabled only change color. The highlight
 * follows `data-highlighted`, because focus stays in the input. Nothing
 * animates, so reduced motion needs no override.
 */
.command-palette-demo__overlay {
  background-color: rgb(0 0 0 / 45%);
  inset: 0;
  position: fixed;
  z-index: 50;
}

/* Anchored near the top so the input stays put as results change. */
.command-palette-demo {
  background-color: var(--ghost-elevation-4-bg, Canvas);
  border: 1px solid var(--ghost-elevation-4-border, GrayText);
  border-radius: var(--ghost-radius-lg, 0.5rem);
  box-shadow: var(--ghost-elevation-4-shadow, 0 1rem 2rem rgb(0 0 0 / 25%));
  box-sizing: border-box;
  color: var(--ghost-surface-fg, CanvasText);
  display: grid;
  gap: 0.5rem;
  inline-size: min(calc(100vw - 2rem), 32rem);
  left: 50%;
  max-block-size: calc(100dvh - 2rem);
  overflow: auto;
  padding: 0.75rem;
  position: fixed;
  top: min(12dvh, 8rem);
  transform: translateX(-50%);
  z-index: 50;
}

.command-palette-demo [data-part='title'] {
  border: 0;
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: normal;
  line-height: 1.4;
  margin: 0;
  padding: 0;
}

.command-palette-demo [data-part='input'] {
  background-color: var(--ghost-surface-bg, Field);
  border: 1px solid var(--ghost-border-strong, GrayText);
  border-radius: var(--ghost-radius-md, 0.375rem);
  box-sizing: border-box;
  color: var(--ghost-text-default, FieldText);
  font: inherit;
  inline-size: 100%;
  padding: 0.5rem 0.75rem;
}

.command-palette-demo [data-part='input']:focus-visible {
  outline: 2px solid var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
}

.command-palette-demo [data-part='list'] {
  max-block-size: min(50dvh, 18rem);
  overflow: auto;
}

.command-palette-demo [data-part='label'] {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.25rem 0.75rem;
}

.command-palette-demo [data-part='separator'] {
  border-block-start: 1px solid var(--ghost-border-default, GrayText);
  margin-block: 0.25rem;
}

.command-palette-demo [role='option'] {
  border-radius: var(--ghost-radius-sm, 0.25rem);
  cursor: default;
  /* A transparent outline turns into a visible ring under forced colors. */
  outline: 2px solid transparent;
  outline-offset: -2px;
  padding: 0.375rem 0.75rem;
}

.command-palette-demo [role='option'][data-highlighted] {
  background-color: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-action-primary-fg, HighlightText);
}

.command-palette-demo [role='option'][aria-disabled='true'] {
  color: var(--ghost-text-muted, GrayText);
  cursor: not-allowed;
}

.command-palette-demo [data-part='empty'],
.command-palette-demo > p {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.875rem;
  margin: 0;
  padding: 0.375rem 0.75rem;
}

@media (forced-colors: active) {
  .command-palette-demo [role='option'][aria-disabled='true'] {
    color: GrayText;
  }

  .command-palette-demo [role='option'][data-highlighted] {
    background-color: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }
}
</style>
