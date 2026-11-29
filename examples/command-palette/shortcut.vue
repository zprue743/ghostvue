<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

import {
  GhostCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteEmpty,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteList,
  GhostCommandPaletteOverlay,
  GhostCommandPaletteTitle,
  GhostKbd,
  type GhostCommandPaletteCommandPayload,
  type GhostCommandPaletteExposed,
} from '@ghostvue/vue'

const commands = [
  { id: 'bold', label: 'Toggle bold' },
  { id: 'italic', label: 'Toggle italic' },
  { id: 'clear', label: 'Clear formatting' },
] as const

const palette = useTemplateRef<GhostCommandPaletteExposed>('palette')
const lastCommand = ref('None yet')

/*
 * The application owns the shortcut. The palette installs no global
 * listener; this one calls the exposed `open()`. Mod+K is the usual
 * choice; this app binds Mod+J because its site search owns Mod+K. Focus returns to whatever
 * was focused when the shortcut fired (here, the draft) because the dialog
 * saves the opener even without a visible trigger.
 */
function onKeydown(event: KeyboardEvent): void {
  // Leave a press another handler already claimed, or one inside an IME
  // composition, alone.
  if (event.defaultPrevented || event.isComposing) {
    return
  }
  if (
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    event.key.toLowerCase() === 'j'
  ) {
    event.preventDefault()
    palette.value?.open()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})

function onCommand({ id }: GhostCommandPaletteCommandPayload): void {
  lastCommand.value = commands.find((command) => command.id === id)?.label ?? id
}
</script>

<template>
  <div>
    <p>
      Press <GhostKbd :keys="['mod']">J</GhostKbd> anywhere on this page to open
      the formatting commands.
    </p>
    <textarea aria-label="Draft" rows="3">Release notes draft</textarea>
    <p>
      Last command: <output>{{ lastCommand }}</output>
    </p>
    <GhostCommandPalette ref="palette" @command="onCommand">
      <GhostCommandPaletteOverlay class="command-palette-demo__overlay" />
      <GhostCommandPaletteContent class="command-palette-demo">
        <GhostCommandPaletteTitle>Formatting commands</GhostCommandPaletteTitle>
        <GhostCommandPaletteInput placeholder="Type a command" />
        <GhostCommandPaletteList>
          <GhostCommandPaletteItem
            v-for="command in commands"
            :id="command.id"
            :key="command.id"
          >
            {{ command.label }}
          </GhostCommandPaletteItem>
          <GhostCommandPaletteEmpty
            >No commands found.</GhostCommandPaletteEmpty
          >
        </GhostCommandPaletteList>
      </GhostCommandPaletteContent>
    </GhostCommandPalette>
  </div>
</template>

<style>
/*
 * Headless GhostCommandPalette ships behavior only: the overlay and content
 * are portaled to <body> with no position, surface or item states. This
 * consumer CSS is unscoped on purpose, because portaled parts do not carry
 * the component's scoped attribute, and prefixed so it cannot collide with
 * page styles. Parts below the content are reached through `data-part`.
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
  .command-palette-demo [role='option'][data-highlighted] {
    background-color: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }
}
</style>
