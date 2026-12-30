<script setup lang="ts">
import ActionsGroup from './ActionsGroup.vue'
import ChartsGroup from './ChartsGroup.vue'
import ChatGroup from './ChatGroup.vue'
import ChoicesGroup from './ChoicesGroup.vue'
import ContentGroup from './ContentGroup.vue'
import DataGroup from './DataGroup.vue'
import DatesGroup from './DatesGroup.vue'
import NavigationGroup from './NavigationGroup.vue'
import OverlaysGroup from './OverlaysGroup.vue'
import TextInputsGroup from './TextInputsGroup.vue'

/*
 * Every themed component on one page, so that a theme can be judged at a
 * glance. Most of it is the examples from the component pages. The files in
 * `states/` add states and variants that no single example shows together.
 *
 * tests/integration/theme-studio-components.test.ts fails when a themed
 * component is missing here.
 */
const groups = [
  { title: 'Actions', content: ActionsGroup },
  { title: 'Text and numbers', content: TextInputsGroup },
  { title: 'Choices', content: ChoicesGroup },
  { title: 'Dates and times', content: DatesGroup },
  { title: 'Overlays', content: OverlaysGroup },
  { title: 'Navigation', content: NavigationGroup },
  { title: 'Status and content', content: ContentGroup },
  { title: 'Chat and code', content: ChatGroup },
  { title: 'Data', content: DataGroup },
  { title: 'Charts', content: ChartsGroup },
]
</script>

<template>
  <div class="gallery">
    <section
      v-for="group in groups"
      :key="group.title"
      class="gallery__group"
      :aria-label="group.title"
    >
      <h2 class="gallery__title">{{ group.title }}</h2>
      <div class="gallery__grid">
        <component :is="group.content" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.gallery {
  display: grid;
  gap: calc(var(--ghost-space-stack-lg) * 2);
  grid-template-columns: minmax(0, 1fr);
}

.gallery__group {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
}

.gallery__title {
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
}

.gallery__grid {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
}
</style>
