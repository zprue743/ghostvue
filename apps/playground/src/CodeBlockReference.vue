<script setup lang="ts">
import { GhostCodeBlock } from '@ghostvue/themes'

/*
 * GhostCodeBlock fixtures for the browser tests
 * (docs/components/code-block-spec.md, "Test plan"). The copy, scroll and
 * fold walkthroughs run on examples/code-block/*; this section adds a link
 * on a clipped line, a tall sample whose toggle leaves the window when
 * expanded, and a right-to-left page.
 */
const linkLines = [
  'Release checklist',
  '1. Run the tests',
  '2. Update the changelog',
  '3. Tag the release',
  '4. Publish the packages',
  '5. Announce it',
]
const linkCode = `${linkLines.join('\n')}\nDetails: docs/releasing.md`

const tallCode = Array.from(
  { length: 60 },
  (_, index) => `event ${String(index + 1).padStart(2, '0')}: build step ok`,
).join('\n')

const rtlCode = "const greeting = 'مرحبا'\nconsole.log(greeting)"
</script>

<template>
  <section aria-labelledby="code-block-heading">
    <h2 id="code-block-heading">GhostCodeBlock</h2>
    <p>
      A checklist whose last line holds a link while the fold is collapsed, a
      sixty-line build log, and a sample on a right-to-left page.
    </p>
    <GhostCodeBlock
      :code="linkCode"
      title="RELEASING.txt"
      :fold-lines="4"
      data-testid="code-block-link"
      ><template v-for="line in linkLines" :key="line"
        >{{ line }}{{ '\n' }}</template
      >Details:
      <a href="#code-block-heading">docs/releasing.md</a></GhostCodeBlock
    >

    <GhostCodeBlock
      :code="tallCode"
      title="build.log"
      :fold-lines="5"
      data-testid="code-block-tall"
    />

    <div class="ghost-theme" dir="rtl" lang="ar">
      <GhostCodeBlock
        :code="rtlCode"
        title="تحية.ts"
        language="ts"
        data-testid="code-block-rtl"
      />
    </div>
  </section>
</template>
