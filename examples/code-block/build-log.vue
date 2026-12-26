<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostCodeBlock } from '@ghostvue/themes'

/*
 * A log in a panel of a fixed height. The height is one CSS rule on the
 * viewport. GhostCodeBlock notices that the text no longer fits, and makes the
 * viewport a named tab stop, so the log also scrolls with the arrow keys.
 */
const wrap = ref(false)

const log = `$ pnpm build
[12:04:07] Building for production
[12:04:08] 214 modules transformed
[12:04:09] warning: assets/report-viewer.js is 612 kB after minification. Load the report viewer on demand, or split it with a dynamic import.
[12:04:09] dist/index.html                    1.2 kB
[12:04:09] dist/assets/index.css             48.6 kB
[12:04:09] dist/assets/index.js             181.4 kB
[12:04:09] dist/assets/report-viewer.js     612.0 kB
[12:04:09] dist/assets/invoices.js           39.7 kB
[12:04:09] dist/assets/settings.js           22.1 kB
[12:04:09] Built in 2.31 s

$ pnpm test
[12:04:11] 38 test files
[12:04:19] 412 tests passed, 0 failed
[12:04:19] Finished in 8.02 s

$ pnpm deploy
[12:04:21] Uploading 9 files
[12:04:23] https://preview.example.com/deployments/2f6b1c0e94d7a83f5b21c6e0d9f4a7b8/reports
[12:04:23] Deployed
`
</script>

<template>
  <GhostCodeBlock class="build-log" :code="log" title="Build log" :wrap="wrap">
    <template #actions>
      <GhostButton
        size="sm"
        variant="ghost"
        :aria-pressed="wrap"
        @click="wrap = !wrap"
      >
        Wrap lines
      </GhostButton>
    </template>
  </GhostCodeBlock>
</template>

<style scoped>
.build-log :deep([data-part='viewport']) {
  max-block-size: 14rem;
}
</style>
