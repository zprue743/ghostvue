<script setup lang="ts">
import { GhostDiff } from '@ghostvue/themes'

/*
 * One function from a file, before and after. The app has the two excerpts and
 * the line each starts at, so the diff shows the line numbers of the files.
 */
const before = `export function total(items: Item[]): number {
  let sum = 0
  for (const item of items) {
    sum += item.price
  }
  return sum
}`

const after = `export function total(items: Item[]): number {
  let sum = 0
  for (const item of items) {
    sum += item.price * item.quantity
  }
  return sum
}`
</script>

<template>
  <GhostDiff
    :before="before"
    :after="after"
    :before-start="31"
    :after-start="27"
    title="src/cart.ts"
  />
</template>
