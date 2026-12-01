<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

// Colors and density come from the page's palette host. Every app needs
// one on `<html>`: the `ghost-theme` class or a `data-ghost-theme` attribute,
// as Getting started shows. The docs already set `data-ghost-theme` on
// `<html>`, so this example adds no host of its own. A nested `.ghost-theme`
// here would select the default palette and replace the flagship around the
// field.
const region = ref('')
</script>

<template>
  <GhostField>
    <GhostFieldLabel>Data region</GhostFieldLabel>
    <GhostFieldDescription>
      Stored replicas stay in this region.
    </GhostFieldDescription>
    <GhostFieldControl v-slot="field">
      <GhostInput v-bind="field" v-model="region" name="region" />
    </GhostFieldControl>
  </GhostField>
</template>
