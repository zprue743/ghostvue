<script setup lang="ts">
import { ref } from 'vue'

import { GhostListbox } from '../src'

const message = ref<string | undefined>('m1')
const messages = ref<string[]>(['m1'])
</script>

<template>
  <GhostListbox v-model="messages" aria-label="a" />
  <GhostListbox :default-value="['m1']" aria-label="b" />
  <GhostListbox multiple default-value="m1" aria-label="c" />
  <GhostListbox multiple v-model="message" aria-label="d" />
  <GhostListbox multiple :default-value="[1, 2]" aria-label="e" />
</template>
