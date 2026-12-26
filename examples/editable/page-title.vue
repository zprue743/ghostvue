<script setup lang="ts">
import { ref } from 'vue'

import { GhostEditable } from '@ghostvue/themes'

const title = ref('Q3 launch plan')
</script>

<template>
  <article class="project">
    <h2>
      <GhostEditable
        v-model="title"
        label="Project title"
        maxlength="80"
        :validate="(text) => (text.trim() ? undefined : 'Enter a title.')"
      />
    </h2>
    <p>
      Saved as <strong>{{ title }}</strong>
    </p>
  </article>
</template>

<style scoped>
.project {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.project :is(h2, p) {
  margin: 0;
}

.project h2 {
  font-size: var(--ghost-type-size-xl);
}
</style>
