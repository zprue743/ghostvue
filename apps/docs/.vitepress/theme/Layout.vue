<script setup lang="ts">
import { useRoute } from 'vitepress'
// Same entry as `index.ts`; `vitepress/theme` would pull Inter back in.
import DefaultTheme from 'vitepress/theme-without-fonts'
import { nextTick, onMounted, watch } from 'vue'

import { enhanceMarkdownCodeFences } from './enhance-code-fences'
import NavBarLogo from './NavBarLogo.vue'
import ThemeSwitcher from './ThemeSwitcher.vue'

const { Layout } = DefaultTheme
const route = useRoute()

onMounted(() => {
  enhanceMarkdownCodeFences()
})

watch(
  () => route.path,
  () => {
    void nextTick(enhanceMarkdownCodeFences)
  },
)
</script>

<template>
  <Layout>
    <template #nav-bar-title-before>
      <NavBarLogo />
    </template>
    <template #nav-bar-content-after>
      <ThemeSwitcher />
    </template>
    <template #nav-screen-content-after>
      <ThemeSwitcher />
    </template>
  </Layout>
</template>
