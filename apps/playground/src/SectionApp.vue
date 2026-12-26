<script setup lang="ts">
/*
 * One section of the playground home on its own, chosen by `?name=`.
 *
 * The home renders every component, so each test that opens it pays for all of
 * them. In WebKit that is about 4 s to load and 0.8 s for every full restyle on
 * an idle machine, and a browser test on a busy CI runner then misses its
 * timeouts. Tests open this page through `gotoPlaygroundSection`.
 */
import { defineAsyncComponent, type Component } from 'vue'

const sections = import.meta.glob<{ default: Component }>('./*Reference.vue')

const name = new URLSearchParams(window.location.search).get('name') ?? ''
// Compared, not used as a key, so the address can only pick a section.
const load = Object.entries(sections).find(
  ([file]) => file === `./${name}Reference.vue`,
)?.[1]
const Section = load
  ? defineAsyncComponent(async () => (await load()).default)
  : undefined
</script>

<template>
  <main id="main" tabindex="-1">
    <h1>GhostVue playground section</h1>
    <component :is="Section" v-if="Section" />
    <p v-else>There is no {{ name }}Reference.vue.</p>
  </main>
</template>

<!-- The same frame as `App.vue`, so a section has the same width there and here. -->
<style scoped>
main {
  font-family: system-ui, sans-serif;
  margin: 2rem;
  /* The page scrolls, as the home does: scroll locks and drags need that. */
  padding-block-end: 200vh;
}

main :is(h1, h2, h3, code) {
  overflow-wrap: anywhere;
}

main:focus {
  outline: none;
}

main :deep(.ghost-table-scroll-container) {
  max-inline-size: 100%;
  overflow-x: auto;
}
</style>
