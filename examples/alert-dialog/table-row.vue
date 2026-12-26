<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostAlertDialog,
  GhostButton,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostTable,
} from '@ghostvue/themes'
import {
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
} from '@ghostvue/vue'

interface ApiKey {
  id: string
  name: string
  created: string
}

const keys = ref<ApiKey[]>([
  { id: 'web', name: 'Website', created: 'Jan 14' },
  { id: 'mobile', name: 'Mobile app', created: 'Feb 2' },
  { id: 'reports', name: 'Nightly reports', created: 'Mar 9' },
])

const root = useTemplateRef<HTMLElement>('root')
const heading = useTemplateRef<HTMLElement>('heading')
const open = shallowRef(false)
const status = shallowRef('')

// Kept after the dialog closes, so its text does not change while it fades.
const target = shallowRef<ApiKey | null>(null)
// The row that takes the place of the deleted one, or null.
const nextId = shallowRef<string | null>(null)

const title = computed(() => `Delete the ${target.value?.name ?? ''} key?`)

function askToDelete(key: ApiKey): void {
  target.value = key
  nextId.value = null
  open.value = true
}

async function deleteKey(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 400))
  const index = keys.value.findIndex(({ id }) => id === target.value?.id)
  const [deleted] = keys.value.splice(index, 1)
  nextId.value = (keys.value[index] ?? keys.value[index - 1])?.id ?? null
  status.value = `Deleted the ${deleted?.name ?? ''} key.`
}

/*
 * After Cancel the row's menu button is still there, so null sends focus back
 * to it. After a delete it is gone: focus goes to the row that took its place,
 * or to the heading when the list is empty.
 */
function returnFocus(): HTMLElement | null {
  if (keys.value.some(({ id }) => id === target.value?.id)) return null
  return (
    root.value?.querySelector<HTMLElement>(
      `[data-key-menu="${String(nextId.value)}"]`,
    ) ?? heading.value
  )
}
</script>

<template>
  <div ref="root" class="api-keys">
    <p ref="heading" class="api-keys__heading" tabindex="-1">API keys</p>
    <GhostTable aria-label="API keys">
      <GhostTableHead>
        <GhostTableRow>
          <GhostTableHeaderCell>Name</GhostTableHeaderCell>
          <GhostTableHeaderCell>Created</GhostTableHeaderCell>
          <GhostTableHeaderCell>Actions</GhostTableHeaderCell>
        </GhostTableRow>
      </GhostTableHead>
      <GhostTableBody>
        <GhostTableRow v-for="key in keys" :key="key.id">
          <GhostTableCell>{{ key.name }}</GhostTableCell>
          <GhostTableCell>{{ key.created }}</GhostTableCell>
          <GhostTableCell>
            <GhostDropdownMenu>
              <GhostDropdownMenuTrigger
                :as="GhostButton"
                variant="ghost"
                tone="neutral"
                size="sm"
                :aria-label="`Actions for ${key.name}`"
                :data-key-menu="key.id"
              >
                Actions
              </GhostDropdownMenuTrigger>
              <GhostDropdownMenuContent>
                <GhostDropdownMenuItem @select="askToDelete(key)">
                  Delete…
                </GhostDropdownMenuItem>
              </GhostDropdownMenuContent>
            </GhostDropdownMenu>
          </GhostTableCell>
        </GhostTableRow>
      </GhostTableBody>
    </GhostTable>
    <p class="api-keys__status" role="status">{{ status }}</p>

    <!-- One dialog for the list, outside the rows it removes. -->
    <GhostAlertDialog
      v-model:open="open"
      :title="title"
      description="Requests that use this key stop working right away."
      confirm-label="Delete key"
      :action="deleteKey"
      :return-focus="returnFocus"
    />
  </div>
</template>

<style scoped>
.api-keys {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 36rem;
}

.api-keys__heading {
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  margin: 0;
}

.api-keys__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
