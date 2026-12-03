<script setup lang="ts">
// No imports on purpose: every Ghost* component and useGhost* composable here
// comes from @ghostvue/nuxt auto-imports. That makes this page the consumer
// that demonstrates (and tests) the integration.
import { ref } from 'vue'

const variant = useAppConfig().fixtureVariant
const count = ref(0)
const tab = ref('profile')
const name = ref('')
const channels = ref<string[]>(['mentions'])
const notesId = useGhostId()
const folder = ref<string | undefined>('sent')

interface Task {
  id: string
  name: string
  estimate: number
}
const tasks: Task[] = [
  { id: 'design', name: 'Design', estimate: 2 },
  { id: 'build', name: 'Build', estimate: 3 },
]
const taskColumns = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
  },
] as const
const taskErrors = [
  { rowId: 'build', columnId: 'estimate', message: 'Build estimate is stale.' },
]
</script>

<template>
  <main
    :data-fixture-variant="variant"
    :data-ghost-theme="variant === 'themed' ? 'calm' : undefined"
  >
    <h1>GhostVue Nuxt fixture</h1>

    <GhostButton data-testid="counter" @click="count += 1">
      Clicked {{ count }} times
    </GhostButton>

    <div>
      <label for="airplane">Airplane mode</label>
      <GhostSwitch id="airplane" data-testid="switch" />
    </div>

    <GhostField>
      <GhostFieldLabel>Display name</GhostFieldLabel>
      <GhostFieldDescription>Visible to teammates.</GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostInput v-bind="field" v-model="name" name="display-name" />
      </GhostFieldControl>
    </GhostField>

    <GhostTabs v-model="tab">
      <GhostTabsList aria-label="Account">
        <GhostTabsTrigger value="profile">Profile</GhostTabsTrigger>
        <GhostTabsTrigger value="billing">Billing</GhostTabsTrigger>
      </GhostTabsList>
      <GhostTabsContent value="profile">Profile settings</GhostTabsContent>
      <GhostTabsContent value="billing">Billing settings</GhostTabsContent>
    </GhostTabs>

    <GhostCheckboxGroup v-model="channels" name="channels">
      <legend>Channels</legend>
      <label>
        <GhostCheckbox value="mentions" data-testid="nuxt-cg-mentions" />
        Mentions
      </label>
      <label>
        <GhostCheckbox value="digest" data-testid="nuxt-cg-digest" />
        Digest
      </label>
    </GhostCheckboxGroup>

    <GhostListbox v-model="folder" aria-label="Folders">
      <GhostListboxOption value="inbox">Inbox</GhostListboxOption>
      <GhostListboxOption value="sent">Sent</GhostListboxOption>
      <GhostListboxOption value="drafts">Drafts</GhostListboxOption>
    </GhostListbox>

    <GhostDataGrid
      aria-label="Sprint tasks"
      data-testid="data-grid"
      :data="tasks"
      :columns="taskColumns"
      :get-row-id="(task: Task) => task.id"
      :cell-errors="taskErrors"
    />

    <p :id="notesId" data-testid="composable-id">
      <GhostVisuallyHidden>Generated id:</GhostVisuallyHidden>
      {{ notesId }}
    </p>
  </main>
</template>
