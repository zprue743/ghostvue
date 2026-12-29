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
  GhostCommandPaletteSeparator,
  GhostCommandPaletteTitle,
  GhostCommandPaletteTrigger,
  type GhostCommandPaletteCommandPayload,
} from '@ghostvue/vue'

interface Command {
  id: string
  label: string
  disabled?: boolean
}

// Static catalog keyed by the same ids the items emit on `command`.
const groups: { id: string; label: string; commands: Command[] }[] = [
  {
    id: 'navigation',
    label: 'Navigation',
    commands: [
      { id: 'go-dashboard', label: 'Go to dashboard' },
      { id: 'go-issues', label: 'Go to issues' },
      { id: 'go-billing', label: 'Go to billing', disabled: true },
    ],
  },
  {
    id: 'actions',
    label: 'Actions',
    commands: [
      { id: 'create-issue', label: 'Create issue' },
      { id: 'invite-member', label: 'Invite teammate' },
    ],
  },
]

const search = ref('')
const lastCommand = ref('None yet')

// The palette never filters: the consumer decides which items are mounted.
const visibleGroups = computed(() => {
  const query = search.value.trim().toLowerCase()
  return groups
    .map((group) => ({
      ...group,
      commands: group.commands.filter((command) =>
        command.label.toLowerCase().includes(query),
      ),
    }))
    .filter((group) => group.commands.length > 0)
})

function runCommand({ id }: GhostCommandPaletteCommandPayload): void {
  const command = groups
    .flatMap((group) => group.commands)
    .find((entry) => entry.id === id)
  lastCommand.value = command?.label ?? id
}
</script>

<template>
  <div>
    <GhostCommandPalette v-model:search="search" @command="runCommand">
      <GhostCommandPaletteTrigger
        >Open command palette</GhostCommandPaletteTrigger
      >
      <GhostCommandPaletteOverlay class="command-palette-demo__overlay" />
      <GhostCommandPaletteContent class="command-palette-demo">
        <GhostCommandPaletteTitle>Command palette</GhostCommandPaletteTitle>
        <GhostCommandPaletteInput placeholder="Type a command" />
        <GhostCommandPaletteList>
          <template v-for="(group, index) in visibleGroups" :key="group.id">
            <GhostCommandPaletteSeparator v-if="index > 0" />
            <GhostCommandPaletteGroup>
              <GhostCommandPaletteLabel>{{
                group.label
              }}</GhostCommandPaletteLabel>
              <GhostCommandPaletteItem
                v-for="command in group.commands"
                :id="command.id"
                :key="command.id"
                :disabled="command.disabled === true"
              >
                {{ command.label }}
              </GhostCommandPaletteItem>
            </GhostCommandPaletteGroup>
          </template>
          <GhostCommandPaletteEmpty
            >No commands found.</GhostCommandPaletteEmpty
          >
        </GhostCommandPaletteList>
      </GhostCommandPaletteContent>
    </GhostCommandPalette>
    <p>
      Last command: <output>{{ lastCommand }}</output>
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
