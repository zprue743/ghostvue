<script setup lang="ts">
import { computed, useAttrs } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'

// Declared props only; native SVG/ARIA stay fallthrough so the generator omits
// them, and a consumer's own value (such as `stroke-width`) wins.
const props = withDefaults(
  defineProps<
    {
      path?: string | readonly string[]
      viewBox?: string
      filled?: boolean
      // eslint-disable-next-line vue/prop-name-casing -- native SVG attributes
    } & /* @vue-ignore */ GhostHostAttributes<'svg', 'path' | 'viewBox'>
  >(),
  {
    path: () => [],
    viewBox: '0 0 24 24',
    filled: false,
  },
)

const slots = defineSlots<{ default?(): unknown }>()

const attrs = useAttrs()

// One element per entry: joining the entries would turn a relative `m` at the
// start of the second path into an offset from the end of the first.
const paths = computed(() =>
  typeof props.path === 'string' ? [props.path] : props.path,
)

const paint = computed(() =>
  props.filled
    ? { fill: 'currentColor' }
    : {
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2',
        'stroke-linecap': 'round' as const,
        'stroke-linejoin': 'round' as const,
      },
)

// A function, not a computed: `attrs` is not reactive, and a changed attribute
// already renders the component again.
function rootAttributes() {
  // An icon is decoration until the consumer names it. A named icon that stayed
  // `aria-hidden` would lose its name without any visible sign.
  const isNamed = ['aria-label', 'aria-labelledby'].some((name) => attrs[name])
  return {
    class: 'ghost-icon',
    'data-part': 'icon',
    ...(isNamed ? { role: 'img' } : { 'aria-hidden': 'true' as const }),
  }
}
</script>

<template>
  <span v-if="slots.default" v-bind="rootAttributes()"><slot /></span>
  <svg
    v-else
    v-bind="{ ...rootAttributes(), ...paint }"
    :viewBox="viewBox"
    width="1em"
    height="1em"
    focusable="false"
  >
    <path v-for="(data, index) in paths" :key="index" :d="data" />
  </svg>
</template>
