<script setup lang="ts">
import { GhostDiff } from '@ghostvue/vue'

/*
 * The unstyled GhostDiff with the app's own CSS on the documented hooks. The
 * component already scrolls long lines, keeps their spaces, and writes the
 * signs and their text equivalents without any of it.
 */
const before = `{
  "name": "release-notes",
  "private": true,
  "engines": {
    "node": ">=20"
  }
}
`
const after = before.replace('>=20', '>=22')
</script>

<template>
  <GhostDiff
    class="config-diff"
    :before="before"
    :after="after"
    title="package.json"
    :context-lines="1"
  />
</template>

<style scoped>
/*
 * The parts render inside GhostDiff, so `:deep()` reaches them from the root,
 * which carries this component's scope attribute.
 */
.config-diff {
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: 8px;
  color: var(--ghost-text-default, CanvasText);
}

.config-diff > :deep([data-part='header']) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  display: flex;
  gap: 0.75rem;
  justify-content: space-between;
  padding: 0.5rem 0.75rem;
}

.config-diff :deep([data-part='title']) {
  font-weight: 600;
}

.config-diff :deep([data-part='table']) {
  border-spacing: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  inline-size: 100%;
  line-height: 1.5;
}

.config-diff :deep(td) {
  padding: 0 0.5rem;
}

.config-diff :deep([data-part='content']) {
  inline-size: 100%;
}

.config-diff :deep([data-change='added']) {
  background: var(--ghost-status-success-bg, Canvas);
}

.config-diff :deep([data-change='removed']) {
  background: var(--ghost-status-danger-bg, Canvas);
}

.config-diff :deep([data-part='gap']) {
  background: var(--ghost-surface-muted-bg, Canvas);
}
</style>
