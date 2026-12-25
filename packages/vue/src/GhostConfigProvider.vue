<script setup lang="ts">
import {
  provideGhostConfig,
  type GhostConfigProviderProps,
} from './ghost-config-provider'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'

defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs('GhostConfigProvider', 'an element inside it')
}

const props = withDefaults(defineProps<GhostConfigProviderProps>(), {
  locale: undefined,
  dir: undefined,
  portalTo: undefined,
  messages: undefined,
  resolveLink: undefined,
})

defineSlots<{
  /** The part of the application that follows these defaults. */
  default?(): unknown
}>()

provideGhostConfig(props)
</script>

<template>
  <slot />
</template>
