import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  shallowRef,
  type PropType,
  type VNodeChild,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostQueryBuilder from './GhostQueryBuilder.vue'
import type {
  GhostQueryApplyEvent,
  GhostQueryBuilderExposed,
  GhostQueryBuilderMessages,
  GhostQueryField,
  GhostQueryValueSlotProps,
} from './ghost-query-builder'
import { defineQueryFields } from './query-builder-model'

/*
 * Vue behavior of GhostQueryBuilder (docs/components/query-builder-spec.md
 * §Test plan, "Vue behavior tests" and "Custom editor", and §SSR and
 * hydration). The render-free model is covered by
 * use-ghost-query-builder.test.ts and query-builder-model.test.ts; these
 * tests cover what the component adds: names, issue relationships, focus,
 * announcements and the value slot.
 */

const FIELDS = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
  {
    id: 'priority',
    label: 'Priority',
    type: 'choice',
    options: [
      { value: 'low', label: 'Low' },
      { value: 'high', label: 'High' },
    ],
  },
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
] as const)

type Fields = typeof FIELDS
type Exposed = GhostQueryBuilderExposed<Fields>

/** `Open AND (High priority OR Overdue)` with a retired rule between them (spec §Retired field and repair). */
const SAVED_WITH_RETIRED = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-title',
        field: 'title',
        operator: 'contains',
        value: 'crash',
      },
      {
        kind: 'group',
        id: 'g-urgent',
        combinator: 'or',
        not: false,
        children: [
          {
            kind: 'rule',
            id: 'r-priority',
            field: 'priority',
            operator: 'is',
            value: 'high',
          },
          {
            kind: 'rule',
            id: 'r-sev',
            field: 'severity',
            operator: 'is',
            value: 'critical',
          },
          {
            kind: 'rule',
            id: 'r-overdue',
            field: 'overdue',
            operator: 'is',
            value: true,
          },
        ],
      },
    ],
  },
}

const VALID = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-title',
        field: 'title',
        operator: 'contains',
        value: 'crash',
      },
      {
        kind: 'rule',
        id: 'r-assignee',
        field: 'assignee',
        operator: 'isMissing',
      },
    ],
  },
}

const cleanups: (() => void)[] = []

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

interface MountOptions {
  props?: Record<string, unknown>
  slots?: Record<string, (props: never) => VNodeChild>
  attrs?: Record<string, unknown>
}

function mountBuilder(options: MountOptions = {}) {
  let counter = 0
  const builder = shallowRef<Exposed | null>(null)
  // h() cannot infer the generic Fields from spread props, so the handler
  // takes the schema-wide event type.
  const emitted: GhostQueryApplyEvent<readonly GhostQueryField[]>[] = []
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          GhostQueryBuilder,
          {
            ref: builder,
            fields: FIELDS,
            createId: (kind: 'rule' | 'group') =>
              `${kind}-${String((counter += 1))}`,
            'aria-label': 'Issue filter',
            onApply: (
              event: GhostQueryApplyEvent<readonly GhostQueryField[]>,
            ) => {
              emitted.push(event)
            },
            ...options.attrs,
            ...options.props,
          },
          options.slots,
        )
    },
  })
  const wrapper = mount(Host, { attachTo: document.body })
  cleanups.push(() => {
    wrapper.unmount()
  })
  const exposed = builder.value
  if (!exposed) throw new Error('Missing template ref')
  return { wrapper, exposed, emitted }
}

function byId(id: string): HTMLElement {
  const element = document.getElementById(id)
  if (!element) throw new Error(`Missing #${id}`)
  return element
}

