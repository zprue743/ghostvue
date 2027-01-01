<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { shallowRef, useTemplateRef } from 'vue'

import { applyGanttChanges, pushGanttSuccessors } from '@ghostvue/core/gantt'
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
  type GanttChangeRequest,
  type GanttDependency,
  type GanttDependencyDraft,
  type GanttDependencyType,
  type GanttExposed,
  type GanttMessages,
  type GanttOutcome,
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

// Beside the form too, because the chart shows a refusal at the task that would wait.
const refusal = shallowRef('')

/* The chart asks for every link. These checks are the app's. */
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

/* Every link comes here: a drawn one, one from the form, and one to remove. */
function requestChange({ changes }: GanttChangeRequest): GanttOutcome {
  refusal.value = ''
  for (const change of changes) {
    const message =
      change.kind === 'add-dependency'
        ? reasonAgainst(change.dependency)
        : undefined
    if (message !== undefined) {
      refusal.value = message
      return { status: 'rejected', message }
    }
  }
  const project = { tasks, dependencies: dependencies.value }
  dependencies.value = applyGanttChanges(project, changes).dependencies ?? []
  return { status: 'accepted' }
}

/* What a screen reader says after each of them. */
const messages: Partial<GanttMessages> = {
  outcome: ({ request }) =>
    request.changes
      .map((change) => {
        if (
          change.kind !== 'add-dependency' &&
          change.kind !== 'remove-dependency'
        ) {
          return ''
        }
        const { predecessorId, successorId, type } = change.dependency
        const verb = change.kind === 'add-dependency' ? 'added' : 'removed'
        return `Link ${verb} from ${titleOf(predecessorId)} to ${titleOf(successorId)}, ${typeNames[type].toLowerCase()}.`
      })
      .join(' '),
}

async function removeLink(link: GanttDependency): Promise<void> {
  const at = dependencies.value.indexOf(link)
  const beforeId = dependencies.value[at + 1]?.id ?? null
  await chart.value?.request('link', [
    { kind: 'remove-dependency', dependency: link, beforeId },
  ])
  // The button is gone, so the focus goes to the task that waits no more.
  chart.value?.focusTask(link.successorId)
}

const from = shallowRef('build')
const type = shallowRef<GanttDependencyType>('finish-to-start')
const to = shallowRef('launch')

function submit(): void {
  const dependency: GanttDependency = {
    id: `${from.value}-${to.value}`,
    type: type.value,
    predecessorId: from.value,
    successorId: to.value,
  }
  void chart.value?.request('link', [
    { kind: 'add-dependency', dependency, beforeId: null },
  ])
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
        :messages="messages"
        :request-change="requestChange"
        link-handles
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
      <p class="links__result">{{ refusal }}</p>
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
