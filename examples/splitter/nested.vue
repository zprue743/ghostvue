<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSplitter,
  GhostSplitterHandle,
  GhostSplitterPanel,
} from '@ghostvue/themes'

const files = ['app.vue', 'main.ts', 'router.ts', 'theme.css', 'README.md']
const code = `const app = createApp(App)
app.use(router)
app.mount('#app')`
const log = `ready in 312 ms
page reload src/router.ts
updated src/app.vue
updated src/theme.css`

const filesSize = ref(30)
const consoleSize = ref(40)
</script>

<template>
  <GhostSplitter v-model:size="filesSize" class="workspace" min="96px">
    <GhostSplitterPanel side="start" class="workspace__pane">
      <h2>Files</h2>
      <ul>
        <li v-for="file in files" :key="file">{{ file }}</li>
      </ul>
    </GhostSplitterPanel>
    <GhostSplitterHandle aria-label="Files width" />
    <GhostSplitterPanel side="end">
      <!-- The console is the primary panel, so its size is the one to keep. -->
      <GhostSplitter
        v-model:size="consoleSize"
        class="workspace__main"
        orientation="vertical"
        primary="end"
        min="64px"
        secondary-min="80px"
        collapsible
      >
        <GhostSplitterPanel side="start" class="workspace__pane">
          <h2>main.ts</h2>
          <pre tabindex="0" aria-label="main.ts">{{ code }}</pre>
        </GhostSplitterPanel>
        <GhostSplitterHandle aria-label="Console height" />
        <GhostSplitterPanel side="end" class="workspace__pane">
          <h2>Console</h2>
          <pre tabindex="0" aria-label="Console">{{ log }}</pre>
        </GhostSplitterPanel>
      </GhostSplitter>
    </GhostSplitterPanel>
  </GhostSplitter>
</template>

<style scoped>
.workspace {
  block-size: 20rem;
  border: 1px solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  font-size: 0.875rem;
  max-inline-size: 44rem;
  overflow: hidden;
}

/* Stacked panels need a height to share. */
.workspace__main {
  block-size: 100%;
}

.workspace__pane {
  padding: 0.75rem 1rem;
}

.workspace__pane h2 {
  font-size: 0.8125rem;
  margin: 0 0 0.5rem;
}

.workspace__pane ul {
  display: grid;
  gap: 0.375rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.workspace__pane li {
  margin: 0;
  overflow-wrap: anywhere;
}

.workspace__pane pre {
  font-family: var(--ghost-type-family-mono);
  font-size: 0.8125rem;
  line-height: 1.6;
  margin: 0;
  overflow-x: auto;
}

.workspace__pane pre:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
}
</style>
