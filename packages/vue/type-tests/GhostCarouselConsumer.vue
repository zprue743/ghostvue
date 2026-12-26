<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostCarousel,
  type GhostCarouselControls,
  type GhostCarouselExposed,
  type GhostCarouselMessages,
  type GhostCarouselProps,
} from '../src'

import { markUsed } from './mark-used'

const photos = [
  { value: 'kitchen', label: 'Kitchen', src: '/kitchen.jpg', width: 640 },
]
const photo = ref<string>()
const carousel = useTemplateRef<GhostCarouselExposed>('carousel')
const messages: Partial<GhostCarouselMessages> = {
  position: (index, count) => `${index.toFixed()}/${count.toFixed()}`,
}
const props: GhostCarouselProps = { slides: photos, autoplay: 6000 }
// @ts-expect-error autoplay is a time or false
props.autoplay = true
// @ts-expect-error a slide needs a label
const incomplete: GhostCarouselProps = { slides: [{ value: 'kitchen' }] }

function pick(controls: GhostCarouselControls, value: string): void {
  controls.select(value)
  carousel.value?.next()
}

markUsed(props, incomplete, pick)
</script>

<template>
  <GhostCarousel
    ref="carousel"
    v-model="photo"
    aria-label="Photos"
    :slides="photos"
    :messages="messages"
    loop
  >
    <template #slide="{ slide, index, current }">
      <img
        :src="slide.src"
        :width="slide.width.toFixed()"
        :alt="`${index.toFixed()} ${current ? 'current' : ''}`"
      />
    </template>
    <template #controls="controls">
      <button @click="pick(controls, 'kitchen')">Kitchen</button>
    </template>
  </GhostCarousel>
  <GhostCarousel :slides="photos" aria-label="Photos">
    <template #slide="{ slide }">
      <!-- @vue-expect-error the slides have no such field -->
      {{ slide.title }}
    </template>
  </GhostCarousel>
</template>
