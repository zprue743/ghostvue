<script setup>
/*
 * 0.9.0 components, consumed from the packed tarballs through public imports
 * only.
 *
 * - A themed GhostPinInput inside a themed GhostField and a GhostForm, which
 *   sends the form when the code is full.
 * - A themed GhostPromptComposer that sends a message, clears its draft, and
 *   offers Stop while the reply is under way.
 * - A headless GhostPieChart, whose table has every value and share.
 * - A saved filter that the app checks and runs with `@ghostvue/core/query`,
 *   as a server would, without a builder on the page.
 */
import { reactive, ref, shallowRef, useTemplateRef } from 'vue'

import {
  matchQueryExpression,
  validateQueryExpression,
} from '@ghostvue/core/query'
import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostPinInput,
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerStop,
  GhostPromptComposerSubmit,
} from '@ghostvue/themes'
import { GhostForm, GhostPieChart } from '@ghostvue/vue'

const values = reactive({ code: '' })
const form = useTemplateRef('form')
// `mount.mjs` reads each submitted code.
const submitted = shallowRef([])
function signIn() {
  submitted.value = [...submitted.value, values.code]
}

const sent = shallowRef([])
const replying = ref(false)
function send({ text }) {
  sent.value = [...sent.value, text]
  replying.value = true
}

const spending = [
  { key: 'rent', label: 'Rent', value: 1200 },
  { key: 'food', label: 'Food', value: 540 },
  { key: 'fun', label: 'Fun', value: 260 },
]

const fields = [
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'estimate', label: 'Estimate', type: 'number' },
]
const issues = [
  { title: 'Fix login', estimate: 5 },
  { title: 'Write notes', estimate: 1 },
  { title: 'Fix logout', estimate: 2 },
]
function savedFilter(field) {
  const range = { min: 2, max: 8 }
  return {
    version: 1,
    root: {
      kind: 'group',
      id: 'root',
      combinator: 'and',
      not: false,
      children: [
        { kind: 'rule', id: 'one', field, operator: 'between', value: range },
      ],
    },
  }
}
const filter = validateQueryExpression(savedFilter('estimate'), fields)
// This field no longer exists, so the filter must not run.
const retired = validateQueryExpression(savedFilter('points'), fields)
const matches =
  filter.status === 'valid'
    ? issues.filter((issue) => matchQueryExpression(filter.expression, issue))
    : []
</script>

<template>
  <section data-smoke="assistant-host">
    <GhostForm ref="form" :values="values" @submit="signIn">
      <GhostField name="code">
        <GhostFieldLabel>Sign-in code</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostPinInput
            v-bind="field"
            v-model="values.code"
            name="code"
            data-smoke="pin"
            @complete="form?.submit()"
          />
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>
    </GhostForm>
    <ul data-smoke="pin-submits" hidden>
      <li v-for="code in submitted" :key="code">{{ code }}</li>
    </ul>

    <GhostPromptComposer
      :busy="replying"
      data-smoke="composer"
      @send="send"
      @stop="replying = false"
    >
      <GhostPromptComposerInput
        aria-label="Message"
        data-smoke="composer-input"
      />
      <GhostPromptComposerStop data-smoke="composer-stop" />
      <GhostPromptComposerSubmit data-smoke="composer-submit" />
    </GhostPromptComposer>
    <ul data-smoke="composer-sent" hidden>
      <li v-for="text in sent" :key="text">{{ text }}</li>
    </ul>

    <GhostPieChart
      label="Spending in November"
      :slices="spending"
      data-smoke="pie-chart"
    />

    <p data-smoke="core-query">
      {{ filter.status }}, {{ retired.status }}:
      {{ matches.map((issue) => issue.title).join(', ') }}
    </p>
  </section>
</template>
