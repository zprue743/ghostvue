<script setup lang="ts">
import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostTagsInput,
} from '@ghostvue/vue'

const initial: readonly string[] = ['Vue']
</script>

<template>
  <GhostField>
    <GhostFieldLabel>Skills</GhostFieldLabel>
    <GhostFieldDescription>
      Press Enter, or paste a comma-separated list to add several skills.
    </GhostFieldDescription>
    <GhostFieldControl v-slot="field">
      <GhostTagsInput
        v-bind="field"
        :default-value="initial"
        :delimiters="[',']"
      >
        <template #tag="{ value }"
          ><strong>{{ value }}</strong></template
        >
      </GhostTagsInput>
    </GhostFieldControl>
  </GhostField>
</template>
