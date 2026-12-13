<script setup lang="ts">
// Group 4: the documented `data-gradient` and `data-material` utility
// attributes, on plain elements and on components.
import { GhostButton, GhostCard } from '../src/components'
</script>

<template>
  <div data-gradient="accent">Plain element</div>
  <section data-material="glass">Plain element</section>
  <GhostCard data-material="glass" />
  <GhostButton data-gradient="accent">Upgrade</GhostButton>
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
