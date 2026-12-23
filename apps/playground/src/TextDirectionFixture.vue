<script setup lang="ts">
/**
 * Test-only fixture for `/text-direction.html`: every composite whose
 * horizontal arrow keys follow direction, twice. The first copy inherits its
 * direction, so the e2e spec can make `<body>` right-to-left through a `dir`
 * attribute, CSS alone, or `dir="auto"`. The second copy asks for `ltr`: with
 * the `dir` prop where the component has one (not rendered, so its layout
 * still follows the page), otherwise with a `dir` attribute on or around it.
 */
import { useTemplateRef } from 'vue'

import {
  CalendarDate,
  GhostCalendar,
  GhostCalendarGrid,
  GhostListbox,
  GhostListboxOption,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSlider,
  GhostTabs,
  GhostTabsList,
  GhostTabsTrigger,
  GhostToggleGroup,
  GhostToggleGroupItem,
  GhostToolbar,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
  useRovingFocus,
} from '@ghostvue/vue'

const copies = [
  { id: 'inherited', dir: undefined },
  { id: 'explicit', dir: 'ltr' },
] as const

const items = ['One', 'Two', 'Three'] as const
const wednesday = new CalendarDate(2024, 6, 12)

const inheritedRoving = useTemplateRef<HTMLElement>('inheritedRoving')
const explicitRoving = useTemplateRef<HTMLElement>('explicitRoving')
useRovingFocus(inheritedRoving)
useRovingFocus(explicitRoving, { dir: 'ltr' })
</script>

<template>
  <h1>Text direction fixture</h1>

  <div
    ref="inheritedRoving"
    role="group"
    aria-label="inherited roving"
    data-testid="inherited-roving"
  >
    <button v-for="item in items" :key="item" type="button">{{ item }}</button>
  </div>
  <div
    ref="explicitRoving"
    role="group"
    aria-label="explicit roving"
    data-testid="explicit-roving"
  >
    <button v-for="item in items" :key="item" type="button">{{ item }}</button>
  </div>

  <section v-for="copy in copies" :key="copy.id" :aria-label="copy.id">
    <GhostTabs default-value="Two" :dir="copy.dir">
      <GhostTabsList
        :aria-label="`${copy.id} tabs`"
        :data-testid="`${copy.id}-tabs`"
      >
        <GhostTabsTrigger v-for="item in items" :key="item" :value="item">
          {{ item }}
        </GhostTabsTrigger>
      </GhostTabsList>
    </GhostTabs>

    <GhostSegmentedControl
      default-value="Two"
      :dir="copy.dir"
      :aria-label="`${copy.id} segmented control`"
      :data-testid="`${copy.id}-segmented-control`"
    >
      <GhostSegmentedControlItem
        v-for="item in items"
        :key="item"
        :value="item"
      >
        {{ item }}
      </GhostSegmentedControlItem>
    </GhostSegmentedControl>

    <GhostToggleGroup
      default-value="Two"
      :dir="copy.dir"
      :aria-label="`${copy.id} toggle group`"
      :data-testid="`${copy.id}-toggle-group`"
    >
      <GhostToggleGroupItem v-for="item in items" :key="item" :value="item">
        {{ item }}
      </GhostToggleGroupItem>
    </GhostToggleGroup>

    <GhostToolbar
      :label="`${copy.id} toolbar`"
      :dir="copy.dir"
      :data-testid="`${copy.id}-toolbar`"
    >
      <button v-for="item in items" :key="item" type="button">
        {{ item }}
      </button>
    </GhostToolbar>

    <GhostListbox
      class="listbox"
      orientation="horizontal"
      :dir="copy.dir"
      :aria-label="`${copy.id} listbox`"
      :data-testid="`${copy.id}-listbox`"
    >
      <GhostListboxOption v-for="item in items" :key="item" :value="item">
        {{ item }}
      </GhostListboxOption>
    </GhostListbox>

    <div :dir="copy.dir" :data-testid="`${copy.id}-calendar`">
      <GhostCalendar
        :default-value="wednesday"
        :default-visible-month="wednesday"
        :today="wednesday"
        locale="en-US"
      >
        <GhostCalendarGrid :aria-label="`${copy.id} calendar`" />
      </GhostCalendar>
    </div>

    <GhostSlider
      class="slider"
      :default-value="50"
      :dir="copy.dir"
      :aria-label="`${copy.id} slider`"
      :data-testid="`${copy.id}-slider`"
    />

    <GhostTree
      :dir="copy.dir"
      :aria-label="`${copy.id} tree`"
      :data-testid="`${copy.id}-tree`"
    >
      <GhostTreeItem value="folder">
        <GhostTreeTrigger>Folder</GhostTreeTrigger>
        <GhostTreeGroup>
          <GhostTreeItem value="file">
            <GhostTreeTrigger>File</GhostTreeTrigger>
          </GhostTreeItem>
        </GhostTreeGroup>
      </GhostTreeItem>
    </GhostTree>
  </section>
</template>

<style>
.listbox {
  display: flex;
}

.slider {
  display: block;
  inline-size: 20rem;
}

.slider [data-part='thumb'] {
  block-size: 1rem;
  inline-size: 1rem;
}

/* Days sit side by side, so the spec can compare positions with keys. */
[role='grid'] [role='row'] {
  display: grid;
  grid-template-columns: repeat(7, 2.5rem);
}
</style>
