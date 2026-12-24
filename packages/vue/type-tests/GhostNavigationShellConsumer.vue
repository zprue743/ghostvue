<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
  ghostNavigationShellBreakpoints,
  type GhostNavigationShellBreakpoint,
  type GhostNavigationShellExposed,
  type GhostNavigationShellLayout,
} from '../src'

const open = ref(false)
const shell = ref<GhostNavigationShellExposed | null>(null)

const lengths: GhostNavigationShellBreakpoint[] = [
  'md',
  'lg',
  '900px',
  '56.25rem',
  '60em',
  ghostNavigationShellBreakpoints.lg,
]

// @ts-expect-error -- a viewport unit is not a breakpoint
const viewportUnit: GhostNavigationShellBreakpoint = '50vw'
// @ts-expect-error -- unknown name
const unknownName: GhostNavigationShellBreakpoint = 'xl'

function describeLayout(layout: GhostNavigationShellLayout): string {
  return layout
}

function describeRoot(layout: GhostNavigationShellLayout | null): string {
  return layout ?? 'unknown'
}
</script>

<template>
  <GhostNavigationShell
    ref="shell"
    v-slot="{ layout, open: shown, close }"
    v-model:open="open"
    breakpoint="60rem"
    :close-on-navigate="false"
    class="app"
  >
    <GhostNavigationShellPanel
      v-slot="{ layout: form, close: closePanel }"
      label="Main"
      close-label="Close menu"
      :portal-to="shell?.element ?? 'body'"
    >
      <button @click="closePanel()">{{ describeLayout(form) }}</button>
    </GhostNavigationShellPanel>
    <!-- @vue-expect-error -- label is a string -->
    <GhostNavigationShellPanel :label="1" />
    <GhostNavigationShellContent as="main" :hidden="shown">
      <GhostNavigationShellTrigger type="submit" disabled @click="close()">
        {{ describeRoot(layout) }} {{ viewportUnit }} {{ unknownName }}
        {{ lengths }}
      </GhostNavigationShellTrigger>
      <GhostNavigationShellTrigger as="a" href="#menu" />
    </GhostNavigationShellContent>
  </GhostNavigationShell>
</template>
