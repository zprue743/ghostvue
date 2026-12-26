<script setup lang="ts">
import { computed, ref } from 'vue'

import { exampleLoader } from '../../../../examples/load'
import type { GhostExampleDefinition } from '../../../../examples/registry'
import { exampleSetup } from '../../../../examples/setup'
import { defineDemoPreview } from './demo-preview-async'
import {
  type DemoPlaygroundOverrides,
  demoPlaygroundFor,
} from './demo-playgrounds'
import DemoPlaygroundPanel from './DemoPlaygroundPanel.vue'
import DemoPreview from './DemoPreview.vue'
import ExampleSandbox from './ExampleSandbox.vue'
import ExampleSetup from './ExampleSetup.vue'

/*
 * Id adapter: markdown keeps writing `<GhostExample id="button/icon-only" />`.
 * This component resolves the id against the example loader and hands title,
 * layer, description, the lazy demo and the highlighted source to
 * `DemoPreview`, which owns the frame and its controls. Ids with a typed props
 * playground also get its panel in the frame's controls slot.
 */
const props = defineProps<{
  /** Path-derived example id (`button/icon-only`). */
  id: string
  /**
   * The example's catalog entry. The docs markdown pipeline writes it on the
   * tag, so that pages do not load the catalog; see `bindExampleMeta`.
   */
  meta?:
    Pick<GhostExampleDefinition, 'title' | 'description' | 'layer'> | undefined
}>()

const slots = defineSlots<{
  /**
   * Highlighted source for this example. The docs markdown pipeline fills it
   * with a `<<<` snippet of the same SFC the preview mounts.
   */
  default?: () => unknown
}>()

const title = computed(() => props.meta?.title ?? props.id)
/** File name for the source strip: `button/icon-only` → `icon-only.vue`. */
const sourceLabel = computed(
  () => `${props.id.split('/').pop() ?? props.id}.vue`,
)
const loader = exampleLoader(props.id)

if (!loader) {
  // Fail the docs build when a page points at an id that has no file.
  throw new Error(
    `Unknown example "${props.id}". Add ${props.id}.vue under examples/ and register it.`,
  )
}

const Preview = defineDemoPreview(loader)

/*
 * Opt-in typed props playground (see `demo-playgrounds.ts`). Overrides are
 * bound to the demo as declared props, never as fallthrough attributes, and
 * an empty object leaves the SFC on its own declared defaults. Changing or
 * resetting them re-renders the same demo instance; nothing remounts.
 */
const playground = demoPlaygroundFor(props.id)
const overrides = ref<DemoPlaygroundOverrides>({})

/**
 * How to run the copied file with the current settings; an unregistered
 * example has no known layer.
 */
const setup = computed(() =>
  props.meta
    ? exampleSetup(props.id, props.meta.layer, overrides.value)
    : undefined,
)
</script>

<template>
  <DemoPreview
    :data-example-id="id"
    :title="title"
    :layer="meta?.layer"
    :description="meta?.description"
    :source-label="sourceLabel"
  >
    <Preview v-bind="overrides" />

    <template v-if="playground" #controls>
      <DemoPlaygroundPanel
        v-model="overrides"
        :title="title"
        :playground="playground"
      />
    </template>

    <!--
      With a playground the code below is still the unmodified SFC. Say so,
      so it is not read as the current settings; the setup and the sandbox
      pass those as props. The frame puts the note above the source strip, so
      it never sits between Copy and the code it copies.
    -->
    <template
      v-if="slots.default && (setup || playground)"
      #source-note="{ readSource }"
    >
      <ExampleSetup v-if="setup" :title="title" :setup="setup" />
      <ExampleSandbox
        v-if="meta"
        :id="id"
        :title="title"
        :layer="meta.layer"
        :settings="overrides"
        :read-source="readSource"
      />
      <p
        v-if="playground"
        class="ghost-example__source-note"
        data-testid="ghost-example-source-note"
      >
        Original source. Both ways to run it above pass the playground settings
        as props.
      </p>
    </template>

    <template v-if="slots.default" #source>
      <slot />
    </template>
  </DemoPreview>
</template>
