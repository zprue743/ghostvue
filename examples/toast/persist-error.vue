<script setup lang="ts">
import { defineComponent, ref, type SlotsType } from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostTextarea,
  GhostToastProvider,
  GhostToastViewport,
  useGhostToast,
  type UseGhostToastReturn,
} from '@ghostvue/vue'

// In an app, any component under GhostToastProvider calls useGhostToast().
// This renderless child only hands that API to the template below.
const ToastApi = defineComponent({
  slots: Object as SlotsType<{
    default: (api: UseGhostToastReturn) => unknown
  }>,
  setup(_props, { slots }) {
    const api = useGhostToast()
    return () => slots.default(api)
  },
})

const notes = ref('Exports now include archived projects.')
const failed = ref(false)

/** The first try fails; the retry, from the dialog or the toast, succeeds. */
function publish(api: UseGhostToastReturn) {
  if (failed.value) {
    failed.value = false
    api.dismiss('publish-status')
    api.toast({ title: 'Published', description: 'Release notes are live.' })
    return
  }
  failed.value = true
  // A fixed id keeps one "publish status" toast: calling toast() again with
  // the same id updates it in place instead of stacking duplicates.
  api.toast({
    id: 'publish-status',
    type: 'error',
    urgency: 'urgent',
    title: 'Publish failed',
    description: 'The server did not respond. Nothing was published.',
    action: {
      label: 'Retry',
      onClick: () => {
        publish(api)
      },
    },
  })
}
</script>

<template>
  <GhostToastProvider>
    <ToastApi v-slot="api">
      <GhostDialog>
        <GhostDialogTrigger>Edit release notes</GhostDialogTrigger>
        <GhostDialogContent class="toast-example-dialog">
          <GhostDialogTitle>Release notes</GhostDialogTitle>
          <GhostDialogDescription>
            The first try to publish fails in this example, so the error toast
            shows above the open dialog.
          </GhostDialogDescription>
          <label class="toast-example-label" for="release-notes">Notes</label>
          <GhostTextarea id="release-notes" v-model="notes" />
          <!-- Tab stays inside an open dialog, so the toast cannot hold the
               only Retry. The toast announces the failure; this text is not a
               live region, so it is not read twice. -->
          <p v-if="failed">Publish failed. Your notes are still here.</p>
          <GhostButton type="button" @click="publish(api)">
            {{ failed ? 'Retry' : 'Publish' }}
          </GhostButton>
          <GhostDialogClose>Close</GhostDialogClose>
        </GhostDialogContent>
      </GhostDialog>
    </ToastApi>
    <!-- Default portal: the stack stays a sibling of the dialog under <body>,
         so it is not made inert while the dialog is open. -->
    <GhostToastViewport class="toast-example-viewport" />
  </GhostToastProvider>
</template>

<!-- Not scoped: the viewport is teleported, outside this component's scope. -->
<style>
/* The dialog is headless, so the example places and frames it. */
.toast-example-dialog {
  position: fixed;
  inset-block-start: 4rem;
  inset-inline: 1rem;
  display: grid;
  gap: 0.75rem;
  justify-items: start;
  max-inline-size: 26rem;
  margin-inline: auto;
  padding: 1.25rem;
  border: 1px solid CanvasText;
  background: Canvas;
  color: CanvasText;
  font-family: system-ui, sans-serif;
}

.toast-example-dialog > * {
  margin: 0;
}

.toast-example-dialog textarea {
  box-sizing: border-box;
  inline-size: 100%;
}

.toast-example-viewport {
  position: fixed;
  inset-block-end: 1rem;
  inset-inline-end: 1rem;
  z-index: 100;
  display: grid;
  gap: 0.5rem;
  max-inline-size: min(24rem, calc(100vw - 2rem));
}

.toast-example-viewport > [data-ghost-toast] {
  display: grid;
  gap: 0.25rem;
  padding: 0.75rem;
  border: 1px solid CanvasText;
  background: Canvas;
  color: CanvasText;
}
</style>
