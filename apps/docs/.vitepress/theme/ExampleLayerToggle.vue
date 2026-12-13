<script setup lang="ts">
import { withBase } from 'vitepress'

/**
 * Links between the themed and headless builds of one example screen, shown
 * in the example page toolbar. The two builds are separate pages, so these
 * are links in a named `nav` with `aria-current` on the page being read,
 * not a radio group: choosing one loads another page rather than changing a
 * setting in place.
 */
defineProps<{
  /** Site path of the screen built from `@ghostvue/themes`. */
  themed: string
  /** Site path of the same screen built from `@ghostvue/vue`. */
  headless: string
  /** The build this page shows. */
  current: 'themed' | 'headless'
}>()
</script>

<template>
  <nav class="ghost-example-page__control" aria-label="Build">
    <span class="ghost-example-page__label" aria-hidden="true">Build</span>
    <!-- Same pill as the docs radio groups beside it, so it reads as a peer. -->
    <span class="ghost-docs-choice">
      <a
        class="ghost-docs-choice__option ghost-example-page__layer"
        :href="withBase(themed)"
        :aria-current="current === 'themed' ? 'page' : undefined"
        :data-active="current === 'themed' ? '' : undefined"
        >Themed</a
      >
      <a
        class="ghost-docs-choice__option ghost-example-page__layer"
        :href="withBase(headless)"
        :aria-current="current === 'headless' ? 'page' : undefined"
        :data-active="current === 'headless' ? '' : undefined"
        >Headless</a
      >
    </span>
  </nav>
</template>
