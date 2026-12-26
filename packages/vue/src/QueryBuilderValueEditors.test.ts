import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  shallowRef,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import { waitForFormResetDeferral } from './form-reset'
import GhostQueryBuilder from './GhostQueryBuilder.vue'
import type {
  GhostQueryApplyEvent,
  GhostQueryBuilderExposed,
  GhostQueryField,
} from './ghost-query-builder'
import { defineQueryFields } from './query-builder-model'

/*
 * The built-in choice, yes/no, number and date value editors
 * (docs/components/query-builder-spec.md §Operators and values, §Draft,
 * §Missing, empty, zero and false, §Incomplete date range, §Composition).
 * GhostQueryBuilder.test.ts covers the structure, the text editor and the
 * `value` slot; the model is covered by its own tests.
 */

const FIELDS = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
      { value: 'wontfix', label: "Won't fix", retired: true },
    ],
  },
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  { id: 'estimate', label: 'Estimate', type: 'number', min: 0, max: 100 },
  {
    id: 'dueDate',
    label: 'Due date',
    type: 'date',
    min: '2026-01-01',
    max: '2026-12-31',
  },
] as const)

type Exposed = GhostQueryBuilderExposed<readonly GhostQueryField[]>

const cleanups: (() => void)[] = []

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function rule(
  id: string,
  field: string,
  operator: string,
  value?: unknown,
): Record<string, unknown> {
  return value === undefined
    ? { kind: 'rule', id, field, operator }
    : { kind: 'rule', id, field, operator, value }
}

function expression(...children: Record<string, unknown>[]) {
  return {
    version: 1,
    root: {
      kind: 'group',
      id: 'g-root',
      combinator: 'and',
      not: false,
      children,
    },
  }
}

