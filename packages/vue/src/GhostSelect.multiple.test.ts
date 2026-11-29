import { flushPromises, mount } from '@vue/test-utils'
import {
  createSSRApp,
  defineComponent,
  h,
  inject,
  nextTick,
  ref,
  type PropType,
} from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectGroup from './GhostSelectGroup.vue'
import GhostSelectLabel from './GhostSelectLabel.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'
import { waitForFormResetDeferral } from './form-reset'
import {
  ghostSelectContextKey,
  type GhostSelectExposed,
  type GhostSelectModelValue,
} from './ghost-select'

interface OptionSpec {
  value: string
  label: string
  disabled?: boolean
}

const LABELS: OptionSpec[] = [
  { value: 'bug', label: 'Bug' },
  { value: 'docs', label: 'Docs' },
  { value: 'triage', label: 'Needs triage' },
]

const attached: ReturnType<typeof mount>[] = []

function mountAttached(component: Parameters<typeof mount>[0]) {
  const wrapper = mount(component, { attachTo: document.body })
  attached.push(wrapper)
  return wrapper
}

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/** `h()` sees the union payload; multiple fixtures narrow to the array. */
function arrayModel(next: GhostSelectModelValue<boolean>): string[] {
  return Array.isArray(next) ? next : []
}

interface FixtureOptions {
  /** Controlled model; omitted for uncontrolled. */
  model?: { value: readonly string[] | undefined }
  /** Parent keeps its array instead of applying emitted values. */
  rejectChanges?: boolean
  defaultValue?: readonly string[]
  options?: { value: OptionSpec[] }
  name?: string
  form?: string
  required?: boolean
  disabled?: boolean
  defaultOpen?: boolean
  messages?: Record<string, string>
  onUpdate?: (next: string[]) => void
  valueSlot?: (props: {
    values: readonly string[]
    labels: readonly string[]
  }) => unknown
  extraChild?: () => unknown
  wrapInForm?: boolean
  rootRef?: { value: GhostSelectExposed | null }
}

function multipleFixture(config: FixtureOptions = {}) {
  return defineComponent({
    setup() {
      return () => {
        const select = h(
          GhostSelect,
          {
            multiple: true,
            ...(config.model ? { modelValue: config.model.value } : {}),
            ...(config.defaultValue
              ? { defaultValue: config.defaultValue }
              : {}),
            name: config.name ?? 'labels',
            ...(config.form ? { form: config.form } : {}),
            required: config.required ?? false,
            disabled: config.disabled ?? false,
            defaultOpen: config.defaultOpen ?? false,
            placeholder: 'Add labels',
            ...(config.messages ? { messages: config.messages } : {}),
            ref: (instance: unknown) => {
              if (config.rootRef) {
                config.rootRef.value = instance as GhostSelectExposed | null
              }
            },
            'onUpdate:modelValue': (next: GhostSelectModelValue<boolean>) => {
              const value = arrayModel(next)
              config.onUpdate?.(value)
              if (config.model && !config.rejectChanges) {
                config.model.value = value
              }
            },
          },
          {
            default: () => [
              h(GhostSelectTrigger, { 'data-testid': 'trigger' }, () =>
                h(
                  GhostSelectValue,
                  null,
                  config.valueSlot ? { default: config.valueSlot } : undefined,
                ),
              ),
              h(GhostSelectContent, { portal: false }, () =>
                (config.options?.value ?? LABELS).map((option) =>
                  h(
                    GhostSelectOption,
                    {
                      key: option.value,
                      value: option.value,
                      textValue: option.label,
                      disabled: option.disabled ?? false,
                    },
                    () => option.label,
                  ),
                ),
              ),
              config.extraChild?.(),
            ],
          },
        )
        return config.wrapInForm === false ? select : h('form', null, [select])
      }
    },
  })
}

