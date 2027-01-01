<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostInput,
  GhostTag,
  GhostTagGroup,
} from '@ghostvue/themes'
import {
  defineQueryFields,
  GhostQueryBuilder,
  matchQueryExpression,
  resolveQueryPeriod,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryChoiceOption,
  type GhostQueryDeepReadonly,
  type GhostQueryExpression,
  type GhostQueryPeriod,
} from '@ghostvue/vue'

// The recipe loads after the themed components, which bring their own styles.
import '@ghostvue/themes/recipes/query-builder.css'

/*
 * The applied filter lives in the address, so a link opens the same list. The
 * link holds ids and the name of a period: people are looked up after it has
 * opened, and "this week" is the reader's week. Anyone can edit a link or cut it
 * off, so it is read like any other input from outside.
 */

const PARAMETER = 'filter'

/** People load after the page. `partialOptions` accepts their ids before that. */
const people = shallowRef<readonly GhostQueryChoiceOption[]>([])

const fields = computed(() =>
  defineQueryFields([
    {
      id: 'status',
      label: 'Status',
      type: 'choice',
      options: [
        { value: 'open', label: 'Open' },
        { value: 'review', label: 'In review' },
        { value: 'done', label: 'Done' },
      ],
      operators: ['is', 'isNot'],
    },
    {
      id: 'assignee',
      label: 'Assignee',
      type: 'choice',
      partialOptions: true,
      options: people.value,
      operators: ['isAnyOf', 'isMissing'],
    },
    {
      id: 'due',
      label: 'Due',
      type: 'date',
      operators: ['during', 'before', 'isMissing'],
      periods: ['today', 'thisWeek', 'nextWeek'],
    },
  ]),
)
type Fields = (typeof fields)['value']
type Applied = GhostQueryDeepReadonly<GhostQueryExpression<Fields>>
type AppliedNode = Applied['root']['children'][number]

const tasks = [
  {
    key: 'REL-12',
    title: 'Write the release notes',
    status: 'open',
    assignee: 'u-207',
    due: '2026-12-23',
  },
  {
    key: 'REL-13',
    title: 'Check the upgrade guide',
    status: 'review',
    assignee: 'u-215',
    due: '2026-12-24',
  },
  {
    key: 'REL-14',
    title: 'Record the demo',
    status: 'open',
    assignee: 'u-104',
    due: '2026-12-29',
  },
  {
    key: 'REL-15',
    title: 'Tidy the changelog',
    status: 'done',
    assignee: null,
    due: null,
  },
] as const

/* ---------------------------------------------------------------------------
 * The app's own request. This stand-in answers from a list after a delay.
 * ------------------------------------------------------------------------- */

async function loadPeople(): Promise<readonly GhostQueryChoiceOption[]> {
  await new Promise((resolve) => {
    setTimeout(resolve, 600)
  })
  return [
    { value: 'u-104', label: 'Maya Chen' },
    { value: 'u-207', label: 'Priya Raman' },
    { value: 'u-215', label: 'Jonas Weber' },
  ]
}

