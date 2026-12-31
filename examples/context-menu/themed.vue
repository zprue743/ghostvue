<script setup lang="ts">
import { ref, useId } from 'vue'

import {
  GhostBadge,
  GhostCard,
  GhostContextMenu,
  GhostContextMenuCheckboxItem,
  GhostContextMenuContent,
  GhostContextMenuGroup,
  GhostContextMenuItem,
  GhostContextMenuLabel,
  GhostContextMenuRadioGroup,
  GhostContextMenuRadioItem,
  GhostContextMenuSeparator,
  GhostContextMenuTrigger,
  GhostSubmenu,
  GhostSubmenuContent,
  GhostSubmenuTrigger,
} from '@ghostvue/themes'

interface ProjectFile {
  id: string
  name: string
  kind: string
  updated: string
  pinned: boolean
}

const files = ref<ProjectFile[]>([
  {
    id: 'launch-brief',
    name: 'Q3 launch brief.md',
    kind: 'Markdown · 14 KB',
    updated: 'Updated 2h ago',
    pinned: true,
  },
  {
    id: 'token-audit',
    name: 'Token audit.csv',
    kind: 'Spreadsheet · 48 KB',
    updated: 'Updated yesterday',
    pinned: false,
  },
  {
    id: 'release-checklist',
    name: 'Release checklist.md',
    kind: 'Markdown · 8 KB',
    updated: 'Updated Nov 12',
    pinned: false,
  },
])

const labelId = useId()

const density = ref<'compact' | 'comfortable'>('comfortable')
const statusMessage = ref(
  'Right-click any file row or press Shift+F10 for actions.',
)

function openFile(file: ProjectFile, app: string): void {
  statusMessage.value = `Opened "${file.name}" in ${app}.`
}

// Name the copy after its source ("Token audit copy.csv", then "copy 2"),
// skipping names already in the list so every row stays distinct.
function copyName(name: string): string {
  const dot = name.lastIndexOf('.')
  const base = dot > 0 ? name.slice(0, dot) : name
  const extension = dot > 0 ? name.slice(dot) : ''
  const taken = new Set(files.value.map((file) => file.name))
  let candidate = `${base} copy${extension}`
  for (let count = 2; taken.has(candidate); count += 1) {
    candidate = `${base} copy ${String(count)}${extension}`
  }
  return candidate
}

let copies = 0

// The copy lands right below its source. Focus still returns to the row that
// opened the menu, so the next Shift+F10 acts on the same file.
function duplicateFile(file: ProjectFile): void {
  copies += 1
  const copy: ProjectFile = {
    ...file,
    id: `${file.id}-copy-${String(copies)}`,
    name: copyName(file.name),
    updated: 'Updated just now',
    pinned: false,
  }
  files.value.splice(files.value.indexOf(file) + 1, 0, copy)
  statusMessage.value = `Duplicated "${file.name}" as "${copy.name}".`
}

function setPinned(file: ProjectFile, pinned: boolean): void {
  file.pinned = pinned
  statusMessage.value = pinned
    ? `Pinned "${file.name}".`
    : `Unpinned "${file.name}".`
}

function setDensity(value: string): void {
  if (value === 'compact' || value === 'comfortable') {
    density.value = value
    statusMessage.value = `Row density set to ${value}.`
  }
}
</script>

