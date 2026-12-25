<script setup lang="ts">
import { h, type FunctionalComponent } from 'vue'

import { GhostButton, GhostIcon } from '@ghostvue/themes'

/*
 * GhostIcon fixture for the browser tests (docs/components/icon-spec.md, "Test
 * plan"). The walkthroughs run on examples/icon/*; this section adds what no
 * example shows: an icon component that sets its own pixel size and hides
 * itself, as icon libraries do.
 */
const LibraryIcon: FunctionalComponent = () =>
  h(
    'svg',
    {
      width: 48,
      height: 48,
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      'aria-hidden': 'true',
    },
    [h('path', { d: 'M4 4h16v16H4z' })],
  )
</script>

<template>
  <section aria-labelledby="icon-heading">
    <h2 id="icon-heading">GhostIcon</h2>
    <p>An icon library's component in a button, and with a name of its own.</p>
    <div class="ghost-theme">
      <GhostButton size="sm" variant="outline" tone="neutral">
        <GhostIcon data-testid="icon-library"><LibraryIcon /></GhostIcon>
        Stop
      </GhostButton>
      <GhostIcon aria-label="Stopped"><LibraryIcon /></GhostIcon>
    </div>
  </section>
</template>
