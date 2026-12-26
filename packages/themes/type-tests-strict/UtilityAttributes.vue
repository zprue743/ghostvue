<script setup lang="ts">
// Group 4: the documented theme utility attributes, on plain elements and on
// components.
import { ref, useTemplateRef } from 'vue'

import { useGhostInteractiveSurface } from '@ghostvue/vue'

import { GhostButton, GhostCard } from '../src/components'

const theme = ref('acme')
const mode = ref<'light' | 'dark'>()
const density = ref<'compact' | 'comfortable' | 'spacious'>('compact')
const level = ref<1 | 2>(1)
const host = useTemplateRef<HTMLElement>('host')
const { rootProps } = useGhostInteractiveSurface(host)
const looseMode = ref('light')
</script>

<template>
  <div data-gradient="accent">Plain element</div>
  <section data-material="glass">Plain element</section>
  <GhostCard data-material="glass" />
  <GhostButton data-gradient="accent">Upgrade</GhostButton>
  <!-- An app can add its own gradients, materials and palettes. -->
  <div data-gradient="sunset" data-material="paper">Plain element</div>
  <main
    data-ghost-theme="calm"
    data-ghost-mode="dark"
    data-ghost-density="compact"
  >
    <section
      :data-ghost-theme="theme"
      :data-ghost-mode="mode"
      :data-ghost-density="density"
    >
      Bound host
    </section>
    <article data-elevation="2" data-motion="enter">Plain element</article>
    <article :data-elevation="level" data-motion="spring-bouncy" />
    <div data-interactive="spotlight"><span data-interactive="" /></div>
    <div data-interactive="spotlight tilt" />
    <article ref="host" v-bind="rootProps">Headless surface</article>
  </main>
  <GhostCard
    data-elevation="3"
    data-motion="standard"
    data-interactive="spotlight"
    data-ghost-theme="acme"
    :data-ghost-mode="mode"
    data-ghost-density="spacious"
  />
  <GhostButton :data-elevation="level">Upgrade</GhostButton>

  <!-- @vue-expect-error `6` is not an elevation level. -->
  <div data-elevation="6" />
  <!-- @vue-expect-error `bounce` is not a data-motion value. -->
  <div data-motion="bounce" />
  <!-- @vue-expect-error `system` is not a mode: leave the attribute out. -->
  <div data-ghost-mode="system" />
  <!-- @vue-expect-error A plain string is wider than the two modes. -->
  <div :data-ghost-mode="looseMode" />
  <!-- @vue-expect-error `cozy` is not a density. -->
  <div data-ghost-density="cozy" />
  <!-- @vue-expect-error `6` is not an elevation level. -->
  <GhostCard :data-elevation="6" />
  <!-- @vue-expect-error `bounce` is not a data-motion value. -->
  <GhostCard data-motion="bounce" />
  <!-- @vue-expect-error `system` is not a mode. -->
  <GhostCard data-ghost-mode="system" />
  <!-- @vue-expect-error `cozy` is not a density. -->
  <GhostCard data-ghost-density="cozy" />
  <!-- The utility types leave every other check alone. -->
  <!-- @vue-expect-error `data-elevations` is a misspelling. -->
  <div data-elevations="2" />
  <!-- @vue-expect-error `data-ghost-tone` is not a theme attribute. -->
  <GhostCard data-ghost-tone="danger" />
  <!-- @vue-expect-error `huge` is not a button size. -->
  <GhostButton size="huge" data-elevation="1">Upgrade</GhostButton>
  <!--
    Other data attributes are not typed: vue-tsc camelizes them before
    matching props, and Vue declares no data keys. Consumers set
    `vueCompilerOptions.dataAttributes: ["data-*"]` or augment
    `GhostCustomAttributes` (see docs/standards/typescript.md).
  -->
  <!-- @vue-expect-error `data-testid` needs `dataAttributes` or an augmentation. -->
  <GhostButton data-testid="upgrade">Upgrade</GhostButton>
  <!--
    The layout utilities are typed only for apps that reference the opt-in
    `@ghostvue/themes/layout` entry (type-tests-strict-layout/); without it
    they are untyped like any other data attribute.
  -->
  <!-- @vue-expect-error `data-layout` needs the opt-in layout types. -->
  <div data-layout="stack">Plain element</div>
  <!-- @vue-expect-error `data-layout` needs the opt-in layout types. -->
  <GhostCard data-layout="stack" />
</template>
