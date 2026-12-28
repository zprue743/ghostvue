<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { shallowRef, useTemplateRef } from 'vue'

import { pushGanttSuccessors } from '@ghostvue/core/gantt'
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
  GhostGantt,
  type GanttDependency,
  type GanttDependencyDraft,
  type GanttDependencyType,
  type GanttExposed,
  type GanttTask,
} from '@ghostvue/vue'

const day = (value: number) => new CalendarDate(2027, 6, value)
// Room before the first task and after the last one, for their handles.
const range = { start: day(1), finish: day(30) }

const tasks: readonly GanttTask[] = [
  {
    id: 'design',
    title: 'Design',
    schedule: { kind: 'span', start: day(3), finish: day(5) },
  },
  {
    id: 'build',
    title: 'Build',
    schedule: { kind: 'span', start: day(8), finish: day(12) },
  },
  {
    id: 'docs',
    title: 'Docs',
    schedule: { kind: 'span', start: day(9), finish: day(10) },
  },
  {
    id: 'launch',
    title: 'Launch',
    schedule: { kind: 'milestone', date: day(15) },
  },
]
const titleOf = (id: string) =>
  tasks.find((task) => task.id === id)?.title ?? id

const typeNames: Readonly<Record<GanttDependencyType, string>> = {
  'finish-to-start': 'Finish to start',
  'start-to-start': 'Start to start',
  'finish-to-finish': 'Finish to finish',
  'start-to-finish': 'Start to finish',
}
const types = Object.keys(typeNames) as GanttDependencyType[]

const dependencies = shallowRef<readonly GanttDependency[]>([
  {
    id: 'design-build',
    type: 'finish-to-start',
    predecessorId: 'design',
    successorId: 'build',
  },
])

const chart = useTemplateRef<GanttExposed>('chart')
// The select lists teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const result = shallowRef('')
function report(message: string): void {
  result.value = message
  chart.value?.announce(message)
}

/* The chart asks for every link that someone draws. These checks are the app's. */
function reasonAgainst(link: GanttDependencyDraft): string | undefined {
  const { predecessorId: from, successorId: to } = link
  if (from === to) return 'Choose two different tasks.'
  if (
    dependencies.value.some(
      ({ predecessorId, successorId }) =>
        predecessorId === from && successorId === to,
    )
  ) {
    return `${titleOf(from)} and ${titleOf(to)} are linked already.`
  }
  const { problems } = pushGanttSuccessors(tasks, [
    ...dependencies.value,
    { ...link, id: 'new' },
  ])
  return problems.some(({ reason }) => reason === 'cycle')
    ? `No link added: ${titleOf(from)} already waits for ${titleOf(to)}.`
    : undefined
}

/* The same function for a drawn link and for the form. */
function addLink(link: GanttDependencyDraft): void {
  const reason = reasonAgainst(link)
  if (reason !== undefined) {
    report(reason)
    return
  }
  dependencies.value = [
    ...dependencies.value,
    { ...link, id: `${link.predecessorId}-${link.successorId}` },
  ]
  report(
    `Link added from ${titleOf(link.predecessorId)} to ${titleOf(link.successorId)}, ${typeNames[link.type].toLowerCase()}.`,
  )
}

function removeLink(link: GanttDependency): void {
  dependencies.value = dependencies.value.filter(({ id }) => id !== link.id)
  report(
    `Link removed from ${titleOf(link.predecessorId)} to ${titleOf(link.successorId)}.`,
  )
  // The button is gone, so the focus goes to the task that waits no more.
  chart.value?.focusTask(link.successorId)
}

const from = shallowRef('build')
const type = shallowRef<GanttDependencyType>('finish-to-start')
const to = shallowRef('launch')

function submit(): void {
  addLink({
    predecessorId: from.value,
    successorId: to.value,
    type: type.value,
  })
}
</script>

<template>
  <div class="ghost-themed-scope">
    <div class="links">
      <!-- The list below shows the links, so their column makes room. -->
      <GhostGantt
        ref="chart"
        aria-label="Release plan"
        :tasks="tasks"
        :dependencies="dependencies"
        :range="range"
        :columns="[]"
        :start-dependency="addLink"
      />
      <!-- Dragging needs a pointer. This form does the same from the keyboard. -->
      <form class="links__form" @submit.prevent="submit">
        <GhostSelect v-model="from">
          <GhostSelectTrigger aria-label="First task">
            <GhostSelectValue>{{ titleOf(from) }}</GhostSelectValue>
          </GhostSelectTrigger>
          <GhostSelectContent :portal-to="portalHost ?? 'body'">
            <GhostSelectOption
              v-for="task in tasks"
              :key="task.id"
              :value="task.id"
              >{{ task.title }}</GhostSelectOption
            >
          </GhostSelectContent>
        </GhostSelect>
        <GhostSelect v-model="type">
          <GhostSelectTrigger aria-label="Type of link">
            <GhostSelectValue>{{ typeNames[type] }}</GhostSelectValue>
          </GhostSelectTrigger>
          <GhostSelectContent :portal-to="portalHost ?? 'body'">
            <GhostSelectOption
              v-for="name in types"
              :key="name"
              :value="name"
              >{{ typeNames[name] }}</GhostSelectOption
            >
          </GhostSelectContent>
        </GhostSelect>
        <GhostSelect v-model="to">
          <GhostSelectTrigger aria-label="Task that waits">
            <GhostSelectValue>{{ titleOf(to) }}</GhostSelectValue>
          </GhostSelectTrigger>
          <GhostSelectContent :portal-to="portalHost ?? 'body'">
            <GhostSelectOption
              v-for="task in tasks"
              :key="task.id"
              :value="task.id"
              >{{ task.title }}</GhostSelectOption
            >
          </GhostSelectContent>
        </GhostSelect>
        <GhostButton type="submit">Add link</GhostButton>
      </form>
      <p class="links__result">{{ result }}</p>
      <ul class="links__list" aria-label="Links">
        <li v-for="link in dependencies" :key="link.id" class="links__item">
          <span
            >{{ titleOf(link.predecessorId) }} to
            {{ titleOf(link.successorId) }}, {{ typeNames[link.type] }}</span
          >
          <GhostButton
            size="sm"
            variant="outline"
            tone="neutral"
            :aria-label="`Remove link from ${titleOf(link.predecessorId)} to ${titleOf(link.successorId)}`"
            @click="removeLink(link)"
            >Remove</GhostButton
          >
        </li>
      </ul>
    </div>
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
.links {
  display: grid;
  /* One shrinkable track, so the chart scrolls inside itself. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md);
  min-inline-size: 0;
}

.links__form {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.links__form > * {
  inline-size: auto;
}

.links__result {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  min-block-size: 1lh;
}

.links__list {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.links__item {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}
</style>
