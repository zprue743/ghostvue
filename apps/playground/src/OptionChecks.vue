<script setup lang="ts">
import { ref } from 'vue'

import { GhostTransfer } from '@ghostvue/themes'
import { defineQueryFields, GhostQueryBuilder } from '@ghostvue/vue'

import { optionChecksParts, optionChecksRoots } from './option-checks-parts'
import OptionChecksItems from './OptionChecksItems.vue'

/*
 * Browser fixture for the check of chosen options in lists where several can
 * be chosen (tests/e2e/option-checks.spec.ts; select spec, "Check for several
 * chosen options"). The query picks the case:
 *
 * - `kind`: `select` (default), `listbox`, `combobox`, `transfer` or
 *   `query-builder`.
 * - `single`: present for a list with one choice.
 * - `headless`: present to build the list from `@ghostvue/vue`.
 * - `count`: number of extra options, for the speed of long lists.
 * - `rtl`: present to lay the page out right to left.
 * - `mode`, `theme`, `density`: the theme host's attributes.
 */
const query = new URLSearchParams(location.search)
const kind = query.get('kind') ?? 'select'
const multiple = !query.has('single')
const count = Number(query.get('count') ?? 0)
const parts = optionChecksParts(kind, query.has('headless'))
const roots = optionChecksRoots(query.has('headless'))

const chosen = ref<string | string[] | undefined>(
  multiple ? ['bug', 'own', 'nested'] : 'bug',
)

// On the page itself, because the lists are portaled to its body.
document.documentElement.dir = query.has('rtl') ? 'rtl' : 'ltr'
document.body.dataset['ghostMode'] = query.get('mode') ?? 'light'
document.body.dataset['ghostTheme'] = query.get('theme') ?? 'default'
document.body.dataset['ghostDensity'] = query.get('density') ?? 'comfortable'

const people = [
  { value: 'maya', label: 'Maya Chen' },
  { value: 'jonas', label: 'Jonas Weber' },
]
const team = ref<string[]>([])

const fields = defineQueryFields([
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
    ],
  },
])
const expression = {
  version: 1,
  root: {
    kind: 'group',
    id: 'root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'status-rule',
        field: 'status',
        operator: 'isAnyOf',
        value: ['open'],
      },
    ],
  },
} as const
</script>

<template>
  <h1 id="title">Option checks</h1>
  <GhostTransfer
    v-if="kind === 'transfer'"
    v-model="team"
    :items="people"
    source-label="Everyone"
    target-label="Team"
    aria-labelledby="title"
  />
  <GhostQueryBuilder
    v-else-if="kind === 'query-builder'"
    aria-labelledby="title"
    :fields="fields"
    :default-expression="expression"
  />
  <div v-else class="option-checks">
    <component
      :is="roots.GhostListbox"
      v-if="kind === 'listbox'"
      v-model="chosen"
      :multiple="multiple"
      aria-labelledby="title"
    >
      <OptionChecksItems :parts="parts" :count="count" />
    </component>
    <component
      :is="roots.GhostCombobox"
      v-else-if="kind === 'combobox'"
      v-model="chosen"
      :multiple="multiple"
    >
      <component :is="roots.GhostComboboxInput" aria-labelledby="title" />
      <component :is="roots.GhostComboboxContent" class="option-checks__list">
        <OptionChecksItems :parts="parts" :count="count" />
      </component>
    </component>
    <component
      :is="roots.GhostSelect"
      v-else
      v-model="chosen"
      :multiple="multiple"
    >
      <component
        :is="roots.GhostSelectTrigger"
        class="option-checks__trigger"
        aria-labelledby="title"
      >
        <component :is="roots.GhostSelectValue" />
      </component>
      <component :is="roots.GhostSelectContent" class="option-checks__list">
        <OptionChecksItems :parts="parts" :count="count" />
      </component>
    </component>
  </div>
</template>

<style>
body {
  margin: 0;
}

.option-checks {
  inline-size: 16rem;
  margin-inline: 40px;
}

/* As wide with any choice, because the list is at least as wide. */
.option-checks__trigger {
  box-sizing: border-box;
  inline-size: 100%;
}

/* Narrow enough that the long label wraps. */
.option-checks__list {
  max-inline-size: 18rem;
}
</style>