<template>
  <GhostCard class="file-browser" :data-density="density">
    <template #header>
      <div class="file-browser__header">
        <span class="file-browser__title">Project files</span>
        <GhostBadge tone="neutral" variant="soft">
          {{ files.filter((file) => file.pinned).length }} pinned
        </GhostBadge>
      </div>
    </template>

    <ul class="file-browser__list" aria-label="Project files">
      <li v-for="file in files" :key="file.id" class="file-browser__item">
        <GhostContextMenu>
          <GhostContextMenuTrigger
            class="file-browser__row"
            data-testid="context-themed-trigger"
            tabindex="0"
          >
            <span class="file-browser__name">
              <span>{{ file.name }}</span>
              <GhostBadge v-if="file.pinned" tone="accent" variant="soft">
                Pinned
              </GhostBadge>
            </span>
            <span class="file-browser__meta">
              {{ file.kind }} · {{ file.updated }}
            </span>
          </GhostContextMenuTrigger>

          <GhostContextMenuContent
            :aria-label="`Actions for ${file.name}`"
            data-testid="context-themed-content"
          >
            <!-- These commands act on the file, and View below on the whole list.
              A group with a name tells screen readers which is which. -->
            <GhostContextMenuGroup :aria-labelledby="`${labelId}-${file.id}`">
              <GhostContextMenuLabel :id="`${labelId}-${file.id}`">
                {{ file.name }}
              </GhostContextMenuLabel>
              <GhostContextMenuSeparator decorative />
              <GhostSubmenu>
                <GhostSubmenuTrigger>Open with</GhostSubmenuTrigger>
                <GhostSubmenuContent>
                  <GhostContextMenuItem @select="openFile(file, 'Preview')">
                    Preview
                  </GhostContextMenuItem>
                  <GhostContextMenuItem @select="openFile(file, 'Editor')">
                    Editor
                  </GhostContextMenuItem>
                </GhostSubmenuContent>
              </GhostSubmenu>
              <GhostContextMenuItem @select="duplicateFile(file)">
                Duplicate
              </GhostContextMenuItem>
              <GhostContextMenuSeparator decorative />
              <GhostContextMenuCheckboxItem
                :checked="file.pinned"
                @update:checked="setPinned(file, $event)"
              >
                <!-- Replaces the theme's check mark. Kept while unpinned, so the
                  label does not move. -->
                <span data-part="item-indicator" aria-hidden="true">
                  <svg v-if="file.pinned" class="pin-mark" viewBox="0 0 16 16">
                    <path d="M5.5 2.5h5M6.5 2.5v4l-2 3h7l-2-3v-4M8 9.5v4" />
                  </svg>
                </span>
                Pin to top
              </GhostContextMenuCheckboxItem>
            </GhostContextMenuGroup>
            <GhostContextMenuSeparator decorative />
            <GhostSubmenu>
              <GhostSubmenuTrigger>View</GhostSubmenuTrigger>
              <GhostSubmenuContent portal>
                <GhostSubmenu>
                  <GhostSubmenuTrigger>Row density</GhostSubmenuTrigger>
                  <GhostSubmenuContent>
                    <GhostContextMenuRadioGroup
                      :model-value="density"
                      @update:model-value="setDensity"
                    >
                      <GhostContextMenuRadioItem value="compact">
                        Compact
                      </GhostContextMenuRadioItem>
                      <GhostContextMenuRadioItem value="comfortable">
                        Comfortable
                      </GhostContextMenuRadioItem>
                    </GhostContextMenuRadioGroup>
                  </GhostSubmenuContent>
                </GhostSubmenu>
              </GhostSubmenuContent>
            </GhostSubmenu>
          </GhostContextMenuContent>
        </GhostContextMenu>
      </li>
    </ul>

    <template #footer>
      <div class="file-browser__status" role="status" aria-live="polite">
        {{ statusMessage }}
      </div>
    </template>
  </GhostCard>
</template>

<style scoped>
.file-browser {
  inline-size: 100%;
  max-inline-size: 34rem;
}

.file-browser__header {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.file-browser__title {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
}

.file-browser__list {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.file-browser__item {
  margin: 0;
}

.file-browser__row {
  align-items: center;
  background-color: var(--ghost-surface-subtle-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-muted);
  border-radius: var(--ghost-radius-md);
  color: var(--ghost-surface-fg);
  cursor: context-menu;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-md);
  justify-content: space-between;
  padding: var(--ghost-space-inset-sm) var(--ghost-space-inset-md);
}

.file-browser[data-density='compact'] .file-browser__row {
  padding: var(--ghost-space-inset-xs) var(--ghost-space-inset-sm);
}

.file-browser__row:hover {
  background-color: var(--ghost-elevation-2-bg);
}

.file-browser__row:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

.file-browser__name {
  align-items: center;
  display: inline-flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  gap: var(--ghost-space-gap-xs);
}

.file-browser__meta {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
}

.file-browser__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
}

.pin-mark {
  display: block;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.5;
}
</style>
