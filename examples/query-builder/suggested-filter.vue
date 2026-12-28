<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostInput,
} from '@ghostvue/themes'
import {
  defineQueryFields,
  GhostQueryBuilder,
  matchQueryExpression,
  validateQueryExpression,
  type GhostInputExposed,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryDeepReadonly,
  type GhostQueryDraftNode,
  type GhostQueryExpression,
} from '@ghostvue/vue'

// The recipe loads after the themed components, which bring their own styles.
import '@ghostvue/themes/recipes/query-builder.css'

/*
 * A model turns a sentence into a filter. Its answer is only a suggestion: the
 * page checks it, shows it, and changes nothing until the user takes it.
 */

const fields = defineQueryFields([
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    options: [
      { value: 'paid', label: 'Paid' },
      { value: 'shipped', label: 'Shipped' },
      { value: 'returned', label: 'Returned' },
    ],
    operators: ['is', 'isNot'],
  },
  {
    id: 'total',
    label: 'Total ($)',
    type: 'number',
    min: 0,
    operators: ['greaterThan', 'lessThan'],
  },
  { id: 'gift', label: 'Gift', type: 'boolean', operators: ['is'] },
] as const)
type Fields = typeof fields
type Expression = GhostQueryDeepReadonly<GhostQueryExpression<Fields>>

const orders = [
  { key: '#1041', item: 'Oak desk', status: 'paid', total: 420, gift: false },
  { key: '#1042', item: 'Desk lamp', status: 'paid', total: 65, gift: true },
  {
    key: '#1043',
    item: 'Bookshelf',
    status: 'shipped',
    total: 230,
    gift: false,
  },
  {
    key: '#1044',
    item: 'Wool rug',
    status: 'returned',
    total: 180,
    gift: true,
  },
]

const samples = [
  'Paid orders over 200',
  'Gifts that were returned',
  'Orders from unhappy customers',
]

/* ---------------------------------------------------------------------------
 * The app's own service. This stand-in looks for a few words, and takes longer
 * for a longer sentence, so answers can arrive in another order.
 * ------------------------------------------------------------------------- */

async function askModel(text: string): Promise<unknown> {
  await new Promise((resolve) => {
    setTimeout(resolve, text.length * 40)
  })
  const words = text.toLowerCase()
  const children: unknown[] = []
  const add = (field: string, operator: string, value: unknown) => {
    const id = `s-${String(children.length + 1)}`
    children.push({ kind: 'rule', id, field, operator, value })
  }
  for (const status of ['paid', 'shipped', 'returned']) {
    if (words.includes(status)) add('status', 'is', status)
  }
  const amount = /over (\d+)/.exec(words)?.[1]
  if (amount !== undefined) add('total', 'greaterThan', Number(amount))
  if (words.includes('gift')) add('gift', 'is', true)
  // A model can name things that this list does not have.
  if (words.includes('unhappy')) add('mood', 'is', 'unhappy')
  if (children.length === 0) return null
  return {
    version: 1,
    root: {
      kind: 'group',
      id: 's-root',
      combinator: 'and',
      not: false,
      children,
    },
  }
}

/* ---------------------------------------------------------------------------
 * The suggestion
 * ------------------------------------------------------------------------- */

const sentence = ref('')
const message = ref('')
const suggestion = shallowRef<{
  request: number
  sentence: string
  expression: Expression
} | null>(null)
let lastRequest = 0

function unknownFields(
  node: GhostQueryDeepReadonly<GhostQueryDraftNode>,
): string[] {
  if (node.kind === 'group') return node.children.flatMap(unknownFields)
  const { field } = node
  return field === null || fields.some(({ id }) => id === field) ? [] : [field]
}

async function suggest(text = sentence.value.trim()): Promise<void> {
  if (text === '') return
  sentence.value = text
  suggestion.value = null
  message.value = 'Looking for a filter…'
  const request = ++lastRequest
  let answer: unknown
  try {
    answer = await askModel(text)
  } catch {
    if (request === lastRequest) message.value = 'No answer arrived. Try again.'
    return
  }
  // The user has asked something else since, or left this suggestion.
  if (request !== lastRequest) return
  const result = validateQueryExpression(answer, fields)
  if (result.status === 'valid') {
    suggestion.value = {
      request,
      sentence: text,
      expression: result.expression,
    }
    message.value = 'A filter is ready. Check it before you use it.'
    return
  }
  const unknown =
    result.status === 'needs-repair' ? unknownFields(result.draft.root) : []
  message.value =
    unknown.length > 0
      ? `Orders have no field called ${unknown.map((id) => `“${id}”`).join(' or ')}. Your filter did not change.`
      : 'No filter fits this sentence. Your filter did not change.'
}

const input = useTemplateRef<GhostInputExposed>('input')

/** The buttons go away with the suggestion, so focus returns to the sentence. */
function closeSuggestion(text: string): void {
  suggestion.value = null
  message.value = text
  input.value?.focus()
}

function useSuggestion(expression: Expression): void {
  builder.value?.restore(expression, { apply: true })
  closeSuggestion('')
}

/* ---------------------------------------------------------------------------
 * The filter
 * ------------------------------------------------------------------------- */

const startFilter = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-status',
        field: 'status',
        operator: 'isNot',
        value: 'returned',
      },
    ],
  },
}
const messages = { emptyRoot: 'No conditions. All orders match.' }

const builder = useTemplateRef<GhostQueryBuilderExposed<Fields>>('builder')
const applied = shallowRef<Expression | null>(null)

onMounted(() => {
  applied.value = builder.value?.applied ?? null
})

