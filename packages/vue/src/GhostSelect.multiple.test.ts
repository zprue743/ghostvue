import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, inject, nextTick, ref } from 'vue'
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
  type GhostSelectContext,
  type GhostSelectExposed,
  type GhostSelectValueSlotProps,
} from './ghost-select'
import { useGhostSelect } from './use-ghost-select'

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
})

async function settle(): Promise<void> {
  await flushPromises()
  await nextTick()
  await flushPromises()
}

function pressKey(
  element: Element,
  key: string,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  element.dispatchEvent(event)
  return event
}

function formEntries(
  form: HTMLFormElement,
  name: string,
): FormDataEntryValue[] {
  return new FormData(form).getAll(name)
}

const DEFAULT_LABELS = [
  { value: 'bug', label: 'Bug', disabled: false },
  { value: 'docs', label: 'Docs', disabled: false },
  { value: 'triage', label: 'Needs triage', disabled: false },
  { value: 'locked', label: 'Locked', disabled: true },
]

function multiFixture(
  options: {
    props?: Record<string, unknown> | (() => Record<string, unknown>)
    items?: readonly { value: string; label: string; disabled?: boolean }[]
    inForm?: boolean
    valueSlot?: (slotProps: GhostSelectValueSlotProps) => unknown
    placeholderSlot?: () => unknown
  } = {},
) {
  const items = options.items ?? DEFAULT_LABELS
  return defineComponent({
    setup() {
      const selectRef = ref<GhostSelectExposed | null>(null)
      return () => {
        const resolvedProps =
          typeof options.props === 'function' ? options.props() : options.props
        const selectVNode = h(
          GhostSelect<true>,
          {
            multiple: true,
            ref: selectRef,
            ...resolvedProps,
          },
          {
            default: () => [
              h(GhostSelectTrigger, { 'aria-label': 'Labels' }, () =>
                h(GhostSelectValue, null, {
                  ...(options.valueSlot ? { default: options.valueSlot } : {}),
                  ...(options.placeholderSlot
                    ? { placeholder: options.placeholderSlot }
                    : {}),
                }),
              ),
              h(GhostSelectContent, { portal: false }, () =>
                items.map((item) =>
                  h(
                    GhostSelectOption,
                    {
                      key: item.value,
                      value: item.value,
                      disabled: Boolean(item.disabled),
                      textValue: item.label,
                    },
                    () => item.label,
                  ),
                ),
              ),
            ],
          },
        )
        return options.inForm === false
          ? selectVNode
          : h('form', null, [selectVNode])
      }
    },
  })
}

