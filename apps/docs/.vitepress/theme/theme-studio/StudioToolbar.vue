<script setup lang="ts">
import {
  GhostButton,
  GhostIcon,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'

import ExportTheme from './files/ExportTheme.vue'
import OpenTheme from './files/OpenTheme.vue'
import type { ThemeStudio } from './use-theme-studio'

/* What works on the whole theme. The slots are for more controls. */
const props = defineProps<{ studio: ThemeStudio }>()
const mode = defineModel<'light' | 'dark'>('mode', { required: true })
const settingsOpen = defineModel<boolean>('settingsOpen', { required: true })

const { changed, canUndo, canRedo } = props.studio

const modes = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const
</script>

<template>
  <div class="theme-studio__history" role="group" aria-label="Changes">
    <!-- Not `disabled`: the button with focus would lose it. -->
    <GhostButton
      variant="ghost"
      tone="neutral"
      size="sm"
      icon-only
      aria-label="Undo"
      :aria-disabled="!canUndo"
      aria-keyshortcuts="Control+Z Meta+Z"
      @click="studio.undo"
    >
      <GhostIcon :path="['M8 5 4 9l4 4', 'M4 9h10a6 6 0 0 1 0 12h-3']" />
    </GhostButton>
    <GhostButton
      variant="ghost"
      tone="neutral"
      size="sm"
      icon-only
      aria-label="Redo"
      :aria-disabled="!canRedo"
      aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
      @click="studio.redo"
    >
      <GhostIcon :path="['m16 5 4 4-4 4', 'M20 9H10a6 6 0 0 0 0 12h3']" />
    </GhostButton>
    <GhostButton
      variant="ghost"
      tone="neutral"
      size="sm"
      :aria-disabled="changed.size === 0"
      @click="studio.resetAll"
      >Reset all</GhostButton
    >
  </div>
  <slot />
  <GhostSegmentedControl
    v-model="mode"
    size="sm"
    aria-label="Mode of the preview"
  >
    <GhostSegmentedControlItem
      v-for="option in modes"
      :key="option.value"
      :value="option.value"
      >{{ option.label }}</GhostSegmentedControlItem
    >
  </GhostSegmentedControl>
  <div class="theme-studio__files" role="group" aria-label="Theme file">
    <OpenTheme :studio="studio" />
    <ExportTheme :studio="studio" />
  </div>
  <!-- Buttons that open something in the place of the settings. -->
  <slot name="panels" />
  <GhostButton
    class="theme-studio__toggle"
    variant="outline"
    tone="neutral"
    size="sm"
    aria-label="Theme settings"
    :aria-expanded="settingsOpen"
    @click="settingsOpen = !settingsOpen"
    >Settings</GhostButton
  >
</template>
