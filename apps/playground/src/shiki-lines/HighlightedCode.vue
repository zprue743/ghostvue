<script setup lang="ts">
import { GhostCodeBlock, GhostCodeLines } from '@ghostvue/themes'

import { useShikiLines } from './use-shiki-lines'

const props = defineProps<{ code: string }>()

const lines = useShikiLines(() => props.code, 'ts')
</script>

<template>
  <GhostCodeBlock :code="code" language="ts">
    <GhostCodeLines :start-line="40">
      <template #line="{ line }"
        ><template v-if="lines"
          ><span
            v-for="(token, position) in lines[line.index]"
            :key="position"
            :style="token.htmlStyle"
            >{{ token.content }}</span
          ></template
        ><template v-else>{{ line.text }}</template></template
      >
    </GhostCodeLines>
  </GhostCodeBlock>
</template>
