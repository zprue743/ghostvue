<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
} from '@ghostvue/themes'

type ProjectNotification = 'mentions' | 'assignments' | 'digest'
type AccountNotification = 'security' | 'billing'

interface Option<TValue extends string> {
  value: TValue
  label: string
  description: string
  /** Workspace policy owns this choice; members cannot change it. */
  locked?: boolean
}

const projectOptions: readonly Option<ProjectNotification>[] = [
  {
    value: 'mentions',
    label: 'Comments and mentions',
    description: 'Someone replies to you or mentions you by name.',
  },
  {
    value: 'assignments',
    label: 'Task assignments',
    description: 'A task is assigned to you or its due date changes.',
  },
  {
    value: 'digest',
    label: 'Weekly digest',
    description: 'A Monday summary of activity across your projects.',
  },
]

const accountOptions: readonly Option<AccountNotification>[] = [
  {
    value: 'security',
    label: 'Security alerts',
    description:
      'New sign-ins and password changes. Required by your workspace.',
    locked: true,
  },
  {
    value: 'billing',
    label: 'Billing receipts',
    description: 'Invoices, payment confirmations, and failed charges.',
  },
]

const projectDefaults: readonly ProjectNotification[] = [
  'mentions',
  'assignments',
]
const accountDefaults: readonly AccountNotification[] = ['security']

// The consumer owns these arrays. The group emits new arrays and never
// mutates them.
const project = ref<ProjectNotification[]>([...projectDefaults])
const account = ref<AccountNotification[]>([...accountDefaults])
const submittedValues = ref<string[] | null>(null)

// Select-all counts enabled options only so disabled choices never trap it in mixed.
const projectEnabled = computed(() =>
  projectOptions.filter((option) => !option.locked).map((o) => o.value),
)
const projectOnCount = computed(
  () => projectEnabled.value.filter((v) => project.value.includes(v)).length,
)
const allProject = computed(
  () =>
    projectEnabled.value.length > 0 &&
    projectOnCount.value === projectEnabled.value.length,
)
const someProject = computed(
  () => projectOnCount.value > 0 && !allProject.value,
)

function setAllProject(checked: boolean): void {
  const enabled = new Set<ProjectNotification>(projectEnabled.value)
  project.value = checked
    ? [
        ...project.value,
        ...projectEnabled.value.filter((v) => !project.value.includes(v)),
      ]
    : project.value.filter((v) => !enabled.has(v))
}

// Listen to native `change` (user activation only), never `update:modelValue`
// which also fires on native form reset.
function onAllProjectChange(event: Event): void {
  if (event.target instanceof HTMLInputElement) {
    setAllProject(event.target.checked)
  }
}

function restoreDefaults(): void {
  project.value = [...projectDefaults]
  account.value = [...accountDefaults]
  submittedValues.value = null
}

function clearSaved(): void {
  submittedValues.value = null
}

function save(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  submittedValues.value = new FormData(form)
    .getAll('notifications')
    .filter((entry): entry is string => typeof entry === 'string')
}
</script>

