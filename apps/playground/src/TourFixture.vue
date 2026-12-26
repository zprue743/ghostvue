<script setup lang="ts">
/*
 * A themed tour that the test steers. Used by tests/e2e/ghost-tour.spec.ts.
 *
 * `window.tourFixture` is the state of this component. Targets are put into
 * `#stage`, or are in the dialog and the popover below. `?open` opens the tour on
 * the first render, when nothing has focus.
 */
import {
  GhostDialog,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  GhostTour,
} from '@ghostvue/themes'
import { reactive } from 'vue'

import type { TourFixtureState } from './tour-fixture'

const state = reactive<TourFixtureState>({
  mounted: true,
  open: new URLSearchParams(window.location.search).has('open'),
  value: undefined,
  steps: [
    { value: 'a', title: 'First', description: 'About A.', target: '#a' },
    { value: 'b', title: 'Second', description: 'About B.', target: '#b' },
    { value: 'c', title: 'Third', description: 'About C.', target: '#c' },
  ],
  returnTo: undefined,
  dialog: false,
  popover: false,
  log: [],
})
window.tourFixture = state

function returnFocus(): HTMLElement | null {
  return state.returnTo === undefined
    ? null
    : document.querySelector<HTMLElement>(state.returnTo)
}
</script>

<template>
  <button id="opener" type="button" @click="state.open = true">Start</button>
  <div id="stage" />

  <GhostPopover v-model:open="state.popover">
    <GhostPopoverTrigger>Filters</GhostPopoverTrigger>
    <GhostPopoverContent aria-label="Filters">
      <button id="in-popover" type="button">Apply</button>
    </GhostPopoverContent>
  </GhostPopover>

  <GhostDialog v-model:open="state.dialog">
    <GhostDialogOverlay />
    <GhostDialogContent>
      <GhostDialogTitle>Settings</GhostDialogTitle>
      <button id="in-dialog" type="button" @click="state.open = true">
        Explain
      </button>
    </GhostDialogContent>
  </GhostDialog>

  <GhostTour
    v-if="state.mounted"
    v-model="state.value"
    v-model:open="state.open"
    :steps="state.steps"
    :return-focus="returnFocus"
    @finish="state.log.push('finish')"
    @dismiss="state.log.push(`dismiss ${$event.value}`)"
    @update:open="state.log.push(`open ${String($event)}`)"
  />
</template>
