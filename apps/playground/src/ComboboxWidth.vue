<script setup lang="ts">
import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  type GhostComboboxPlacement,
} from '@ghostvue/themes'

/*
 * Browser fixture for the width and start edge of a themed combobox list
 * (tests/e2e/combobox-width.spec.ts). The field takes a share of the window,
 * so a window resize changes the input's width. The query picks the variant:
 *
 * - `long`: adds an option wider than the input.
 * - `placement`: passed to the content; its own default when absent.
 */
const query = new URLSearchParams(location.search)
const placement = query.get('placement') as GhostComboboxPlacement | null
const contentProps = placement ? { placement } : {}
</script>

<template>
  <div class="field">
    <GhostCombobox>
      <GhostComboboxInput aria-label="Region" data-testid="width-input" />
      <GhostComboboxContent v-bind="contentProps" data-testid="width-content">
        <GhostComboboxOption value="eu">EU</GhostComboboxOption>
        <GhostComboboxOption value="us">US</GhostComboboxOption>
        <GhostComboboxOption v-if="query.has('long')" value="long">
          Asia Pacific, including Australia, New Zealand and the Pacific islands
        </GhostComboboxOption>
      </GhostComboboxContent>
    </GhostCombobox>
  </div>
</template>

<style>
body {
  margin: 0;
}

.field {
  inline-size: 50vw;
  padding: 40px;
}
</style>
