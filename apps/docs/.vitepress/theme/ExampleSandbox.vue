<script setup lang="ts">
import { computed, useId } from 'vue'

import type { GhostExampleLayer } from '../../../../examples/registry'
import {
  exampleSandbox,
  sandboxExamplePath,
} from '../../../../examples/sandbox'
import type { ExampleSettings } from '../../../../examples/setup'

/**
 * Opens an example, with its current playground settings, as a project on
 * StackBlitz.
 *
 * A plain form, so the browser treats the new tab as the reader's own click
 * and nothing is loaded from or sent to StackBlitz before it. The fields are
 * those of its POST API: https://developer.stackblitz.com/platform/api/post-api
 */
const props = defineProps<{
  id: string
  /** Title of the example; names the button and the project. */
  title: string
  layer: GhostExampleLayer
  settings: ExampleSettings
  /** Text of the example's file, read from the page when it is needed. */
  readSource: () => string
}>()

const hintId = `ghost-example-sandbox-${useId()}`

const action = computed(
  () =>
    `https://stackblitz.com/run?file=${encodeURIComponent(sandboxExamplePath(props.id))}`,
)

/** Fills the form while the browser collects it, so the page holds no copy. */
function addProject(event: FormDataEvent): void {
  const files = exampleSandbox({
    id: props.id,
    layer: props.layer,
    title: props.title,
    source: props.readSource(),
    settings: props.settings,
  })
  const data = event.formData
  data.set('project[title]', `GhostVue: ${props.title}`)
  data.set('project[description]', `${props.id} from the GhostVue docs`)
  data.set('project[template]', 'node')
  for (const [path, content] of Object.entries(files)) {
    data.set(`project[files][${path}]`, content)
  }
}
</script>

<template>
  <form
    class="ghost-example__sandbox"
    data-testid="ghost-example-sandbox"
    method="post"
    target="_blank"
    rel="noopener"
    :action="action"
    @formdata="addProject"
  >
    <button
      class="ghost-example__sandbox-open"
      type="submit"
      :aria-label="`Open in StackBlitz: ${title}`"
      :aria-describedby="hintId"
    >
      Open in StackBlitz
    </button>
    <span :id="hintId">Runs on stackblitz.com, in a new tab.</span>
  </form>
</template>
