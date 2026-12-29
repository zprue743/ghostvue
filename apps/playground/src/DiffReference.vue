<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostDiff, GhostDiffSideBySide } from '@ghostvue/themes'
import { GhostDiff as GhostUnstyledDiff } from '@ghostvue/vue'

/*
 * GhostDiff fixture for the browser tests (docs/components/diff-spec.md, "Test
 * plan"). The walkthroughs run on examples/diff/*; this section adds a
 * right-to-left page, a text without a change, and content below a line in a
 * parent that sizes to its content, which no example shows. The one in that
 * parent is unstyled: the themed table always takes the width it can get.
 *
 * The side-by-side diff has a comment and an uncontrolled field in the table.
 * The tests change the width and the kind of its parent.
 */
const long = ref(true)

const unchanged = `retries: 3\nnote: ${'one more word '.repeat(20)}`

const limits = {
  before: ['# Limits', '', 'requests: 600', 'burst: 50', '', 'timeout: 30'],
  after: ['# Limits', '', 'requests: 1200', '', 'timeout: 30', 'retries: 3'],
}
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
    <p>Old and new text beside each other, with a comment and a field.</p>
    <div class="ghost-theme" dir="rtl">
      <div data-testid="diff-sides">
        <GhostDiffSideBySide
          :before="limits.before.join('\n')"
          :after="
            [...limits.after, long ? 'note: ' + 'long '.repeat(60) : ''].join(
              '\n',
            )
          "
          title="limits.yml"
        >
          <template #belowLine="{ line }">
            <p v-if="line.text === 'requests: 600'">Was it ever reached?</p>
            <label v-else-if="line.text === 'retries: 3'">
              Reply <input />
            </label>
          </template>
        </GhostDiffSideBySide>
      </div>
    </div>
    <p>A text without a change, with every line shown.</p>
    <div class="ghost-theme">
      <GhostDiff
        :before="unchanged"
        :after="unchanged"
        :context-lines="Infinity"
        title="unchanged.yml"
        data-testid="diff-unchanged"
      />
    </div>
  </section>
</template>