describe('GhostSelect multiple', () => {
  it('honors bare multiple on the headless root and gives the listener its own array', async () => {
    const received = vi.fn((values: string[]) => values.push('listener-only'))
    const wrapper = mountAttached(
      defineComponent({
        components: {
          GhostSelect,
          GhostSelectContent,
          GhostSelectOption,
          GhostSelectTrigger,
        },
        setup: () => ({ received }),
        template: `<form>
        <GhostSelect multiple name="labels" :default-value="['bug']" @update:model-value="received">
          <GhostSelectTrigger>Labels</GhostSelectTrigger>
          <GhostSelectContent :portal="false">
            <GhostSelectOption value="docs">Docs</GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
      </form>`,
      }),
    )
    await settle()
    const form = wrapper.get('form').element
    expect(formEntries(form, 'labels')).toEqual(['bug'])
    await wrapper.get('[role="combobox"]').trigger('click')
    await settle()
    await wrapper.get('[role="option"]').trigger('click')
    expect(received).toHaveBeenCalledOnce()
    expect(formEntries(form, 'labels')).toEqual(['bug', 'docs'])
    expect(wrapper.get('[role="combobox"]').attributes('aria-expanded')).toBe(
      'true',
    )
  })

  it('recovers focus when the selected group is filtered out and can reopen from either end', async () => {
    const showGroup = ref(true)
    const wrapper = mountAttached(
      defineComponent({
        components: {
          GhostSelect,
          GhostSelectContent,
          GhostSelectGroup,
          GhostSelectLabel,
          GhostSelectOption,
          GhostSelectTrigger,
        },
        setup: () => ({ showGroup }),
        template: `<form>
        <GhostSelect :multiple="true" name="labels" :default-value="['a']">
          <GhostSelectTrigger>Labels</GhostSelectTrigger>
          <GhostSelectContent :portal="false">
            <GhostSelectOption value="first">First</GhostSelectOption>
            <GhostSelectOption value="last">Last</GhostSelectOption>
            <GhostSelectGroup v-if="showGroup">
              <GhostSelectLabel>Group</GhostSelectLabel>
              <GhostSelectOption value="a">A</GhostSelectOption>
              <GhostSelectOption value="b">B</GhostSelectOption>
            </GhostSelectGroup>
          </GhostSelectContent>
        </GhostSelect>
      </form>`,
      }),
    )
    await settle()
    const trigger = wrapper.get('[role="combobox"]').element
    pressKey(trigger, 'ArrowDown')
    await settle()
    expect(document.activeElement).toBe(wrapper.get('[data-value="a"]').element)
    showGroup.value = false
    await settle()
    const last = wrapper.get('[data-value="last"]').element
    expect(document.activeElement).toBe(last)
    pressKey(last, 'Escape')
    await settle()
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)
    for (const [key, value] of [
      ['ArrowDown', 'first'],
      ['ArrowUp', 'last'],
    ] as const) {
      pressKey(trigger, key)
      await settle()
      const target = wrapper.get(`[data-value="${value}"]`).element
      expect(document.activeElement).toBe(target)
      expect(target.getAttribute('aria-selected')).toBe('false')
      pressKey(target, 'Escape')
      await settle()
    }
    expect(formEntries(wrapper.get('form').element, 'labels')).toEqual(['a'])
  })

  it('toggles on/off by click, Space, and Enter while staying open and keeping focus on the option', async () => {
    const emitted: string[][] = []
    const model = ref<string[]>(['bug'])
    const wrapper = mountAttached(
      multiFixture({
        props: () => ({
          name: 'labels',
          modelValue: model.value,
          'onUpdate:modelValue': (next: string[]) => {
            emitted.push(next)
            model.value = next
          },
        }),
      }),
    )
    await settle()

    const trigger = wrapper.get('[data-part="trigger"]')
    const listbox = wrapper.get('[data-part="listbox"]')
    expect(listbox.attributes('aria-multiselectable')).toBe('true')
    expect(trigger.attributes('aria-multiselectable')).toBeUndefined()

    await trigger.trigger('click')
    await settle()
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('[data-value="bug"]').attributes('aria-selected')).toBe(
      'true',
    )
    expect(wrapper.get('[data-value="docs"]').attributes('aria-selected')).toBe(
      'false',
    )

    // Click toggles Docs on, keeps list open, and moves focus to Docs.
    const docsEl = wrapper.get('[data-value="docs"]').element as HTMLElement
    await wrapper.get('[data-value="docs"]').trigger('click')
    await settle()
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(docsEl)
    expect(model.value).toEqual(['bug', 'docs'])

    // Space toggles Bug off, keeps list open, and stays focused on Bug.
    const bugEl = wrapper.get('[data-value="bug"]').element as HTMLElement
    bugEl.focus()
    const spaceEvent = pressKey(bugEl, ' ')
    await settle()
    expect(spaceEvent.defaultPrevented).toBe(true)
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(bugEl)
    expect(model.value).toEqual(['docs'])

    // Enter toggles Bug back on at the end (selection order), stays open and focused.
    const enterEvent = pressKey(bugEl, 'Enter')
    await settle()
    expect(enterEvent.defaultPrevented).toBe(true)
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(bugEl)
    expect(model.value).toEqual(['docs', 'bug'])
    expect(emitted).toEqual([['bug', 'docs'], ['docs'], ['docs', 'bug']])
  })

  it('never mutates frozen controlled arrays and emits new duplicate-free arrays', async () => {
    const frozen: readonly string[] = Object.freeze(['bug', 'docs'])
    const emitted: string[][] = []
    const wrapper = mountAttached(
      multiFixture({
        props: {
          modelValue: frozen,
          'onUpdate:modelValue': (next: string[]) => {
            emitted.push(next)
          },
        },
      }),
    )
    await settle()

    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()
    await wrapper.get('[data-value="triage"]').trigger('click')
    await settle()

    expect(frozen).toEqual(['bug', 'docs'])
    expect(emitted).toHaveLength(1)
    expect(emitted[0]).toEqual(['bug', 'docs', 'triage'])
    expect(emitted[0]).not.toBe(frozen)
    expect(Object.isFrozen(emitted[0])).toBe(false)
    // Controlled parent rejected the update, so aria-selected stays on frozen values.
    expect(
      wrapper.get('[data-value="triage"]').attributes('aria-selected'),
    ).toBe('false')
    expect(wrapper.get('[data-value="bug"]').attributes('aria-selected')).toBe(
      'true',
    )
  })

  it('reads controlled duplicates as one member without emitting and removes all occurrences on toggle', async () => {
    const emitted: string[][] = []
    const slotCalls: GhostSelectValueSlotProps[] = []
    const wrapper = mountAttached(
      multiFixture({
        props: {
          name: 'labels',
          modelValue: ['bug', 'bug'],
          'onUpdate:modelValue': (next: string[]) => {
            emitted.push(next)
          },
        },
        valueSlot: (props) => {
          slotCalls.push(props)
          return props.labels.join(', ')
        },
      }),
    )
    await settle()

    expect(emitted).toEqual([])
    expect(wrapper.get('[data-part="value"]').text()).toBe('Bug')
    expect(slotCalls.at(-1)).toEqual({ values: ['bug'], labels: ['Bug'] })
    expect(
      formEntries(wrapper.get('form').element as HTMLFormElement, 'labels'),
    ).toEqual(['bug'])

    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()
    await wrapper.get('[data-value="bug"]').trigger('click')
    await settle()
    expect(emitted).toEqual([[]])
  })

  it('replaceSelection on context copies frozen or parent-owned arrays without mutating or aliasing', async () => {
    const parentArray = ['bug']
    const model = ref<readonly string[]>(parentArray)
    const emitted: string[][] = []
    let capturedContext: GhostSelectContext | undefined

    const Probe = defineComponent({
      setup() {
        capturedContext = inject(ghostSelectContextKey)
        return () => null
      },
    })

    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect<true>,
              {
                multiple: true,
                modelValue: model.value,
                'onUpdate:modelValue': (next: string[]) => {
                  emitted.push(next)
                  model.value = next
                },
              },
              {
                default: () => [
                  h(Probe),
                  h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                  h(GhostSelectContent, { portal: false }, () => [
                    h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                    h(GhostSelectOption, { value: 'docs' }, () => 'Docs'),
                  ]),
                ],
              },
            )
        },
      }),
    )
    await settle()

    expect(capturedContext?.multiple).toBe(true)
    if (!capturedContext?.multiple) {
      throw new Error('expected multiple context')
    }

    // Passing the parent's own array emits a new duplicate-free array without aliasing.
    capturedContext.replaceSelection(parentArray)
    await settle()
    expect(emitted).toHaveLength(1)
    expect(emitted[0]).toEqual(['bug'])
    expect(emitted[0]).not.toBe(parentArray)

    // Passing a frozen array with duplicates emits a new mutable duplicate-free array.
    const frozen = Object.freeze(['docs', 'bug', 'docs'])
    capturedContext.replaceSelection(frozen)
    await settle()
    expect(frozen).toEqual(['docs', 'bug', 'docs'])
    expect(emitted).toHaveLength(2)
    expect(emitted[1]).toEqual(['docs', 'bug'])
    expect(emitted[1]).not.toBe(frozen)
    expect(Object.isFrozen(emitted[1])).toBe(false)
    expect(wrapper.get('[data-part="value"]').text()).toBe('Docs, Bug')
  })

  it('copies defaultValue at setup and reset, and emits on reset only when membership or order differs', async () => {
    const seed = ['bug', 'docs']
    const emitted: string[][] = []
    const wrapper = mountAttached(
      multiFixture({
        props: {
          name: 'labels',
          defaultValue: seed,
          'onUpdate:modelValue': (next: string[]) => {
            emitted.push(next)
          },
        },
      }),
    )
    await settle()

    const form = wrapper.get('form').element as HTMLFormElement
    expect(formEntries(form, 'labels')).toEqual(['bug', 'docs'])

    // Mutating the seed array after setup does not change uncontrolled selection until reset.
    seed.push('triage')
    await settle()
    expect(formEntries(form, 'labels')).toEqual(['bug', 'docs'])
    expect(emitted).toEqual([])

    // Reset when unchanged (if seed wasn't mutated) would not emit; here seed grew so reset restores ['bug', 'docs', 'triage'].
    await wrapper.get('form').trigger('reset')
    await waitForFormResetDeferral()
    await settle()
    expect(emitted).toHaveLength(1)
    expect(emitted[0]).toEqual(['bug', 'docs', 'triage'])
    expect(emitted[0]).not.toBe(seed)

    // Calling reset again when selection already matches defaultValue is a no-op (no emit).
    await wrapper.get('form').trigger('reset')
    await waitForFormResetDeferral()
    await settle()
    expect(emitted).toHaveLength(1)

    // Reorder via user toggles: remove bug, re-add bug -> ['docs', 'triage', 'bug'] (same members, different order).
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()
    await wrapper.get('[data-value="bug"]').trigger('click')
    await wrapper.get('[data-value="bug"]').trigger('click')
    await settle()
    expect(emitted).toHaveLength(3)
    expect(emitted[2]).toEqual(['docs', 'triage', 'bug'])

    // Reset detects order difference and restores ['bug', 'docs', 'triage'].
    await wrapper.get('form').trigger('reset')
    await waitForFormResetDeferral()
    await settle()
    expect(emitted).toHaveLength(4)
    expect(emitted[3]).toEqual(['bug', 'docs', 'triage'])
  })

  it('warns with GHOST019 when multiple changes after setup and keeps initial mode', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const multi = ref(true)
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect<boolean>,
              { multiple: multi.value, defaultValue: ['bug'] },
              {
                default: () => [
                  h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                  h(GhostSelectContent, { portal: false }, () => [
                    h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                    h(GhostSelectOption, { value: 'docs' }, () => 'Docs'),
                  ]),
                ],
              },
            )
        },
      }),
    )
    await settle()
    expect(warn).not.toHaveBeenCalled()

    multi.value = false
    await settle()
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('[ghostvue GHOST019]'),
    )
    // Keeps multiple semantics: clicking Docs toggles rather than replacing.
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()
    await wrapper.get('[data-value="docs"]').trigger('click')
    await settle()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Bug, Docs')
    warn.mockRestore()
  })

  it('keeps selection independent of focus and focuses first selected enabled option in DOM order on open', async () => {
    const wrapper = mountAttached(
      multiFixture({
        // Model order has triage before docs, while DOM order has bug, docs, triage.
        props: { defaultValue: ['triage', 'docs'], name: 'labels' },
      }),
    )
    await settle()

    const trigger = wrapper.get('[data-part="trigger"]')
    ;(trigger.element as HTMLElement).focus()
    pressKey(trigger.element, 'ArrowDown')
    await settle()

    // First selected enabled option in rendered DOM order is 'docs'.
    expect(document.activeElement?.getAttribute('data-value')).toBe('docs')

    // Arrow keys, Home, End, and typeahead move focus without changing selection.
    const listbox = wrapper.get('[data-part="listbox"]').element
    pressKey(listbox, 'ArrowDown')
    await settle()
    expect(document.activeElement?.getAttribute('data-value')).toBe('triage')
    pressKey(listbox, 'Home')
    await settle()
    expect(document.activeElement?.getAttribute('data-value')).toBe('bug')
    pressKey(listbox, 'd')
    await settle()
    expect(document.activeElement?.getAttribute('data-value')).toBe('docs')
    expect(wrapper.get('[data-part="value"]').text()).toBe('Needs triage, Docs')
  })

  it('moves focus to next, previous, or listbox when the focused option unmounts while open (S3)', async () => {
    const items = ref([
      { value: 'a', label: 'Alpha', disabled: false },
      { value: 'b', label: 'Beta', disabled: false },
      { value: 'c', label: 'Charlie', disabled: true },
      { value: 'd', label: 'Delta', disabled: false },
    ])
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect<true>,
              { multiple: true },
              {
                default: () => [
                  h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                  h(GhostSelectContent, { portal: false }, () =>
                    items.value.map((item) =>
                      h(
                        GhostSelectOption,
                        {
                          key: item.value,
                          value: item.value,
                          disabled: item.disabled,
                        },
                        () => item.label,
                      ),
                    ),
                  ),
                ],
              },
            )
        },
      }),
    )
    await settle()
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()

    // 1. Focus 'b' and unmount 'b' -> skips disabled 'c' and moves to 'd'.
    ;(wrapper.get('[data-value="b"]').element as HTMLElement).focus()
    items.value = items.value.filter((item) => item.value !== 'b')
    await settle()
    expect(document.activeElement?.getAttribute('data-value')).toBe('d')

    // 2. Unmount 'd' (last enabled) -> skips disabled 'c' and moves to 'a'.
    items.value = items.value.filter((item) => item.value !== 'd')
    await settle()
    expect(document.activeElement?.getAttribute('data-value')).toBe('a')

    // 3. Unmount 'a' (only disabled 'c' remains) -> focuses listbox container so Escape works.
    items.value = items.value.filter((item) => item.value !== 'a')
    await settle()
    const listbox = wrapper.get('[data-part="listbox"]').element
    expect(document.activeElement).toBe(listbox)

    pressKey(listbox, 'Escape')
    await settle()
    expect(
      wrapper.get('[data-part="trigger"]').attributes('aria-expanded'),
    ).toBe('false')
    expect(document.activeElement).toBe(
      wrapper.get('[data-part="trigger"]').element,
    )
  })

  it('keeps disabled selected options selected and submitting, and honors root disabled', async () => {
    const disabledRoot = ref(false)
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('form', null, [
              h(
                GhostSelect<true>,
                {
                  multiple: true,
                  name: 'labels',
                  defaultValue: ['locked', 'bug'],
                  disabled: disabledRoot.value,
                },
                {
                  default: () => [
                    h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                    h(GhostSelectContent, { portal: false }, () =>
                      DEFAULT_LABELS.map((item) =>
                        h(
                          GhostSelectOption,
                          {
                            key: item.value,
                            value: item.value,
                            disabled: item.disabled,
                          },
                          () => item.label,
                        ),
                      ),
                    ),
                  ],
                },
              ),
            ])
        },
      }),
    )
    await settle()

    const form = wrapper.get('form').element as HTMLFormElement
    expect(formEntries(form, 'labels')).toEqual(['locked', 'bug'])
    expect(
      wrapper.get('[data-value="locked"]').attributes('aria-selected'),
    ).toBe('true')
    expect(
      wrapper.get('[data-value="locked"]').attributes('aria-disabled'),
    ).toBe('true')

    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()
    await wrapper.get('[data-value="locked"]').trigger('click')
    await settle()
    expect(formEntries(form, 'labels')).toEqual(['locked', 'bug'])

    disabledRoot.value = true
    await settle()
    expect(formEntries(form, 'labels')).toEqual([])
    expect(wrapper.get('[data-part="value"]').text()).toBe('Locked, Bug')
  })

  it('handles required validity across empty reset anchor, empty-string members, and mirror transitions', async () => {
    const model = ref<string[]>([''])
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('form', null, [
              h(
                GhostSelect<true>,
                {
                  multiple: true,
                  name: 'labels',
                  required: true,
                  modelValue: model.value,
                  'onUpdate:modelValue': (next: string[]) => {
                    model.value = next
                  },
                },
                {
                  default: () => [
                    h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                    h(GhostSelectContent, { portal: false }, () => [
                      h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                      h(GhostSelectOption, { value: 'docs' }, () => 'Docs'),
                    ]),
                  ],
                },
              ),
            ])
        },
      }),
    )
    await settle()

    const form = wrapper.get('form').element as HTMLFormElement
    const emptyMirror = wrapper.get('input.ghost-visually-hidden')
      .element as HTMLInputElement
    expect(emptyMirror.checkValidity()).toBe(false)
    expect(emptyMirror.validationMessage).toBe('Select a value.')
    expect(form.checkValidity()).toBe(false)

    // Controlled [''] -> ['', 'bug']: required moves to bug mirror, still-mounted '' mirror clears customError.
    model.value = ['', 'bug']
    await settle()
    const mirrors = wrapper.findAll('input.ghost-visually-hidden')
    expect(mirrors).toHaveLength(2)
    const firstMirror = mirrors[0]?.element
    const secondMirror = mirrors[1]?.element
    expect(firstMirror).toBeInstanceOf(HTMLInputElement)
    expect(secondMirror).toBeInstanceOf(HTMLInputElement)
    if (
      !(firstMirror instanceof HTMLInputElement) ||
      !(secondMirror instanceof HTMLInputElement)
    ) {
      return
    }
    expect(firstMirror).toBe(emptyMirror)
    expect(firstMirror.required).toBe(false)
    expect(firstMirror.validity.customError).toBe(false)
    expect(secondMirror.required).toBe(true)
    expect(secondMirror.validity.customError).toBe(false)
    expect(form.checkValidity()).toBe(true)

    // Controlled ['bug', '']: valid in reverse order too.
    model.value = ['bug', '']
    await settle()
    expect(form.checkValidity()).toBe(true)

    // Controlled ['bug'] -> toggle bug off -> [] -> reset anchor gets required + customError, toggle bug on clears it.
    model.value = ['bug']
    await settle()
    expect(form.checkValidity()).toBe(true)
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()
    await wrapper.get('[data-value="bug"]').trigger('click')
    await settle()
    expect(model.value).toEqual([])
    expect(formEntries(form, 'labels')).toEqual([])
    const anchor = wrapper.get('input.ghost-visually-hidden')
      .element as HTMLInputElement
    expect(anchor.hasAttribute('name')).toBe(false)
    expect(anchor.required).toBe(true)
    expect(anchor.checkValidity()).toBe(false)
    expect(anchor.validationMessage).toBe('Select a value.')

    // Failed submit focuses trigger and marks aria-invalid.
    form.requestSubmit()
    await settle()
    expect(document.activeElement).toBe(
      wrapper.get('[data-part="trigger"]').element,
    )
    expect(
      wrapper.get('[data-part="trigger"]').attributes('aria-invalid'),
    ).toBe('true')

    await wrapper.get('[data-value="bug"]').trigger('click')
    await settle()
    expect(form.checkValidity()).toBe(true)
    expect(
      wrapper.get('[data-part="trigger"]').attributes('aria-invalid'),
    ).toBeUndefined()
  })

  it('supports external form reset and ignores ancestor form reset when form prop is set', async () => {
    const emitted: string[][] = []
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('div', null, [
              h('form', { id: 'external-filters' }),
              h('form', { id: 'ancestor-form' }, [
                h(
                  GhostSelect<true>,
                  {
                    multiple: true,
                    name: 'tags',
                    form: 'external-filters',
                    defaultValue: ['bug'],
                    'onUpdate:modelValue': (next: string[]) => {
                      emitted.push(next)
                    },
                  },
                  {
                    default: () => [
                      h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                      h(GhostSelectContent, { portal: false }, () => [
                        h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                        h(GhostSelectOption, { value: 'docs' }, () => 'Docs'),
                      ]),
                    ],
                  },
                ),
              ]),
            ])
        },
      }),
    )
    await settle()

    const externalForm = wrapper.get('#external-filters')
      .element as HTMLFormElement
    const ancestorForm = wrapper.get('#ancestor-form')
      .element as HTMLFormElement
    expect(formEntries(externalForm, 'tags')).toEqual(['bug'])

    // Clear every option so only the unnamed reset anchor remains.
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()
    await wrapper.get('[data-value="bug"]').trigger('click')
    await settle()
    expect(formEntries(externalForm, 'tags')).toEqual([])
    const anchor = wrapper.get('input.ghost-visually-hidden')
      .element as HTMLInputElement
    expect(anchor.hasAttribute('name')).toBe(false)
    expect(anchor.getAttribute('form')).toBe('external-filters')

    // Ancestor form reset does not affect externally associated select.
    await wrapper.get('#ancestor-form').trigger('reset')
    await waitForFormResetDeferral()
    await settle()
    expect(formEntries(externalForm, 'tags')).toEqual([])
    expect(emitted).toEqual([[]])
    expect(ancestorForm).toBeTruthy()

    // External form reset restores ['bug'] as a new array.
    await wrapper.get('#external-filters').trigger('reset')
    await waitForFormResetDeferral()
    await settle()
    expect(formEntries(externalForm, 'tags')).toEqual(['bug'])
    expect(emitted).toEqual([[], ['bug']])
  })

  it('tracks exposed element across member mirrors, reset anchor, and unnamed trigger', async () => {
    const name = ref<string | undefined>('labels')
    const selectRef = ref<GhostSelectExposed | null>(null)
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect<true>,
              {
                ref: selectRef,
                multiple: true,
                name: name.value,
                defaultValue: ['bug', 'docs'],
              },
              {
                default: () => [
                  h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                  h(GhostSelectContent, { portal: false }, () => [
                    h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                    h(GhostSelectOption, { value: 'docs' }, () => 'Docs'),
                  ]),
                ],
              },
            )
        },
      }),
    )
    await settle()

    const bugMirror = selectRef.value?.element as HTMLInputElement
    expect(bugMirror.tagName).toBe('INPUT')
    expect(bugMirror.value).toBe('bug')

    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()
    await wrapper.get('[data-value="bug"]').trigger('click')
    await settle()
    const docsMirror = selectRef.value?.element as HTMLInputElement
    expect(docsMirror).not.toBe(bugMirror)
    expect(docsMirror.value).toBe('docs')

    await wrapper.get('[data-value="docs"]').trigger('click')
    await settle()
    const anchor = selectRef.value?.element as HTMLInputElement
    expect(anchor.tagName).toBe('INPUT')
    expect(anchor.hasAttribute('name')).toBe(false)

    await wrapper.get('[data-value="bug"]').trigger('click')
    await settle()
    const restoredBugMirror = selectRef.value?.element as HTMLInputElement
    expect(restoredBugMirror.value).toBe('bug')
    expect(restoredBugMirror.getAttribute('name')).toBe('labels')

    name.value = undefined
    await settle()
    expect(selectRef.value?.element).toBe(
      wrapper.get('[data-part="trigger"]').element,
    )
  })

  it('ignores IME composition keys for multiple-mode toggles', async () => {
    const onModel = vi.fn()
    const wrapper = mountAttached(
      multiFixture({
        props: {
          'onUpdate:modelValue': onModel,
        },
      }),
    )
    await settle()

    await wrapper.get('[data-part="trigger"]').trigger('click')
    await settle()
    const bugEl = wrapper.get('[data-value="bug"]').element as HTMLElement
    bugEl.focus()

    for (const init of [{ isComposing: true }, { keyCode: 229 }] as const) {
      for (const key of ['Enter', ' ']) {
        const event = pressKey(bugEl, key, init)
        await settle()
        expect(event.defaultPrevented).toBe(false)
      }
    }
    expect(onModel).not.toHaveBeenCalled()
  })

  it('renders listSeparator, unknown value fallback, and placeholder slot/prop', async () => {
    const model = ref<string[]>(['bug', 'gone'])
    const wrapper = mountAttached(
      multiFixture({
        props: () => ({
          modelValue: model.value,
          'onUpdate:modelValue': (next: string[]) => {
            model.value = next
          },
          placeholder: 'Pick labels',
          messages: { listSeparator: ' · ' },
        }),
      }),
    )
    await settle()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Bug · gone')
    expect(wrapper.get('[data-part="value"]').attributes('data-state')).toBe(
      'checked',
    )

    model.value = []
    await settle()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Pick labels')
    expect(
      wrapper.get('[data-part="value"]').attributes('data-state'),
    ).toBeUndefined()
  })

  it('exposes multiple, selectedValues, formInputs, and replaceSelection on useGhostSelect', () => {
    let api!: ReturnType<typeof useGhostSelect<true>>
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          api = useGhostSelect({
            multiple: true,
            name: 'tags',
            defaultValue: ['bug', 'docs'],
          })
          return () => h('div')
        },
      }),
    )
    expect(api.multiple.value).toBe(true)
    expect(api.selectedValues.value).toEqual(['bug', 'docs'])
    expect(
      api.formInputs.value.map((i) => ({ name: i.name, value: i.value })),
    ).toEqual([
      { name: 'tags', value: 'bug' },
      { name: 'tags', value: 'docs' },
    ])
    api.replaceSelection(Object.freeze(['docs', 'triage', 'docs']))
    expect(api.selectedValues.value).toEqual(['docs', 'triage'])
    wrapper.unmount()
  })
})
