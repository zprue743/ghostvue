<script setup lang="ts">
import {
  GhostDiff,
  GhostDiffWords,
  type GhostDiffSourceHunk,
} from '@ghostvue/themes'

/*
 * Two changed parts of a price list with 48,210 lines. The server compared the
 * two versions and sent only these lines, each part with the number of its first
 * line in the old and in the new file. The markers follow from the numbers.
 */
const change: { hunks: GhostDiffSourceHunk[]; newLineCount: number } = {
  newLineCount: 48_211,
  hunks: [
    {
      beforeStart: 1204,
      afterStart: 1204,
      lines: [
        { change: 'unchanged', text: 'SKU-1203,Desk lamp,49.00,in stock' },
        { change: 'removed', text: 'SKU-1204,Floor lamp,129.00,in stock' },
        { change: 'added', text: 'SKU-1204,Floor lamp,119.00,in stock' },
        { change: 'unchanged', text: 'SKU-1205,Wall lamp,79.00,sold out' },
      ],
    },
    {
      beforeStart: 30_517,
      afterStart: 30_517,
      lines: [
        { change: 'unchanged', text: 'SKU-7310,Oak shelf,210.00,in stock' },
        { change: 'added', text: 'SKU-7311,Ash shelf,190.00,in stock' },
        { change: 'unchanged', text: 'SKU-7312,Pine shelf,140.00,in stock' },
      ],
    },
  ],
}
</script>

<template>
  <GhostDiff
    :hunks="change.hunks"
    :after-line-count="change.newLineCount"
    title="prices.csv"
  >
    <template #line="{ line }"><GhostDiffWords :line="line" /></template>
  </GhostDiff>
</template>
