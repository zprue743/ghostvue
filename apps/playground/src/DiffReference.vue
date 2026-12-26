<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostDiff } from '@ghostvue/themes'
import { GhostDiff as GhostUnstyledDiff } from '@ghostvue/vue'

/*
 * GhostDiff fixture for the browser tests (docs/components/diff-spec.md, "Test
 * plan"). The walkthroughs run on examples/diff/*; this section adds a
 * right-to-left page and content below a line in a parent that sizes to its
 * content, which no example shows. The last one is unstyled: the themed table
 * always takes the width it can get.
 */
const long = ref(true)
</script>

<template>
  <section aria-labelledby="diff-heading">
    <h2 id="diff-heading">GhostDiff</h2>
    <p>A changed file on a right-to-left page.</p>
    <div class="ghost-theme" dir="rtl">
      <GhostDiff
        before="retries: 1"
        after="retries: 3"
        title=".config.yml"
        data-testid="diff-rtl"
      />
      <GhostDiff
        before="retries: 1"
        :after="`retries: 3 # ${'one more word '.repeat(20)}`"
        title="long.yml"
        data-testid="diff-rtl-below"
      >
        <template #belowLine="{ hunk }">
          <GhostButton v-if="hunk" size="sm">Accept</GhostButton>
        </template>
      </GhostDiff>
    </div>
    <p>Content below a line, in a parent that sizes to its content.</p>
    <div
      style="inline-size: fit-content; max-inline-size: 100%"
      data-testid="diff-fit"
    >
      <GhostUnstyledDiff
        before="retries: 1"
        :after="`retries: 3${long ? ' # tried again after a timeout' : ''}`"
        title="fit.yml"
      >
        <template #belowLine="{ hunk }">
          <GhostButton v-if="hunk" size="sm" @click="long = !long">
            Change the length
          </GhostButton>
        </template>
      </GhostUnstyledDiff>
    </div>
  </section>
</template>
