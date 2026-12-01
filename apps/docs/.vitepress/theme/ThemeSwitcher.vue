<script setup lang="ts">
import DocsRadioGroup from './DocsRadioGroup.vue'
import { DOCS_THEME_OPTIONS, type DocsThemeName } from './restore-theme'
import { useDocsTheme } from './use-docs-theme'

const labels: Record<DocsThemeName, string> = {
  default: 'Default',
  calm: 'Calm',
  vibrant: 'Vibrant',
  mono: 'Mono',
}

const options = DOCS_THEME_OPTIONS.map((value) => ({
  value,
  label: labels[value],
}))

const { theme, setTheme } = useDocsTheme()
</script>

<template>
  <DocsRadioGroup
    class="ghost-docs-theme-switcher"
    label="Documentation theme"
    :options="options"
    :model-value="theme"
    test-id-prefix="docs-theme"
    @update:model-value="setTheme"
  />
</template>
