<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuGroup,
  GhostDropdownMenuItem,
  GhostDropdownMenuSeparator,
  GhostDropdownMenuTrigger,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/themes'

interface Row {
  value: string
  label: string
}

interface Phase extends Row {
  tasks: Row[]
}

const phases = ref<Phase[]>([
  {
    value: 'now',
    label: 'Now',
    tasks: [
      { value: 'search', label: 'Faster search' },
      { value: 'export', label: 'CSV export' },
      { value: 'roles', label: 'Custom roles' },
    ],
  },
  {
    value: 'next',
    label: 'Next',
    tasks: [{ value: 'audit', label: 'Audit log' }],
  },
  {
    value: 'later',
    label: 'Later',
    tasks: [{ value: 'offline', label: 'Offline mode' }],
  },
])

const selected = ref('export')
const status = ref('')

const row = computed(() => {
  const all = phases.value.flatMap((phase) => [phase, ...phase.tasks])
  return all.find(({ value }) => value === selected.value)
})
const isTask = computed(() =>
  phases.value.every(({ value }) => value !== selected.value),
)

/** Moves a phase or a task by one place among the rows beside it. */
function moveBy(value: string, step: -1 | 1) {
  const lists: Row[][] = [phases.value, ...phases.value.map((p) => p.tasks)]
  for (const list of lists) {
    const from = list.findIndex((other) => other.value === value)
    const moved = list[from]
    if (!moved) {
      continue
    }
    const to = from + step
    if (to < 0 || to >= list.length) {
      status.value = `${moved.label} is already ${step < 0 ? 'first' : 'last'}`
      return
    }
    list.splice(from, 1)
    list.splice(to, 0, moved)
    status.value = `${moved.label} moved to position ${String(to + 1)} of ${String(list.length)}`
  }
}

/** Moves the selected task to the end of another phase. */
function moveTo(phase: Phase) {
  const from = phases.value.find(({ tasks }) =>
    tasks.some(({ value }) => value === selected.value),
  )
  const task = from?.tasks.find(({ value }) => value === selected.value)
  if (!from || !task) {
    return
  }
  from.tasks = from.tasks.filter((other) => other !== task)
  phase.tasks.push(task)
  status.value = `${task.label} moved to ${phase.label}, position ${String(phase.tasks.length)} of ${String(phase.tasks.length)}`
}

// The tree leaves Alt chords alone, so these are free for the application.
function onKeydown(event: KeyboardEvent) {
  const isMove = event.key === 'ArrowUp' || event.key === 'ArrowDown'
  if (!isMove || !event.altKey || event.ctrlKey || event.metaKey) {
    return
  }
  const value = (event.target as Element)
    .closest('[role="treeitem"]')
    ?.getAttribute('data-ghost-tree-value')
  if (value) {
    event.preventDefault()
    moveBy(value, event.key === 'ArrowUp' ? -1 : 1)
  }
}
</script>

<template>
  <GhostCard class="roadmap-order">
    <template #header>
      <div class="roadmap-order__header">
        <h2 class="roadmap-order__title">Roadmap</h2>
        <GhostDropdownMenu>
          <GhostDropdownMenuTrigger
            :as="GhostButton"
            variant="outline"
            tone="neutral"
            size="sm"
          >
            Move {{ row?.label }}
          </GhostDropdownMenuTrigger>
          <GhostDropdownMenuContent placement="bottom-end">
            <GhostDropdownMenuGroup aria-label="Order">
              <GhostDropdownMenuItem @select="moveBy(selected, -1)">
                Up
              </GhostDropdownMenuItem>
              <GhostDropdownMenuItem @select="moveBy(selected, 1)">
                Down
              </GhostDropdownMenuItem>
            </GhostDropdownMenuGroup>
            <template v-if="isTask">
              <GhostDropdownMenuSeparator />
              <GhostDropdownMenuGroup aria-label="Move to">
                <GhostDropdownMenuItem
                  v-for="phase in phases"
                  :key="phase.value"
                  :disabled="
                    phase.tasks.some(({ value }) => value === selected)
                  "
                  @select="moveTo(phase)"
                >
                  To {{ phase.label }}
                </GhostDropdownMenuItem>
              </GhostDropdownMenuGroup>
            </template>
          </GhostDropdownMenuContent>
        </GhostDropdownMenu>
      </div>
    </template>

    <GhostTree
      v-model="selected"
      :default-expanded="['now', 'next']"
      aria-label="Roadmap"
      aria-describedby="roadmap-order-keys"
      @keydown="onKeydown"
    >
      <GhostTreeItem
        v-for="phase in phases"
        :key="phase.value"
        v-slot="{ expanded }"
        :value="phase.value"
      >
        <GhostTreeTrigger>
          <span
            class="roadmap-order__mark"
            aria-hidden="true"
            :data-open="expanded"
          ></span>
          {{ phase.label }}
        </GhostTreeTrigger>
        <GhostTreeGroup>
          <GhostTreeItem
            v-for="task in phase.tasks"
            :key="task.value"
            :value="task.value"
          >
            <GhostTreeTrigger>
              <span class="roadmap-order__mark" aria-hidden="true"></span>
              {{ task.label }}
            </GhostTreeTrigger>
          </GhostTreeItem>
        </GhostTreeGroup>
      </GhostTreeItem>
    </GhostTree>

    <template #footer>
      <p id="roadmap-order-keys" class="roadmap-order__status">
        Alt + Up or Down moves the focused row.
      </p>
      <p class="roadmap-order__status" role="status">{{ status }}</p>
    </template>
  </GhostCard>
</template>

<style scoped>
.roadmap-order {
  inline-size: 100%;
  max-inline-size: 22rem;
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.roadmap-order__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.roadmap-order__mark {
  block-size: var(--ghost-action-icon-size);
  flex: none;
  inline-size: var(--ghost-action-icon-size);
}

/* The chevron of the themed selects, turned to the inline end while closed. */
.roadmap-order__mark[data-open] {
  background: currentcolor;
  clip-path: polygon(50% 78%, 12% 39%, 21% 30%, 50% 59%, 79% 30%, 88% 39%);
  /* Forced colors replace backgrounds, and this one is the mark. */
  forced-color-adjust: none;
  rotate: -90deg;
}

[data-dir='rtl'] .roadmap-order__mark[data-open='false'] {
  rotate: 90deg;
}

.roadmap-order__mark[data-open='true'] {
  rotate: 0deg;
}

.roadmap-order__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  margin: 0;
  /* Keeps its line while empty, so the card does not jump. */
  min-block-size: 1lh;
}

.roadmap-order__header {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
  justify-content: space-between;
}
</style>
