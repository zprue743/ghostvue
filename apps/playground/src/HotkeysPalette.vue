<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteList,
  GhostCommandPaletteTitle,
} from '@ghostvue/themes'
import { useGhostHotkeys, type GhostCommandPaletteExposed } from '@ghostvue/vue'

/*
 * Test-only, for HotkeysFixture: several of these on one page open with the same
 * keys. One with `scoped` answers only while focus is in its region.
 */
const props = defineProps<{ name: string; scoped?: boolean }>()

const palette = useTemplateRef<GhostCommandPaletteExposed>('palette')
const region = useTemplateRef<HTMLElement>('region')

useGhostHotkeys(
  [
    {
      keys: ['mod', 'k'],
      handler: () => {
        palette.value?.open()
      },
      allowInEditable: true,
    },
  ],
  props.scoped ? { within: region } : {},
)
</script>

<template>
  <div ref="region">
    <input :aria-label="`${name} filter`" />
    <GhostCommandPalette ref="palette">
      <GhostCommandPaletteContent>
        <GhostCommandPaletteTitle>{{ name }}</GhostCommandPaletteTitle>
        <GhostCommandPaletteInput aria-label="Search" />
        <GhostCommandPaletteList>
          <GhostCommandPaletteItem id="open">Open</GhostCommandPaletteItem>
        </GhostCommandPaletteList>
      </GhostCommandPaletteContent>
    </GhostCommandPalette>
  </div>
</template>