/* ---------------------------------------------------------------------------
 * The applied filter: results, address and chips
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
        value: 'done',
      },
      {
        kind: 'rule',
        id: 'r-people',
        field: 'assignee',
        operator: 'isAnyOf',
        value: ['u-207', 'u-215'],
      },
      {
        kind: 'rule',
        id: 'r-due',
        field: 'due',
        operator: 'during',
        value: 'thisWeek',
      },
    ],
  },
}

const builder = useTemplateRef<GhostQueryBuilderExposed<Fields>>('builder')
const applied = shallowRef<Applied | null>(null)

// A fixed day for this demo. An app takes today's date in the user's time zone.
const resolvePeriod = (period: GhostQueryPeriod) =>
  resolveQueryPeriod(period, { today: '2026-12-25' })

const matches = computed(() =>
  tasks.filter((task) =>
    matchQueryExpression(applied.value, task, { resolvePeriod }),
  ),
)
const summary = computed(() => {
  const count = matches.value.length
  return count === 1 ? '1 task matches.' : `${String(count)} tasks match.`
})

function onApply({ expression }: GhostQueryApplyEvent<Fields>): void {
  applied.value = expression
  message.value = ''
  const url = new URL(location.href)
  url.searchParams.set(PARAMETER, JSON.stringify(expression))
  history.replaceState(history.state, '', url)
}

const operatorText: Record<string, string> = {
  is: 'is',
  isNot: 'is not',
  isAnyOf: 'is any of',
  isMissing: 'is missing',
  during: 'is within',
  before: 'is before',
}
const periodText: Partial<Record<string, string>> = {
  today: 'today',
  thisWeek: 'this week',
  nextWeek: 'next week',
}

function chipText(node: AppliedNode): string {
  if (node.kind === 'group') {
    const parts = node.children.map(chipText)
    const text = parts.join(node.combinator === 'and' ? ' and ' : ' or ')
    return node.not ? `Not (${text})` : text
  }
  const field = fields.value.find(({ id }) => id === node.field)
  const value = 'value' in node ? node.value : []
  const values = (typeof value === 'string' ? [value] : value).map(
    (entry) =>
      (field?.type === 'choice'
        ? field.options.find((option) => option.value === entry)?.label
        : periodText[entry]) ?? entry,
  )
  return [
    field?.label ?? node.field,
    operatorText[node.operator] ?? node.operator,
    values.join(', '),
  ]
    .filter((part) => part !== '')
    .join(' ')
}

const chips = computed(
  () =>
    applied.value?.root.children.map((node) => ({
      id: node.id,
      text: chipText(node),
    })) ?? [],
)

/** A row of chips reads as "all of these", so it says when it means something else. */
const chipsHeading = computed(() => {
  const root = applied.value?.root
  if (!root || root.children.length === 0) return 'No filter. Every task shows.'
  if (root.combinator === 'and') return root.not ? 'Not all of' : 'All of'
  return root.not ? 'None of' : 'Any of'
})

/** Applies the filter without one of its top-level conditions. */
function removeChip(id: string): void {
  const current = applied.value
  if (!current) return
  const children = current.root.children.filter((child) => child.id !== id)
  // An empty group cannot be negated.
  const not = current.root.not && children.length > 0
  builder.value?.restore(
    { ...current, root: { ...current.root, not, children } },
    { apply: true },
  )
}

/* ---------------------------------------------------------------------------
 * Opening a link
 * ------------------------------------------------------------------------- */

const pasted = ref('')
const message = ref('')
const peopleFailed = ref(false)

/** `restore` checks the text's content. Damaged text changes nothing. */
function openFilter(text: string): void {
  let input: unknown
  try {
    input = JSON.parse(text)
  } catch {
    input = undefined
  }
  const result = builder.value?.restore(input, { apply: true })
  if (!result) return
  if (!result.ok) {
    message.value =
      'This link is damaged, so the filter did not change. Ask for a new link.'
  } else if (result.applied) {
    message.value = 'Opened the filter from the link.'
  } else {
    // A field or choice was removed since the link was made.
    message.value =
      'Part of this link is out of date. Repair the marked condition and apply. The tasks still belong to the filter you had.'
  }
}

function resetDraft(reset: () => void): void {
  reset()
  // It was about the edits, or about the link that is gone now.
  message.value = ''
}

function openLink(): void {
  // Opening a filter drops edits that were not applied.
  if (builder.value?.dirty) {
    message.value = 'Apply or reset your changes before you open a link.'
    return
  }
  let text: string | null = null
  try {
    text = new URL(pasted.value, location.href).searchParams.get(PARAMETER)
  } catch {
    // Not a link at all. The message below covers it.
  }
  if (text === null) message.value = 'This link holds no filter.'
  else openFilter(text)
}

