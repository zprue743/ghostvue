<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
  GhostTextarea,
  type GhostButtonExposed,
  type GhostTabsListExposed,
} from '@ghostvue/themes'

interface OpenFile {
  id: string
  name: string
  text: string
}

const files = ref<OpenFile[]>([
  { id: 'readme', name: 'readme.md', text: 'Install the package, then…' },
  { id: 'changes', name: 'changes.md', text: '- Tabs can be closed.' },
  { id: 'tasks', name: 'tasks.md', text: '- Review the release notes.' },
])
const selected = ref('readme')

const root = useTemplateRef<HTMLElement>('root')
const strip = useTemplateRef<GhostTabsListExposed>('strip')
const newTab = useTemplateRef<GhostButtonExposed>('newTab')

const selectedTab = () =>
  strip.value?.element?.querySelector<HTMLElement>('[aria-selected="true"]')

let created = 0

function open(): void {
  created += 1
  const id = `note-${String(created)}`
  files.value.push({ id, name: `${id}.md`, text: '' })
  selected.value = id
}

async function close(id: string): Promise<void> {
  const index = files.value.findIndex((file) => file.id === id)
  if (index < 0) return
  const isSelected = selected.value === id

  // Look before the update: it removes the element with focus.
  const focused = document.activeElement
  const panel = root.value?.querySelector('[role="tabpanel"]:not([hidden])')
  const losesFocus = [strip.value?.element, isSelected ? panel : null].some(
    (part) => part?.contains(focused),
  )

  files.value.splice(index, 1)
  if (isSelected) {
    // The tab that takes its place, or the last one.
    selected.value = (files.value[index] ?? files.value.at(-1))?.id ?? ''
  }

  await nextTick()
  if (losesFocus) (selectedTab() ?? newTab.value)?.focus()
}

function onKeydown(event: KeyboardEvent, id: string): void {
  if (event.key !== 'Delete') return
  event.preventDefault()
  void close(id)
}
</script>

<template>
  <div ref="root" class="open-files">
    <GhostTabs v-model="selected">
      <div class="open-files__bar">
        <GhostTabsList
          v-if="files.length > 0"
          ref="strip"
          aria-label="Open files"
        >
          <GhostTabsTrigger
            v-for="file in files"
            :key="file.id"
            :value="file.id"
            class="open-files__tab"
            aria-keyshortcuts="Delete"
            @keydown="onKeydown($event, file.id)"
          >
            {{ file.name }}
            <!--
              A shortcut for the pointer. A button in a tab can't be reached
              with the keyboard or a screen reader: they have Delete, and the
              Close button in the panel. Without the modifiers, a press here
              selects the tab that it closes.
            -->
            <span
              class="open-files__close"
              aria-hidden="true"
              @mousedown.prevent
              @click.stop="close(file.id)"
              >×</span
            >
          </GhostTabsTrigger>
        </GhostTabsList>
        <GhostButton
          ref="newTab"
          variant="ghost"
          class="open-files__new"
          @click="open"
        >
          New tab
        </GhostButton>
      </div>

      <GhostTabsContent
        v-for="file in files"
        :key="file.id"
        :value="file.id"
        class="open-files__panel"
        lazy
      >
        <GhostTextarea
          v-model="file.text"
          :aria-label="`Text of ${file.name}`"
          :rows="3"
        />
        <GhostButton
          size="sm"
          variant="outline"
          class="open-files__action"
          @click="close(file.id)"
        >
          Close {{ file.name }}
        </GhostButton>
      </GhostTabsContent>
    </GhostTabs>
    <p v-if="files.length === 0" class="open-files__empty">No open files.</p>
  </div>
</template>

<style scoped>
.open-files {
  max-inline-size: 36rem;
}

.open-files__bar {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-xs);
}

.open-files__new {
  flex: none;
}

.open-files__tab {
  align-items: center;
  display: inline-flex;
  gap: var(--ghost-space-gap-xs);
}

.open-files__close {
  border-radius: var(--ghost-radius-sm);
  line-height: 1;
  padding: var(--ghost-space-gap-xs);
}

.open-files__close:hover {
  background-color: var(--ghost-surface-muted-bg);
}

.open-files__panel {
  display: grid;
  gap: var(--ghost-space-stack-sm);
}

.open-files__panel[hidden] {
  display: none;
}

.open-files__action {
  justify-self: start;
}

.open-files__empty {
  color: var(--ghost-text-muted);
  margin: var(--ghost-space-stack-sm) 0 0;
}
</style>
