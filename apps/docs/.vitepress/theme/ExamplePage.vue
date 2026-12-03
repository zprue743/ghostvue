<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import {
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  useId,
  useTemplateRef,
  watch,
} from 'vue'

import { createDocsTransitionSetter } from './docs-theme-transition'
import DemoXrayLayer from './DemoXrayLayer.vue'
import DocsRadioGroup from './DocsRadioGroup.vue'
import { DOCS_THEME_OPTIONS, type DocsThemeName } from './restore-theme'
import { useDocsTheme } from './use-docs-theme'

/** A component an example uses, linked to its page under `/components/`. */
interface BuiltWithComponent {
  /** Public component name, as the component page's title shows it. */
  name: string
  /** Page slug under `/components/`, e.g. `data-table`. */
  slug: string
}

/**
 * Shared layout for every page under `docs/examples/`.
 *
 * - `builtWith` lists the components the example uses, each linking to its
 *   docs page.
 * - The default slot is the running app. The toolbar sits directly above it.
 * - The `source` slot holds the example's code, normally a markdown
 *   `::: code-group` so each file is a tab. It opens in a panel beside the app
 *   on wide screens and below it on narrow ones.
 * - The `toolbar` slot appends extra controls after the built-in ones,
 *   before the X-ray and source toggles.
 * - The `walkthrough` slot holds the numbered "Try it with the keyboard"
 *   steps, one `<li>` each, with every key shown in a `GhostKbd` so modifier
 *   labels follow the reader's platform. It sits above the toolbar so it is
 *   read before the app, and is omitted when the slot is empty. Any shortcut
 *   a step names belongs to the example app and is scoped to it; this layout
 *   binds no keys.
 */
defineProps<{
  builtWith: readonly BuiltWithComponent[]
}>()

const builtWithHeadingId = useId()
const walkthroughHeadingId = useId()
const sourceId = useId()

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

/*
 * Closed by default so the app gets the full width on first view; the panel
 * is hidden rather than unrendered so the code fences exist when the docs
 * theme enhances their copy buttons on mount.
 */
const sourceOpen = ref(false)

/*
 * X-ray, the same view as on DemoPreview frames: fades the app and outlines
 * its `[data-part]` structure. Drawers, dialogs and menus teleported to
 * `<body>` are outside the app column, so they keep their skin.
 */
const xrayOn = ref(false)
const app = useTemplateRef<HTMLElement>('app')

onMounted(() => {
  appearance.value = isDark.value ? 'dark' : 'light'
})

onUnmounted(() => {
  pageActive = false
  applyDensity('theme')
})
</script>

<template>
  <div
    class="ghost-example-page"
    :data-source-open="sourceOpen ? '' : undefined"
    :data-xray="xrayOn ? '' : undefined"
  >
    <section
      class="ghost-example-page__built-with"
      :aria-labelledby="builtWithHeadingId"
    >
      <h2 :id="builtWithHeadingId" class="ghost-example-page__label">
        Built with
      </h2>
      <ul class="ghost-example-page__components">
        <li v-for="component in builtWith" :key="component.slug">
          <a :href="withBase(`/components/${component.slug}`)">{{
            component.name
          }}</a>
        </li>
      </ul>
    </section>

    <!--
      An ordered list because the steps build on each other: each one starts
      where the previous step left focus.
    -->
    <section
      v-if="$slots.walkthrough"
      class="ghost-example-page__walkthrough"
      :aria-labelledby="walkthroughHeadingId"
    >
      <h2 :id="walkthroughHeadingId" class="ghost-example-page__label">
        Try it with the keyboard
      </h2>
      <ol class="ghost-example-page__steps">
        <slot name="walkthrough" />
      </ol>
    </section>

    <!--
      A labelled group, not role="toolbar": each radio group is already one
      Tab stop with its own arrow keys, and a toolbar's arrow-key roving
      between controls would fight them.
    -->
    <div
      class="ghost-example-page__toolbar"
      role="group"
      aria-label="Example preview"
    >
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
        <span class="ghost-example-page__label" aria-hidden="true">
          Density
        </span>
        <DocsRadioGroup
          v-model="density"
          label="Density"
          :options="densityOptions"
        />
      </div>
      <slot name="toolbar" />
      <button
        type="button"
        class="ghost-example-page__xray-toggle"
        :aria-pressed="xrayOn ? 'true' : 'false'"
        @click="xrayOn = !xrayOn"
      >
        X-ray
      </button>
      <button
        type="button"
        class="ghost-example-page__source-toggle"
        :aria-expanded="sourceOpen ? 'true' : 'false'"
        :aria-controls="sourceId"
        @click="sourceOpen = !sourceOpen"
      >
        View source
      </button>
    </div>

    <div class="ghost-example-page__stage">
      <div ref="app" class="ghost-example-page__app">
        <slot />
      </div>
      <DemoXrayLayer v-if="xrayOn" :target="app" />
      <!--
        Beside the app the panel scrolls on its own, so it is a focusable,
        named region that keyboard users can scroll.
      -->
      <section
        :id="sourceId"
        class="ghost-example-page__source"
        aria-label="Source"
        tabindex="0"
        :hidden="!sourceOpen"
      >
        <div class="vp-doc">
          <slot name="source" />
        </div>
      </section>
    </div>
  </div>
</template>
