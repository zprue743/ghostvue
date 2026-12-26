<script setup lang="ts">
import { GhostDiff, type GhostDiffLine } from '@ghostvue/themes'

import { useShikiLines } from './use-shiki-lines'

const props = defineProps<{ before: string; after: string }>()

const beforeLines = useShikiLines(() => props.before, 'ts')
const afterLines = useShikiLines(() => props.after, 'ts')

function tokensOf(line: GhostDiffLine) {
  return line.afterLine === null
    ? beforeLines.value?.[(line.beforeLine ?? 0) - 1]
    : afterLines.value?.[line.afterLine - 1]
}
</script>

<template>
  <GhostDiff :before="before" :after="after">
    <template #line="{ line }"
      ><template v-if="tokensOf(line)"
        ><span
          v-for="(token, position) in tokensOf(line)"
          :key="position"
          :style="token.htmlStyle"
          >{{ token.content }}</span
        ></template
      ><template v-else>{{ line.text }}</template></template
    >
  </GhostDiff>
</template>
