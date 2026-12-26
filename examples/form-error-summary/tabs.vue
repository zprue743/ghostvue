<script setup lang="ts">
import { reactive, ref } from 'vue'

import { GhostForm, type StandardSchemaV1 } from '@ghostvue/vue'
import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostFormErrorSummary,
  GhostInput,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
  type GhostFormErrorSummarySelectPayload,
} from '@ghostvue/themes'

interface Settings {
  team: { name: string }
  billing: { email: string }
}

const schema: StandardSchemaV1<Settings> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const value = raw as Settings
      const issues: StandardSchemaV1.Issue[] = []
      if (!value.team.name) {
        issues.push({ message: 'Enter a team name.', path: ['team', 'name'] })
      }
      if (!value.billing.email.includes('@')) {
        issues.push({
          message: 'Enter an email address for invoices.',
          path: ['billing', 'email'],
        })
      }
      return issues.length > 0 ? { issues } : { value }
    },
  },
}

const values = reactive<Settings>({
  team: { name: '' },
  billing: { email: '' },
})
const tab = ref('team')
const message = ref('')

/** The first part of the path is the tab that holds the field. */
function openTab({ item }: GhostFormErrorSummarySelectPayload) {
  tab.value = item.path?.split('.')[0] ?? tab.value
}
</script>

<template>
  <GhostForm
    class="settings"
    :values
    :schema
    @submit="message = 'Settings saved.'"
    @invalid="message = ''"
  >
    <GhostFormErrorSummary @select="openTab" />
    <GhostTabs v-model="tab">
      <div class="settings__tabs">
        <GhostTabsList aria-label="Team settings">
          <GhostTabsTrigger value="team">Team</GhostTabsTrigger>
          <GhostTabsTrigger value="billing">Billing</GhostTabsTrigger>
        </GhostTabsList>
        <GhostTabsContent value="team">
          <GhostField name="team.name">
            <GhostFieldLabel>Team name</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                v-model="values.team.name"
                name="team-name"
                autocomplete="organization"
                block
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
        </GhostTabsContent>
        <GhostTabsContent value="billing">
          <GhostField name="billing.email">
            <GhostFieldLabel>Invoice email</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                v-model="values.billing.email"
                type="email"
                name="invoice-email"
                autocomplete="email"
                block
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
        </GhostTabsContent>
      </div>
    </GhostTabs>
    <div class="settings__actions">
      <GhostButton type="submit">Save settings</GhostButton>
      <p class="settings__message" role="status">{{ message }}</p>
    </div>
  </GhostForm>
</template>

<style scoped>
.settings {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 24rem;
  min-inline-size: 0;
}

.settings__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.settings__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.settings__tabs {
  display: grid;
  gap: var(--ghost-space-stack-sm);
}
</style>