function option(value: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-value="${value}"]`)
  if (!el) {
    throw new Error(`option ${value} not rendered`)
  }
  return el
}

function listbox(): HTMLElement {
  const el = document.querySelector<HTMLElement>('[data-part="listbox"]')
  if (!el) {
    throw new Error('listbox not rendered')
  }
  return el
}

function trigger(): HTMLElement {
  const el = document.querySelector<HTMLElement>('[data-part="trigger"]')
  if (!el) {
    throw new Error('trigger not rendered')
  }
  return el
}

function valueText(): string {
  return document.querySelector('[data-part="value"]')?.textContent ?? ''
}

function mirrors(): HTMLInputElement[] {
  return [
    ...document.querySelectorAll<HTMLInputElement>(
      'input.ghost-visually-hidden',
    ),
  ]
}

function formEntries(name = 'labels'): FormDataEntryValue[] {
  const form = document.querySelector('form')
  if (!form) {
    throw new Error('form not rendered')
  }
  return new FormData(form).getAll(name)
}

function press(target: Element, key: string, init: KeyboardEventInit = {}) {
  target.dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    }),
  )
}

async function openList(): Promise<void> {
  trigger().click()
  await flushPromises()
}

async function settle(): Promise<void> {
  await flushPromises()
  await nextTick()
}

describe('GhostSelect multiple', () => {
  it('toggles by pointer in selection order, keeps the list open, and focuses the clicked option', async () => {
    const onUpdate = vi.fn()
    mountAttached(multipleFixture({ onUpdate }))
    await settle()
    await openList()

    option('docs').click()
    await settle()
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(option('docs'))
    option('bug').click()
    await settle()
    option('docs').click()
    await settle()
    option('docs').click()
    await settle()

    // Append, append, remove in place, reselect appends (S2).
    expect(onUpdate.mock.calls.map(([next]) => next as string[])).toEqual([
      ['docs'],
      ['docs', 'bug'],
      ['bug'],
      ['bug', 'docs'],
    ])
    const emitted = onUpdate.mock.calls.map(([next]) => next as string[])
    expect(new Set(emitted).size).toBe(emitted.length)
    expect(option('bug').getAttribute('aria-selected')).toBe('true')
    expect(option('triage').getAttribute('aria-selected')).toBe('false')
    expect(valueText()).toBe('Bug, Docs')
    expect(formEntries()).toEqual(['bug', 'docs'])
  })

  it('marks the listbox multiselectable open and closed, never the combobox', async () => {
    mountAttached(multipleFixture())
    await settle()
    expect(listbox().getAttribute('aria-multiselectable')).toBe('true')
    expect(trigger().hasAttribute('aria-multiselectable')).toBe(false)
    await openList()
    expect(listbox().getAttribute('aria-multiselectable')).toBe('true')
  })

  it.each([' ', 'Enter'])(
    'toggles the focused option with %j and keeps the list open and focus in place',
    async (key) => {
      const onUpdate = vi.fn()
      mountAttached(multipleFixture({ onUpdate }))
      await settle()
      await openList()
      option('docs').focus()

      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
      })
      option('docs').dispatchEvent(event)
      await settle()
      expect(event.defaultPrevented).toBe(true)
      expect(onUpdate).toHaveBeenLastCalledWith(['docs'])
      expect(trigger().getAttribute('aria-expanded')).toBe('true')
      expect(document.activeElement).toBe(option('docs'))

      press(option('docs'), key)
      await settle()
      expect(onUpdate).toHaveBeenLastCalledWith([])
      expect(option('docs').getAttribute('aria-selected')).toBe('false')
    },
  )

  it('never changes the selection on arrows, typeahead, or Escape, and keeps it on close', async () => {
    const onUpdate = vi.fn()
    mountAttached(multipleFixture({ defaultValue: ['bug'], onUpdate }))
    await settle()
    await openList()
    expect(document.activeElement).toBe(option('bug'))
    press(option('bug'), 'ArrowDown')
    await settle()
    expect(document.activeElement).toBe(option('docs'))
    press(option('docs'), 'n')
    await settle()
    expect(document.activeElement).toBe(option('triage'))
    press(option('triage'), ' ')
    await settle()
    press(option('triage'), 'Escape')
    await settle()
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger())
    expect(onUpdate.mock.calls).toEqual([[['bug', 'triage']]])
    expect(valueText()).toBe('Bug, Needs triage')
  })

  it('opens on the first selected enabled option in rendered order, not model order', async () => {
    mountAttached(multipleFixture({ defaultValue: ['triage', 'docs'] }))
    await settle()
    await openList()
    expect(document.activeElement).toBe(option('docs'))
  })

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])('ignores IME-owned toggle keys (%s)', async (_label, init) => {
    const onUpdate = vi.fn()
    mountAttached(multipleFixture({ onUpdate }))
    await settle()
    await openList()
    option('bug').focus()
    press(option('bug'), 'Enter', init)
    press(option('bug'), ' ', init)
    await settle()
    expect(onUpdate).not.toHaveBeenCalled()
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
  })

  it('never mutates a frozen controlled array and emits new arrays', async () => {
    const frozen = Object.freeze(['bug'])
    const model = { value: frozen as readonly string[] | undefined }
    const onUpdate = vi.fn()
    mountAttached(multipleFixture({ model, rejectChanges: true, onUpdate }))
    await settle()
    await openList()
    option('docs').click()
    await settle()

    expect(frozen).toEqual(['bug'])
    const [next] = onUpdate.mock.calls[0] as [string[]]
    expect(next).toEqual(['bug', 'docs'])
    expect(next).not.toBe(frozen)
    // The parent rejected the change, so aria-selected follows its array.
    expect(option('docs').getAttribute('aria-selected')).toBe('false')
    expect(option('bug').getAttribute('aria-selected')).toBe('true')
  })

  it('reads duplicates in a controlled model as one member without emitting', async () => {
    const model = ref<readonly string[] | undefined>(['bug', 'bug'])
    const onUpdate = vi.fn()
    const slot = vi.fn(
      (props: { values: readonly string[]; labels: readonly string[] }) =>
        `${props.values.join('|')}=${props.labels.join('|')}`,
    )
    mountAttached(multipleFixture({ model, onUpdate, valueSlot: slot }))
    await settle()
    expect(slot).toHaveBeenLastCalledWith({
      values: ['bug'],
      labels: ['Bug'],
    })
    expect(formEntries()).toEqual(['bug'])
    expect(onUpdate).not.toHaveBeenCalled()

    await openList()
    option('bug').click()
    await settle()
    // The first toggle removes every occurrence.
    expect(onUpdate).toHaveBeenLastCalledWith([])
  })

  it('renders the default text once for duplicates', async () => {
    const model = ref<readonly string[] | undefined>(['bug', 'bug'])
    mountAttached(multipleFixture({ model }))
    await settle()
    expect(valueText()).toBe('Bug')
  })

  it('treats [] as the controlled empty value and undefined as uncontrolled', async () => {
    const empty = ref<readonly string[] | undefined>([])
    mountAttached(multipleFixture({ model: empty, rejectChanges: true }))
    await settle()
    await openList()
    option('bug').click()
    await settle()
    expect(option('bug').getAttribute('aria-selected')).toBe('false')
    expect(valueText()).toBe('Add labels')
  })

  it('keeps uncontrolled selection when the controlled prop is undefined', async () => {
    const onUpdate = vi.fn()
    const model = ref<readonly string[] | undefined>(undefined)
    mountAttached(multipleFixture({ model, rejectChanges: true, onUpdate }))
    await settle()
    await openList()
    option('bug').click()
    await settle()
    expect(onUpdate).toHaveBeenLastCalledWith(['bug'])
    expect(option('bug').getAttribute('aria-selected')).toBe('true')
  })

  it('copies defaultValue at setup and at reset, and reset emits only when different', async () => {
    const seed = ['bug', 'docs']
    const onUpdate = vi.fn()
    mountAttached(multipleFixture({ defaultValue: seed, onUpdate }))
    await settle()
    seed.push('triage')
    await settle()
    expect(formEntries()).toEqual(['bug', 'docs'])

    const form = document.querySelector('form')
    form?.reset()
    await waitForFormResetDeferral()
    await settle()
    // The seed now reads ['bug', 'docs', 'triage']; reset restores a copy.
    expect(onUpdate).toHaveBeenCalledTimes(1)
    const [restored] = onUpdate.mock.calls[0] as [string[]]
    expect(restored).toEqual(['bug', 'docs', 'triage'])
    expect(restored).not.toBe(seed)

    form?.reset()
    await waitForFormResetDeferral()
    await settle()
    expect(onUpdate).toHaveBeenCalledTimes(1)
  })

  it('submits one entry per member, nothing when empty, and restores defaults on reset', async () => {
    mountAttached(multipleFixture({ defaultValue: ['bug', 'docs'] }))
    await settle()
    expect(formEntries()).toEqual(['bug', 'docs'])

    await openList()
    option('triage').click()
    await settle()
    option('bug').click()
    await settle()
    expect(formEntries()).toEqual(['docs', 'triage'])

    option('docs').click()
    await settle()
    option('triage').click()
    await settle()
    expect(formEntries()).toEqual([])
    // Exactly one unnamed reset anchor keeps the form association.
    expect(mirrors()).toHaveLength(1)
    expect(mirrors()[0]?.hasAttribute('name')).toBe(false)
    expect(valueText()).toBe('Add labels')

    document.querySelector('form')?.reset()
    await waitForFormResetDeferral()
    await settle()
    expect(formEntries()).toEqual(['bug', 'docs'])
    expect(valueText()).toBe('Bug, Docs')
  })

  it('submits values that contain commas without encoding', async () => {
    mountAttached(
      multipleFixture({
        defaultValue: ['a,b', 'c'],
        options: { value: [{ value: 'a,b', label: 'A, B' }] },
      }),
    )
    await settle()
    expect(formEntries()).toEqual(['a,b', 'c'])
  })

  it('resets through the root form prop after every value is cleared', async () => {
    const onUpdate = vi.fn()
    const outer = document.createElement('form')
    outer.id = 'filters'
    document.body.append(outer)
    mountAttached(
      multipleFixture({
        name: 'tags',
        form: 'filters',
        defaultValue: ['bug'],
        onUpdate,
      }),
    )
    await settle()
    expect(new FormData(outer).getAll('tags')).toEqual(['bug'])

    await openList()
    option('bug').click()
    await settle()
    expect(new FormData(outer).getAll('tags')).toEqual([])
    const anchor = mirrors()[0]
    expect(anchor?.hasAttribute('name')).toBe(false)
    expect(anchor?.getAttribute('form')).toBe('filters')

    // The ancestor form of the trigger is not the select's owner.
    const ancestor = trigger().closest('form')
    ancestor?.reset()
    await waitForFormResetDeferral()
    await settle()
    expect(onUpdate).toHaveBeenCalledTimes(1)

    outer.reset()
    await waitForFormResetDeferral()
    await settle()
    expect(onUpdate).toHaveBeenCalledTimes(2)
    expect(onUpdate).toHaveBeenLastCalledWith(['bug'])
    expect(new FormData(outer).getAll('tags')).toEqual(['bug'])
    expect(valueText()).toBe('Bug')
  })

  it('exposes the current first mirror as element, else the trigger without name', async () => {
    const rootRef = { value: null as GhostSelectExposed | null }
    mountAttached(multipleFixture({ defaultValue: ['bug', 'docs'], rootRef }))
    await settle()
    const valueOf = () =>
      rootRef.value?.element instanceof HTMLInputElement
        ? {
            value: rootRef.value.element.value,
            named: rootRef.value.element.hasAttribute('name'),
          }
        : null
    expect(valueOf()).toEqual({ value: 'bug', named: true })

    await openList()
    option('bug').click()
    await settle()
    expect(valueOf()).toEqual({ value: 'docs', named: true })
    option('docs').click()
    await settle()
    expect(valueOf()).toEqual({ value: '', named: false })
    option('bug').click()
    await settle()
    expect(valueOf()).toEqual({ value: 'bug', named: true })
  })

  it('exposes the trigger and renders no mirror without name', async () => {
    const rootRef = { value: null as GhostSelectExposed | null }
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect,
              {
                multiple: true,
                defaultValue: ['bug'],
                ref: (instance: unknown) => {
                  rootRef.value = instance as GhostSelectExposed | null
                },
              },
              () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, { portal: false }, () =>
                  h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                ),
              ],
            )
        },
      }),
    )
    await settle()
    expect(mirrors()).toHaveLength(0)
    expect(rootRef.value?.element).toBe(trigger())
  })

  it('validates required by membership, not order, and clears stale messages', async () => {
    const model = ref<readonly string[] | undefined>(['bug'])
    mountAttached(
      multipleFixture({
        model,
        required: true,
        messages: { required: 'Pick a label.' },
      }),
    )
    await settle()
    const form = document.querySelector('form')
    expect(form?.checkValidity()).toBe(true)
    expect(mirrors().every((el) => !el.validity.customError)).toBe(true)

    await openList()
    option('bug').click()
    await settle()
    expect(mirrors()).toHaveLength(1)
    expect(mirrors()[0]?.hasAttribute('name')).toBe(false)
    expect(mirrors()[0]?.required).toBe(true)
    expect(mirrors()[0]?.validationMessage).toBe('Pick a label.')
    expect(form?.checkValidity()).toBe(false)

    option('docs').click()
    await settle()
    expect(form?.checkValidity()).toBe(true)

    for (const valid of [
      ['', 'bug'],
      ['bug', ''],
    ]) {
      model.value = valid
      await settle()
      expect(form?.checkValidity()).toBe(true)
      const bearer = mirrors().find((el) => el.required)
      expect(bearer?.value).toBe('bug')
    }

    model.value = ['']
    await settle()
    expect(form?.checkValidity()).toBe(false)
    expect(mirrors()[0]?.validationMessage).toBe('Pick a label.')

    // The '' mirror stays mounted while `required` moves to `bug`.
    const emptyMirror = mirrors()[0]
    model.value = ['', 'bug']
    await settle()
    expect(mirrors()[0]).toBe(emptyMirror)
    expect(emptyMirror?.validity.customError).toBe(false)
    expect(form?.checkValidity()).toBe(true)
  })

  it('keeps model, value text, and FormData when options unmount, reorder, and remount', async () => {
    const options = ref<OptionSpec[]>([...LABELS])
    const onUpdate = vi.fn()
    mountAttached(
      multipleFixture({ defaultValue: ['triage', 'bug'], options, onUpdate }),
    )
    await settle()
    expect(valueText()).toBe('Needs triage, Bug')

    options.value = [...LABELS].reverse()
    await settle()
    options.value = LABELS.filter((entry) => entry.value === 'docs')
    await settle()
    expect(valueText()).toBe('Needs triage, Bug')
    expect(formEntries()).toEqual(['triage', 'bug'])

    options.value = [{ value: 'new', label: 'New' }, ...LABELS]
    await settle()
    expect(option('triage').getAttribute('aria-selected')).toBe('true')
    expect(formEntries()).toEqual(['triage', 'bug'])
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('renders raw values for members without an option and joins with listSeparator', async () => {
    mountAttached(
      multipleFixture({
        defaultValue: ['bug', 'gone'],
        messages: { listSeparator: ' / ' },
      }),
    )
    await settle()
    expect(valueText()).toBe('Bug / gone')
  })

  it('moves focus to the next, then previous, enabled option when the focused one unmounts', async () => {
    const options = ref<OptionSpec[]>([
      { value: 'bug', label: 'Bug' },
      { value: 'docs', label: 'Docs' },
      { value: 'off', label: 'Off', disabled: true },
      { value: 'triage', label: 'Needs triage' },
    ])
    mountAttached(multipleFixture({ options }))
    await settle()
    await openList()

    option('docs').focus()
    options.value = options.value.filter((entry) => entry.value !== 'docs')
    await settle()
    expect(document.activeElement).toBe(option('triage'))

    options.value = options.value.filter((entry) => entry.value !== 'triage')
    await settle()
    expect(document.activeElement).toBe(option('bug'))

    options.value = options.value.filter((entry) => entry.value === 'off')
    await settle()
    expect(document.activeElement).toBe(listbox())
    press(listbox(), 'Escape')
    await settle()
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger())
  })

  it('recovers focus to a surviving option when a focused option unmounts with its whole group', async () => {
    const showGroup = ref(true)
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostSelect, { multiple: true, name: 'labels' }, () => [
              h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
              h(GhostSelectContent, { portal: false }, () => [
                h(GhostSelectOption, { value: 'keep' }, () => 'Keep'),
                showGroup.value
                  ? h(GhostSelectGroup, null, () => [
                      h(GhostSelectLabel, null, () => 'Group'),
                      h(GhostSelectOption, { value: 'a' }, () => 'A'),
                      h(GhostSelectOption, { value: 'b' }, () => 'B'),
                    ])
                  : null,
              ]),
            ])
        },
      }),
    )
    await settle()
    await openList()
    option('a').focus()
    showGroup.value = false
    await settle()
    expect(document.activeElement).toBe(option('keep'))
    press(option('keep'), 'Escape')
    await settle()
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
  })

  it('keeps a disabled selected option selected and submitting, but not toggleable', async () => {
    const onUpdate = vi.fn()
    mountAttached(
      multipleFixture({
        defaultValue: ['bug'],
        onUpdate,
        options: {
          value: [
            { value: 'bug', label: 'Bug', disabled: true },
            { value: 'docs', label: 'Docs' },
          ],
        },
      }),
    )
    await settle()
    await openList()
    // Keyboard focus skips disabled options, so pointer is the only path.
    expect(document.activeElement).toBe(option('docs'))
    option('bug').click()
    await settle()
    expect(onUpdate).not.toHaveBeenCalled()
    expect(option('bug').getAttribute('aria-selected')).toBe('true')
    expect(option('bug').getAttribute('aria-disabled')).toBe('true')
    expect(formEntries()).toEqual(['bug'])
  })

  it('disables every mirror under root disabled while the value text renders', async () => {
    mountAttached(multipleFixture({ defaultValue: ['bug'], disabled: true }))
    await settle()
    expect(valueText()).toBe('Bug')
    expect(formEntries()).toEqual([])
    expect(mirrors().every((el) => el.disabled)).toBe(true)
  })

  it('disables the empty reset anchor under root disabled', async () => {
    mountAttached(multipleFixture({ disabled: true }))
    await settle()
    expect(mirrors()).toHaveLength(1)
    expect(mirrors()[0]?.disabled).toBe(true)
  })

  it('replaceSelection copies the given array into a new, duplicate-free selection', async () => {
    const onUpdate = vi.fn()
    const frozen = Object.freeze(['docs', 'docs', 'bug'])
    const Replacer = defineComponent({
      props: {
        values: {
          type: Array as PropType<readonly string[]>,
          default: () => [],
        },
      },
      setup(props) {
        const ctx = inject(ghostSelectContextKey)
        return () =>
          h(
            'button',
            {
              type: 'button',
              'data-testid': 'replace',
              onClick: () => {
                if (ctx?.multiple) {
                  ctx.replaceSelection(props.values)
                }
              },
            },
            'Replace',
          )
      },
    })
    mountAttached(
      multipleFixture({
        onUpdate,
        extraChild: () => h(Replacer, { values: frozen }),
      }),
    )
    await settle()
    document.querySelector<HTMLElement>('[data-testid="replace"]')?.click()
    await settle()
    const [next] = onUpdate.mock.calls[0] as [string[]]
    expect(next).toEqual(['docs', 'bug'])
    expect(next).not.toBe(frozen)
    expect(frozen).toEqual(['docs', 'docs', 'bug'])
  })

  it('warns with GHOST019 and keeps the value shape when multiple changes after setup', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const multiple = ref(true)
    mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect,
              { multiple: multiple.value, defaultValue: ['bug'], name: 'x' },
              () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, { portal: false }, () =>
                  h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                ),
              ],
            )
        },
      }),
    )
    await settle()
    multiple.value = false
    await settle()
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('[ghostvue GHOST019]'),
    )
    expect(listbox().getAttribute('aria-multiselectable')).toBe('true')
    expect(mirrors().map((el) => el.value)).toEqual(['bug'])
  })
})

describe('GhostSelect multiple SSR', () => {
  function ssrFixture(
    defaultValue: readonly string[],
    defaultOpen: boolean,
    onUpdate: (next: unknown) => void,
  ) {
    return defineComponent({
      setup() {
        return () =>
          h(
            GhostSelect,
            {
              multiple: true,
              name: 'labels',
              defaultValue,
              defaultOpen,
              'onUpdate:modelValue': onUpdate,
            },
            () => [
              h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
              h(GhostSelectContent, { portal: false }, () =>
                LABELS.map((entry) =>
                  h(
                    GhostSelectOption,
                    {
                      key: entry.value,
                      value: entry.value,
                      textValue: entry.label,
                    },
                    () => entry.label,
                  ),
                ),
              ),
            ],
          )
      },
    })
  }

  function parse(html: string): HTMLElement {
    const container = document.createElement('div')
    container.innerHTML = html
    return container
  }

  it('renders the hidden multiselectable listbox and one mirror per member, then hydrates the label without emitting', async () => {
    const onUpdate = vi.fn()
    const html = await renderToString(
      createSSRApp(ssrFixture(['bug'], false, onUpdate)),
    )
    const server = parse(html)
    const serverListbox = server.querySelector('[role="listbox"]')
    expect(serverListbox?.getAttribute('aria-multiselectable')).toBe('true')
    expect(serverListbox?.getAttribute('aria-hidden')).toBe('true')
    expect(
      server.querySelector('[data-part="content"]')?.hasAttribute('hidden'),
    ).toBe(true)
    const serverMirrors = server.querySelectorAll('input')
    expect([...serverMirrors].map((el) => el.getAttribute('value'))).toEqual([
      'bug',
    ])
    expect(serverMirrors[0]?.getAttribute('name')).toBe('labels')
    // Labels register on the client only: the server shows the raw value.
    expect(server.querySelector('[data-part="trigger"]')?.textContent).toBe(
      'bug',
    )

    const container = parse(html)
    document.body.append(container)
    const hydrationWarn = vi
      .spyOn(console, 'warn')
      .mockImplementation(() => undefined)
    const app = createSSRApp(ssrFixture(['bug'], false, onUpdate))
    app.mount(container)
    await settle()
    expect(container.querySelector('[data-part="trigger"]')?.textContent).toBe(
      'Bug',
    )
    expect(hydrationWarn).not.toHaveBeenCalled()
    expect(onUpdate).not.toHaveBeenCalled()
    app.unmount()
  })

  it('renders the unnamed reset anchor for an empty selection', async () => {
    const html = await renderToString(
      createSSRApp(ssrFixture([], false, () => undefined)),
    )
    const inputs = parse(html).querySelectorAll('input')
    expect(inputs).toHaveLength(1)
    expect(inputs[0]?.hasAttribute('name')).toBe(false)
  })

  it('renders aria-selected on every option when open', async () => {
    const onUpdate = vi.fn()
    const html = await renderToString(
      createSSRApp(ssrFixture(['docs'], true, onUpdate)),
    )
    const server = parse(html)
    const listboxEl = server.querySelector('[role="listbox"]')
    expect(listboxEl?.getAttribute('aria-multiselectable')).toBe('true')
    expect(listboxEl?.hasAttribute('aria-hidden')).toBe(false)
    expect(
      [...server.querySelectorAll('[role="option"]')].map((el) =>
        el.getAttribute('aria-selected'),
      ),
    ).toEqual(['false', 'true', 'false'])
    expect(
      [...server.querySelectorAll('input')].map((el) =>
        el.getAttribute('value'),
      ),
    ).toEqual(['docs'])

    const container = parse(html)
    document.body.append(container)
    const app = createSSRApp(ssrFixture(['docs'], true, onUpdate))
    app.mount(container)
    await settle()
    expect(onUpdate).not.toHaveBeenCalled()
    app.unmount()
  })
})

describe('GhostSelect single-mode regressions', () => {
  function singleFixture(onUpdate: (next: unknown) => void) {
    return defineComponent({
      setup() {
        return () =>
          h('form', null, [
            h(
              GhostSelect,
              { name: 'fruit', 'onUpdate:modelValue': onUpdate },
              () => [
                h(GhostSelectTrigger, null, () =>
                  h(GhostSelectValue, null, {
                    placeholder: () => 'Pick',
                  }),
                ),
                h(GhostSelectContent, { portal: false }, () => [
                  h(GhostSelectOption, { value: 'a' }, () => 'Apple'),
                  h(GhostSelectOption, { value: 'b' }, () => 'Banana'),
                ]),
              ],
            ),
          ])
      },
    })
  }

  it('keeps Space selecting, closing, and focusing the trigger, without aria-multiselectable', async () => {
    const onUpdate = vi.fn()
    mountAttached(singleFixture(onUpdate))
    await settle()
    expect(listbox().hasAttribute('aria-multiselectable')).toBe(false)
    expect(listbox().hasAttribute('tabindex')).toBe(false)
    expect(formEntries('fruit')).toEqual([''])
    expect(valueText()).toBe('Pick')

    await openList()
    expect(listbox().getAttribute('tabindex')).toBe('-1')
    option('b').focus()
    press(option('b'), ' ')
    await settle()
    expect(onUpdate).toHaveBeenLastCalledWith('b')
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger())
    expect(option('a').getAttribute('aria-selected')).toBe('false')
    expect(valueText()).toBe('Banana')
    expect(formEntries('fruit')).toEqual(['b'])
  })
})
