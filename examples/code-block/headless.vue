<script setup lang="ts">
import { GhostCodeBlock } from '@ghostvue/vue'

/*
 * The unstyled GhostCodeBlock with the app's own CSS. Every rule targets a
 * documented hook (`data-part`, `data-state`, `data-fold`); the component
 * already scrolls the viewport sideways, clips the fold and shows the
 * failure text without any of it. Colors use semantic tokens with system
 * color fallbacks, so the copied source also works without a theme.
 */
const code = `{
  "name": "release-notes",
  "private": true,
  "scripts": {
    "build": "vite build",
    "preview": "vite preview --port 4173 --strictPort --host 127.0.0.1 --open /changelog"
  },
  "dependencies": {
    "@ghostvue/vue": "^0.4.0"
  }
}
`
</script>

<template>
  <GhostCodeBlock
    class="config-sample"
    :code="code"
    title="package.json"
    language="json"
    :fold-lines="6"
  />
</template>

<style scoped>
/*
 * The parts render inside GhostCodeBlock, so they do not carry this
 * component's scope attribute; `:deep()` reaches them from the root, which
 * does.
 */
.config-sample {
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: 8px;
  color: var(--ghost-text-default, CanvasText);
  max-inline-size: 100%;
  position: relative;
}

.config-sample > :deep([data-part='header']) {
  align-items: center;
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding-block: 0.25rem;
  padding-inline: 0.75rem 0.5rem;
}

.config-sample > :deep([data-part='header'] > [data-part='title']) {
  flex: 1;
  font-weight: 600;
}

.config-sample > :deep([data-part='header'] > [data-part='copy']),
.config-sample > :deep([data-part='fold-toggle']) {
  background: transparent;
  border: 1px solid var(--ghost-border-default, ButtonText);
  border-radius: 6px;
  color: inherit;
  cursor: pointer;
  font: inherit;
  min-block-size: 2rem;
  padding: 0.25rem 0.625rem;
}

.config-sample
  > :deep([data-part='header'] > [data-part='copy'][data-state='copied']) {
  border-color: var(--ghost-border-success, Highlight);
}

.config-sample
  > :deep([data-part='header'] > [data-part='status'][data-state='failed']) {
  color: var(--ghost-text-danger, CanvasText);
  flex-basis: 100%;
}

.config-sample > :deep([data-part='viewport']) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  line-height: 1.5;
  margin: 0;
  padding: 0.75rem;
}

.config-sample > :deep([data-part='fold-toggle']) {
  margin: 0 0.5rem 0.5rem;
}
</style>
