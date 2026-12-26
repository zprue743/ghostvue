<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostDialog,
  GhostDialogContent,
  GhostDialogTitle,
  GhostToastProvider,
  GhostToastViewport,
  type GhostToastPlacement,
} from '@ghostvue/themes'

import ToastRegionControls from './ToastRegionControls.vue'

/*
 * Browser fixture for the corner and the mount target of the toast region
 * (tests/e2e/toast-region.spec.ts; toast spec, "Placement and target").
 *
 * - `placement` query: the first corner. The select changes it later.
 * - `inline` query: present to render without a portal.
 */
const query = new URLSearchParams(location.search)
const placement = ref(
  (query.get('placement') ?? 'bottom-end') as GhostToastPlacement,
)
const portal = !query.has('inline')
const placements: GhostToastPlacement[] = [
  'top-start',
  'top',
  'top-end',
  'bottom-start',
  'bottom',
  'bottom-end',
]
const target = ref('body')
const panelMounted = ref(true)
const dialogOpen = ref(false)

/** One update removes the panel and sends the region elsewhere. */
function closePanel(): void {
  panelMounted.value = false
  target.value = 'body'
}
</script>

<template>
  <h1>Toast region</h1>
  <GhostToastProvider>
    <ToastRegionControls />
    <select v-model="placement" aria-label="Placement">
      <option v-for="value in placements" :key="value">{{ value }}</option>
    </select>
    <select v-model="target" aria-label="Target">
      <option>body</option>
      <option>#panel</option>
      <option>#live-panel</option>
      <option>#missing</option>
    </select>
    <button type="button" @click="closePanel">Close panel</button>
    <button type="button" @click="panelMounted = false">Remove panel</button>
    <button type="button" @click="dialogOpen = true">Open dialog</button>
    <GhostToastViewport
      :placement="placement"
      :portal="portal"
      :portal-to="target"
    />
    <GhostDialog v-model:open="dialogOpen">
      <GhostDialogContent>
        <GhostDialogTitle>Settings</GhostDialogTitle>
        <button type="button">Save</button>
      </GhostDialogContent>
    </GhostDialog>
  </GhostToastProvider>
  <div
    v-if="panelMounted"
    id="panel"
    data-ghost-theme="vibrant"
    data-ghost-mode="dark"
  />
</template>
