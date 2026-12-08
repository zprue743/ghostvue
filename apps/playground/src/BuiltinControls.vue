<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostButton,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'
import {
  CalendarDate,
  defineQueryFields,
  GhostBoard,
  GhostGantt,
  GhostQueryBuilder,
  type BoardCard,
  type BoardColumn,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * Browser fixture for the built-in controls of the headless composites on a
 * `.ghost-theme` page (tests/e2e/builtin-controls-themed.spec.ts). The
 * builder's buttons, the board's Move to… button and dialog controls, and the
 * Gantt's Edit dates, Save and Cancel buttons carry their standalone recipe
 * classes, so they must compute the same styles as the themed GhostButton and
 * GhostSelectTrigger rendered beside them with the same attributes.
 *
 * No consumer CSS styles the composites here: any themed look comes from the
 * recipes alone.
 */

const fields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
])
const expression = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-title',
        field: 'title',
        operator: 'contains',
        value: 'crash',
      },
    ],
  },
} as const

const columns: readonly BoardColumn[] = [
  { id: 'todo', title: 'To do' },
  { id: 'done', title: 'Done' },
]
const cards: readonly BoardCard[] = [
  { id: 'login', columnId: 'todo', title: 'Fix login' },
]

const day = (value: number) => new CalendarDate(2027, 6, value)
const tasks: readonly GanttTask[] = [
  {
    id: 'build',
    title: 'Build',
    schedule: { kind: 'span', start: day(2), finish: day(5) },
    editable: true,
  },
]

const standaloneValue = shallowRef('todo')
</script>

<template>
  <div class="builtin-controls">
    <section aria-labelledby="standalone-heading">
      <h2 id="standalone-heading">Standalone themed controls</h2>
      <GhostButton data-testid="standalone-solid">Solid</GhostButton>
      <GhostButton tone="neutral" data-testid="standalone-neutral"
        >Neutral</GhostButton
      >
      <GhostButton tone="neutral" size="sm" data-testid="standalone-neutral-sm"
        >Neutral small</GhostButton
      >
      <GhostSelect v-model="standaloneValue">
        <GhostSelectTrigger
          aria-label="Standalone column"
          data-testid="standalone-select-trigger"
        >
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent>
          <GhostSelectOption value="todo">To do</GhostSelectOption>
          <GhostSelectOption value="done">Done</GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>
    </section>

    <section aria-labelledby="builder-heading">
      <h2 id="builder-heading">Query builder</h2>
      <GhostQueryBuilder
        aria-labelledby="builder-heading"
        :fields="fields"
        :default-expression="expression"
      />
    </section>

    <section aria-labelledby="board-heading">
      <h2 id="board-heading">Board</h2>
      <GhostBoard
        aria-label="Themed board"
        :columns="columns"
        :cards="cards"
        :request-move="() => ({ status: 'accepted' })"
      />
    </section>

    <section aria-labelledby="gantt-heading">
      <h2 id="gantt-heading">Gantt</h2>
      <GhostGantt
        aria-labelledby="gantt-heading"
        :tasks="tasks"
        :range="{ start: day(1), finish: day(10) }"
        :today="day(3)"
      />
    </section>
  </div>
</template>
