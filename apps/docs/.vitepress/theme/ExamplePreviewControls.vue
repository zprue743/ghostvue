<script setup lang="ts">
import { useData } from 'vitepress'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

import { createDocsTransitionSetter } from './docs-theme-transition'
import DocsRadioGroup from './DocsRadioGroup.vue'
import { DOCS_THEME_OPTIONS, type DocsThemeName } from './restore-theme'
import { useDocsTheme } from './use-docs-theme'

/*
 * Theme, appearance and density controls for the example pages: the toolbar
 * above one running app (`ExamplePage.vue`) and the row above every preview
 * on the examples index. Renders the three controls only; the caller owns the
 * labelled group around them, so a page can add its own buttons after them.
 *
 * All three write document-level state, so one set of controls restyles
 * every screen on the page at once, including anything a screen teleports to
 * `<body>`.
 */

const themeLabels: Record<DocsThemeName, string> = {
  default: 'Default',
  calm: 'Calm',
  vibrant: 'Vibrant',
  mono: 'Mono',
}
const themeOptions = DOCS_THEME_OPTIONS.map((value) => ({
  value,
  label: themeLabels[value],
}))

/*
 * Flagship and appearance are the site-wide settings, not copies: the theme
 * goes through the same `data-ghost-theme` state as the nav switcher, and
 * appearance writes VitePress `isDark`, which drives the nav appearance
 * switch. Either control therefore updates the other.
 */
const { theme, setTheme } = useDocsTheme()

type Appearance = 'light' | 'dark'
const appearanceOptions = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const satisfies readonly { value: Appearance; label: string }[]
const { isDark } = useData()
/*
 * Starts at `light` to match the server render and is corrected after mount,
 * so the group never hydrates with a mismatch (same approach as the landing
 * page appearance switch).
 */
const appearance = ref<Appearance>('light')
watch(isDark, (dark) => {
  appearance.value = dark ? 'dark' : 'light'
})

const applyAppearance = createDocsTransitionSetter<Appearance>(async (next) => {
  isDark.value = next === 'dark'
  // VitePress applies the appearance class when Vue flushes, and the docs
  // theme mirrors it to `data-ghost-mode`; let both land before the
  // transition takes its "after" snapshot.
  await nextTick()
})

function setAppearance(next: Appearance): void {
  appearance.value = next
  applyAppearance(next)
}

/*
 * The docs have no site-wide density setting, so density belongs to the
 * example page. `theme` leaves `data-ghost-density` unset, so each flagship
 * shows its own default (calm is compact, the others comfortable).
 *
 * It is written on `<html>` rather than around the app because the app's
 * drawers, dialogs, menus and toasts are teleported to `<body>`; a wrapper
 * attribute would leave them at the old density. The page owns that
 * attribute only while mounted and removes it on leave, so other pages keep
 * their own defaults.
 */
type Density = 'theme' | 'compact' | 'comfortable' | 'spacious'
const densityOptions = [
  { value: 'theme', label: 'Theme' },
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'spacious', label: 'Spacious' },
] as const satisfies readonly { value: Density; label: string }[]
const density = ref<Density>('theme')

function applyDensity(next: Density): void {
  const root = document.documentElement
  if (next === 'theme') root.removeAttribute('data-ghost-density')
  else root.setAttribute('data-ghost-density', next)
}

/*
 * The transition runs its update a frame later. Leaving the page in that
 * frame must not write the attribute back after unmount removed it.
 */
let pageActive = true

const requestDensity = createDocsTransitionSetter<Density>((next) => {
  if (pageActive) applyDensity(next)
})

watch(density, requestDensity)

onMounted(() => {
  appearance.value = isDark.value ? 'dark' : 'light'
})

onUnmounted(() => {
  pageActive = false
  applyDensity('theme')
})
</script>

<template>
  <div class="ghost-example-page__control">
    <span class="ghost-example-page__label" aria-hidden="true">Theme</span>
    <DocsRadioGroup
      label="Theme"
      :options="themeOptions"
      :model-value="theme"
      @update:model-value="setTheme"
    />
  </div>
  <div class="ghost-example-page__control">
    <span class="ghost-example-page__label" aria-hidden="true">
      Appearance
    </span>
    <DocsRadioGroup
      label="Appearance"
      :options="appearanceOptions"
      :model-value="appearance"
      @update:model-value="setAppearance"
    />
  </div>
  <div class="ghost-example-page__control">
    <span class="ghost-example-page__label" aria-hidden="true">Density</span>
    <DocsRadioGroup
      v-model="density"
      label="Density"
      :options="densityOptions"
    />
  </div>
</template>
