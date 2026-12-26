<script setup lang="ts">
import { computed, ref } from 'vue'

import * as themed from '@ghostvue/themes'
import * as headless from '@ghostvue/vue'

/*
 * The Select and Combobox hosts of SurfaceExits.vue. The combobox filters its
 * options by the query, as most apps do, so a close that changes the query
 * also changes the options the app renders.
 */
const props = defineProps<{
  kind: 'select' | 'combobox'
  portal: boolean
  unthemed: boolean
  grouped: boolean
}>()
const emit = defineEmits<{ open: [open: boolean] }>()

const parts = props.unthemed ? headless : themed
const fruits = ['Apple', 'Apricot', 'Banana', 'Cherry', 'Grape']
const search = ref('')
const submitted = ref('')
const shown = computed(() =>
  fruits.filter((fruit) =>
    fruit.toLowerCase().includes(search.value.toLowerCase()),
  ),
)

function submit(event: Event): void {
  const form = event.currentTarget
  if (form instanceof HTMLFormElement) {
    const value = new FormData(form).get('fruit')
    submitted.value = typeof value === 'string' ? value : ''
  }
}
</script>

<template>
  <form aria-label="Fruit" @submit.prevent="submit">
    <component
      :is="parts.GhostSelect"
      v-if="kind === 'select'"
      name="fruit"
      default-value="Banana"
      @update:open="emit('open', $event)"
    >
      <component
        :is="parts.GhostSelectTrigger"
        aria-label="Fruit"
        data-testid="File-trigger"
      >
        <component :is="parts.GhostSelectValue" />
      </component>
      <component
        :is="parts.GhostSelectContent"
        :portal="portal"
        data-testid="list-content"
      >
        <component
          :is="parts.GhostSelectOption"
          v-for="fruit in fruits"
          :key="fruit"
          :value="fruit"
        >
          {{ fruit }}
        </component>
      </component>
    </component>
    <component
      :is="parts.GhostCombobox"
      v-else
      v-model:search="search"
      name="fruit"
      @update:open="emit('open', $event)"
    >
      <component
        :is="parts.GhostComboboxInput"
        aria-label="Fruit"
        data-testid="File-trigger"
      />
      <component
        :is="parts.GhostComboboxContent"
        :portal="portal"
        data-testid="list-content"
      >
        <component :is="parts.GhostComboboxGroup" v-if="grouped">
          <component :is="parts.GhostComboboxLabel">In season</component>
          <component
            :is="parts.GhostComboboxOption"
            v-for="fruit in shown"
            :key="fruit"
            :value="fruit"
          >
            {{ fruit }}
          </component>
        </component>
        <template v-else>
          <component
            :is="parts.GhostComboboxOption"
            v-for="fruit in shown"
            :key="fruit"
            :value="fruit"
          >
            {{ fruit }}
          </component>
        </template>
        <component :is="parts.GhostComboboxEmpty">No fruit</component>
      </component>
    </component>
    <button type="submit" data-testid="after">After</button>
    <p data-testid="submitted">{{ submitted }}</p>
  </form>
</template>