// Read after mounting: a server or a prerendered page does not know the address.
onMounted(async () => {
  applied.value = builder.value?.applied ?? null
  const text = new URL(location.href).searchParams.get(PARAMETER)
  if (text !== null) openFilter(text)
  try {
    people.value = await loadPeople()
  } catch {
    peopleFailed.value = true
  }
})
</script>

<template>
  <div class="qb-link ghost-themed-scope">
    <GhostCard as="section" aria-labelledby="qb-link-heading">
      <template #header>
        <div class="qb-link__stack">
          <h2 id="qb-link-heading" class="qb-link__title">Release tasks</h2>
          <!--
            Removing a chip drops edits that were not applied, so the remove
            buttons wait until there are none.
          -->
          <div class="qb-link__row">
            <span class="qb-link__note">{{ chipsHeading }}</span>
            <GhostTagGroup aria-label="Applied conditions">
              <GhostTag
                v-for="chip in chips"
                :key="chip.id"
                removable
                :disabled="builder?.dirty === true"
                @remove="removeChip(chip.id)"
              >
                {{ chip.text }}
              </GhostTag>
            </GhostTagGroup>
          </div>
        </div>
      </template>

      <form @submit.prevent="builder?.apply()">
        <GhostQueryBuilder
          ref="builder"
          aria-labelledby="qb-link-heading"
          :fields="fields"
          :default-expression="startFilter"
          :messages="{ emptyRoot: 'No conditions. All tasks match.' }"
          apply-default
          @apply="onApply"
        >
          <template #actions="{ reset, dirty }">
            <div class="qb-link__row">
              <GhostButton type="submit">Apply filter</GhostButton>
              <!--
                aria-disabled, not disabled: a disabled button would lose
                keyboard focus when it is pressed. Without edits, it changes
                nothing.
              -->
              <GhostButton
                variant="ghost"
                tone="neutral"
                :aria-disabled="dirty ? undefined : 'true'"
                @click="dirty && resetDraft(reset)"
              >
                Reset
              </GhostButton>
            </div>
          </template>
        </GhostQueryBuilder>
      </form>

      <template #footer>
        <div class="qb-link__stack">
          <!-- The filter works without the names: it holds the IDs. -->
          <p v-if="peopleFailed" class="qb-link__message" role="alert">
            The names did not load, so people show as IDs. Reload the page to
            try again.
          </p>
          <p class="qb-link__note" role="status">{{ summary }}</p>
          <ul class="qb-link__list">
            <li v-for="task in matches" :key="task.key">
              <GhostBadge tone="neutral" variant="outline">
                {{ task.key }}
              </GhostBadge>
              {{ task.title }}
            </li>
          </ul>
        </div>
      </template>
    </GhostCard>

    <form class="qb-link__stack" @submit.prevent="openLink">
      <label for="qb-link-paste">Open a link someone sent you</label>
      <div class="qb-link__row">
        <GhostInput
          id="qb-link-paste"
          v-model="pasted"
          class="qb-link__input"
          aria-describedby="qb-link-hint"
          spellcheck="false"
        />
        <GhostButton type="submit" variant="outline" tone="neutral">
          Open link
        </GhostButton>
      </div>
      <p id="qb-link-hint" class="qb-link__note">
        Apply a filter and copy this page's address to share it.
      </p>
      <p class="qb-link__message" role="status">{{ message }}</p>
    </form>
  </div>
</template>

<style>
.qb-link {
  color: var(--ghost-text-default);
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 48rem;
}

.qb-link__stack,
.qb-link__list {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr);
}

.qb-link__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