<template>
  <form class="prefs" @submit.prevent="save" @change="clearSaved">
    <GhostCard as="section" aria-labelledby="prefs-title">
      <template #header>
        <div class="prefs__header">
          <h2 id="prefs-title" class="prefs__title">Email notifications</h2>
          <p class="prefs__lead">
            Choose what reaches ada@analytical-engines.example.
          </p>
        </div>
      </template>

      <div class="prefs__groups">
        <GhostCheckboxGroup
          v-model="project"
          name="notifications"
          aria-describedby="prefs-project-hint"
        >
          <legend>Project activity</legend>
          <p id="prefs-project-hint" class="prefs__group-hint">
            Updates from projects you follow.
          </p>

          <!-- No `value`: keeps standalone boolean contract and mixed state. -->
          <GhostField class="pref">
            <GhostFieldControl v-slot="field">
              <GhostCheckbox
                v-bind="field"
                :model-value="allProject"
                :indeterminate="someProject"
                @change="onAllProjectChange"
              />
            </GhostFieldControl>
            <GhostFieldLabel>All project activity</GhostFieldLabel>
            <GhostFieldDescription>
              {{ projectOnCount }} of {{ projectEnabled.length }} on
            </GhostFieldDescription>
          </GhostField>

          <div class="prefs__children">
            <GhostField
              v-for="option in projectOptions"
              :key="option.value"
              :disabled="Boolean(option.locked)"
              class="pref"
            >
              <GhostFieldControl v-slot="field">
                <GhostCheckbox v-bind="field" :value="option.value" />
              </GhostFieldControl>
              <GhostFieldLabel>{{ option.label }}</GhostFieldLabel>
              <GhostFieldDescription>
                {{ option.description }}
              </GhostFieldDescription>
            </GhostField>
          </div>
        </GhostCheckboxGroup>

        <!-- The line is not on the group: a fieldset draws its border through
             the legend. -->
        <div class="prefs__group--separated">
          <GhostCheckboxGroup
            v-model="account"
            name="notifications"
            aria-describedby="prefs-account-hint"
          >
            <legend>Account</legend>
            <p id="prefs-account-hint" class="prefs__group-hint">
              Security and billing for you.
            </p>

            <GhostField
              v-for="option in accountOptions"
              :key="option.value"
              :disabled="Boolean(option.locked)"
              class="pref"
            >
              <GhostFieldControl v-slot="field">
                <GhostCheckbox v-bind="field" :value="option.value" />
              </GhostFieldControl>
              <GhostFieldLabel>{{ option.label }}</GhostFieldLabel>
              <GhostFieldDescription>
                {{ option.description }}
              </GhostFieldDescription>
            </GhostField>
          </GhostCheckboxGroup>
        </div>

        <dl class="prefs__readout">
          <div class="prefs__readout-row">
            <dt>Model</dt>
            <dd>
              <code>{{ JSON.stringify([...project, ...account]) }}</code>
            </dd>
          </div>
          <div class="prefs__readout-row">
            <dt>FormData</dt>
            <dd>
              <code>{{
                submittedValues === null
                  ? 'Submit to inspect getAll("notifications")'
                  : JSON.stringify(submittedValues)
              }}</code>
            </dd>
          </div>
        </dl>
      </div>

      <template #footer>
        <div class="prefs__actions">
          <p class="prefs__status" role="status">
            {{
              submittedValues === null
                ? ''
                : `Saved ${submittedValues.length} preference${submittedValues.length === 1 ? '' : 's'}.`
            }}
          </p>
          <GhostButton
            type="button"
            variant="ghost"
            tone="neutral"
            class="prefs__action"
            @click="restoreDefaults"
          >
            Restore defaults
          </GhostButton>
          <GhostButton type="submit" class="prefs__action">
            Save preferences
          </GhostButton>
        </div>
      </template>
    </GhostCard>
  </form>
</template>

<style scoped>
.prefs {
  container: prefs / inline-size;
  max-inline-size: 42rem;
}

.prefs__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  padding-block-end: var(--ghost-space-stack-sm);
}

.prefs__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.prefs__lead,
.prefs__group-hint,
.prefs__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  overflow-wrap: anywhere;
}

.prefs__groups {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.prefs__group--separated {
  border-block-start: var(--ghost-border-hairline-width) solid
    var(--ghost-border-muted);
  padding-block-start: var(--ghost-space-stack-md);
}

.prefs__children {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  padding-inline-start: calc(
    var(--ghost-control-size-md-min) + var(--ghost-space-gap-sm)
  );
}

.prefs :deep(.pref) {
  column-gap: var(--ghost-space-gap-sm);
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  row-gap: var(--ghost-space-gap-xs);
}

.prefs :deep(.pref > .ghost-themed-scope) {
  display: flex;
  grid-row: 1 / span 2;
}

.prefs :deep(.pref > [data-part='label']) {
  cursor: pointer;
  grid-column: 2;
  padding-block-start: calc((var(--ghost-control-size-md-min) - 1lh) / 2);
}

.prefs :deep(.pref[data-state='disabled'] > [data-part='label']) {
  cursor: not-allowed;
}

.prefs :deep(.pref > [data-part='description']) {
  grid-column: 2;
  overflow-wrap: anywhere;
}

.prefs__readout {
  border-block-start: var(--ghost-border-hairline-width) solid
    var(--ghost-border-muted);
  display: grid;
  gap: var(--ghost-space-gap-xs);
  margin: 0;
  padding-block-start: var(--ghost-space-stack-sm);
}

.prefs__readout-row {
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-xs);
  gap: var(--ghost-space-gap-xs);
}

.prefs__readout-row dt {
  color: var(--ghost-text-muted);
  font-weight: var(--ghost-type-weight-medium);
}

.prefs__readout-row dd {
  color: var(--ghost-text-default);
  margin: 0;
  overflow-wrap: anywhere;
}

.prefs__actions {
  display: grid;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.prefs :deep(.prefs__action) {
  inline-size: 100%;
}

@container prefs (min-width: 30rem) {
  .prefs__actions {
    align-items: center;
    display: flex;
    justify-content: flex-end;
  }

  .prefs__status {
    flex: 1 1 auto;
  }

  .prefs :deep(.prefs__action) {
    inline-size: auto;
  }
}
</style>
