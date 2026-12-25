<script setup lang="ts">
import { GhostDiff } from '@ghostvue/themes'

/*
 * GhostDiff fixture for the browser tests (docs/components/diff-spec.md, "Test
 * plan"). The walkthroughs run on examples/diff/*; this section adds a
 * right-to-left page, which no example shows.
 */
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
    </div>
  </section>
</template>
