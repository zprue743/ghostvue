<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  InteractiveEffect,
  InteractiveSurfaceElement,
  InteractiveSurfaceRest,
  GhostInteractiveSurfaceExposed,
} from './ghost-interactive-surface'
import { useGhostInteractiveSurface } from './use-ghost-interactive-surface'

const props = withDefaults(
  defineProps<
    {
      /** Root tag. Default `div`. */
      as?: InteractiveSurfaceElement
      /**
       * Any of the accents `spotlight`, `edge-light`, `tilt` and `magnetic`, and
       * one showcase of `holographic`, `x-ray` and `deep-space`. Omit for
       * Spotlight or pass [] to disable.
       */
      effects?: readonly InteractiveEffect[]
      /**
       * Whether the artwork shows while no pointer is over it. `visible` shows
       * it still, also on touch screens and with reduced motion. Spotlight,
       * Edge Light and the X-Ray lens always wait for a pointer.
       */
      rest?: InteractiveSurfaceRest
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    effects: () => ['spotlight'],
    rest: 'hidden',
  },
)

defineSlots<{
  default?(): unknown
  reveal?(): unknown
  background?(): unknown
  foreground?(): unknown
}>()

const element = useTemplateRef<HTMLElement>('element')
const { rootProps } = useGhostInteractiveSurface(element, {
  effects: () => props.effects,
})

// Read the same resolved list as the host, including its first-showcase rule.
const active = computed(() => rootProps.value['data-interactive'].split(' '))
const hasFace = computed(() =>
  active.value.some(
    (name) => name && name !== 'spotlight' && name !== 'edge-light',
  ),
)

defineExpose<GhostInteractiveSurfaceExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <component
    :is="as"
    ref="element"
    v-bind="rootProps"
    :data-rest="rest === 'visible' ? rest : undefined"
  >
    <!-- Keep the stable hook without taking a grid cell or flex gap when Spotlight is absent. -->
    <span
      data-part="glow"
      aria-hidden="true"
      :hidden="!active.includes('spotlight')"
    />
    <!-- Keep real content outside moving and inert artwork, even during live effect changes. -->
    <div v-if="hasFace" data-part="face" aria-hidden="true" inert>
      <div v-if="active.includes('holographic')" data-part="foil" />
      <template v-if="active.includes('deep-space')">
        <div data-part="background"><slot name="background" /></div>
        <div data-part="foreground"><slot name="foreground" /></div>
      </template>
    </div>
    <div
      v-if="active.includes('x-ray')"
      data-part="lens"
      aria-hidden="true"
      inert
    >
      <slot name="reveal" />
    </div>
    <span
      v-if="active.includes('edge-light')"
      data-part="edge"
      aria-hidden="true"
      inert
    />
    <slot />
  </component>
</template>
