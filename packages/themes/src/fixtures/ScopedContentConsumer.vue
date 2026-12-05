<script setup lang="ts">
// A consumer's scoped template with content parts: one themed part inline,
// one themed part portaled, and one headless part portaled. Compiled by
// @vitejs/plugin-vue, so the scope id comes from the real SFC pipeline, not a
// hand-set `__scopeId`.
import {
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/vue'

import { GhostDialog } from '../ghost-dialog'
import { GhostDialogContent } from '../ghost-dialog-content'
import { GhostDialogTitle } from '../ghost-dialog-title'
import { GhostPopover } from '../ghost-popover'
import { GhostPopoverContent } from '../ghost-popover-content'
import { GhostPopoverTrigger } from '../ghost-popover-trigger'
</script>

<template>
  <div class="layout">
    <GhostDialog default-open :modal="false">
      <GhostDialogContent class="booking" :portal="false">
        <GhostDialogTitle>Change dates</GhostDialogTitle>
      </GhostDialogContent>
    </GhostDialog>
    <GhostPopover default-open>
      <GhostPopoverTrigger>Share</GhostPopoverTrigger>
      <GhostPopoverContent class="share">Share settings</GhostPopoverContent>
    </GhostPopover>
    <GhostTooltip default-open>
      <GhostTooltipTrigger>Save</GhostTooltipTrigger>
      <GhostTooltipContent class="hint">Saves a draft</GhostTooltipContent>
    </GhostTooltip>
  </div>
</template>

<style scoped>
.booking,
.share,
.hint {
  inline-size: 20rem;
}
</style>