function onApply({ expression }: GhostQueryApplyEvent<Fields>): void {
  applied.value = expression
}

const matches = computed(() =>
  orders.filter((order) => matchQueryExpression(applied.value, order)),
)
const summary = computed(() => {
  const count = matches.value.length
  return count === 1 ? '1 order matches.' : `${String(count)} orders match.`
})
</script>

<template>
  <div class="qb-suggest ghost-themed-scope">
    <GhostCard as="section" aria-labelledby="qb-suggest-ask">
      <div class="qb-suggest__stack">
        <form class="qb-suggest__stack" @submit.prevent="suggest()">
          <label id="qb-suggest-ask" for="qb-suggest-sentence">
            Describe the orders you need
          </label>
          <div class="qb-suggest__row">
            <GhostInput
              id="qb-suggest-sentence"
              ref="input"
              v-model="sentence"
              class="qb-suggest__input"
            />
            <GhostButton type="submit">Suggest a filter</GhostButton>
          </div>
        </form>
        <div class="qb-suggest__row" role="group" aria-label="Examples">
          <GhostButton
            v-for="sample in samples"
            :key="sample"
            size="sm"
            variant="soft"
            tone="neutral"
            @click="suggest(sample)"
          >
            {{ sample }}
          </GhostButton>
        </div>
        <p class="qb-suggest__note" role="status">{{ message }}</p>

        <section
          v-if="suggestion"
          class="qb-suggest__stack"
          aria-labelledby="qb-suggest-preview"
        >
          <h2 id="qb-suggest-preview" class="qb-suggest__title">
            Filter for “{{ suggestion.sentence }}”
          </h2>
          <!-- A key per answer, because the builder reads its default once. -->
          <GhostQueryBuilder
            :key="suggestion.request"
            readonly
            aria-label="Suggested filter"
            :fields="fields"
            :default-expression="suggestion.expression"
          />
          <div class="qb-suggest__row">
            <GhostButton @click="useSuggestion(suggestion.expression)">
              Use this filter
            </GhostButton>
            <GhostButton
              variant="ghost"
              tone="neutral"
              @click="closeSuggestion('')"
            >
              Dismiss
            </GhostButton>
            <span class="qb-suggest__note"
              >It replaces the conditions below.</span
            >
          </div>
        </section>
      </div>
    </GhostCard>

    <GhostCard as="section" aria-labelledby="qb-suggest-heading">
      <template #header>
        <h2 id="qb-suggest-heading" class="qb-suggest__title">Orders</h2>
      </template>
      <form @submit.prevent="builder?.apply()">
        <GhostQueryBuilder
          ref="builder"
          aria-labelledby="qb-suggest-heading"
          :fields="fields"
          :default-expression="startFilter"
          :messages="messages"
          apply-default
          @apply="onApply"
        >
          <template #actions>
            <div class="qb-suggest__row">
              <GhostButton type="submit" variant="outline" tone="neutral">
                Apply filter
              </GhostButton>
            </div>
          </template>
        </GhostQueryBuilder>
      </form>
      <template #footer>
        <div class="qb-suggest__stack">
          <p class="qb-suggest__note" role="status">{{ summary }}</p>
          <ul class="qb-suggest__list">
            <li v-for="order in matches" :key="order.key">
              <GhostBadge tone="neutral" variant="outline">
                {{ order.key }}
              </GhostBadge>
              {{ order.item }}, ${{ order.total }}
            </li>
          </ul>
        </div>
      </template>
    </GhostCard>
  </div>
</template>

<style>
.qb-suggest {
  color: var(--ghost-text-default);
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 48rem;
}

.qb-suggest__stack,
.qb-suggest__list {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr);
}

.qb-suggest__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

/* Native text picks up docs prose styles, so each element resets its own. */
.qb-suggest__title {
  border: 0;
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.qb-suggest__note {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.qb-suggest__input {
  flex: 1 1 16rem;
}

.qb-suggest__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-suggest__list > li {
  margin: 0;
}

/*
 * The Field, Operator and built-in choice lists are portaled to <body>,
 * outside this example's theme scope, and a headless list paints nothing.
 * An app with its theme host on <html> or <body> can drop this rule: the
 * select recipe then reaches them.
 */
.ghost-query-builder-listbox {
  background-color: var(--ghost-elevation-3-bg, Canvas);
  border: var(--ghost-border-hairline-width, 1px) solid
    var(--ghost-elevation-3-border, CanvasText);
  border-radius: var(--ghost-radius-lg);
  box-shadow: var(--ghost-elevation-3-shadow);
  color: var(--ghost-surface-fg, CanvasText);
  font-family: var(--ghost-type-family-sans);
  padding: var(--ghost-space-inset-2xs);
  z-index: 50;
}

.ghost-query-builder-listbox [role='option'] {
  border-radius: var(--ghost-radius-sm);
  font-size: var(--ghost-control-size-sm-font);
  padding-block: var(--ghost-control-size-sm-padding-block);
  padding-inline: var(--ghost-space-inset-sm);
}

.ghost-query-builder-listbox [role='option']:hover,
.ghost-query-builder-listbox [role='option'][aria-selected='true'] {
  background-color: var(--ghost-surface-muted-bg);
}

.ghost-query-builder-listbox [role='option']:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: calc(var(--ghost-focus-ring-offset) * -1);
}

.ghost-query-builder-listbox [role='option'][aria-disabled='true'] {
  color: var(--ghost-text-muted);
}

@media (forced-colors: active) {
  .ghost-query-builder-listbox [role='option']:focus-visible {
    background-color: Highlight;
    color: HighlightText;
  }
}
</style>
