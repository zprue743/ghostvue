<script setup lang="ts">
// The opt-in `@ghostvue/themes/layout` types (env.d.ts): `data-layout`,
// `data-layout-gap`, `data-layout-fit`, `data-layout-corner` and the
// `--ghost-layout-*` inputs on plain elements and on components, with unknown values rejected.
// Nothing here imports the entry: importing its types would load the
// augmentation by itself, and the fixture must fail if env.d.ts does not.
import { ref } from 'vue'

import { GhostButton, GhostCard } from '../src/components'

const layout = ref<'grid' | 'stack'>('grid')
const gap = ref<'sm' | 'lg'>('lg')
const fit = ref(true)
</script>

<template>
  <section data-layout="stack" data-layout-gap="lg">
    <div data-layout="inline">Plain element</div>
    <ul
      :data-layout="layout"
      :data-layout-gap="gap"
      style="--ghost-layout-min: 12rem"
    >
      <li>Item</li>
    </ul>
    <ul data-layout="grid" :style="{ '--ghost-layout-min': '8rem' }">
      <li>Item</li>
    </ul>
    <ul data-layout="grid" data-layout-fit>
      <li>Item</li>
    </ul>
    <ul data-layout="grid" :data-layout-fit="fit">
      <li>Item</li>
    </ul>
  </section>
  <GhostCard data-layout="grid" data-layout-fit />
  <GhostCard data-layout="grid" :data-layout-fit="fit" />
  <GhostCard data-layout="stack" data-layout-gap="sm" />
  <GhostButton data-layout="inline">Upgrade</GhostButton>

  <span
    data-layout="corner"
    data-layout-corner="end"
    :style="{ '--ghost-layout-corner-inset': '15%' }"
  >
    <GhostButton data-layout="corner" data-layout-corner="start">1</GhostButton>
    <span>2</span>
  </span>

  <!-- @vue-expect-error `row` is not a data-layout value. -->
  <div data-layout="row">Unknown layout</div>
  <!-- @vue-expect-error `xl` is not a data-layout-gap value. -->
  <div data-layout="stack" data-layout-gap="xl">Unknown gap</div>
  <!-- @vue-expect-error `narrow` is not a data-layout value. -->
  <GhostCard data-layout="narrow" />
  <!-- @vue-expect-error `xs` is not a data-layout-gap value. -->
  <GhostCard data-layout="grid" data-layout-gap="xs" />
  <!-- @vue-expect-error `auto` is not a data-layout-fit value. -->
  <ul data-layout="grid" data-layout-fit="auto" />
  <!-- @vue-expect-error `auto` is not a data-layout-fit value. -->
  <GhostCard data-layout="grid" data-layout-fit="auto" />
  <!-- @vue-expect-error `top` is not a data-layout-corner value. -->
  <span data-layout="corner" data-layout-corner="top" />
  <!-- @vue-expect-error `top` is not a data-layout-corner value. -->
  <GhostCard data-layout="corner" data-layout-corner="top" />
  <!-- @vue-expect-error The track minimum is a CSS length string. -->
  <ul data-layout="grid" :style="{ '--ghost-layout-min': 12 }" />
</template>
