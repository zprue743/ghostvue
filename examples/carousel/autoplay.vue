<script setup lang="ts">
import { GhostCarousel, GhostLink } from '@ghostvue/themes'

const quotes = [
  {
    value: 'studio',
    label: 'Northwind Studio',
    text: 'We moved the whole team over in an afternoon and have not looked back.',
  },
  {
    value: 'bakery',
    label: 'Corner Bakery',
    text: 'Orders that used to live on paper now reach the kitchen by themselves.',
  },
  {
    value: 'clinic',
    label: 'Lakeside Clinic',
    text: 'Our patients get their reminders on time, and we get fewer empty slots.',
  },
]
</script>

<template>
  <GhostCarousel
    class="quotes"
    aria-label="What customers say"
    loop
    :autoplay="7000"
    :slides="quotes"
  >
    <template #slide="{ slide }">
      <blockquote>
        <p>{{ slide.text }}</p>
        <footer>
          {{ slide.label }}.
          <GhostLink :href="`#${slide.value}`">Read the story</GhostLink>
        </footer>
      </blockquote>
    </template>
  </GhostCarousel>
</template>

<style scoped>
.quotes {
  max-inline-size: 32rem;
}

.quotes blockquote {
  block-size: 100%;
  border: 1px solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  box-sizing: border-box;
  color: inherit;
  margin: 0;
  padding: 1.25rem;
}

.quotes blockquote p {
  color: inherit;
  font-size: 1.125rem;
  line-height: 1.5;
  margin: 0;
}

.quotes blockquote footer {
  margin-block-start: 0.75rem;
}
</style>