function mountBuilder(props: Record<string, unknown> = {}) {
  let counter = 0
  const builder = shallowRef<Exposed | null>(null)
  const emitted: GhostQueryApplyEvent<readonly GhostQueryField[]>[] = []
  const Host = defineComponent({
    setup() {
      return () =>
        h(GhostQueryBuilder, {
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
          ...props,
        })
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

async function settle(): Promise<void> {
  await nextTick()
  await nextTick()
}

function ruleNamed(name: string): HTMLElement {
  const found = [
    ...document.querySelectorAll<HTMLElement>('[data-part="rule"]'),
  ].find((element) => element.getAttribute('aria-label') === name)
  if (!found) throw new Error(`Missing rule ${name}`)
  return found
}

function within(scope: ParentNode, selector: string): HTMLElement {
  const element = scope.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Missing ${selector}`)
  return element
}

function inputIn(scope: ParentNode, selector: string): HTMLInputElement {
  const element = scope.querySelector(selector)
  if (!(element instanceof HTMLInputElement))
    throw new Error(`Missing input ${selector}`)
  return element
}

function trigger(scope: HTMLElement, part: string): HTMLElement {
  return within(scope, `[data-part="${part}"] [role="combobox"]`)
}

function listboxOf(control: HTMLElement): HTMLElement {
  const listbox = document.getElementById(
    control.getAttribute('aria-controls') ?? '',
  )
  if (!listbox) throw new Error('Missing listbox')
  return listbox
}

async function open(control: HTMLElement): Promise<HTMLElement> {
  control.click()
  await settle()
  return listboxOf(control)
}

async function choose(control: HTMLElement, value: string): Promise<void> {
  const listbox = await open(control)
  within(listbox, `[role="option"][data-value="${value}"]`).click()
  await settle()
}

async function close(control: HTMLElement): Promise<void> {
  control.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  )
  await settle()
}

function optionTexts(listbox: HTMLElement): string[] {
  return [...listbox.querySelectorAll('[role="option"]')].map((option) =>
    option.textContent.trim(),
  )
}

/** Types into an input and commits it on blur, as a user leaving it does. */
async function typeAndBlur(input: HTMLInputElement, text: string) {
  input.focus()
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  input.dispatchEvent(new FocusEvent('blur'))
  input.blur()
  await settle()
}

/** Adds a condition to the root and picks its field and operator. */
async function addRule(field: string, operator?: string): Promise<HTMLElement> {
  const buttons = document.querySelectorAll<HTMLButtonElement>(
    '[data-part="add-rule"]',
  )
  buttons[buttons.length - 1]?.click()
  await settle()
  const rules = document.querySelectorAll<HTMLElement>(
    '[data-depth="2"][data-part="rule"]',
  )
  const added = rules[rules.length - 1]
  if (!added) throw new Error('Missing new rule')
  await choose(trigger(added, 'field'), field)
  if (operator !== undefined) await choose(trigger(added, 'operator'), operator)
  return added
}

function draftValue(exposed: Exposed, index = 0): unknown {
  const node = exposed.draft.root.children[index]
  if (node?.kind !== 'rule') throw new Error('Missing draft rule')
  return 'value' in node ? node.value : 'absent'
}

describe('query builder value editors: compatible operators', () => {
  it('offers only the operators of each field type', async () => {
    mountBuilder()
    const expected: Record<string, string[]> = {
      status: [
        'is',
        'is not',
        'is any of',
        'is none of',
        'is missing',
        'is present',
      ],
      overdue: ['is', 'is missing', 'is present'],
      estimate: [
        'equals',
        'does not equal',
        'is less than',
        'is at most',
        'is greater than',
        'is at least',
        'is between',
        'is missing',
        'is present',
      ],
      dueDate: [
        'is on',
        'is before',
        'is after',
        'is between',
        'is missing',
        'is present',
      ],
    }
    for (const [field, operators] of Object.entries(expected)) {
      const added = await addRule(field)
      const operator = trigger(added, 'operator')
      const listbox = await open(operator)
      expect(optionTexts(listbox)).toEqual(operators)
      await close(operator)
    }
  })

  it('renders no value editor for a valueless operator and drops the value', async () => {
    const { exposed } = mountBuilder({
      defaultExpression: expression(rule('r-1', 'estimate', 'equals', 0)),
    })
    const condition = ruleNamed('Condition 1')
    expect(within(condition, '[role="spinbutton"]')).toBeTruthy()
    await choose(trigger(condition, 'operator'), 'isMissing')
    expect(condition.querySelector(':scope > [data-part="value"]')).toBeNull()
    expect(draftValue(exposed)).toBe('absent')
  })
})

describe('query builder value editors: choice', () => {
  it('offers active options only and stores the picked value', async () => {
    const { exposed } = mountBuilder()
    const added = await addRule('status')
    const value = trigger(added, 'value')
    expect(value.getAttribute('aria-labelledby')).toBe(
      within(added, '[data-part="value"] > [data-part="label"]').id,
    )
    const listbox = await open(value)
    expect(optionTexts(listbox)).toEqual(['Open', 'Closed'])
    within(listbox, '[data-value="closed"]').click()
    await settle()
    expect(draftValue(exposed)).toBe('closed')
    expect(value.textContent).toContain('Closed')
  })

  it('switches to a multiple select for isAnyOf, keeps [] while empty and de-duplicates on Apply', async () => {
    const { exposed, emitted } = mountBuilder()
    const added = await addRule('status', 'isAnyOf')
    const value = trigger(added, 'value')
    const listbox = await open(value)
    expect(listbox.getAttribute('aria-multiselectable')).toBe('true')
    within(listbox, '[data-value="open"]').click()
    await settle()
    within(listbox, '[data-value="closed"]').click()
    await settle()
    expect(draftValue(exposed)).toEqual(['open', 'closed'])
    within(listbox, '[data-value="open"]').click()
    await settle()
    within(listbox, '[data-value="closed"]').click()
    await settle()
    expect(draftValue(exposed)).toEqual([])
    const failed = exposed.apply()
    expect(failed.ok).toBe(false)
    expect(failed.ok ? [] : failed.issues.map((issue) => issue.code)).toEqual([
      'value-required',
    ])

    exposed.restore(
      expression(rule('r-1', 'status', 'isAnyOf', ['open', 'open'])),
      { apply: true },
    )
    expect(emitted.at(-1)?.expression.root.children[0]).toMatchObject({
      value: ['open'],
    })
  })

  it('keeps a stored retired option selected, reports it and does not offer it again', async () => {
    const { exposed } = mountBuilder({
      defaultExpression: expression(rule('r-1', 'status', 'is', 'wontfix')),
    })
    await settle()
    const condition = ruleNamed('Condition 1')
    const value = trigger(condition, 'value')
    expect(value.textContent).toContain("Won't fix")
    expect(value.getAttribute('aria-invalid')).toBe('true')
    expect(
      document.getElementById(value.getAttribute('aria-describedby') ?? '')
        ?.textContent,
    ).toContain("Won't fix is no longer an option.")
    const listbox = await open(value)
    const retired = within(listbox, '[data-value="wontfix"]')
    expect(retired.getAttribute('aria-disabled')).toBe('true')
    within(listbox, '[data-value="open"]').click()
    await settle()
    expect(draftValue(exposed)).toBe('open')
    expect(exposed.issues).toEqual([])
  })
})

describe('query builder value editors: choices the app loads later', () => {
  const peopleFields = (...options: { value: string; label: string }[]) =>
    defineQueryFields([
      {
        id: 'assignee',
        label: 'Assignee',
        type: 'choice',
        partialOptions: true,
        options,
      },
    ])

  it('shows an unlisted value as stored, then its label once the option arrives', async () => {
    const props = reactive({
      fields: peopleFields(),
      defaultExpression: expression(rule('r-1', 'assignee', 'is', 'u-1')),
      applyDefault: true,
    })
    const { exposed, emitted } = mountBuilder(props)
    await settle()
    const condition = ruleNamed('Condition 1')
    const value = trigger(condition, 'value')
    const remove = within(condition, '[data-part="remove"]')
    expect(value.textContent.trim()).toBe('u-1')
    expect(value.getAttribute('aria-invalid')).not.toBe('true')
    expect(remove.getAttribute('aria-label')).toBe(
      'Remove condition 1: Assignee is u-1',
    )
    const { draft, applied } = exposed
    value.focus()

    props.fields = peopleFields({ value: 'u-1', label: 'Ana Ruiz' })
    await settle()
    // The same trigger keeps focus, so nothing remounted.
    expect(document.activeElement).toBe(value)
    expect(trigger(condition, 'value')).toBe(value)
    expect(value.textContent.trim()).toBe('Ana Ruiz')
    expect(remove.getAttribute('aria-label')).toBe(
      'Remove condition 1: Assignee is Ana Ruiz',
    )
    expect(exposed.draft).toBe(draft)
    expect(exposed.applied).toBe(applied)
    expect(emitted).toHaveLength(0)
  })

  it('offers an unlisted value while it is selected, as a choice like any other', async () => {
    const { exposed } = mountBuilder({
      fields: peopleFields({ value: 'u-2', label: 'Ben' }),
      defaultExpression: expression(rule('r-1', 'assignee', 'is', 'u-1')),
    })
    await settle()
    const value = trigger(ruleNamed('Condition 1'), 'value')
    const listbox = await open(value)
    expect(optionTexts(listbox)).toEqual(['u-1', 'Ben'])
    expect(
      within(listbox, '[data-value="u-1"]').getAttribute('aria-disabled'),
    ).not.toBe('true')
    within(listbox, '[data-value="u-2"]').click()
    await settle()
    expect(draftValue(exposed)).toBe('u-2')
    expect(optionTexts(await open(value))).toEqual(['Ben'])
  })

  it('labels each value of a list as its option arrives', async () => {
    const props = reactive({
      fields: peopleFields({ value: 'u-2', label: 'Ben' }),
      defaultExpression: expression(
        rule('r-1', 'assignee', 'isAnyOf', ['u-1', 'u-2']),
      ),
      readonly: false,
    })
    const { exposed } = mountBuilder(props)
    await settle()
    const remove = () =>
      within(ruleNamed('Condition 1'), '[data-part="remove"]').getAttribute(
        'aria-label',
      )
    expect(remove()).toBe('Remove condition 1: Assignee is any of u-1, Ben')
    props.fields = peopleFields(
      { value: 'u-1', label: 'Ana Ruiz' },
      { value: 'u-2', label: 'Ben' },
    )
    await settle()
    expect(remove()).toBe(
      'Remove condition 1: Assignee is any of Ana Ruiz, Ben',
    )
    expect(exposed.apply().ok).toBe(true)
    props.readonly = true
    await settle()
    expect(ruleNamed('Condition 1').textContent).toContain('Ana Ruiz, Ben')
  })
})

describe('query builder value editors: yes/no', () => {
  it('has no selection until picked, and No stores false as an ordinary value', async () => {
    const { exposed, emitted } = mountBuilder()
    const added = await addRule('overdue')
    const group = within(added, '[role="radiogroup"]')
    const radios = [
      ...group.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
    ]
    expect(radios.map((radio) => radio.checked)).toEqual([false, false])
    expect(group.textContent).toContain('Yes')
    expect(group.textContent).toContain('No')
    expect(draftValue(exposed)).toBe('absent')

    // A failed Apply focuses the first radio of the invalid group.
    exposed.apply()
    await settle()
    expect(document.activeElement).toBe(radios[0])
    expect(group.getAttribute('aria-invalid')).toBe('true')

    radios[1]?.click()
    await settle()
    expect(draftValue(exposed)).toBe(false)
    expect(exposed.apply().ok).toBe(true)
    expect(emitted.at(-1)?.expression.root.children[0]).toMatchObject({
      operator: 'is',
      value: false,
    })
  })

  it('shows a restored false as No, distinct from isMissing', () => {
    mountBuilder({
      defaultExpression: expression(
        rule('r-1', 'overdue', 'is', false),
        rule('r-2', 'overdue', 'isMissing'),
      ),
    })
    const radios = ruleNamed('Condition 1').querySelectorAll<HTMLInputElement>(
      'input[type="radio"]',
    )
    expect([...radios].map((radio) => radio.checked)).toEqual([false, true])
    expect(
      ruleNamed('Condition 2').querySelector('[role="radiogroup"]'),
    ).toBeNull()
  })
})

describe('query builder value editors: number', () => {
  it('stores 0 as a value and removes the value when the input is cleared', async () => {
    const { exposed } = mountBuilder()
    const added = await addRule('estimate')
    const input = inputIn(added, '[role="spinbutton"]')
    expect(input.getAttribute('aria-valuemin')).toBe('0')
    expect(input.getAttribute('aria-valuemax')).toBe('100')
    await typeAndBlur(input, '0')
    expect(draftValue(exposed)).toBe(0)
    await typeAndBlur(input, '')
    expect(draftValue(exposed)).toBe('absent')
    const result = exposed.apply()
    expect(result.ok ? [] : result.issues.map((issue) => issue.code)).toEqual([
      'value-required',
    ])
  })

  it('steps with Arrow Up (GhostNumberInput keys)', async () => {
    const { exposed } = mountBuilder()
    const added = await addRule('estimate')
    const input = inputIn(added, '[role="spinbutton"]')
    input.focus()
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    )
    await settle()
    const stepped = draftValue(exposed)
    expect(typeof stepped).toBe('number')
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    )
    await settle()
    expect(draftValue(exposed)).toBe(Number(stepped) - 1)
  })

  it('edits a range with From and To inputs and blocks Apply on a half range', async () => {
    const { exposed, emitted } = mountBuilder({
      defaultExpression: expression(rule('r-1', 'estimate', 'equals', 5)),
      applyDefault: true,
    })
    const condition = ruleNamed('Condition 1')
    await choose(trigger(condition, 'operator'), 'between')
    const range = within(condition, '[data-part="value"] [role="group"]')
    expect(range.getAttribute('aria-labelledby')).toBe(
      within(condition, '[data-part="value"] > [data-part="label"]').id,
    )
    const [from, to] = [
      ...range.querySelectorAll<HTMLInputElement>('[role="spinbutton"]'),
    ]
    if (!from || !to) throw new Error('Missing range inputs')
    const nameOf = (input: HTMLElement) =>
      document.getElementById(input.getAttribute('aria-labelledby') ?? '')
        ?.textContent
    expect([nameOf(from), nameOf(to)]).toEqual(['From', 'To'])
    // The single value does not fit `between`: kept, shown empty.
    expect(from.value).toBe('')

    await typeAndBlur(from, '0')
    expect(draftValue(exposed)).toEqual({ min: 0, max: null })
    const failed = exposed.apply()
    expect(failed.ok ? [] : failed.issues.map((issue) => issue.code)).toEqual([
      'value-incomplete',
    ])
    await settle()
    // The missing end gets focus, and both ends carry the issue.
    expect(document.activeElement).toBe(to)
    expect(to.getAttribute('aria-invalid')).toBe('true')
    expect(from.getAttribute('aria-invalid')).toBe('true')
    expect(exposed.revision).toBe(1)
    expect(emitted).toHaveLength(0)

    await typeAndBlur(to, '8')
    expect(exposed.apply().ok).toBe(true)
    expect(emitted.at(-1)?.expression.root.children[0]).toMatchObject({
      operator: 'between',
      value: { min: 0, max: 8 },
    })

    await typeAndBlur(from, '')
    await typeAndBlur(to, '')
    expect(draftValue(exposed)).toBe('absent')
  })
})

describe('query builder value editors: date', () => {
  it('stores a typed date as an ISO string and keeps the field bounds', async () => {
    const { exposed } = mountBuilder()
    const added = await addRule('dueDate')
    const input = inputIn(added, '[data-part="value"] input')
    expect(input.getAttribute('aria-labelledby')).toBe(
      within(added, '[data-part="value"] > [data-part="label"]').id,
    )
    await typeAndBlur(input, '2026-12-01')
    expect(draftValue(exposed)).toBe('2026-12-01')
    await typeAndBlur(input, '')
    expect(draftValue(exposed)).toBe('absent')
  })

  it('reports uncommitted text as pending and clears it once committed', async () => {
    const { exposed } = mountBuilder()
    const added = await addRule('dueDate')
    const input = inputIn(added, '[data-part="value"] input')
    await typeAndBlur(input, '2026-13-45')
    expect(draftValue(exposed)).toBe('absent')
    const failed = exposed.apply()
    expect(failed.ok ? [] : failed.issues.map((issue) => issue.code)).toEqual([
      'value-pending',
    ])
    await settle()
    expect(document.activeElement).toBe(input)
    await typeAndBlur(input, '2026-12-01')
    expect(exposed.issues).toEqual([])
    expect(exposed.apply().ok).toBe(true)
  })

  it('blocks Apply on an incomplete range, keeps the applied expression and focuses To', async () => {
    const saved = expression(rule('r-1', 'title', 'contains', 'crash'))
    const { exposed, emitted } = mountBuilder({
      defaultExpression: saved,
      applyDefault: true,
    })
    const added = await addRule('dueDate', 'between')
    const range = within(added, '[data-part="value"] [role="group"]')
    const [from, to] = [
      ...range.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])'),
    ]
    if (!from || !to) throw new Error('Missing range inputs')
    await typeAndBlur(from, '2026-12-01')
    expect(draftValue(exposed, 1)).toEqual({ start: '2026-12-01', end: null })

    const failed = exposed.apply()
    expect(failed.ok ? [] : failed.issues).toMatchObject([
      { code: 'value-incomplete', message: 'Enter both dates.' },
    ])
    await settle()
    expect(document.activeElement).toBe(to)
    expect(exposed.revision).toBe(1)
    expect(JSON.stringify(exposed.applied)).toBe(JSON.stringify(saved))
    expect(emitted).toHaveLength(0)

    // A start after the end is stored and reports range-order.
    await typeAndBlur(to, '2026-11-15')
    expect(draftValue(exposed, 1)).toEqual({
      start: '2026-12-01',
      end: '2026-11-15',
    })
    expect(exposed.issues.map((issue) => issue.code)).toEqual(['range-order'])

    await typeAndBlur(to, '2026-12-15')
    expect(exposed.apply().ok).toBe(true)
    expect(emitted.at(-1)?.expression.root.children[1]).toMatchObject({
      operator: 'between',
      value: { start: '2026-12-01', end: '2026-12-15' },
    })
  })

  it('focuses the range input that holds uncommitted text on a failed Apply', async () => {
    const { exposed } = mountBuilder({
      defaultExpression: expression(
        rule('r-1', 'dueDate', 'between', { start: '2026-12-01', end: null }),
      ),
    })
    const [, to] = [
      ...ruleNamed('Condition 1').querySelectorAll<HTMLInputElement>(
        '[data-part="value"] input:not([type="hidden"])',
      ),
    ]
    if (!to) throw new Error('Missing To input')
    await typeAndBlur(to, '2026-12')
    const failed = exposed.apply()
    expect(failed.ok ? [] : failed.issues.map((issue) => issue.code)).toEqual([
      'value-pending',
    ])
    await settle()
    expect(document.activeElement).toBe(to)
  })

  it('shows a restored half range and a restored complete range', () => {
    mountBuilder({
      defaultExpression: expression(
        rule('r-1', 'dueDate', 'between', { start: '2026-12-01', end: null }),
        rule('r-2', 'dueDate', 'between', {
          start: '2026-12-01',
          end: '2026-12-15',
        }),
      ),
    })
    const values = (name: string) =>
      [
        ...ruleNamed(name).querySelectorAll<HTMLInputElement>(
          '[data-part="value"] input:not([type="hidden"])',
        ),
      ].map((input) => input.value)
    expect(values('Condition 1')).toEqual(['2026-12-01', ''])
    expect(values('Condition 2')).toEqual(['2026-12-01', '2026-12-15'])
  })

  it('drops pending text when read-only rendering unmounts the editor', async () => {
    const props = reactive({
      readonly: false,
      defaultExpression: expression(rule('r-1', 'dueDate', 'on', '2026-12-01')),
    })
    const { exposed } = mountBuilder(props)
    const input = () =>
      inputIn(ruleNamed('Condition 1'), '[data-part="value"] input')
    await typeAndBlur(input(), '2026-1')
    expect(exposed.issues.map((issue) => issue.code)).toEqual(['value-pending'])

    props.readonly = true
    await settle()
    expect(exposed.issues).toEqual([])

    // The remounted editor shows the kept date, so Apply must accept it.
    props.readonly = false
    await settle()
    expect(input().value).toBe('2026-12-01')
    expect(exposed.apply().ok).toBe(true)
  })

  it('drops pending text without warnings when its condition is removed', async () => {
    const { exposed } = mountBuilder()
    const added = await addRule('dueDate')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const input = inputIn(added, '[data-part="value"] input')
    await typeAndBlur(input, '2026-1')
    expect(exposed.issues.map((issue) => issue.code)).toEqual(['value-pending'])
    within(added, '[data-part="remove"]').click()
    await settle()
    expect(exposed.issues).toEqual([])
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('query builder value editors: lists on a record', () => {
  const labelFields = defineQueryFields([
    {
      id: 'labels',
      label: 'Labels',
      type: 'choice',
      options: [
        { value: 'bug', label: 'Bug' },
        { value: 'ui', label: 'UI' },
        { value: 'api', label: 'API' },
      ],
      operators: ['includesAny', 'includesAll', 'includesNone', 'isMissing'],
    },
  ])

  it('uses one multiple select for all three operators', async () => {
    const { exposed } = mountBuilder({ fields: labelFields })
    const added = await addRule('labels')
    const operator = trigger(added, 'operator')
    const value = trigger(added, 'value')
    expect(optionTexts(await open(operator))).toEqual([
      'includes any of',
      'includes all of',
      'includes none of',
      'is missing',
    ])
    await close(operator)

    const listbox = await open(value)
    expect(listbox.getAttribute('aria-multiselectable')).toBe('true')
    for (const id of ['bug', 'api']) {
      within(listbox, `[data-value="${id}"]`).click()
      await settle()
    }
    await close(value)
    expect(draftValue(exposed)).toEqual(['bug', 'api'])

    await choose(operator, 'includesNone')
    // The same select, with the same selection.
    expect(trigger(added, 'value')).toBe(value)
    expect(draftValue(exposed)).toEqual(['bug', 'api'])
    expect(added.querySelector('[data-part="value-text"]')).toBeNull()
    expect(
      within(added, '[data-part="remove"]').getAttribute('aria-label'),
    ).toBe('Remove condition 1: Labels includes none of Bug, API')
    expect(exposed.apply().ok).toBe(true)
  })
})

describe('query builder value editors: period', () => {
  const dueFields = (extra: Partial<GhostQueryField> = {}) =>
    [
      {
        id: 'due',
        label: 'Due',
        type: 'date',
        operators: ['on', 'during'],
        periods: ['today', 'last7Days', 'thisWeek'],
        ...extra,
      },
    ] as unknown as readonly GhostQueryField[]

  it('offers the listed periods in a labelled select that starts empty', async () => {
    const { exposed } = mountBuilder({ fields: dueFields() })
    const added = await addRule('due', 'during')
    expect(trigger(added, 'operator').textContent.trim()).toBe('is within')
    const value = trigger(added, 'value')
    expect(value.getAttribute('aria-labelledby')).toBe(
      within(added, '[data-part="value"] > [data-part="label"]').id,
    )
    expect(value.textContent.trim()).toBe('')
    expect(exposed.apply().ok).toBe(false)
    await settle()
    expect(document.activeElement).toBe(value)
    expect(value.getAttribute('aria-invalid')).toBe('true')

    expect(optionTexts(await open(value))).toEqual([
      'today',
      'the last 7 days',
      'this week',
    ])
    await close(value)
    await choose(value, 'last7Days')
    expect(draftValue(exposed)).toBe('last7Days')
    expect(value.textContent.trim()).toBe('the last 7 days')
    expect(
      within(added, '[data-part="remove"]').getAttribute('aria-label'),
    ).toBe('Remove condition 1: Due is within the last 7 days')
    expect(exposed.apply().ok).toBe(true)
  })

  it('swaps the editor and clears the value when the operator changes', async () => {
    const { exposed } = mountBuilder({ fields: dueFields() })
    const added = await addRule('due', 'on')
    await typeAndBlur(inputIn(added, '[data-part="value"] input'), '2026-13-45')
    await choose(trigger(added, 'operator'), 'during')
    expect(draftValue(exposed)).toBe('absent')
    // The half-typed date went with its editor and blocks nothing.
    await choose(trigger(added, 'value'), 'today')
    expect(exposed.apply().ok).toBe(true)
    await choose(trigger(added, 'operator'), 'on')
    expect(draftValue(exposed)).toBe('absent')
    expect(inputIn(added, '[data-part="value"] input').value).toBe('')
  })

  it('keeps a saved period that the field no longer offers until it changes', async () => {
    const { exposed } = mountBuilder({
      fields: dueFields(),
      defaultExpression: expression(rule('r-1', 'due', 'during', 'lastYear')),
    })
    await settle()
    const value = trigger(ruleNamed('Condition 1'), 'value')
    expect(value.textContent.trim()).toBe('last year')
    expect(exposed.issues).toEqual([])
    expect(optionTexts(await open(value))).toEqual([
      'last year',
      'today',
      'the last 7 days',
      'this week',
    ])
    await close(value)
    await choose(value, 'today')
    expect(optionTexts(await open(value))).not.toContain('last year')
  })

  it('prints a restored value that is no period next to an empty select', async () => {
    mountBuilder({
      fields: dueFields(),
      defaultExpression: expression(rule('r-1', 'due', 'during', 'someday')),
    })
    await settle()
    const condition = ruleNamed('Condition 1')
    const value = trigger(condition, 'value')
    const stored = within(condition, '[data-part="value-text"]')
    expect(value.textContent.trim()).toBe('')
    expect(stored.textContent).toBe('someday')
    expect(value.getAttribute('aria-describedby')).toContain(stored.id)
  })

  it('takes its texts from messages, and prints them when read-only', async () => {
    mountBuilder({
      fields: dueFields(),
      readonly: true,
      messages: {
        value: (value: unknown) => `period:${String(value)}`,
      },
      defaultExpression: expression(rule('r-1', 'due', 'during', 'today')),
    })
    await settle()
    expect(ruleNamed('Condition 1').textContent).toContain('period:today')
  })
})

describe('query builder value editors: missing, empty, zero and false', () => {
  it('keeps every value distinct through Apply and a save/restore round trip', async () => {
    const saved = expression(
      rule('r-missing', 'title', 'isMissing'),
      rule('r-empty', 'title', 'isEmpty'),
      rule('r-zero', 'estimate', 'equals', 0),
      rule('r-false', 'overdue', 'is', false),
      rule('r-choice', 'status', 'isAnyOf', ['open']),
      rule('r-date', 'dueDate', 'on', '2026-12-01'),
    )
    const first = mountBuilder({ defaultExpression: saved })
    const applied = first.exposed.apply()
    expect(applied.ok).toBe(true)
    const text = JSON.stringify(first.exposed.applied)
    expect(text).toBe(JSON.stringify(saved))

    const second = mountBuilder()
    const restored = second.exposed.restore(JSON.parse(text), { apply: true })
    expect(restored).toEqual({ ok: true, issues: [], applied: true })
    expect(JSON.stringify(second.exposed.applied)).toBe(text)
    await settle()
    // The editors show what was saved: 0 in the number input, No checked.
    const zero = document.querySelectorAll<HTMLInputElement>(
      '[role="spinbutton"]',
    )
    expect([...zero].map((input) => input.value)).toEqual(['0', '0'])
    expect(second.exposed.dirty).toBe(false)
  })
})

describe('query builder value editors: development warnings', () => {
  it('picks a first choice and yes/no value without a controlled-state warning', async () => {
    const { exposed } = mountBuilder()
    const status = await addRule('status')
    const overdue = await addRule('overdue')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    await choose(trigger(status, 'value'), 'open')
    inputIn(overdue, 'input[type="radio"]').click()
    await settle()
    expect(draftValue(exposed, 0)).toBe('open')
    expect(draftValue(exposed, 1)).toBe(true)
    // A normalization the editor did not propose reseeds it.
    exposed.restore(expression(rule('r-1', 'status', 'is', 'closed')), {
      apply: true,
    })
    await settle()
    expect(trigger(ruleNamed('Condition 1'), 'value').textContent).toContain(
      'Closed',
    )
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('query builder value editors: retained values they cannot show', () => {
  it('prints a restored malformed value next to the editor and describes the control with it', async () => {
    const { exposed } = mountBuilder({
      defaultExpression: expression(
        rule('r-1', 'dueDate', 'on', '2026-02-30'),
        rule('r-2', 'estimate', 'equals', 'abc'),
        rule('r-3', 'overdue', 'is', 'yes'),
      ),
    })
    await settle()
    const date = ruleNamed('Condition 1')
    const stored = within(date, '[data-part="value-text"]')
    expect(stored.textContent).toBe('2026-02-30')
    const input = inputIn(date, '[data-part="value"] input')
    expect(input.value).toBe('')
    expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(
      stored.id,
    )
    expect(
      within(ruleNamed('Condition 2'), '[data-part="value-text"]').textContent,
    ).toBe('"abc"')
    const yesNo = ruleNamed('Condition 3')
    expect(within(yesNo, '[data-part="value-text"]').textContent).toBe('"yes"')
    expect(
      within(yesNo, '[role="radiogroup"]')
        .getAttribute('aria-describedby')
        ?.split(' '),
    ).toContain(within(yesNo, '[data-part="value-text"]').id)
    expect(exposed.issues.map((issue) => issue.code)).toEqual([
      'value-invalid',
      'value-invalid',
      'value-invalid',
    ])

    // The first edit replaces the retained value and its text.
    await typeAndBlur(input, '2026-02-28')
    expect(draftValue(exposed)).toBe('2026-02-28')
    expect(date.querySelector('[data-part="value-text"]')).toBeNull()
  })

  it('prints a value kept across an operator change until it is replaced', async () => {
    mountBuilder({
      defaultExpression: expression(rule('r-1', 'estimate', 'equals', 5)),
    })
    const condition = ruleNamed('Condition 1')
    expect(condition.querySelector('[data-part="value-text"]')).toBeNull()
    await choose(trigger(condition, 'operator'), 'between')
    expect(within(condition, '[data-part="value-text"]').textContent).toBe('5')
  })
})

describe('query builder value editors: native form reset', () => {
  function mountInForm(defaultExpression: unknown) {
    const builder = shallowRef<Exposed | null>(null)
    const Host = defineComponent({
      setup() {
        return () =>
          h('form', [
            h(GhostQueryBuilder, {
              ref: builder,
              fields: FIELDS,
              defaultExpression,
              'aria-label': 'Issue filter',
            }),
          ])
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    cleanups.push(() => {
      wrapper.unmount()
    })
    const exposed = builder.value
    if (!exposed) throw new Error('Missing template ref')
    return { exposed, form: within(document, 'form') }
  }

  it('keeps yes/no and choice controls showing the draft after a form reset', async () => {
    const { exposed, form } = mountInForm(
      expression(
        rule('r-1', 'overdue', 'is', true),
        rule('r-2', 'status', 'is', 'open'),
        rule('r-3', 'estimate', 'equals', 0),
        rule('r-4', 'title', 'contains', 'crash'),
      ),
    )
    const yesNo = ruleNamed('Condition 1')
    inputIn(yesNo, 'input[value="false"]').click()
    await settle()
    await choose(trigger(ruleNamed('Condition 2'), 'value'), 'closed')
    expect(draftValue(exposed, 0)).toBe(false)
    expect(draftValue(exposed, 1)).toBe('closed')

    if (!(form instanceof HTMLFormElement)) throw new Error('Missing form')
    form.reset()
    await waitForFormResetDeferral()
    await settle()

    // The draft is unchanged, and the controls show it again.
    expect(draftValue(exposed, 0)).toBe(false)
    expect(draftValue(exposed, 1)).toBe('closed')
    const radios = ruleNamed('Condition 1').querySelectorAll<HTMLInputElement>(
      'input[type="radio"]',
    )
    expect([...radios].map((radio) => radio.checked)).toEqual([false, true])
    expect(trigger(ruleNamed('Condition 2'), 'value').textContent).toContain(
      'Closed',
    )
    // Controlled editors are not cleared by the reset either.
    expect(draftValue(exposed, 2)).toBe(0)
    expect(draftValue(exposed, 3)).toBe('crash')
    expect(inputIn(ruleNamed('Condition 3'), '[role="spinbutton"]').value).toBe(
      '0',
    )
    expect(
      inputIn(ruleNamed('Condition 4'), '[data-part="value"] input').value,
    ).toBe('crash')
  })

  it('keeps focus on the same yes/no radio or calendar button when the editors remount', async () => {
    mountInForm(
      expression(
        rule('r-1', 'overdue', 'is', true),
        rule('r-2', 'dueDate', 'on', '2026-12-01'),
      ),
    )
    const form = within(document, 'form')
    if (!(form instanceof HTMLFormElement)) throw new Error('Missing form')
    const reset = async () => {
      form.reset()
      await waitForFormResetDeferral()
      await settle()
    }

    const no = inputIn(ruleNamed('Condition 1'), 'input[value="false"]')
    no.click()
    no.focus()
    await settle()
    await reset()
    const remounted = inputIn(ruleNamed('Condition 1'), 'input[value="false"]')
    expect(remounted).not.toBe(no)
    expect(document.activeElement).toBe(remounted)

    within(
      ruleNamed('Condition 2'),
      '[data-part="value"] button[aria-haspopup="dialog"]',
    ).focus()
    await reset()
    expect(document.activeElement).toBe(
      within(
        ruleNamed('Condition 2'),
        '[data-part="value"] button[aria-haspopup="dialog"]',
      ),
    )
  })

  it('leaves the draft and controls alone when the reset is canceled', async () => {
    const { exposed, form } = mountInForm(
      expression(rule('r-1', 'overdue', 'is', true)),
    )
    inputIn(ruleNamed('Condition 1'), 'input[value="false"]').click()
    await settle()
    if (!(form instanceof HTMLFormElement)) throw new Error('Missing form')
    form.addEventListener('reset', (event) => {
      event.preventDefault()
    })
    form.reset()
    await waitForFormResetDeferral()
    await settle()
    expect(draftValue(exposed, 0)).toBe(false)
    expect(
      inputIn(ruleNamed('Condition 1'), 'input[value="false"]').checked,
    ).toBe(true)
  })
})

describe('query builder value editors: disabled', () => {
  it('disables every editor control', () => {
    mountBuilder({
      disabled: true,
      defaultExpression: expression(
        rule('r-1', 'status', 'is', 'open'),
        rule('r-2', 'overdue', 'is', true),
        rule('r-3', 'estimate', 'between', { min: 1, max: 2 }),
        rule('r-4', 'dueDate', 'on', '2026-12-01'),
      ),
    })
    const values = document.querySelectorAll<HTMLElement>(
      '[data-part="value"] input:not([type="hidden"]), [data-part="value"] [role="combobox"]',
    )
    expect(values.length).toBeGreaterThan(0)
    for (const control of values) {
      expect(
        control.matches(':disabled') ||
          control.getAttribute('aria-disabled') === 'true',
      ).toBe(true)
    }
  })
})

describe('query builder value editors: SSR and hydration', () => {
  it('hydrates every editor without warnings, events or focus', async () => {
    const saved = expression(
      rule('r-1', 'status', 'isAnyOf', ['open', 'wontfix']),
      rule('r-2', 'overdue', 'is', false),
      rule('r-3', 'estimate', 'between', { min: 0, max: null }),
      rule('r-4', 'dueDate', 'between', { start: '2026-12-01', end: null }),
      rule('r-5', 'dueDate', 'on', '2026-12-01'),
      rule('r-6', 'estimate', 'equals', 0),
      rule('r-7', 'replyDue', 'during', 'thisWeek'),
    )
    const fields = defineQueryFields([
      ...FIELDS,
      {
        id: 'replyDue',
        label: 'Reply due',
        type: 'date',
        operators: ['during'],
      },
    ])
    const Page = defineComponent({
      setup() {
        return () =>
          h('form', [
            h('h2', { id: 'filter-heading' }, 'Issue filter'),
            ...['one', 'two'].map((key) =>
              h(GhostQueryBuilder, {
                key,
                fields,
                defaultExpression: saved,
                'aria-labelledby': 'filter-heading',
                onApply: () => {
                  throw new Error('setup must not emit')
                },
              }),
            ),
          ])
      },
    })
    const host = document.createElement('div')
    document.body.append(host)
    host.innerHTML = await renderToString(createSSRApp(Page))
    expect(host.innerHTML).toContain('is no longer an option.')
    expect(host.innerHTML).toContain('Reply due is within this week')
    const client = createSSRApp(Page)
    const warnings: string[] = []
    client.config.warnHandler = (message) => {
      warnings.push(message)
    }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    client.mount(host)
    await settle()
    expect(warnings).toEqual([])
    expect(warn.mock.calls.flat().join(' ')).not.toContain('Hydration')
    expect(document.activeElement).toBe(document.body)
    const ids = [...host.querySelectorAll('[id]')].map((element) => element.id)
    expect(new Set(ids).size).toBe(ids.length)
    client.unmount()
  })
})
