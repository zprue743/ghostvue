<script setup lang="ts">
/**
 * Test-only fixture for `/form-rows.html`: a `GhostForm` list whose rows move
 * with Alt+ArrowUp and Alt+ArrowDown while the input keeps the focus, so browser
 * specs can check that focus, value and errors stay with the row.
 */
import { reactive } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostForm,
  GhostInput,
  type StandardSchemaV1,
} from '@ghostvue/vue'

interface Row {
  id: string
  url: string
}

const values = reactive<{ rows: Row[] }>({
  rows: [
    { id: 'first', url: 'https://one.example.com' },
    { id: 'second', url: 'not a link' },
    { id: 'third', url: 'https://three.example.com' },
  ],
})

const schema: StandardSchemaV1<{ rows: Row[] }> = {
  '~standard': {
    version: 1,
    vendor: 'fixture',
    validate(raw) {
      const data = raw as { rows: Row[] }
      const issues = data.rows.flatMap((row, index) =>
        row.url.startsWith('https://')
          ? []
          : [{ message: 'Use an HTTPS link.', path: ['rows', index, 'url'] }],
      )
      return issues.length > 0 ? { issues } : { value: data }
    },
  },
}

function moveRow(index: number, offset: -1 | 1): void {
  const target = index + offset
  if (target < 0 || target >= values.rows.length) return
  const [row] = values.rows.splice(index, 1)
  if (row) values.rows.splice(target, 0, row)
}
</script>

<template>
  <h1>Form rows fixture</h1>
  <!-- Values are never rechecked after a submit, so only the move itself can
       place an error. Leaving a field checks it, which a move must not do. -->
  <GhostForm
    aria-label="Links"
    :schema="schema"
    :values="values"
    validate-on="blur"
    revalidate-on="submit"
  >
    <ul>
      <li v-for="(row, index) in values.rows" :key="row.id">
        <GhostField :name="`rows.${index}.url`">
          <GhostFieldLabel>Link {{ index + 1 }}</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              v-model="row.url"
              :data-testid="row.id"
              @keydown.alt.up.prevent="moveRow(index, -1)"
              @keydown.alt.down.prevent="moveRow(index, 1)"
            />
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>
      </li>
    </ul>
    <button type="submit">Save links</button>
  </GhostForm>
</template>
