<script setup>
/*
 * 0.7.0 focus and form fixes, consumed from the packed tarballs through
 * public imports only.
 *
 * - A vertical themed GhostToggleGroup: the root says `data-orientation`
 *   (and no `aria-orientation`, which ARIA does not allow on a group), and
 *   ArrowDown moves between items.
 * - A required `multiple` GhostCombobox inside a required GhostField. The
 *   field's slot props reach the input, which keeps `aria-required` but no
 *   native `required`, so the form submits once values are chosen. The
 *   combobox's own `required` makes its hidden input block an empty submit.
 * - A GhostPopover with the default portaled content: Tab from its last stop
 *   moves to the control after the trigger, and Shift+Tab from its first
 *   stop returns to the trigger.
 */
import { ref } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostPopover,
  GhostPopoverClose,
  GhostPopoverContent,
  GhostPopoverTrigger,
} from '@ghostvue/vue'
import { GhostToggleGroup, GhostToggleGroupItem } from '@ghostvue/themes'

const alignment = ref('top')

const labels = ref([])
// `mount.mjs` reads the form's entries itself after each submit.
const submits = ref(0)
</script>

<template>
  <section data-smoke="focus-host">
    <GhostToggleGroup
      v-model="alignment"
      orientation="vertical"
      aria-label="Vertical alignment"
      data-smoke="toggle-vertical"
    >
      <GhostToggleGroupItem value="top">Top</GhostToggleGroupItem>
      <GhostToggleGroupItem value="middle">Middle</GhostToggleGroupItem>
      <GhostToggleGroupItem value="bottom">Bottom</GhostToggleGroupItem>
    </GhostToggleGroup>

    <form data-smoke="labels-form" @submit.prevent="submits += 1">
      <GhostField required>
        <GhostFieldLabel>Labels</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostCombobox v-model="labels" name="labels" multiple required>
            <GhostComboboxInput v-bind="field" data-smoke="labels-input" />
            <GhostComboboxContent :portal="false">
              <GhostComboboxOption value="bug" text-value="Bug"
                >Bug</GhostComboboxOption
              >
              <GhostComboboxOption value="docs" text-value="Docs"
                >Docs</GhostComboboxOption
              >
              <GhostComboboxOption value="chore" text-value="Chore"
                >Chore</GhostComboboxOption
              >
            </GhostComboboxContent>
          </GhostCombobox>
        </GhostFieldControl>
      </GhostField>
      <button type="submit" data-smoke="labels-submit">Save labels</button>
    </form>
    <output data-smoke="labels-submits">{{ submits }}</output>

    <div>
      <GhostPopover>
        <GhostPopoverTrigger data-smoke="popover-trigger"
          >Share</GhostPopoverTrigger
        >
        <GhostPopoverContent aria-label="Share settings">
          <button type="button" data-smoke="popover-first">Copy link</button>
          <GhostPopoverClose data-smoke="popover-last">Close</GhostPopoverClose>
        </GhostPopoverContent>
      </GhostPopover>
      <button type="button" data-smoke="popover-after">After share</button>
    </div>
  </section>
</template>
