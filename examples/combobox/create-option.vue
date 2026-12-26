<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  type GhostComboboxInputExposed,
} from '@ghostvue/themes'

interface Project {
  id: string
  name: string
}

/** Marks the option that creates a project. No project id starts with it. */
const CREATE = 'create:'

const projects = ref<Project[]>([
  { id: 'prj-1', name: 'checkout-api' },
  { id: 'prj-2', name: 'edge-gateway' },
  { id: 'prj-3', name: 'billing-worker' },
  { id: 'prj-4', name: 'search-indexer' },
])
const byId = computed(
  () => new Map(projects.value.map((project) => [project.id, project])),
)

const projectId = ref<string>()
const text = ref('')
const status = ref('')
const input = useTemplateRef<GhostComboboxInputExposed>('input')

const project = computed(() =>
  projectId.value === undefined ? undefined : byId.value.get(projectId.value),
)

/*
 * After a choice the input shows the project's name. That text is not a
 * search, so every project is listed when the list opens again.
 */
const query = computed(() =>
  text.value === project.value?.name ? '' : text.value.trim(),
)
const matches = computed(() =>
  projects.value.filter(({ name }) =>
    name.toLowerCase().includes(query.value.toLowerCase()),
  ),
)
const canCreate = computed(
  () =>
    query.value !== '' &&
    !projects.value.some(
      ({ name }) => name.toLowerCase() === query.value.toLowerCase(),
    ),
)

function choose(value: string | undefined): void {
  if (!value?.startsWith(CREATE)) {
    projectId.value = value
    return
  }
  // The name comes from the value: the text changes once an option is chosen.
  const name = value.slice(CREATE.length)
  const id = `prj-${String(projects.value.length + 1)}`
  projects.value.push({ id, name })
  projectId.value = id
  status.value = `Created ${name}.`
}

function clear(): void {
  projectId.value = undefined
  text.value = ''
  // This button is about to go away, so focus moves to the input.
  input.value?.focus()
}
</script>

<template>
  <div class="project-field">
    <GhostField>
      <GhostFieldLabel>Project</GhostFieldLabel>
      <GhostFieldDescription>
        Choose a project, or type a new name to create one.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostCombobox
          v-model:search="text"
          :model-value="projectId"
          @update:model-value="choose"
        >
          <div class="project-field__row">
            <GhostComboboxInput
              v-bind="field"
              ref="input"
              placeholder="Search projects"
              spellcheck="false"
            />
            <GhostButton
              v-if="project"
              variant="outline"
              tone="neutral"
              aria-label="Clear project"
              @click="clear"
            >
              Clear
            </GhostButton>
          </div>
          <GhostComboboxContent :offset="6">
            <GhostComboboxOption
              v-for="match in matches"
              :key="match.id"
              :value="match.id"
              :text-value="match.name"
            >
              {{ match.name }}
            </GhostComboboxOption>
            <GhostComboboxOption
              v-if="canCreate"
              :value="`${CREATE}${query}`"
              :text-value="query"
            >
              Create “{{ query }}”
            </GhostComboboxOption>
          </GhostComboboxContent>
        </GhostCombobox>
      </GhostFieldControl>
    </GhostField>
    <p class="project-field__status" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.project-field {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 26rem;
}

.project-field__row {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.project-field__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  min-block-size: 1lh;
}
</style>
