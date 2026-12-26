<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'

import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/mono.css'
import {
  GhostButton,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  startThemeTransition,
} from '@ghostvue/themes'

interface Choice {
  theme: 'default' | 'calm' | 'mono'
  /** `auto` sets no attribute, so the system decides. */
  mode: 'auto' | 'light' | 'dark'
  /** `auto` sets no attribute, so the palette decides. */
  density: 'auto' | 'compact' | 'spacious'
}

const settings = [
  {
    key: 'theme',
    label: 'Palette',
    options: { default: 'Default', calm: 'Calm', mono: 'Mono' },
  },
  {
    key: 'mode',
    label: 'Mode',
    options: { auto: 'System', light: 'Light', dark: 'Dark' },
  },
  {
    key: 'density',
    label: 'Density',
    options: { auto: 'Palette', compact: 'Compact', spacious: 'Spacious' },
  },
] as const

const storageKey = 'appearance'
const defaults: Choice = { theme: 'default', mode: 'auto', density: 'auto' }
const choice = ref<Choice>({ ...defaults })

// This demo styles one card. In your app, use `document.documentElement`.
const host = useTemplateRef<HTMLElement>('host')

/** The attributes of a choice. `null` removes one. */
function toTarget({ theme, mode, density }: Choice) {
  return {
    theme,
    mode: mode === 'auto' ? null : mode,
    density: density === 'auto' ? null : density,
  }
}

function change(next: Partial<Choice>): void {
  choice.value = { ...choice.value, ...next }
  if (host.value) void startThemeTransition(host.value, toTarget(choice.value))
  try {
    localStorage.setItem(storageKey, JSON.stringify(choice.value))
  } catch {
    // Storage can be blocked. The choice then lasts until the page closes.
  }
}

/** The stored choice, without values that this version does not offer. */
function readStored(): Partial<Choice> {
  try {
    const stored = JSON.parse(
      localStorage.getItem(storageKey) ?? '{}',
    ) as Record<string, string>
    return Object.fromEntries(
      settings
        .map(({ key, options }) => [key, stored[key], options] as const)
        .filter(([, value, options]) => value && Object.hasOwn(options, value)),
    ) as Partial<Choice>
  } catch {
    return {}
  }
}

onMounted(() => {
  choice.value = { ...defaults, ...readStored() }
  // Only for the card, and without a crossfade: your app's inline script sets
  // these attributes before the first paint.
  for (const [key, value] of Object.entries(toTarget(choice.value))) {
    if (value) host.value?.setAttribute(`data-ghost-${key}`, value)
  }
})
</script>

<template>
  <section ref="host" class="ghost-theme settings" aria-label="Appearance">
    <div v-for="{ key, label, options } in settings" :key="key" class="row">
      <span :id="`appearance-${key}`">{{ label }}</span>
      <GhostSegmentedControl
        size="sm"
        :aria-labelledby="`appearance-${key}`"
        :model-value="choice[key]"
        @update:model-value="(next) => change({ [key]: next })"
      >
        <GhostSegmentedControlItem
          v-for="(text, value) in options"
          :key="value"
          :value="value"
        >
          {{ text }}
        </GhostSegmentedControlItem>
      </GhostSegmentedControl>
    </div>
    <GhostButton
      variant="outline"
      tone="neutral"
      size="sm"
      @click="change(defaults)"
    >
      Reset
    </GhostButton>
  </section>
</template>

<style scoped>
.settings {
  background: var(--ghost-surface-bg);
  border: 1px solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  color: var(--ghost-surface-fg);
  display: grid;
  gap: var(--ghost-space-gap-md);
  justify-items: start;
  max-inline-size: 24rem;
  padding: var(--ghost-space-inset-lg);
}

.row {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}
</style>
