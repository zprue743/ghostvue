<script setup lang="ts">
import { computed } from 'vue'

import { computeWordDiff } from './compute-word-diff'
import type { GhostDiffWordsProps } from './ghost-diff'

/*
 * Text of one GhostDiff line with its changed words marked, for the `line`
 * slot (docs/components/diff-spec.md, "Changed words"). A component of its own,
 * so a diff that does not mark words does not ship the comparison. The template
 * has no space between tags: every space in it would show up in the line.
 */
const props = defineProps<GhostDiffWordsProps>()

const parts = computed(() => computeWordDiff(props.line))
</script>

<template>
  <template v-for="(part, index) in parts" :key="index"
    ><mark v-if="part.changed" data-part="word">{{ part.text }}</mark
    ><template v-else>{{ part.text }}</template></template
  >
</template>
