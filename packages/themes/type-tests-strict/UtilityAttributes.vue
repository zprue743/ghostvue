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
</template>
