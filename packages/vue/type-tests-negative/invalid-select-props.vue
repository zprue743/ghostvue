<script setup lang="ts">
import { ref } from 'vue'

import { GhostSelect } from '../src'

const region = ref<string | undefined>('us-east')
const labels = ref<string[]>(['bug'])
</script>

<template>
  <GhostSelect v-model="labels" />
  <GhostSelect :default-value="['bug']" />
  <GhostSelect multiple default-value="bug" />
  <GhostSelect multiple v-model="region" />
  <GhostSelect multiple :default-value="[1, 2]" />
</template>
