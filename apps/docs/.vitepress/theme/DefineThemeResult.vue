<script setup lang="ts">
import { onMounted, ref } from 'vue'

import ThemePreviewPair from './ThemePreviewPair.vue'

/*
 * Renders the `defineTheme` sample's output next to its code. The CSS is
 * generated at docs build time (define-theme-example.data.ts) and is about
 * 100 KB, so it is fetched as a lazy chunk on this page only and added to
 * <head> once. The panes mount after the sheet is in place; until then a
 * fixed-height placeholder holds the space, so the preview never flashes
 * the docs theme's colors under the `acme` label.
 */
const name = ref<string>()
const STYLE_ID = 'ghost-define-theme-example'

onMounted(async () => {
  const { data } = await import('./define-theme-example.data')
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = data.css
    document.head.append(style)
  }
  name.value = data.name
})
</script>

<template>
  <div class="define-theme-result" data-testid="define-theme-result">
    <ThemePreviewPair
      v-if="name"
      :theme="name"
      intent="Output of the defineTheme call above"
    />
    <div v-else class="define-theme-result__placeholder" aria-hidden="true" />
  </div>
</template>

<style>
.define-theme-result {
  margin: 1rem 0 1.5rem;
  max-inline-size: 24rem;
}

.define-theme-result__placeholder {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  min-block-size: 36rem;
}
</style>
