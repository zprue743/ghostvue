<script setup lang="ts">
import { GhostVisuallyHidden } from '@ghostvue/vue'

import { generatedComponentCatalog } from '../.registries/docs-nav.catalog.generated'
import { catalogStatusLabel } from './catalog-status'

interface CatalogArea {
  key: string
  label: string
  groups: typeof generatedComponentCatalog
}

const areas: CatalogArea[] = []
for (const group of generatedComponentCatalog) {
  const last = areas.at(-1)
  if (last?.key === group.areaKey) last.groups.push(group)
  else areas.push({ key: group.areaKey, label: group.area, groups: [group] })
}

/*
 * Visually hidden punctuation around the status keeps the link's accessible
 * name readable ("Button, Experimental. Button for actions, ...") instead of
 * running title, status, and summary together.
 */
</script>

<template>
  <div
    class="ghost-component-catalog"
    role="region"
    aria-label="Component catalog"
  >
    <p class="ghost-component-catalog__lede">
      Browse production components by area. Each page documents headless
      behavior, themed recipes, and executable examples.
    </p>
    <div class="ghost-component-catalog__grid">
      <section
        v-for="area in areas"
        :key="area.key"
        class="ghost-component-catalog__section"
        :aria-labelledby="`catalog-${area.key}`"
      >
        <h2
          :id="`catalog-${area.key}`"
          class="ghost-component-catalog__heading"
        >
          {{ area.label }}
        </h2>
        <template v-for="group in area.groups" :key="group.categoryKey">
          <!-- An area with one category needs no second heading. -->
          <h3
            v-if="area.groups.length > 1"
            :id="`catalog-${group.categoryKey}`"
            class="ghost-component-catalog__subheading"
          >
            {{ group.category }}
          </h3>
          <ul class="ghost-component-catalog__cards">
            <li v-for="item in group.items" :key="item.link">
              <a class="ghost-component-catalog__card" :href="item.link">
                <span class="ghost-component-catalog__card-header">
                  <span class="ghost-component-catalog__card-title">{{
                    item.label
                  }}</span>
                  <span
                    v-if="item.status"
                    class="ghost-component-catalog__card-status"
                    :data-status="item.status"
                    ><GhostVisuallyHidden>, </GhostVisuallyHidden
                    >{{ catalogStatusLabel(item.status)
                    }}<GhostVisuallyHidden>. </GhostVisuallyHidden></span
                  >
                </span>
                <span class="ghost-component-catalog__card-summary">{{
                  item.summary
                }}</span>
              </a>
            </li>
          </ul>
        </template>
      </section>
    </div>
  </div>
</template>
