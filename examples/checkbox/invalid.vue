<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostCheckbox,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
} from '@ghostvue/themes'

const reviewed = ref(false)
const isPublic = ref(true)
// The example is a draft with an open review, so it can't be public yet.
const isTooEarly = computed(() => isPublic.value && !reviewed.value)
</script>

<template>
  <div class="publish">
    <GhostField :invalid="!reviewed">
      <GhostFieldLabel associate="wrap" class="publish__option">
        <GhostFieldControl v-slot="field">
          <GhostCheckbox v-bind="field" v-model="reviewed" name="reviewed" />
        </GhostFieldControl>
        A second person has reviewed the page
      </GhostFieldLabel>
      <GhostFieldError>Ask for a review before you publish.</GhostFieldError>
    </GhostField>

    <GhostField :invalid="isTooEarly">
      <GhostFieldLabel associate="wrap" class="publish__option">
        <GhostFieldControl v-slot="field">
          <GhostCheckbox v-bind="field" v-model="isPublic" name="public" />
        </GhostFieldControl>
        Show the page to everyone
      </GhostFieldLabel>
      <GhostFieldError>Only a reviewed page can be public.</GhostFieldError>
    </GhostField>
  </div>
</template>

<style scoped>
.publish {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.publish__option {
  align-items: center;
  display: inline-flex;
  gap: var(--ghost-space-gap-xs);
}
</style>
