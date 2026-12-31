<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

interface Repository {
  id: string
  name: string
}

// Generated repositories stand in for the ones your page already loaded.
const repositories = new Map(
  ['auth', 'billing', 'search', 'web'].flatMap((team, teamIndex) =>
    ['api', 'app', 'docs', 'jobs', 'worker'].map(
      (part, partIndex): [string, Repository] => {
        const id = `6f1c2b7e-${String(teamIndex)}${String(partIndex)}d4`
        return [id, { id, name: `${team}-${part}` }]
      },
    ),
  ),
)

const repositoryName = (id: string) => repositories.get(id)?.name

const repository = ref('6f1c2b7e-14d4')
const watchers = ref(['6f1c2b7e-10d4', '6f1c2b7e-31d4'])
</script>

<template>
  <div class="deploy">
    <GhostField>
      <GhostFieldLabel>Repository</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostSelect v-model="repository" :get-label="repositoryName">
          <GhostSelectTrigger v-bind="field" block>
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent lazy>
            <GhostSelectOption
              v-for="{ id, name } in repositories.values()"
              :key="id"
              :value="id"
            >
              {{ name }}
            </GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
      </GhostFieldControl>
    </GhostField>

    <GhostField>
      <GhostFieldLabel>Also notify</GhostFieldLabel>
      <GhostFieldDescription
        >Repositories that hear about each deploy.</GhostFieldDescription
      >
      <GhostFieldControl v-slot="field">
        <GhostSelect v-model="watchers" multiple :get-label="repositoryName">
          <GhostSelectTrigger v-bind="field" block>
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent lazy>
            <GhostSelectOption
              v-for="{ id, name } in repositories.values()"
              :key="id"
              :value="id"
            >
              {{ name }}
            </GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
      </GhostFieldControl>
    </GhostField>
  </div>
</template>

<style scoped>
.deploy {
  display: grid;
  gap: var(--ghost-space-stack-lg);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 26rem;
}
</style>