/* Native text picks up docs prose styles, so each element resets its own. */
.qb-link__title {
  border: 0;
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.qb-link__note,
.qb-link__message {
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.qb-link__note {
  color: var(--ghost-text-muted);
}

.qb-link__input {
  flex: 1 1 16rem;
}

.qb-link__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-link__list > li {
  margin: 0;
}

/*
 * The Field, Operator and built-in choice lists are portaled to <body>,
 * outside this example's theme scope, and a headless list paints nothing.
 * An app with its theme host on <html> or <body> can drop these rules: the
 * select recipe then reaches them. They copy that recipe's list, so the
 * example looks the same either way.
 */
.ghost-query-builder-listbox {
  background-color: var(--ghost-elevation-3-bg, Canvas);
  border: var(--ghost-border-hairline-width, 1px) solid
    var(--ghost-elevation-3-border, CanvasText);
  border-radius: var(--ghost-radius-lg);
  box-shadow: var(--ghost-elevation-3-shadow);
  box-sizing: border-box;
  color: var(--ghost-surface-fg, CanvasText);
  font-family: var(--ghost-type-family-sans);
  /* At least as wide as its trigger; GhostSelectContent sets the width. */
  min-inline-size: var(--ghost-select-trigger-width, auto);
  padding: var(--ghost-space-inset-2xs);
  z-index: 50;
}

.ghost-query-builder-listbox [role='option'] {
  align-items: center;
  border-radius: var(--ghost-radius-sm);
  box-sizing: border-box;
  display: flex;
  font-size: var(--ghost-control-size-sm-font);
  min-block-size: var(--ghost-control-size-sm-min);
  padding-block: var(--ghost-control-size-sm-padding-block);
  padding-inline: var(--ghost-space-inset-sm);
  position: relative;
}

.ghost-query-builder-listbox [role='option']:hover {
  background-color: var(--ghost-surface-muted-bg);
}

.ghost-query-builder-listbox [role='option'][aria-selected='true'] {
  background-color: var(--ghost-surface-muted-bg);
  font-weight: var(--ghost-type-weight-medium);
}

/*
 * The fill alone is close to the hover tint, so a bar at the row's start
 * marks the chosen option, as in the select recipe.
 */
.ghost-query-builder-listbox
  [role='listbox']:not([aria-multiselectable='true'])
  [role='option'][aria-selected='true']::before {
  background-color: var(--ghost-action-primary-bg, Highlight);
  border-radius: var(--ghost-radius-pill);
  content: '';
  inline-size: var(--ghost-focus-ring-width, 2px);
  inset-block: var(--ghost-space-inset-2xs);
  inset-inline-start: var(--ghost-space-inset-2xs);
  position: absolute;
}

/* Where several options can be chosen, a check at the row's end. */
.ghost-query-builder-listbox
  [role='listbox'][aria-multiselectable='true']
  [role='option'] {
  padding-inline-end: calc(
    var(--ghost-space-inset-sm) + var(--ghost-action-icon-size) +
      var(--ghost-space-gap-sm)
  );
}

.ghost-query-builder-listbox
  [role='listbox'][aria-multiselectable='true']
  [role='option'][aria-selected='true'] {
  /* No bolder text: it would wrap a long label differently. */
  font-weight: inherit;
}

.ghost-query-builder-listbox
  [role='listbox'][aria-multiselectable='true']
  [role='option'][aria-selected='true']::after {
  background-color: currentColor;
  block-size: var(--ghost-action-icon-size);
  clip-path: polygon(28% 48%, 21% 56%, 43% 76%, 79% 35%, 71% 28%, 42% 61%);
  content: '';
  inline-size: var(--ghost-action-icon-size);
  inset-block: 0;
  inset-inline-end: var(--ghost-space-inset-sm);
  margin-block: auto;
  position: absolute;
}

.ghost-query-builder-listbox [role='option']:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: calc(var(--ghost-focus-ring-offset) * -1);
}

.ghost-query-builder-listbox [role='option'][aria-disabled='true'] {
  color: var(--ghost-text-muted);
}

@media (forced-colors: active) {
  /* Forced colors drop the fill; the chosen row keeps the system highlight. */
  .ghost-query-builder-listbox [role='option'][aria-selected='true'] {
    background-color: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
    outline-color: HighlightText;
  }

  .ghost-query-builder-listbox [role='option'][aria-selected='true']::before {
    background-color: HighlightText;
  }

  .ghost-query-builder-listbox [role='option']:focus-visible {
    background-color: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }
}
</style>
