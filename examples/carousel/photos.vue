<script setup lang="ts">
import { ref } from 'vue'

import { GhostCarousel } from '@ghostvue/themes'

// Drawings instead of photos, so that the example loads nothing.
function draw(sky: string, sun: string, hills: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><path fill="${sky}" d="M0 0h640v400H0z"/><circle cx="450" cy="150" r="56" fill="${sun}"/><path fill="${hills}" fill-opacity=".55" d="M0 280 170 130l130 120 90-70 250 170v50H0z"/><path fill="${hills}" d="M0 340q170-90 330-20t310-40v120H0z"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const photos = [
  {
    value: 'morning',
    label: 'Morning',
    alt: 'A pale sun over green hills',
    src: draw('#fde8c8', '#fbbf77', '#3f7d5c'),
  },
  {
    value: 'noon',
    label: 'Noon',
    alt: 'A white sun in a clear blue sky',
    src: draw('#a9d6f5', '#ffffff', '#2f7a4d'),
  },
  {
    value: 'evening',
    label: 'Evening',
    alt: 'A red sun over purple hills',
    src: draw('#f7b2a0', '#e2553d', '#5b3f76'),
  },
  {
    value: 'night',
    label: 'Night',
    alt: 'A bright moon over dark hills',
    src: draw('#1d2a4d', '#e9ecf5', '#0d1730'),
  },
]

const photo = ref('morning')
</script>

<template>
  <GhostCarousel
    v-model="photo"
    class="photos"
    aria-label="A day in the hills"
    :slides="photos"
  >
    <template #slide="{ slide }">
      <figure>
        <img
          :src="slide.src"
          :alt="slide.alt"
          width="640"
          height="400"
          loading="lazy"
        />
        <figcaption>{{ slide.label }}</figcaption>
      </figure>
    </template>
  </GhostCarousel>
</template>

<style scoped>
.photos {
  max-inline-size: 32rem;
}

.photos figure {
  margin: 0;
}

.photos img {
  block-size: auto;
  border-radius: var(--ghost-radius-lg);
  display: block;
  inline-size: 100%;
}

.photos figcaption {
  padding-block-start: 0.5rem;
}
</style>
