<script setup lang="ts">
/**
 * Test-only fixture for `/long-overlay-focus.html`: a themed dialog and a
 * themed drawer with more fields than any test window can show, on a page that
 * scrolls too. `?start=30` opens both at that field. Below them are rows
 * that their own drawer deletes, and a drawer whose content loads late.
 */
import { ref } from 'vue'

import {
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostDrawer,
  GhostDrawerClose,
  GhostDrawerContent,
  GhostDrawerTitle,
  GhostDrawerTrigger,
} from '@ghostvue/themes'

const fields = Array.from(
  { length: 40 },
  (_, index) => `Field ${String(index + 1)}`,
)

const start = new URLSearchParams(window.location.search).get('start')

function startField(): HTMLElement | null {
  return start
    ? document.querySelector<HTMLElement>(`[data-field="Field ${start}"]`)
    : null
}

const deleted = ref<string[]>([])
const ordersHeading = ref<HTMLElement | null>(null)

const loaded = ref(false)
const editButton = ref<HTMLElement | null>(null)
</script>

<template>
  <div class="page">
    <h1>Long overlay focus fixture</h1>

    <GhostDialog>
      <GhostDialogTrigger>Open long dialog</GhostDialogTrigger>
      <GhostDialogContent :initial-focus="startField">
        <GhostDialogTitle>Long dialog</GhostDialogTitle>
        <label v-for="field in fields" :key="field">
          {{ field }}
          <input type="text" :data-field="field" />
        </label>
        <GhostDialogClose>Close</GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>

    <GhostDrawer>
      <GhostDrawerTrigger>Open long drawer</GhostDrawerTrigger>
      <GhostDrawerContent :initial-focus="startField">
        <GhostDrawerTitle>Long drawer</GhostDrawerTitle>
        <label v-for="field in fields" :key="field">
          {{ field }}
          <input type="text" :data-field="field" />
        </label>
        <GhostDrawerClose>Close</GhostDrawerClose>
      </GhostDrawerContent>
    </GhostDrawer>

    <h2 ref="ordersHeading" tabindex="-1">Orders</h2>
    <GhostDrawer v-for="order in ['Order 1', 'Order 2']" :key="order">
      <GhostDrawerTrigger v-if="!deleted.includes(order)">
        {{ order }}
      </GhostDrawerTrigger>
      <GhostDrawerContent
        :return-focus="() => (deleted.includes(order) ? ordersHeading : null)"
      >
        <GhostDrawerTitle>{{ order }}</GhostDrawerTitle>
        <GhostDrawerClose>Close</GhostDrawerClose>
        <button type="button" @click="deleted.push(order)">Delete order</button>
      </GhostDrawerContent>
    </GhostDrawer>

    <GhostDrawer>
      <GhostDrawerTrigger>Open late drawer</GhostDrawerTrigger>
      <GhostDrawerContent
        :focus-ready="loaded"
        :initial-focus="() => editButton"
      >
        <GhostDrawerTitle>Late drawer</GhostDrawerTitle>
        <button v-if="!loaded" type="button" @click="loaded = true">
          Skeleton
        </button>
        <template v-else>
          <GhostDrawerClose>Close</GhostDrawerClose>
          <button ref="editButton" type="button">Edit</button>
        </template>
      </GhostDrawerContent>
    </GhostDrawer>
  </div>
</template>

<style scoped>
.page {
  padding-block: 50vh 200vh;
}
</style>
