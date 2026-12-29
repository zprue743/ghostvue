<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostSplitter,
  GhostSplitterHandle,
  GhostSplitterPanel,
  type GhostSplitterExposed,
  type GhostSplitterHandleProps,
  type GhostSplitterLength,
  type GhostSplitterPanelProps,
  type GhostSplitterProps,
  type GhostSplitterResizeEndEvent,
} from '../src'

import { markUsed } from './mark-used'

const size = ref(30)
const collapsed = ref(false)
const splitter = useTemplateRef<GhostSplitterExposed>('splitter')
const element: HTMLElement | null | undefined = splitter.value?.element

const lengths: GhostSplitterLength[] = [10, '200px']
// @ts-expect-error a length is a percent as a number, or pixels
const percentText: GhostSplitterLength = '10%'
// @ts-expect-error a panel needs its side
const panel: GhostSplitterPanelProps = {}
const handle: GhostSplitterHandleProps = { 'aria-label': 'Files width' }
const props: GhostSplitterProps = {
  size: undefined,
  primary: 'end',
  unsplit: true,
}
// @ts-expect-error the app decides when, there is no breakpoint
const breakpoint: GhostSplitterProps = { unsplit: '40rem' }

function save(event: GhostSplitterResizeEndEvent): void {
  size.value = event.size
  collapsed.value = event.collapsed
}

markUsed([element, lengths, percentText, panel, handle, props, breakpoint])
</script>

<template>
  <GhostSplitter
    ref="splitter"
    v-model:size="size"
    v-model:collapsed="collapsed"
    class="mine"
    min="200px"
    :secondary-min="20"
    collapsible
    :unsplit="size > 50"
    @resize-end="save"
  >
    <GhostSplitterPanel id="files" side="start">Files</GhostSplitterPanel>
    <GhostSplitterHandle aria-label="Files width" />
    <GhostSplitterPanel side="end">Editor</GhostSplitterPanel>
  </GhostSplitter>
  <!-- @vue-expect-error a panel needs its side -->
  <GhostSplitterPanel>Files</GhostSplitterPanel>
</template>
