<script setup lang="ts">
import { useId } from 'vue'

import { GhostCitation, GhostLink } from '@ghostvue/themes'

interface Source {
  index: number
  href: string
  title?: string
  description?: string
}

const tower: Source = {
  index: 1,
  href: 'https://example.org/tower',
  title: 'Tower facts and figures',
  description:
    'Height, weight and construction dates, with the measurements taken after the 2022 antenna was fitted.',
}
const visitors: Source = {
  index: 2,
  href: 'https://stats.example.com/visits/2024',
  title: 'Visitors to paid monuments, 2024',
}
// Nothing is known about this one yet: a plain link, without a preview.
const paint: Source = { index: 3, href: 'https://example.net/paint' }

const sources = [tower, visitors, paint]
const headingId = useId()
</script>

<template>
  <div class="cited" style="max-inline-size: 36rem">
    <p dir="auto" style="margin: 0 0 var(--ghost-space-gap-md)">
      The tower is 330 m tall <GhostCitation v-bind="tower" /> and had 6.3
      million visitors in 2024 <GhostCitation v-bind="visitors" />. It is
      repainted about every seven years <GhostCitation v-bind="paint" />, which
      takes 60 tonnes of paint <GhostCitation v-bind="tower" />.
    </p>
    <h2
      :id="headingId"
      class="cited__heading"
      style="
        border: 0;
        font-size: var(--ghost-type-size-sm);
        font-weight: var(--ghost-type-weight-semibold);
        margin: 0 0 var(--ghost-space-gap-xs);
        padding: 0;
      "
    >
      Sources
    </h2>
    <ol
      class="cited__sources"
      style="
        font-size: var(--ghost-type-size-sm);
        margin: 0;
        padding-inline-start: 1.5em;
      "
      :aria-labelledby="headingId"
    >
      <li v-for="source in sources" :key="source.index">
        <GhostLink :href="source.href">
          {{ source.title ?? 'example.net' }}
        </GhostLink>
      </li>
    </ol>
  </div>
</template>

<style scoped>
/* Room to tap one link and not the next. */
ol :deep(a) {
  max-inline-size: 100%;
  overflow-wrap: anywhere;
  padding-block: 0.25rem;
}

@media (pointer: coarse) {
  ol :deep(a) {
    min-block-size: var(--ghost-control-touch-min);
  }
}
</style>
