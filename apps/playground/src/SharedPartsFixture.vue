<script setup lang="ts">
/**
 * Test-only fixture for `/shared-parts.html`: `@ghostvue/themes` and
 * `@ghostvue/vue` export the same form, tooltip provider and table parts, so
 * an app can mix the two sources.
 */
import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostForm,
  GhostInput,
  GhostTable,
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipProvider,
  GhostTooltipTrigger,
  type StandardSchemaV1,
} from '@ghostvue/themes'
import {
  GhostTableCell as HeadlessTableCell,
  GhostTableRow as HeadlessTableRow,
  GhostTooltip as HeadlessTooltip,
  GhostTooltipContent as HeadlessTooltipContent,
  GhostTooltipProvider as HeadlessTooltipProvider,
  GhostTooltipTrigger as HeadlessTooltipTrigger,
} from '@ghostvue/vue'
import { reactive, ref } from 'vue'

interface Invite {
  email: string
}

const values = reactive<Invite>({ email: '' })
const sent = ref('')

const schema: StandardSchemaV1<Invite> = {
  '~standard': {
    version: 1,
    vendor: 'fixture',
    validate: (value) => {
      const { email } = value as Invite
      return email.includes('@')
        ? { value: { email } }
        : { issues: [{ message: 'Enter an email address.', path: ['email'] }] }
    },
  },
}
</script>

<template>
  <h1>Shared parts</h1>

  <GhostForm
    :schema="schema"
    :values="values"
    @submit="({ output }) => (sent = output.email)"
  >
    <GhostField name="email" required>
      <GhostFieldLabel>Email</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput v-bind="field" v-model="values.email" type="email" />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <GhostButton type="submit">Invite</GhostButton>
  </GhostForm>
  <output data-testid="sent">{{ sent }}</output>

  <section aria-label="Themed provider">
    <GhostTooltipProvider :delay-duration="0">
      <HeadlessTooltip>
        <HeadlessTooltipTrigger>Headless tip</HeadlessTooltipTrigger>
        <HeadlessTooltipContent>Opened at once</HeadlessTooltipContent>
      </HeadlessTooltip>
    </GhostTooltipProvider>
  </section>

  <section aria-label="Headless provider">
    <HeadlessTooltipProvider :delay-duration="5000">
      <GhostTooltip>
        <GhostTooltipTrigger>Themed tip</GhostTooltipTrigger>
        <GhostTooltipContent>Opened late</GhostTooltipContent>
      </GhostTooltip>
    </HeadlessTooltipProvider>
  </section>

  <GhostTable aria-label="Invoices">
    <GhostTableHead>
      <GhostTableRow>
        <GhostTableHeaderCell scope="col">Customer</GhostTableHeaderCell>
      </GhostTableRow>
    </GhostTableHead>
    <GhostTableBody>
      <GhostTableRow>
        <GhostTableCell>From themes</GhostTableCell>
      </GhostTableRow>
      <HeadlessTableRow>
        <HeadlessTableCell>From vue</HeadlessTableCell>
      </HeadlessTableRow>
    </GhostTableBody>
  </GhostTable>
</template>
