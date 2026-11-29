<script setup lang="ts">
import { defineComponent, h } from 'vue'

import { GhostLink } from '@ghostvue/themes'

/**
 * Stand-in for RouterLink or NuxtLink, so this file runs without a router.
 * In an app, pass the router's own link component to `as` instead.
 */
const AppRouterLink = defineComponent({
  name: 'AppRouterLink',
  props: {
    to: { type: String, required: true },
  },
  setup(props, { slots }) {
    return () => h('a', { href: props.to }, slots['default']?.())
  },
})
</script>

<template>
  <!-- `to` falls through to the router component; the theme styles its anchor. -->
  <GhostLink :as="AppRouterLink" to="/components/button">
    In-app route
  </GhostLink>
</template>
