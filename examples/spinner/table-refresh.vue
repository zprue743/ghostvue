<script setup lang="ts">
import {
  GhostSpinner,
  type GhostSpinnerSize,
  type GhostSpinnerTone,
} from '@ghostvue/themes'

/*
 * Optional so the sample runs as-is; the docs props playground passes them
 * to try other treatments. The defaults are what this sample renders.
 */
const { size = 'md', tone = 'accent' } = defineProps<{
  size?: GhostSpinnerSize
  tone?: GhostSpinnerTone
}>()
</script>

<template>
  <table aria-busy="true">
    <caption>
      Reports
      <GhostSpinner :size :tone label="Refreshing reports" />
    </caption>
    <thead>
      <tr>
        <th>Name</th>
        <th>Owner</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Q3 revenue</td>
        <td>Priya</td>
      </tr>
    </tbody>
  </table>
</template>
