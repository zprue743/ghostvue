<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { useGhostClipboard } from '@ghostvue/vue'

import CopyCodeIcon from './CopyCodeIcon.vue'
import { DEMO_COPY_STATUS_MS } from './demo-preview-controls'

/**
 * The `main.ts` an example needs in an app of its own, closed until asked for.
 * A native `<details>`, so it needs no state and find-in-page can open it.
 */
const props = defineProps<{
  /** Title of the example; names the copy button. */
  title: string
  /** Text of the file, from `examples/setup.ts`. */
  setup: string
}>()

const code = useTemplateRef<HTMLElement>('code')

const {
  state: copyState,
  announcement,
  liveRegionProps,
  copy,
} = useGhostClipboard({
  copiedDuration: DEMO_COPY_STATUS_MS,
  messages: {
    copied: 'Copied',
    failed: 'Copy failed. The setup is selected below; press Ctrl+C or ⌘C.',
  },
})

/*
 * An older write that fails after a newer one must not replace the reader's
 * selection; the clipboard state does not say which write failed.
 */
let copyRequest = 0

function copySetup(): void {
  const request = ++copyRequest
  void copy(props.setup).then((copied) => {
    if (copied || request !== copyRequest || !code.value) return
    window.getSelection()?.selectAllChildren(code.value)
  })
}
</script>

<template>
  <details class="ghost-example__setup" data-testid="ghost-example-setup">
    <summary class="ghost-example__setup-summary">Run it in your app</summary>
    <div class="ghost-example__source-strip">
      <span class="ghost-example__source-label">main.ts</span>
      <button
        class="ghost-example__copy"
        type="button"
        :aria-label="`Copy ${title} setup`"
        :data-copied="copyState === 'copied' ? '' : undefined"
        :data-state="copyState"
        @click="copySetup"
      >
        <CopyCodeIcon />
      </button>
      <span
        class="ghost-example__setup-status"
        v-bind="liveRegionProps"
        :data-state="copyState"
      >
        <span :key="announcement.key">{{ announcement.text }}</span>
      </span>
    </div>
    <!-- No <pre>: the frame's Copy and its readers look for the example there. -->
    <div ref="code" class="ghost-example__setup-code">{{ setup }}</div>
  </details>
</template>
