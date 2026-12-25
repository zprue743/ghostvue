<script setup lang="ts">
import { reactive } from 'vue'

import {
  GhostForm,
  type GhostFormSubmitPayload,
  type StandardSchemaV1,
} from '../src'

interface SampleInput {
  count: string
  nested: {
    tags: { label: string }[]
  }
}

interface SampleOutput {
  count: number
  nested: {
    tags: { label: string }[]
  }
}

const schema: StandardSchemaV1<SampleInput, SampleOutput> = {
  '~standard': {
    version: 1,
    vendor: 'type-test',
    validate(raw) {
      const data = raw as SampleInput
      return {
        value: {
          count: Number(data.count),
          nested: data.nested,
        },
      }
    },
  },
}

const values = reactive<SampleInput>({
  count: '4',
  nested: { tags: [{ label: 'vue' }] },
})

declare const untypedSchema: StandardSchemaV1
const note = reactive({ title: '', tags: [{ label: '' }] })

function saveNote({
  output,
}: GhostFormSubmitPayload<typeof note, typeof note>): string {
  return output.title.trim()
}

function handleSubmit({
  output,
}: GhostFormSubmitPayload<SampleOutput, SampleInput>): string {
  return output.count.toFixed(0)
}
</script>

<template>
  <GhostForm :schema="schema" :values="values" @submit="handleSubmit">
    <template #default="{ getFieldError }">
      <span>{{ getFieldError('count') }}</span>
      <span>{{ getFieldError('nested.tags.0.label') }}</span>
      <span>
        <!-- @vue-expect-error unknown path must not satisfy GhostFormFieldPath -->
        {{ getFieldError('nonExistentPath') }}
      </span>
    </template>
  </GhostForm>
  <GhostForm
    :schema="schema"
    :values="values"
    @submit="
      ({ output }) => {
        output.count.toFixed(0)
      }
    "
  />
  <!-- @vue-expect-error transformed output.count is number, not string -->
  <GhostForm
    :schema="schema"
    :values="values"
    @submit="
      ({ output }) => {
        output.count.trim()
      }
    "
  />
  <!-- @vue-expect-error values.count must be string (the schema's input) -->
  <GhostForm :schema="schema" :values="{ count: 4, nested: { tags: [] } }" />

  <!-- Without a schema, the output has the type of the values. -->
  <GhostForm :values="note" @submit="saveNote">
    <template #default="{ getFieldError }">
      <span>{{ getFieldError('tags.0.label') }}</span>
      <span>
        <!-- @vue-expect-error unknown path must not satisfy GhostFormFieldPath -->
        {{ getFieldError('missing') }}
      </span>
    </template>
  </GhostForm>
  <!-- @vue-expect-error output.title is string, not number -->
  <GhostForm
    :values="note"
    @submit="
      ({ output }) => {
        output.title.toFixed(0)
      }
    "
  />
  <!-- @vue-expect-error a schema without type information gives unknown -->
  <GhostForm
    :schema="untypedSchema"
    :values="note"
    @submit="
      ({ output }) => {
        output.title.trim()
      }
    "
  />
</template>
