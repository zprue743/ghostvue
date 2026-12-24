<script setup lang="ts">
import { GhostDiff } from '@ghostvue/themes'

/*
 * GhostDiff fixtures for the browser tests (docs/components/diff-spec.md,
 * "Test plan"). The walkthroughs run on examples/diff/*; this section adds a
 * file whose only change is its line endings, and a right-to-left page.
 */
const unixText = 'name: release\non: push\n'
const windowsText = unixText.replaceAll('\n', '\r\n')
</script>

<template>
  <section aria-labelledby="diff-heading">
    <h2 id="diff-heading">GhostDiff</h2>
    <p>
      A file whose line endings changed, and a changed file on a right-to-left
      page.
    </p>
    <GhostDiff
      :before="windowsText"
      :after="unixText"
      title="release.yml"
      data-testid="diff-line-endings"
    />
    <div class="ghost-theme" dir="rtl">
      <GhostDiff
        before="retries: 1"
        after="retries: 3"
        title="config.yml"
        data-testid="diff-rtl"
      />
    </div>
  </section>
</template>
