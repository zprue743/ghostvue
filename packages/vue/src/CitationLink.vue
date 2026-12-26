<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue'

/*
 * The anchor that GhostCitation gives GhostHoverCardTrigger as its host, with
 * and without a preview. One component in both states keeps the element, and
 * its focus, when a title arrives late. Internal.
 *
 * `linkAttrs` hold the consumer's attributes and listeners. They skip the
 * trigger, which ignores listeners while it is disabled. Consumer listeners run
 * first, so `preventDefault()` in one still stops the preview.
 */
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  linkAttrs: Record<string, unknown>
  hasPreview: boolean
}>()

defineSlots<{ default(): unknown }>()

const attrs = useAttrs()

const merged = computed(() => {
  const fromTrigger: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'disabled') continue
    // Without a preview nothing may say there is one. The trigger's listeners
    // stay: they do nothing while it is disabled.
    if (props.hasPreview || key.startsWith('on')) fromTrigger[key] = value
  }
  return mergeProps(props.linkAttrs, fromTrigger)
})
</script>

<template>
  <a v-bind="merged" data-part="root"><slot /></a>
</template>
