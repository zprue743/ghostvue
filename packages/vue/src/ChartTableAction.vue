<script setup lang="ts">
import { computed } from 'vue'

import { useConfigField } from './ghost-config-provider'
import { linkText, plainLinkHost, resolvePlainLink } from './plain-link'

/*
 * An activatable value in the values table of a chart: a button, or a link when
 * the app gives the value an address
 * (docs/components/line-chart-spec.md#values-table-links). Internal.
 */
const props = defineProps<{
  href: string | undefined
  /** The application shows this value's records. */
  opened: boolean
  /** Gets the element, and again when a link turns into a button or back. */
  register: (element: unknown) => void
}>()
const emit = defineEmits<{ press: [] }>()
defineSlots<{ default(): unknown }>()

const resolveLink = useConfigField('resolveLink')
const host = computed(() => {
  const shared = {
    'data-part': 'table-button',
    'aria-current': props.opened ? 'true' : undefined,
    'data-opened': props.opened ? '' : undefined,
  }
  const href = linkText(props.href)
  if (href !== undefined) {
    // A link is a Tab stop and has no handler: the press belongs to the browser
    // or the router, so it navigates once.
    const link = { ...shared, href }
    return plainLinkHost(link, resolvePlainLink(link, resolveLink.value))
  }
  return {
    as: 'button',
    attrs: {
      ...shared,
      type: 'button',
      // Enter in the plot does the same, so the table adds no Tab stop.
      tabindex: -1,
      onClick: () => {
        emit('press')
      },
    },
  }
})

/** A router's link is a component, and focus needs its element. */
function setElement(target: unknown): void {
  props.register(
    target instanceof Element || target === null
      ? target
      : (target as { $el?: unknown }).$el,
  )
}
</script>

<template>
  <component :is="host.as" :ref="setElement" v-bind="host.attrs"
    ><slot
  /></component>
</template>