function query(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Missing ${selector}`)
  return element
}

function queryInput(selector: string): HTMLInputElement {
  const element = document.querySelector(selector)
  if (!(element instanceof HTMLInputElement))
    throw new Error(`Missing input ${selector}`)
  return element
}

function status(): string {
  return query('.ghost-query-builder > [data-part="status"]').textContent
}

/** The rule's `role="group"` element named "Condition N" inside `scope`. */
function ruleNamed(name: string, scope: ParentNode = document): HTMLElement {
  const rule = [
    ...scope.querySelectorAll<HTMLElement>('[data-part="rule"]'),
  ].find((element) => element.getAttribute('aria-label') === name)
  if (!rule) throw new Error(`Missing rule ${name}`)
  return rule
}

function controlIn(rule: HTMLElement, part: 'field' | 'operator'): HTMLElement {
  const trigger = rule.querySelector<HTMLElement>(
    `[data-part="${part}"] [role="combobox"]`,
  )
  if (!trigger) throw new Error(`Missing ${part} control`)
  return trigger
}

/** Opens a GhostSelect trigger and clicks the option with `value`. */
async function choose(trigger: HTMLElement, value: string): Promise<void> {
  trigger.click()
  await nextTick()
  await nextTick()
  const listbox = document.getElementById(
    trigger.getAttribute('aria-controls') ?? '',
  )
  const option = listbox?.querySelector<HTMLElement>(
    `[role="option"][data-value="${value}"]`,
  )
  if (!option) throw new Error(`Missing option ${value}`)
  option.click()
  await nextTick()
  await nextTick()
}

async function typeInto(input: HTMLInputElement, text: string): Promise<void> {
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

function addRuleButton(scope: ParentNode = document): HTMLButtonElement {
  const button = scope.querySelector<HTMLButtonElement>(
    '[data-part="add-rule"]',
  )
  if (!button) throw new Error('Missing Add condition')
  return button
}

/** Adds a condition to the root and completes it as `field operator value`. */
async function addTextRule(
  field: string,
  value?: string,
): Promise<HTMLElement> {
  const roots = document.querySelectorAll<HTMLButtonElement>(
    '[data-part="add-rule"]',
  )
  const button = roots[roots.length - 1]
  if (!button) throw new Error('Missing Add condition')
  button.click()
  await nextTick()
  await nextTick()
  const rules = document.querySelectorAll<HTMLElement>(
    '[data-depth="2"][data-part="rule"]',
  )
  const rule = rules[rules.length - 1]
  if (!rule) throw new Error('Missing new rule')
  await choose(controlIn(rule, 'field'), field)
  if (value !== undefined) {
    const input = rule.querySelector<HTMLInputElement>('input')
    if (!input) throw new Error('Missing text input')
    await typeInto(input, value)
  }
  return rule
}

describe('GhostQueryBuilder structure and names', () => {
  it('renders a named root group with the empty state and Add actions', () => {
    const { wrapper } = mountBuilder()
    const root = wrapper.get('[data-part="root"]')
    expect(root.attributes('role')).toBe('group')
    expect(root.attributes('aria-label')).toBe('Issue filter')
    expect(wrapper.get('[data-part="empty"]').text()).toBe(
      'No conditions. All issues match.',
    )
    expect(wrapper.get('[data-part="add-rule"]').text()).toBe('Add condition')
    expect(wrapper.get('[data-part="add-group"]').text()).toBe('Add group')
    // The status region starts empty.
    expect(status()).toBe('')
    // NOT is disabled while the group is empty.
    const not = wrapper.get<HTMLInputElement>('[data-part="not"] input')
    expect(not.element.disabled).toBe(true)
  })

  it('warns in development when the root has no accessible name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountBuilder({ attrs: { 'aria-label': undefined } })
    expect(warn.mock.calls.flat().join(' ')).toContain('GHOST043')
  })

  it('names groups, conditions, controls and remove buttons', () => {
    mountBuilder({ props: { defaultExpression: SAVED_WITH_RETIRED } })
    const group = query('[data-part="group"][role="group"]')
    const name = byId(group.getAttribute('aria-labelledby') ?? '')
    expect(name.textContent).toBe('Group 2: Any condition (OR)')
    expect(group.dataset['combinator']).toBe('or')
    expect(group.dataset['depth']).toBe('2')

    // Children are list items; connectors are hidden from assistive technology.
    const items = group.querySelectorAll(':scope > [data-part="children"] > li')
    expect(items).toHaveLength(3)
    const connector = group.querySelector('[data-part="connector"]')
    expect(connector?.getAttribute('aria-hidden')).toBe('true')
    expect(connector?.textContent).toBe('OR')

    const priority = ruleNamed('Condition 1', group)
    const field = controlIn(priority, 'field')
    expect(byId(field.getAttribute('aria-labelledby') ?? '').textContent).toBe(
      'Field',
    )
    const operator = controlIn(priority, 'operator')
    expect(
      byId(operator.getAttribute('aria-labelledby') ?? '').textContent,
    ).toBe('Operator')
    // Short visible text; the full name, which starts with that text, comes
    // from aria-label (WCAG 2.5.3 Label in Name).
    const remove = priority.querySelector('[data-part="remove"]')
    expect(remove?.textContent.trim()).toBe('Remove')
    expect(remove?.getAttribute('aria-label')).toBe(
      'Remove condition 1: Priority is High',
    )
    expect(
      group
        .querySelector(
          ':scope > [data-part="group-header"] > [data-part="remove"]',
        )
        ?.textContent.trim(),
    ).toBe('Remove group 2')
  })

  // The guide's Styling hooks section documents this selector for a rule's own
  // Value cell, because nested selects also render `data-part="value"`.
  it.each([
    ['editable', false],
    ['read-only', true],
  ])(
    'matches one rule-owned value cell per value-taking rule while %s',
    (_mode, readonly) => {
      mountBuilder({
        props: {
          readonly,
          defaultExpression: {
            version: 1,
            root: {
              ...SAVED_WITH_RETIRED.root,
              children: [
                ...SAVED_WITH_RETIRED.root.children,
                {
                  kind: 'rule',
                  id: 'r-assignee',
                  field: 'assignee',
                  operator: 'isMissing',
                },
              ],
            },
          },
        },
      })
      const rules = [
        ...document.querySelectorAll<HTMLElement>('[data-part="rule"]'),
      ]
      const matches = [
        ...document.querySelectorAll(
          '[data-part="rule"] > [data-part="value"]',
        ),
      ]
      const counts = rules.map(
        (rule) =>
          matches.filter((match) => match.parentElement === rule).length,
      )
      // Title, Priority, the retired Severity and Overdue take a value;
      // `isMissing` on Assignee does not.
      expect(counts).toEqual([1, 1, 1, 1, 0])
      expect(matches).toHaveLength(4)
      if (!readonly) {
        // The descendant selector also reaches the Field, Operator and choice
        // Value select values, which is why the guide uses the child combinator.
        expect(
          document.querySelectorAll('[data-part="rule"] [data-part="value"]')
            .length,
        ).toBeGreaterThan(4)
      }
    },
  )

  it('updates the group name, connector and NOT state when edited', async () => {
    mountBuilder({ props: { defaultExpression: SAVED_WITH_RETIRED } })
    const group = query('[data-part="group"][role="group"]')
    const radios = group.querySelectorAll<HTMLInputElement>(
      ':scope > [data-part="group-header"] input[type="radio"]',
    )
    radios[0]?.click()
    await nextTick()
    const name = byId(group.getAttribute('aria-labelledby') ?? '')
    expect(name.textContent).toBe('Group 2: All conditions (AND)')
    expect(group.querySelector('[data-part="connector"]')?.textContent).toBe(
      'AND',
    )
    const not = group.querySelector<HTMLInputElement>(
      ':scope > [data-part="group-header"] [data-part="not"] input',
    )
    not?.click()
    await nextTick()
    expect(name.textContent).toBe('Group 2: NOT all conditions (AND)')
    expect(group.hasAttribute('data-negated')).toBe(true)
  })

  it('gives built-in buttons and select triggers their standalone recipe classes', () => {
    mountBuilder({ props: { defaultExpression: SAVED_WITH_RETIRED } })
    const root = query('[data-part="root"]')
    const buttons = [...root.querySelectorAll<HTMLElement>('button')]
    // Add condition and Add group twice, Remove for the nested group and its
    // four conditions, and the Field, Operator and choice Value triggers.
    expect(buttons.length).toBeGreaterThanOrEqual(11)
    for (const button of buttons) {
      if (button.getAttribute('role') === 'combobox') {
        expect(button.classList.contains('ghost-select-trigger')).toBe(true)
      } else {
        expect(button.classList.contains('ghost-button')).toBe(true)
        expect(button.dataset['tone']).toBe('neutral')
      }
      // Themed only inside a theme scope, never on an unthemed page.
      expect(button.hasAttribute('data-themed')).toBe(false)
    }
    // The choice Value editor of the Priority condition is among them.
    const valueTriggers = root.querySelectorAll(
      '[data-part="rule"] > [data-part="value"] [role="combobox"]',
    )
    expect(valueTriggers.length).toBeGreaterThan(0)
  })
})

describe('GhostQueryBuilder adding and editing', () => {
  it('adds a condition, focuses its Field control and announces it', async () => {
    const { exposed } = mountBuilder()
    addRuleButton().click()
    await nextTick()
    await nextTick()
    const rule = ruleNamed('Condition 1')
    expect(document.activeElement).toBe(controlIn(rule, 'field'))
    expect(status()).toBe('Condition added.')
    expect(exposed.draft.root.children).toHaveLength(1)
  })

  it('adds a group with one condition and focuses its Field control', async () => {
    const { wrapper, exposed } = mountBuilder()
    await wrapper.get('[data-part="add-group"]').trigger('click')
    await nextTick()
    const group = query('[data-part="group"][role="group"]')
    expect(byId(group.getAttribute('aria-labelledby') ?? '').textContent).toBe(
      'Group 1: All conditions (AND)',
    )
    expect(document.activeElement).toBe(
      controlIn(ruleNamed('Condition 1', group), 'field'),
    )
    const added = exposed.draft.root.children[0]
    expect(added?.kind).toBe('group')
  })

  it('offers Add group only below maxDepth', async () => {
    const { wrapper } = mountBuilder({ props: { maxDepth: 2 } })
    await wrapper.get('[data-part="add-group"]').trigger('click')
    const nested = query('[data-part="group"][role="group"]')
    expect(nested.querySelector('[data-part="add-group"]')).toBeNull()
    expect(nested.querySelector('[data-part="add-rule"]')).not.toBeNull()
  })

  it('keeps focus on the Field control and replaces the operator and value in place', async () => {
    mountBuilder()
    const rule = await addTextRule('title', 'crash')
    const field = controlIn(rule, 'field')
    field.focus()
    await choose(field, 'priority')
    expect(controlIn(rule, 'field')).toBe(field)
    expect(controlIn(rule, 'operator').textContent).toContain('is')
    // The choice editor ships in the next slice; the value shows as text.
    expect(rule.querySelector('input[type="text"]')).toBeNull()
  })

  it('stores typed text, removes the value when cleared and never emits while editing', async () => {
    const onApply = vi.fn()
    const { exposed } = mountBuilder({ props: { onApply } })
    const rule = await addTextRule('title', 'crash')
    expect(exposed.draft.root.children[0]).toEqual({
      kind: 'rule',
      id: 'rule-1',
      field: 'title',
      operator: 'equals',
      value: 'crash',
    })
    const input = rule.querySelector<HTMLInputElement>('input')
    if (!input) throw new Error('Missing input')
    await typeInto(input, '')
    expect(exposed.draft.root.children[0]).not.toHaveProperty('value')
    expect(exposed.applied).toBeNull()
    expect(exposed.revision).toBe(0)
    expect(onApply).not.toHaveBeenCalled()
  })
})

describe('GhostQueryBuilder Apply', () => {
  it('blocks Apply, shows and links every issue, focuses the first invalid control and announces the count', async () => {
    const onApply = vi.fn()
    const { exposed } = mountBuilder({ props: { onApply } })
    const rule = await addTextRule('title')
    addRuleButton().click()
    await nextTick()
    // Issues from the user's own edits wait for the first failed Apply.
    expect(document.querySelector('[data-part="issue"]')).toBeNull()

    const result = exposed.apply()
    await nextTick()
    await nextTick()
    expect(result.ok).toBe(false)
    expect(onApply).not.toHaveBeenCalled()
    expect(exposed.applied).toBeNull()
    expect(exposed.revision).toBe(0)

    const input = rule.querySelector<HTMLInputElement>('input')
    if (!input) throw new Error('Missing input')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    const description = byId(input.getAttribute('aria-describedby') ?? '')
    expect(description.textContent.trim()).toBe(
      'Enter a value. To match an empty value, choose "is empty text" or "is missing".',
    )
    expect(rule.hasAttribute('data-invalid')).toBe(true)
    const second = ruleNamed('Condition 2')
    const field = controlIn(second, 'field')
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(
      byId(field.getAttribute('aria-describedby') ?? '').textContent.trim(),
    ).toBe('Choose a field.')
    expect(document.activeElement).toBe(input)
    expect(status()).toBe('Filter not applied. 2 conditions need attention.')

    // Shown issues then update live.
    await typeInto(input, 'crash')
    expect(input.hasAttribute('aria-invalid')).toBe(false)
  })

  it('does not move focus with apply({ focus: false })', async () => {
    const { exposed } = mountBuilder()
    await addTextRule('title')
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    exposed.apply({ focus: false })
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(outside)
  })

  it('emits a frozen copy, increments the revision on every Apply, and announces success', async () => {
    const { exposed, emitted } = mountBuilder()
    const events = emitted
    await addTextRule('title', 'crash')
    const first = exposed.apply()
    expect(first.ok).toBe(true)
    expect(events).toHaveLength(1)
    expect(events[0]?.revision).toBe(1)
    expect(Object.isFrozen(events[0]?.expression)).toBe(true)
    expect(Object.isFrozen(events[0]?.expression.root.children)).toBe(true)
    expect(exposed.dirty).toBe(false)
    await nextTick()
    expect(status()).toBe('Filter applied.')

    // A refresh Apply of an unchanged draft emits again.
    exposed.apply()
    expect(events.map((event) => event.revision)).toEqual([1, 2])
  })

  it('binds state and actions to the actions slot', async () => {
    const seen: unknown[] = []
    mountBuilder({
      slots: {
        actions: (bindings: {
          apply: () => void
          dirty: boolean
          revision: number
        }) => {
          seen.push({ dirty: bindings.dirty, revision: bindings.revision })
          return h(
            'button',
            {
              type: 'button',
              'data-test': 'apply',
              onClick: () => {
                bindings.apply()
              },
            },
            'Apply filter',
          )
        },
      },
    })
    await addTextRule('title', 'crash')
    query('[data-test="apply"]').click()
    await nextTick()
    expect(seen.at(-1)).toEqual({ dirty: false, revision: 1 })
  })
})

describe('GhostQueryBuilder restore and repair', () => {
  it('shows restore-time issues at once with the retired label and static operator and value', async () => {
    const { exposed } = mountBuilder()
    const result = exposed.restore(SAVED_WITH_RETIRED, { apply: true })
    expect(result).toMatchObject({ ok: true, applied: false })
    expect(result.ok && result.issues.map((issue) => issue.code)).toEqual([
      'field-retired',
    ])
    await nextTick()
    const group = query('[data-part="group"][role="group"]')
    const sev = ruleNamed('Condition 2', group)
    expect(sev.hasAttribute('data-retired')).toBe(true)
    const field = controlIn(sev, 'field')
    expect(field.textContent).toContain('Severity')
    expect(
      byId(field.getAttribute('aria-describedby') ?? '').textContent.trim(),
    ).toBe(
      'Severity is no longer available. Choose another field or remove this condition.',
    )
    expect(
      sev.querySelector(':scope > [data-part="operator"]')?.textContent,
    ).toBe('is')
    expect(sev.querySelector(':scope > [data-part="value"]')?.textContent).toBe(
      'critical',
    )
    expect(status()).toBe('Saved filter opened. 1 condition needs attention.')
  })

  it('repairs by replacing the field: the operator is kept, the value cleared and required', async () => {
    const { exposed } = mountBuilder({
      props: { defaultExpression: SAVED_WITH_RETIRED },
    })
    const group = query('[data-part="group"][role="group"]')
    const sev = ruleNamed('Condition 2', group)
    await choose(controlIn(sev, 'field'), 'priority')
    const rule = exposed.draft.root.children[1]
    expect(rule?.kind === 'group' && rule.children[1]).toEqual({
      kind: 'rule',
      id: 'r-sev',
      field: 'priority',
      operator: 'is',
    })
    // Restore-time rules keep live display: value-required shows at once.
    expect(
      sev
        .querySelector(':scope > [data-part="value"] > [data-part="issue"]')
        ?.textContent.trim(),
    ).toBe(
      'Enter a value. To match an empty value, choose "is empty text" or "is missing".',
    )
    expect(sev.hasAttribute('data-retired')).toBe(false)
  })

  it('repairs by removing: focus moves to the remove button now in that position', async () => {
    const { exposed } = mountBuilder({
      props: { defaultExpression: SAVED_WITH_RETIRED },
    })
    const group = query('[data-part="group"][role="group"]')
    const remove = ruleNamed(
      'Condition 2',
      group,
    ).querySelector<HTMLButtonElement>('[data-part="remove"]')
    expect(remove?.getAttribute('aria-label')).toBe(
      'Remove condition 2: Severity is critical',
    )
    remove?.focus()
    remove?.click()
    await nextTick()
    await nextTick()
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Remove condition 2: Overdue is Yes',
    )
    expect(status()).toBe('Condition 2 removed.')
    expect(exposed.issues).toEqual([])
  })

  it('recovers focus after removing the last and the only items', async () => {
    mountBuilder({ props: { defaultExpression: SAVED_WITH_RETIRED } })
    const group = query('[data-part="group"][role="group"]')
    const last = ruleNamed(
      'Condition 3',
      group,
    ).querySelector<HTMLButtonElement>('[data-part="remove"]')
    last?.focus()
    last?.click()
    await nextTick()
    await nextTick()
    // No item at that position: the previous item's remove button.
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Remove condition 2: Severity is critical',
    )
    for (const name of ['Condition 2', 'Condition 1']) {
      const button = ruleNamed(name, group).querySelector<HTMLButtonElement>(
        '[data-part="remove"]',
      )
      button?.focus()
      button?.click()
      await nextTick()
      await nextTick()
    }
    // The group is now empty: its Add condition button.
    expect(document.activeElement).toBe(addRuleButton(group))
  })

  it('does not move focus when the removed item did not hold it', async () => {
    mountBuilder({ props: { defaultExpression: SAVED_WITH_RETIRED } })
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    const group = query('[data-part="group"][role="group"]')
    ruleNamed('Condition 1', group)
      .querySelector<HTMLButtonElement>('[data-part="remove"]')
      ?.click()
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(outside)
  })

  it('moves focus from a node that restore, reset or clear removes to the root Add condition button', async () => {
    const { exposed } = mountBuilder({
      props: { defaultExpression: SAVED_WITH_RETIRED },
    })
    const group = query('[data-part="group"][role="group"]')
    ruleNamed('Condition 3', group)
      .querySelector<HTMLButtonElement>('[data-part="remove"]')
      ?.focus()
    exposed.clear()
    await nextTick()
    await nextTick()
    const rootAdd = document.querySelectorAll('[data-part="add-rule"]')
    expect(document.activeElement).toBe(rootAdd[rootAdd.length - 1])
    expect(query('[data-part="empty"]').textContent).toBe(
      'No conditions. All issues match.',
    )
  })

  it.each(['clear', 'reset', 'restore', 'remove'] as const)(
    'leaves focus where the app moved it right after %s',
    async (action) => {
      const outside = document.createElement('button')
      document.body.append(outside)
      const { exposed } = mountBuilder()
      await addTextRule('title', 'crash')
      const remove = query('[data-part="rule"] [data-part="remove"]')
      remove.focus()
      if (action === 'clear') exposed.clear()
      else if (action === 'reset') exposed.reset()
      else if (action === 'restore') exposed.restore(VALID)
      else remove.click()
      // An app handler for the same click, such as closing a filter panel.
      outside.focus()
      await nextTick()
      await nextTick()
      expect(document.activeElement).toBe(outside)
    },
  )

  it('keeps focus on a surviving control whose editor remounts on reset', async () => {
    const { exposed } = mountBuilder({ props: { defaultExpression: VALID } })
    const rule = ruleNamed('Condition 1')
    const input = rule.querySelector<HTMLInputElement>('input')
    if (!input) throw new Error('Missing input')
    input.focus()
    await typeInto(input, 'crashes')
    exposed.reset()
    await nextTick()
    await nextTick()
    const after =
      ruleNamed('Condition 1').querySelector<HTMLInputElement>('input')
    expect(after?.value).toBe('crash')
    expect(document.activeElement).toBe(after)
  })

  it('changes nothing for malformed restore input', async () => {
    const { exposed } = mountBuilder({ props: { defaultExpression: VALID } })
    const before = exposed.draft
    expect(exposed.restore({ version: 2, root: {} })).toEqual({
      ok: false,
      reason: 'unsupported-version',
    })
    await nextTick()
    expect(exposed.draft).toBe(before)
    expect(status()).toBe('')
  })

  it('never mutates the schema or restore input', () => {
    const input = structuredClone(SAVED_WITH_RETIRED)
    const snapshot = structuredClone(input)
    const fields = structuredClone(FIELDS)
    const fieldsSnapshot = structuredClone(fields)
    const { exposed } = mountBuilder({ props: { fields } })
    exposed.restore(input, { apply: true })
    exposed.apply()
    expect(input).toEqual(snapshot)
    expect(fields).toEqual(fieldsSnapshot)
  })
})

describe('GhostQueryBuilder schema changes', () => {
  it('revalidates issues and appliedIssues when one entry of a reactive fields array is replaced', async () => {
    const fields = reactive<GhostQueryField[]>([...FIELDS])
    const { exposed } = mountBuilder({
      props: { fields, defaultExpression: VALID, applyDefault: true },
    })
    const applied = exposed.applied
    expect(exposed.revision).toBe(1)
    fields[0] = { id: 'title', label: 'Title', type: 'text', retired: true }
    await nextTick()
    expect(exposed.applied).toBe(applied)
    expect(exposed.appliedIssues.map((issue) => issue.code)).toEqual([
      'field-retired',
    ])
    expect(exposed.issues.map((issue) => issue.code)).toEqual(['field-retired'])
    // Schema-caused issues display at once.
    expect(ruleNamed('Condition 1').hasAttribute('data-retired')).toBe(true)
  })
})

describe('GhostQueryBuilder disabled and read-only', () => {
  it('disables every control while disabled and edits again once enabled', async () => {
    const disabled = ref(true)
    const Host = defineComponent({
      setup() {
        return () =>
          h(GhostQueryBuilder, {
            fields: FIELDS,
            defaultExpression: VALID,
            disabled: disabled.value,
            'aria-label': 'Issue filter',
          })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    cleanups.push(() => {
      wrapper.unmount()
    })
    const root = query('.ghost-query-builder')
    expect(root.hasAttribute('data-disabled')).toBe(true)
    const controls = root.querySelectorAll<
      HTMLButtonElement | HTMLInputElement
    >('button, input')
    expect(controls.length).toBeGreaterThan(0)
    for (const control of controls) expect(control.disabled).toBe(true)

    disabled.value = false
    await nextTick()
    addRuleButton().click()
    await nextTick()
    expect(root.querySelectorAll('[data-part="rule"]')).toHaveLength(3)
  })

  it('renders static text with no form controls while read-only', () => {
    mountBuilder({
      props: { defaultExpression: SAVED_WITH_RETIRED, readonly: true },
    })
    const root = query('.ghost-query-builder')
    expect(root.hasAttribute('data-readonly')).toBe(true)
    expect(
      root.querySelectorAll('button, input, [role="combobox"]'),
    ).toHaveLength(0)
    const group = query('[data-part="group"][role="group"]')
    const rule = ruleNamed('Condition 1', group)
    expect(
      [...rule.querySelectorAll('span')].map((span) => span.textContent),
    ).toEqual(['Priority', 'is', 'High'])
    expect(root.querySelector('[data-part="combinator"]')?.textContent).toBe(
      'All conditions (AND)',
    )
  })

  it('shows restore-time issues as text described by the condition while read-only', () => {
    mountBuilder({
      props: { defaultExpression: SAVED_WITH_RETIRED, readonly: true },
    })
    const group = query('[data-part="group"][role="group"]')
    const sev = ruleNamed('Condition 2', group)
    const issue = sev.querySelector('[data-part="issue"]')
    expect(issue?.textContent.trim()).toBe(
      'Severity is no longer available. Choose another field or remove this condition.',
    )
    expect(sev.getAttribute('aria-describedby')).toBe(issue?.id)
    expect(sev.hasAttribute('data-invalid')).toBe(true)
    expect(
      ruleNamed('Condition 1', group).hasAttribute('aria-describedby'),
    ).toBe(false)
  })

  it('lets disabled win over read-only', () => {
    mountBuilder({
      props: { defaultExpression: VALID, readonly: true, disabled: true },
    })
    const root = query('.ghost-query-builder')
    expect(root.hasAttribute('data-readonly')).toBe(false)
    expect(root.querySelector('[role="combobox"]')).not.toBeNull()
  })
})

describe('GhostQueryBuilder messages', () => {
  it('labels every NOT checkbox with the domain-neutral default', () => {
    const { wrapper } = mountBuilder({
      props: { defaultExpression: SAVED_WITH_RETIRED },
    })
    // The root group and the nested group each offer NOT; the checkbox is
    // labelled by its wrapping <label>, so the label text is its name.
    const labels = wrapper.findAll('label[data-part="not"]')
    expect(labels).toHaveLength(2)
    for (const label of labels) {
      expect(label.find('input[type="checkbox"]').exists()).toBe(true)
      expect(label.text()).toBe('NOT: exclude records that match this group')
    }
  })

  it('builds the same NOT heading whatever locale the runtime uses', async () => {
    // Turkish lowercases "I" to a dotless "ı", so a Turkish browser would not
    // match the text an English server rendered.
    vi.spyOn(String.prototype, 'toLocaleLowerCase').mockImplementation(
      function (this: string) {
        return this.replaceAll('I', 'ı').toLowerCase()
      },
    )
    mountBuilder({
      props: {
        messages: { combinatorAnd: 'Include every condition' },
      },
    })
    query('[data-part="add-group"]').click()
    await nextTick()
    query('[role="group"][data-part="group"] [data-part="not"] input').click()
    await nextTick()
    expect(document.body.textContent).toContain('NOT include every condition')
  })

  it('reads overrides when text is produced, so a locale change updates names', async () => {
    const messages = ref<Partial<GhostQueryBuilderMessages>>({
      ruleName: (index) => `Bedingung ${String(index)}`,
    })
    const Host = defineComponent({
      setup() {
        return () =>
          h(GhostQueryBuilder, {
            fields: FIELDS,
            defaultExpression: VALID,
            messages: messages.value,
            'aria-label': 'Filter',
          })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    cleanups.push(() => {
      wrapper.unmount()
    })
    expect(ruleNamed('Bedingung 1')).toBeTruthy()
    messages.value = {
      ruleName: (index) => `Condición ${String(index)}`,
      addRule: 'Añadir condición',
      announceAdded: 'Condición añadida.',
    }
    await nextTick()
    expect(ruleNamed('Condición 2')).toBeTruthy()
    const add = addRuleButton()
    expect(add.textContent.trim()).toBe('Añadir condición')
    add.click()
    await nextTick()
    expect(status()).toBe('Condición añadida.')
  })

  it('names the Remove button from removeRule and shows removeRuleLabel', async () => {
    const messages = ref<Partial<GhostQueryBuilderMessages>>({
      // An override written before removeRuleLabel existed still names the
      // button, beside the default short label.
      removeRule: (index, summary) =>
        `Remove filter ${String(index)} (${summary})`,
    })
    const Host = defineComponent({
      setup() {
        return () =>
          h(GhostQueryBuilder, {
            fields: FIELDS,
            defaultExpression: VALID,
            messages: messages.value,
            'aria-label': 'Filter',
          })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    cleanups.push(() => {
      wrapper.unmount()
    })
    const remove = (): Element | null =>
      ruleNamed('Condition 1').querySelector('[data-part="remove"]')
    expect(remove()?.textContent.trim()).toBe('Remove')
    expect(remove()?.getAttribute('aria-label')).toBe(
      'Remove filter 1 (Title contains crash)',
    )
    messages.value = {
      removeRule: (index) => `Entfernen: Bedingung ${String(index)}`,
      removeRuleLabel: 'Entfernen',
    }
    await nextTick()
    expect(remove()?.textContent.trim()).toBe('Entfernen')
    expect(remove()?.getAttribute('aria-label')).toBe('Entfernen: Bedingung 1')
  })
})

describe('GhostQueryBuilder value slot', () => {
  const PersonPicker = defineComponent({
    props: {
      modelValue: { type: String, default: '' },
      id: { type: String, required: true },
    },
    emits: ['update:modelValue', 'pending'],
    setup(props, { emit, attrs }) {
      return () =>
        h('input', {
          ...attrs,
          id: props.id,
          'data-test': 'person',
          value: props.modelValue,
          onInput: (event: Event) => {
            const text = (event.target as HTMLInputElement).value
            if (text.endsWith('…')) emit('pending', 'Pick a person.')
            else {
              emit('pending', null)
              emit('update:modelValue', text)
            }
          },
        })
    },
  })

  it('renders a custom editor with narrowed bindings, while other fields keep the built-in editor', async () => {
    const seen: GhostQueryValueSlotProps<Fields>[] = []
    const { exposed } = mountBuilder({
      props: { defaultExpression: VALID },
      slots: {
        value: (slot: GhostQueryValueSlotProps<Fields>) => {
          seen.push(slot)
          return slot.fieldId === 'assignee'
            ? h(PersonPicker, {
                ...slot.controlProps,
                modelValue: typeof slot.value === 'string' ? slot.value : '',
                'onUpdate:modelValue': (value: string) => {
                  slot.setValue(value)
                },
                onPending: (message: string | null) => {
                  slot.setPending(message)
                },
              })
            : h(slot.DefaultEditor)
        },
      },
    })
    // Title uses the default editor through the slot.
    const title =
      ruleNamed('Condition 1').querySelector<HTMLInputElement>('input')
    expect(title?.value).toBe('crash')
    expect(title?.id).toBe(seen[0]?.controlProps.id)
    expect(byId(title?.getAttribute('aria-labelledby') ?? '').textContent).toBe(
      'Value',
    )

    // Assignee isMissing takes no value, so the slot does not render for it.
    expect(document.querySelector('[data-test="person"]')).toBeNull()
    const assignee = ruleNamed('Condition 2')
    await choose(controlIn(assignee, 'operator'), 'equals')
    const picker = queryInput('[data-test="person"]')
    const binding = seen.at(-1)
    expect(binding?.fieldId).toBe('assignee')
    expect(binding?.fieldType).toBe('text')
    expect(binding?.fieldId === 'assignee' && binding.field.editor).toBe(
      'person',
    )

    await typeInto(picker, 'ana')
    expect(exposed.draft.root.children[1]).toMatchObject({ value: 'ana' })

    // Uncommitted text blocks Apply with the editor's message.
    await typeInto(picker, 'ana…')
    const blocked = exposed.apply()
    expect(blocked.ok).toBe(false)
    expect(!blocked.ok && blocked.issues).toEqual([
      expect.objectContaining({
        nodeId: 'r-assignee',
        code: 'value-pending',
        message: 'Pick a person.',
      }),
    ])
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(picker)
    expect(picker.getAttribute('aria-invalid')).toBe('true')

    await typeInto(picker, 'ana')
    expect(exposed.apply().ok).toBe(true)
  })

  it('drops the pending message of a custom editor that read-only rendering unmounts', async () => {
    const props = reactive({ defaultExpression: VALID, readonly: false })
    const { exposed } = mountBuilder({
      props,
      slots: {
        value: (slot: GhostQueryValueSlotProps<Fields>) =>
          h('button', {
            type: 'button',
            'data-test': 'half-typed',
            onClick: () => {
              slot.setPending('Pick a person.')
            },
          }),
      },
    })
    document
      .querySelector<HTMLButtonElement>('[data-test="half-typed"]')
      ?.click()
    expect(exposed.apply().ok).toBe(false)
    props.readonly = true
    await nextTick()
    expect(exposed.apply().ok).toBe(true)
  })

  it('still rejects an incompatible value from a custom editor on Apply', () => {
    const { exposed } = mountBuilder({
      props: { defaultExpression: VALID },
      slots: {
        value: (slot: GhostQueryValueSlotProps<Fields>) =>
          h('button', {
            type: 'button',
            'data-test': 'wrong',
            onClick: () => {
              // An untyped editor proposing a number for a text field.
              const untyped: { setValue(value: unknown): void } = slot
              untyped.setValue(42)
            },
          }),
      },
    })
    query('[data-test="wrong"]').click()
    const result = exposed.apply()
    expect(result.ok).toBe(false)
    expect(!result.ok && result.issues.map((issue) => issue.code)).toEqual([
      'value-invalid',
    ])
  })
})

describe('GhostQueryBuilder SSR and hydration', () => {
  const Page = defineComponent({
    props: {
      createId: {
        type: Function as PropType<(kind: 'rule' | 'group') => string>,
        default: undefined,
      },
      expression: { type: null as unknown as PropType<unknown>, default: null },
    },
    setup(props) {
      return () =>
        h('form', [
          h('h2', { id: 'filter-heading' }, 'Issue filter'),
          ...['one', 'two'].map((key) =>
            h(GhostQueryBuilder, {
              key,
              fields: FIELDS,
              defaultExpression: props.expression,
              createId: props.createId,
              'aria-labelledby': 'filter-heading',
              onApply: () => {
                throw new Error('setup must not emit')
              },
            }),
          ),
        ])
    },
  })

  it('hydrates restore-time issues and ids without warnings, events or focus', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const make = () => createSSRApp(Page, { expression: SAVED_WITH_RETIRED })
    host.innerHTML = await renderToString(make())
    const serverHtml = host.innerHTML
    expect(serverHtml).toContain(
      'Severity is no longer available. Choose another field or remove this condition.',
    )
    const client = make()
    const warnings: string[] = []
    client.config.warnHandler = (message) => {
      warnings.push(message)
    }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    client.mount(host)
    await nextTick()
    expect(warnings).toEqual([])
    expect(warn.mock.calls.flat().join(' ')).not.toContain('Hydration')
    expect(document.activeElement).toBe(document.body)
    const roots = host.querySelectorAll(
      '.ghost-query-builder[data-part="root"]',
    )
    expect(roots).toHaveLength(2)
    const ids = [...host.querySelectorAll('[id]')].map((element) => element.id)
    expect(new Set(ids).size).toBe(ids.length)
    client.unmount()
  })

  it('gives the bootstrap root the id "root" without calling createId', async () => {
    const createId = vi.fn(() => Math.random().toString(36))
    const host = document.createElement('div')
    document.body.append(host)
    const make = () => createSSRApp(Page, { createId })
    host.innerHTML = await renderToString(make())
    const client = make()
    const warnings: string[] = []
    client.config.warnHandler = (message) => {
      warnings.push(message)
    }
    const instance = client.mount(host)
    await nextTick()
    expect(warnings).toEqual([])
    expect(createId).not.toHaveBeenCalled()
    expect(instance.$el).toBeTruthy()
    const builders = host.querySelectorAll('[data-part="add-rule"]')
    expect(
      [...builders].every((button) => button.id.endsWith('-root-add-rule')),
    ).toBe(true)
    client.unmount()
  })
})

describe('GhostQueryBuilder development warnings while editing', () => {
  /** One field of every value type, so each default editor mounts. */
  const TYPED_FIELDS = defineQueryFields([
    { id: 'title', label: 'Title', type: 'text' },
    {
      id: 'priority',
      label: 'Priority',
      type: 'choice',
      options: [
        { value: 'low', label: 'Low' },
        { value: 'high', label: 'High' },
      ],
    },
    { id: 'overdue', label: 'Overdue', type: 'boolean' },
    { id: 'due', label: 'Due', type: 'date' },
    { id: 'estimate', label: 'Estimate', type: 'number' },
  ] as const)

  /** A field id of each type and an operator that is not the field's default. */
  const PICKS = [
    ['title', 'contains'],
    ['priority', 'isNot'],
    ['overdue', 'isMissing'],
    ['due', 'before'],
    ['estimate', 'lessThan'],
  ] as const

  /*
   * A new condition has no field, and a select bound to `undefined` mounts
   * uncontrolled. The app passes no `modelValue` at all, so a GHOST001 here
   * would name a switch it never made.
   */
  it('logs no warning when a new condition gets a field and operator of each type', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { exposed } = mountBuilder({ props: { fields: TYPED_FIELDS } })
    for (const [index, [field, operator]] of PICKS.entries()) {
      addRuleButton().click()
      await nextTick()
      await nextTick()
      const rule = ruleNamed(`Condition ${String(index + 1)}`)
      await choose(controlIn(rule, 'field'), field)
      await choose(controlIn(rule, 'operator'), operator)
    }
    expect(
      exposed.draft.root.children.map((node) =>
        node.kind === 'rule' ? [node.field, node.operator] : null,
      ),
    ).toEqual(PICKS.map((pick) => [...pick]))
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })

  it('logs no warning when a condition changes field across types', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { exposed } = mountBuilder({ props: { fields: TYPED_FIELDS } })
    addRuleButton().click()
    await nextTick()
    await nextTick()
    const rule = ruleNamed('Condition 1')
    for (const [field, operator] of PICKS) {
      await choose(controlIn(rule, 'field'), field)
      await choose(controlIn(rule, 'operator'), operator)
    }
    expect(exposed.draft.root.children[0]).toMatchObject({
      field: 'estimate',
      operator: 'lessThan',
    })
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })
})
