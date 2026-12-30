---
layout: page
title: Theme Studio
description: Build a GhostVue theme in the browser. Change colors, shape, fonts and motion, and see them at once in an app with many components.
sidebar: false
footer: false
---

<script setup>
import { useData } from 'vitepress'
import { defineAsyncComponent } from 'vue'

const { isDark } = useData()

/*
 * In a file of its own: the site loads the script of this page ahead on pages
 * that link to it, and they should not pay for the Studio.
 */
const ThemeStudio = defineAsyncComponent(
  () =>
    import('../../apps/docs/.vitepress/theme/theme-studio/ThemeStudio.vue'),
)
</script>

<ThemeStudio :dark="isDark" />
