<script setup lang="ts">
/**
 * Test-only fixture for `/long-overlay-focus.html`: a themed dialog and a
 * themed drawer with more fields than any test window can show, on a page that
 * scrolls too.
 */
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
</script>

<template>
  <div class="page">
    <h1>Long overlay focus fixture</h1>

    <GhostDialog>
      <GhostDialogTrigger>Open long dialog</GhostDialogTrigger>
      <GhostDialogContent>
        <GhostDialogTitle>Long dialog</GhostDialogTitle>
        <label v-for="field in fields" :key="field">
          {{ field }}
          <input type="text" />
        </label>
        <GhostDialogClose>Close</GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>

    <GhostDrawer>
      <GhostDrawerTrigger>Open long drawer</GhostDrawerTrigger>
      <GhostDrawerContent>
        <GhostDrawerTitle>Long drawer</GhostDrawerTitle>
        <label v-for="field in fields" :key="field">
          {{ field }}
          <input type="text" />
        </label>
        <GhostDrawerClose>Close</GhostDrawerClose>
      </GhostDrawerContent>
    </GhostDrawer>
  </div>
</template>

<style scoped>
.page {
  padding-block: 50vh 200vh;
}
</style>
