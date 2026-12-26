<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  useTemplateRef,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import { ghostMentionContextKey } from './ghost-mention'

defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

defineSlots<{ default?(): unknown }>()

const injected = inject(ghostMentionContextKey)
if (!injected) {
  throw new Error('GhostMentionEmpty must be used inside GhostMention')
}
const context = injected

const host = useTemplateRef<HTMLElement>('host')
const marker = Symbol('ghost-mention-empty')

const isShown = computed(
  () => !context.loading.value && context.options.size === 0,
)

// Without content there is no reason to open a list that has no options.
function register(): void {
  const element = host.value
  if (element?.childElementCount || element?.textContent.trim()) {
    context.emptyParts.add(marker)
  } else {
    context.emptyParts.delete(marker)
  }
}
onMounted(register)
onUpdated(register)
onBeforeUnmount(() => {
  context.emptyParts.delete(marker)
})
</script>

<!-- No role: the live region of GhostMention announces the empty result. -->
<template>
  <div
    v-show="isShown"
    ref="host"
    class="ghost-mention-empty"
    data-part="empty"
  >
    <slot />
  </div>
</template>
