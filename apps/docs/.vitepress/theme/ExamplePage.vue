<script setup lang="ts">
import { withBase } from 'vitepress'
import { ref, useId, useTemplateRef } from 'vue'

import DemoXrayLayer from './DemoXrayLayer.vue'
import ExampleLayerToggle from './ExampleLayerToggle.vue'
import ExamplePreviewControls from './ExamplePreviewControls.vue'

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
 * - `layers`, when a screen is built twice (themed and headless), puts links
 *   between the two pages first in the toolbar.
 */
defineProps<{
  builtWith: readonly BuiltWithComponent[]
  layers?: { themed: string; headless: string; current: 'themed' | 'headless' }
}>()

const builtWithHeadingId = useId()
const walkthroughHeadingId = useId()
const sourceId = useId()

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
      <ExampleLayerToggle v-if="layers" v-bind="layers" />
      <ExamplePreviewControls />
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
          <p class="ghost-example-page__source-note">
            To run this screen, copy every file into one folder of a Vue app and
            load <code>main.ts</code> from its page. A path in a tab starts at
            that folder.
          </p>
          <slot name="source" />
        </div>
      </section>
    </div>
  </div>
</template>
