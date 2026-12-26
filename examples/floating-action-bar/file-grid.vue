<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'

import {
  GhostAlertDialog,
  GhostButton,
  GhostCheckbox,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostFloatingActionBar,
} from '@ghostvue/themes'

const names = [
  'Budget',
  'Contract',
  'Floor plan',
  'Guest list',
  'Invoice March',
  'Invoice April',
  'Launch notes',
  'Logo draft',
  'Meeting notes',
  'Price list',
  'Roadmap',
  'Travel plan',
]

const files = ref(names.map((name, index) => ({ id: index + 1, name })))
const selected = ref([2, 3])
const isDeleting = shallowRef(false)
const status = shallowRef('')

const count = computed(() =>
  selected.value.length === 1
    ? '1 file'
    : `${String(selected.value.length)} files`,
)

function toggle(id: number, isSelected: boolean): void {
  selected.value = isSelected
    ? [...selected.value, id]
    : selected.value.filter((other) => other !== id)
}

/** Takes the selected files out of the folder, which also ends the selection. */
function removeSelected(done: string): void {
  status.value = `${count.value} ${done}`
  files.value = files.value.filter(({ id }) => !selected.value.includes(id))
  selected.value = []
}

async function deleteSelected(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 400))
  removeSelected('deleted')
}
</script>

<template>
  <div class="folder">
    <div class="folder__scroll" role="region" aria-label="Folder">
      <ul class="folder__files" aria-label="Files">
        <li v-for="file in files" :key="file.id">
          <label class="folder__file">
            <GhostCheckbox
              :model-value="selected.includes(file.id)"
              @update:model-value="toggle(file.id, $event)"
            />
            {{ file.name }}
          </label>
        </li>
      </ul>

      <!-- After the files, inside the element that scrolls them. -->
      <GhostFloatingActionBar :open="selected.length > 0" label="File actions">
        <template #summary>{{ selected.length }} selected</template>
        <GhostDropdownMenu>
          <GhostDropdownMenuTrigger
            :as="GhostButton"
            size="sm"
            variant="outline"
            tone="neutral"
          >
            Move
          </GhostDropdownMenuTrigger>
          <GhostDropdownMenuContent>
            <GhostDropdownMenuItem @select="removeSelected('moved to Archive')">
              Archive
            </GhostDropdownMenuItem>
            <GhostDropdownMenuItem @select="removeSelected('moved to Shared')">
              Shared
            </GhostDropdownMenuItem>
          </GhostDropdownMenuContent>
        </GhostDropdownMenu>
        <GhostButton
          size="sm"
          variant="outline"
          tone="danger"
          @click="isDeleting = true"
        >
          Delete
        </GhostButton>
        <GhostButton
          size="sm"
          variant="ghost"
          tone="neutral"
          @click="selected = []"
        >
          Clear selection
        </GhostButton>
      </GhostFloatingActionBar>
    </div>
    <p class="folder__status" role="status">{{ status }}</p>

    <!-- Outside the bar, which goes away while the dialog is still open. -->
    <GhostAlertDialog
      v-model:open="isDeleting"
      title="Delete the selected files?"
      description="They are gone for everyone who can open this folder."
      confirm-label="Delete files"
      :action="deleteSelected"
    />
  </div>
</template>

<style scoped>
.folder {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 40rem;
}

.folder__scroll {
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  max-block-size: 20rem;
  overflow-y: auto;
  padding: var(--ghost-space-inset-md);
}

.folder__files {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 10rem), 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
}

.folder__file {
  align-content: end;
  align-items: center;
  background-color: var(--ghost-elevation-1-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: auto minmax(0, 1fr);
  min-block-size: 6rem;
  padding: var(--ghost-space-inset-sm);
}

.folder__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  min-block-size: 1lh;
}
</style>
