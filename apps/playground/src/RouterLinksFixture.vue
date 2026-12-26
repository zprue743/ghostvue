<script setup lang="ts">
import { GhostConfigProvider } from '@ghostvue/vue'
import { RouterView } from 'vue-router'

import { native, resolveLink } from './router-links-fixture'
import RouterLinksPage from './RouterLinksPage.vue'
</script>

<template>
  <RouterLinksPage v-if="native" native />
  <GhostConfigProvider v-else :resolve-link="resolveLink">
    <RouterView />
  </GhostConfigProvider>
</template>
