<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
  type GhostTreeSelectItem,
} from '@ghostvue/themes'

const categories: GhostTreeSelectItem[] = [
  {
    value: 'home',
    label: 'Home',
    children: [
      {
        value: 'kitchen',
        label: 'Kitchen',
        children: [
          { value: 'cookware', label: 'Cookware' },
          { value: 'small-appliances', label: 'Small appliances' },
        ],
      },
      { value: 'lighting', label: 'Lighting' },
      { value: 'storage', label: 'Storage' },
    ],
  },
  {
    value: 'outdoor',
    label: 'Outdoor',
    children: [
      { value: 'camping', label: 'Camping' },
      { value: 'garden', label: 'Garden' },
    ],
  },
  { value: 'gift-cards', label: 'Gift cards' },
  { value: 'archive', label: 'Archive (closed)', disabled: true },
]
const category = ref<string>()
const saved = ref('')

function save(event: Event): void {
  const data = new FormData(event.target as HTMLFormElement)
  saved.value = `Saved: ${data.get('category') as string}`
}
</script>

<template>
  <form class="product" @submit.prevent="save">
    <GhostField required>
      <GhostFieldLabel>Category</GhostFieldLabel>
      <GhostFieldControl v-slot="control">
        <GhostTreeSelect
          v-model="category"
          :items="categories"
          name="category"
          placeholder="Choose a category"
          required
        >
          <GhostTreeSelectTrigger v-bind="control">
            <GhostTreeSelectValue />
          </GhostTreeSelectTrigger>
          <GhostTreeSelectContent />
        </GhostTreeSelect>
      </GhostFieldControl>
      <GhostFieldDescription>
        Customers find the product under this category.
      </GhostFieldDescription>
    </GhostField>
    <GhostButton type="submit">Save</GhostButton>
    <p role="status">{{ saved }}</p>
  </form>
</template>

<style scoped>
.product {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: minmax(0, 1fr);
  justify-items: start;
  max-inline-size: 22rem;
}

.product > :first-child {
  inline-size: 100%;
}

.product p {
  margin: 0;
  min-block-size: 1lh;
}
</style>
