<script setup lang="ts">
import { useId } from 'vue'
import { GhostTagsInput } from '@ghostvue/themes'

const id = useId()
const labels: readonly string[] = ['frontend', 'triage']
</script>

<template>
  <label :for="id">Imported labels</label>
  <GhostTagsInput :id="id" :model-value="labels" readonly name="labels" />
</template>
