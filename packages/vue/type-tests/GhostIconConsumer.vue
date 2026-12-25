<script setup lang="ts">
import { GhostIcon, type GhostIconProps } from '../src'

import { markUsed } from './mark-used'

// Readonly artwork is the usual shape of an app's own icon map.
const icons = {
  add: ['M5 12h14', 'M12 5v14'],
  check: 'M5 12.5 10 17.5 19 7',
} as const satisfies Record<string, GhostIconProps['path']>

markUsed(icons)
</script>

<template>
  <GhostIcon
    id="add"
    class="icon"
    :path="icons.add"
    view-box="0 0 24 24"
    stroke-width="1.5"
    aria-label="Add"
  />
  <GhostIcon filled :path="icons.check" />
  <!-- @vue-expect-error GhostVue has no icon names. -->
  <GhostIcon :path="{ name: 'check' }" />
  <GhostIcon><svg viewBox="0 0 16 16" /></GhostIcon>
</template>
