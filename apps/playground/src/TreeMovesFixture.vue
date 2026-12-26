<script setup lang="ts">
// Rows that the application reorders and reparents while one has focus. Tests
// replace the data with a `tree-rows` event, so that nothing on the page has to
// be clicked, which would move focus out of the tree.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/vue'

interface Row {
  id: string
  children?: Row[]
}

const rows = ref<Row[]>([
  { id: 'one' },
  { id: 'two' },
  { id: 'three' },
  { id: 'left', children: [{ id: 'leaf' }] },
  { id: 'right', children: [] },
  { id: 'closed', children: [] },
])
const expanded = ref(['left', 'right'])

function onRows(event: Event): void {
  rows.value = (event as CustomEvent<Row[]>).detail
}

onMounted(() => {
  window.addEventListener('tree-rows', onRows)
})
onBeforeUnmount(() => {
  window.removeEventListener('tree-rows', onRows)
})
</script>

<template>
  <h1>Tree moves</h1>
  <GhostTree v-model:expanded="expanded" aria-label="Rows">
    <GhostTreeItem v-for="row in rows" :key="row.id" :value="row.id">
      <GhostTreeTrigger>{{ row.id }}</GhostTreeTrigger>
      <GhostTreeGroup v-if="row.children">
        <GhostTreeItem
          v-for="child in row.children"
          :key="child.id"
          :value="child.id"
        >
          <GhostTreeTrigger>{{ child.id }}</GhostTreeTrigger>
        </GhostTreeItem>
      </GhostTreeGroup>
    </GhostTreeItem>
  </GhostTree>
  <label>Outside <input /></label>
</template>
