<script setup lang="ts">
/*
 * Themed dialogs that share one z-index, so their order in <body> decides which
 * one is on top. Used by tests/e2e/dialog-stacking.spec.ts.
 *
 * - mounted: the app opens the dialog in its own mounted hook.
 * - sibling: "Edit" opens "Confirm", which is declared before it.
 * - together: "Edit" and the "Details" dialog nested in it are open on the first render.
 *
 * `?opener=usable|disabled|removed` gives both dialogs a trigger; the nested
 * one's cannot take focus in the last two.
 */
import {
  GhostButton,
  GhostDialog,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'
import { onMounted, ref } from 'vue'

const query = new URLSearchParams(window.location.search)
const fixture = query.get('case')
const opener = query.get('opener')

const editOpen = ref(fixture === 'together')
const confirmOpen = ref(false)
const detailsOpen = ref(fixture === 'together')
const status = ref('open')
const presses = ref<string[]>([])

onMounted(() => {
  if (fixture === 'mounted') editOpen.value = true
})
</script>

<template>
  <GhostButton @click="editOpen = true">Open</GhostButton>
  <output data-testid="presses">{{ presses.join(' ') }}</output>

  <GhostDialog v-model:open="confirmOpen">
    <GhostDialogOverlay data-testid="confirm-overlay" />
    <GhostDialogContent data-testid="confirm">
      <GhostDialogTitle>Confirm</GhostDialogTitle>
      <GhostButton @click="presses.push('confirm')">Delete</GhostButton>
    </GhostDialogContent>
  </GhostDialog>

  <GhostDialog v-model:open="editOpen">
    <GhostDialogTrigger v-if="opener" :as="GhostButton">
      Edit in place
    </GhostDialogTrigger>
    <GhostDialogOverlay data-testid="edit-overlay" />
    <GhostDialogContent data-testid="edit">
      <GhostDialogTitle>Edit</GhostDialogTitle>
      <GhostSelect v-model="status">
        <GhostSelectTrigger aria-label="Status">
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent data-testid="status-list">
          <GhostSelectOption value="open">Open</GhostSelectOption>
          <GhostSelectOption value="closed">Closed</GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>
      <GhostButton @click="presses.push('edit')">Save</GhostButton>
      <GhostButton @click="confirmOpen = true">Remove</GhostButton>

      <GhostDialog v-model:open="detailsOpen">
        <GhostDialogTrigger
          v-if="opener && opener !== 'removed'"
          :as="GhostButton"
          :disabled="opener === 'disabled'"
        >
          More details
        </GhostDialogTrigger>
        <GhostDialogOverlay data-testid="details-overlay" />
        <GhostDialogContent data-testid="details">
          <GhostDialogTitle>Details</GhostDialogTitle>
          <GhostButton @click="presses.push('details')">Apply</GhostButton>
        </GhostDialogContent>
      </GhostDialog>
    </GhostDialogContent>
  </GhostDialog>
</template>
