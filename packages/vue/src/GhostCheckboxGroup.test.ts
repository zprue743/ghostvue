import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'

import { waitForFormResetDeferral } from './form-reset'
import GhostCheckbox from './GhostCheckbox.vue'
import GhostCheckboxGroup from './GhostCheckboxGroup.vue'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldDescription from './GhostFieldDescription.vue'
import type { GhostCheckboxGroupExposed } from './ghost-checkbox-group'
import * as publicVueApi from './index'
import { useGhostCheckboxGroup } from './use-ghost-checkbox-group'

const defaultOptions = ['mentions', 'assignments', 'digest'] as const

function mountGroup(
  props: Record<string, unknown> = {},
  options: readonly {
    value: string
    disabled?: boolean
    name?: string
    form?: string
    ariaInvalid?: boolean | 'true' | 'false'
  }[] = defaultOptions.map((value) => ({ value })),
  attrs: Record<string, unknown> = {},
) {
  return mount(
    defineComponent({
      components: { GhostCheckboxGroup, GhostCheckbox },
      setup() {
        return () =>
          h(GhostCheckboxGroup, props, {
            default: () =>
              options.map((opt) =>
                h(GhostCheckbox, {
                  key: opt.value,
                  value: opt.value,
                  ...(opt.disabled !== undefined
                    ? { disabled: opt.disabled }
                    : {}),
                  ...(opt.name !== undefined ? { name: opt.name } : {}),
                  ...(opt.form !== undefined ? { form: opt.form } : {}),
                  ...(opt.ariaInvalid !== undefined
                    ? { 'aria-invalid': opt.ariaInvalid }
                    : {}),
                  id: `cb-${opt.value || 'empty'}`,
                }),
              ),
          })
      },
    }),
    { attrs },
  )
}

describe('GhostCheckboxGroup', () => {
  it('seeds uncontrolled state from defaultValue and ignores later prop or array mutations', async () => {
    const seed = ['mentions', 'assignments']
    const defaultValue = ref(seed)
    const onUpdate = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCheckboxGroup,
              {
                defaultValue: defaultValue.value,
                name: 'notifications',
                'onUpdate:modelValue': onUpdate,
              },
              {
                default: () =>
                  defaultOptions.map((value) =>
                    h(GhostCheckbox, { value, id: `cb-${value}` }),
                  ),
              },
            )
        },
      }),
    )

    seed.push('digest')
    defaultValue.value = ['digest']
    await nextTick()

    expect(
      (wrapper.get('#cb-mentions').element as HTMLInputElement).checked,
    ).toBe(true)
    expect(
      (wrapper.get('#cb-assignments').element as HTMLInputElement).checked,
    ).toBe(true)
    expect(
      (wrapper.get('#cb-digest').element as HTMLInputElement).checked,
    ).toBe(false)
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('implements controlled transitions, emits new arrays, and handles frozen models', async () => {
    const initial = Object.freeze(['mentions', 'assignments'] as const)
    const model = ref<readonly string[]>(initial)
    const emitted: string[][] = []

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              'form',
              null,
              h(
                GhostCheckboxGroup,
                {
                  modelValue: model.value,
                  name: 'notifications',
                  'onUpdate:modelValue': (next: string[]) => {
                    emitted.push(next)
                    model.value = next
                  },
                },
                {
                  default: () =>
                    defaultOptions.map((value) =>
                      h(GhostCheckbox, { value, id: `cb-${value}` }),
                    ),
                },
              ),
            )
        },
      }),
    )

    const form = wrapper.get('form').element as HTMLFormElement
    expect(emitted).toEqual([])
    expect(new FormData(form).getAll('notifications')).toEqual([
      'mentions',
      'assignments',
    ])

    // Row 2: check digest
    await wrapper.get('#cb-digest').setValue(true)
    expect(emitted[0]).toEqual(['mentions', 'assignments', 'digest'])
    expect(emitted[0]).not.toBe(initial)
    expect(new FormData(form).getAll('notifications')).toEqual([
      'mentions',
      'assignments',
      'digest',
    ])

    // Row 3: uncheck mentions
    await wrapper.get('#cb-mentions').setValue(false)
    expect(emitted[1]).toEqual(['assignments', 'digest'])
    expect(new FormData(form).getAll('notifications')).toEqual([
      'assignments',
      'digest',
    ])

    // Row 4: uncheck all, then check digest then mentions -> consumer order vs DOM order
    model.value = ['assignments']
    await nextTick()
    expect(emitted).toHaveLength(2)

    await wrapper.get('#cb-digest').setValue(true)
    await wrapper.get('#cb-mentions').setValue(true)
    expect(model.value).toEqual(['assignments', 'digest', 'mentions'])
    expect(new FormData(form).getAll('notifications')).toEqual([
      'mentions',
      'assignments',
      'digest',
    ])

    // Row 5–7: duplicates in consumer array
    model.value = Object.freeze(['digest', 'digest'])
    await nextTick()
    expect(emitted).toHaveLength(4)
    expect(new FormData(form).getAll('notifications')).toEqual(['digest'])

    await wrapper.get('#cb-mentions').setValue(true)
    expect(emitted[4]).toEqual(['digest', 'digest', 'mentions'])
    expect(new FormData(form).getAll('notifications')).toEqual([
      'mentions',
      'digest',
    ])

    await wrapper.get('#cb-digest').setValue(false)
    expect(emitted[5]).toEqual(['mentions'])
    expect(new FormData(form).getAll('notifications')).toEqual(['mentions'])

    // Row 8–9: unknown value preserved
    model.value = Object.freeze(['mentions', 'legacy-sms'])
    await nextTick()
    expect(emitted).toHaveLength(6)
    await wrapper.get('#cb-digest').setValue(true)
    expect(emitted[6]).toEqual(['mentions', 'legacy-sms', 'digest'])
    expect(new FormData(form).getAll('notifications')).toEqual([
      'mentions',
      'digest',
    ])
  })

  it('emits nothing on option insert, remove, reorder, parent assignment, or disabled toggle', async () => {
    const model = ref<string[]>(['mentions', 'digest'])
    const options = ref<string[]>(['mentions', 'assignments', 'digest'])
    const disabled = ref(false)
    const onUpdate = vi.fn((next: string[]) => {
      model.value = next
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              'form',
              null,
              h(
                GhostCheckboxGroup,
                {
                  modelValue: model.value,
                  name: 'notifications',
                  disabled: disabled.value,
                  'onUpdate:modelValue': onUpdate,
                },
                {
                  default: () =>
                    options.value.map((value) =>
                      h(GhostCheckbox, {
                        key: value,
                        value,
                        id: `cb-${value}`,
                      }),
                    ),
                },
              ),
            )
        },
      }),
    )

    const form = wrapper.get('form').element as HTMLFormElement

    // Row 10: remove digest
    options.value = ['mentions', 'assignments']
    await nextTick()
    expect(model.value).toEqual(['mentions', 'digest'])
    expect(new FormData(form).getAll('notifications')).toEqual(['mentions'])

    // Row 11: re-insert digest
    options.value = ['mentions', 'assignments', 'digest']
    await nextTick()
    expect(
      (wrapper.get('#cb-digest').element as HTMLInputElement).checked,
    ).toBe(true)
    expect(new FormData(form).getAll('notifications')).toEqual([
      'mentions',
      'digest',
    ])

    // Row 12: insert product-news before digest
    options.value = ['mentions', 'assignments', 'product-news', 'digest']
    await nextTick()
    expect(new FormData(form).getAll('notifications')).toEqual([
      'mentions',
      'digest',
    ])

    // Row 13: reorder options
    options.value = ['digest', 'assignments', 'mentions']
    await nextTick()
    expect(new FormData(form).getAll('notifications')).toEqual([
      'digest',
      'mentions',
    ])

    // Row 15: parent assigns ['digest']
    model.value = ['digest']
    await nextTick()
    expect(new FormData(form).getAll('notifications')).toEqual(['digest'])

    // Row 16: group disabled set to true
    disabled.value = true
    await nextTick()
    expect(new FormData(form).getAll('notifications')).toEqual([])

    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('restores input.checked after nextTick when controlled parent ignores emit (row 14)', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCheckboxGroup,
              {
                modelValue: ['mentions'],
                name: 'notifications',
                'onUpdate:modelValue': onUpdate,
              },
              {
                default: () =>
                  defaultOptions.map((value) =>
                    h(GhostCheckbox, { value, id: `cb-${value}` }),
                  ),
              },
            )
        },
      }),
      { attachTo: document.body },
    )

    const digestInput = wrapper.get('#cb-digest').element as HTMLInputElement
    digestInput.click()
    expect(onUpdate).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledWith(['mentions', 'digest'])

    await nextTick()
    expect(digestInput.checked).toBe(false)
    wrapper.unmount()
  })

  it('handles same-tick controlled activation race vs flushed controlled vs uncontrolled', async () => {
    // Controlled, same-tick synchronous dispatches without flush:
    const controlledModel = ref<string[]>([])
    const controlledEmits: string[][] = []
    const controlledWrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCheckboxGroup,
              {
                modelValue: controlledModel.value,
                'onUpdate:modelValue': (next: string[]) => {
                  controlledEmits.push(next)
                  controlledModel.value = next
                },
              },
              {
                default: () => [
                  h(GhostCheckbox, { value: 'a', id: 'c-a' }),
                  h(GhostCheckbox, { value: 'b', id: 'c-b' }),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )

    const ca = controlledWrapper.get('#c-a').element as HTMLInputElement
    const cb = controlledWrapper.get('#c-b').element as HTMLInputElement
    ca.click()
    cb.click()
    expect(controlledEmits).toEqual([['a'], ['b']])
    expect(controlledModel.value).toEqual(['b'])
    await nextTick()
    expect(ca.checked).toBe(false)
    expect(cb.checked).toBe(true)

    // With await nextTick() between activations:
    controlledModel.value = []
    controlledEmits.length = 0
    await nextTick()
    ca.click()
    await nextTick()
    cb.click()
    await nextTick()
    expect(controlledEmits).toEqual([['a'], ['a', 'b']])
    expect(controlledModel.value).toEqual(['a', 'b'])
    controlledWrapper.unmount()

    // Uncontrolled, two synchronous dispatches accumulate:
    const uncontrolledEmits: string[][] = []
    const uncontrolledWrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCheckboxGroup,
              {
                'onUpdate:modelValue': (next: string[]) => {
                  uncontrolledEmits.push(next)
                },
              },
              {
                default: () => [
                  h(GhostCheckbox, { value: 'a', id: 'u-a' }),
                  h(GhostCheckbox, { value: 'b', id: 'u-b' }),
                ],
              },
            )
        },
      }),
      { attachTo: document.body },
    )

    ;(uncontrolledWrapper.get('#u-a').element as HTMLInputElement).click()
    ;(uncontrolledWrapper.get('#u-b').element as HTMLInputElement).click()
    expect(uncontrolledEmits).toEqual([['a'], ['a', 'b']])
    uncontrolledWrapper.unmount()
  })

  it('keeps GhostCheckbox without value standalone inside a group and warns on member model/defaultValue', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const standaloneModel = ref(false)
    const groupModel = ref<string[]>([])
    const memberEmits = vi.fn()

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostCheckboxGroup,
              {
                modelValue: groupModel.value,
                'onUpdate:modelValue': (next: string[]) => {
                  groupModel.value = next
                },
              },
              {
                default: () => [
                  h(GhostCheckbox, {
                    id: 'standalone',
                    modelValue: standaloneModel.value,
                    'onUpdate:modelValue': (next: boolean) => {
                      standaloneModel.value = next
                    },
                  }),
                  h(GhostCheckbox, {
                    id: 'member-model',
                    value: 'a',
                    modelValue: true,
                    defaultValue: true,
                    'onUpdate:modelValue': memberEmits,
                  }),
                  h(GhostCheckbox, {
                    id: 'member-empty-value',
                    value: '',
                  }),
                ],
              },
            )
        },
      }),
    )

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('[ghostvue GHOST016]'),
    )
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('modelValue'))
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('defaultValue'))

    await wrapper.get('#standalone').setValue(true)
    expect(standaloneModel.value).toBe(true)
    expect(groupModel.value).toEqual([])

    const memberEl = wrapper.get('#member-model').element as HTMLInputElement
    expect(memberEl.checked).toBe(false)
    await wrapper.get('#member-model').setValue(true)
    expect(groupModel.value).toEqual(['a'])
    expect(memberEmits).not.toHaveBeenCalled()

    // Empty-string value is a valid opaque member key.
    await wrapper.get('#member-empty-value').setValue(true)
    expect(groupModel.value).toEqual(['a', ''])

    warn.mockRestore()
  })

  it('warns on duplicate option values and checks both inputs together', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const model = ref<string[]>([])
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              'form',
              null,
              h(
                GhostCheckboxGroup,
                {
                  modelValue: model.value,
                  name: 'notifications',
                  'onUpdate:modelValue': (next: string[]) => {
                    model.value = next
                  },
                },
                {
                  default: () => [
                    h(GhostCheckbox, { value: 'digest', id: 'dup-1' }),
                    h(GhostCheckbox, { value: 'digest', id: 'dup-2' }),
                  ],
                },
              ),
            )
        },
      }),
    )

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('[ghostvue GHOST018]'),
    )
    await wrapper.get('#dup-1').setValue(true)
    expect(model.value).toEqual(['digest'])
    expect((wrapper.get('#dup-1').element as HTMLInputElement).checked).toBe(
      true,
    )
    expect((wrapper.get('#dup-2').element as HTMLInputElement).checked).toBe(
      true,
    )
    expect(
      new FormData(wrapper.get('form').element as HTMLFormElement).getAll(
        'notifications',
      ),
    ).toEqual(['digest', 'digest'])
    warn.mockRestore()
  })

  it('enforces name precedence, warns on conflicting item name, and supports unnamed group FormData', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const namedWrapper = mountGroup(
      { name: 'notifications', defaultValue: ['mentions', 'digest'] },
      [
        { value: 'mentions', name: 'other' },
        { value: 'digest', name: 'notifications' },
      ],
    )
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('[ghostvue GHOST017]'),
    )
    expect(warn).toHaveBeenCalledTimes(1)
    expect(namedWrapper.get('#cb-mentions').attributes('name')).toBe(
      'notifications',
    )
    expect(namedWrapper.get('#cb-digest').attributes('name')).toBe(
      'notifications',
    )
    warn.mockRestore()

    const unnamedWrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              'form',
              null,
              h(
                GhostCheckboxGroup,
                { defaultValue: ['a', 'b'] },
                {
                  default: () => [
                    h(GhostCheckbox, { value: 'a', id: 'u-a' }),
                    h(GhostCheckbox, { value: 'b', id: 'u-b', name: 'extra' }),
                  ],
                },
              ),
            )
        },
      }),
    )
    expect(unnamedWrapper.get('#u-a').attributes('name')).toBeUndefined()
    expect(unnamedWrapper.get('#u-b').attributes('name')).toBe('extra')
    const data = new FormData(unnamedWrapper.get('form').element)
    expect(data.getAll('extra')).toEqual(['b'])
    expect([...data.entries()]).toEqual([['extra', 'b']])
  })

  it('handles native form reset, prevented reset, and select-all reset regression', async () => {
    const onUncontrolledUpdate = vi.fn()
    const seed = ['mentions', 'assignments']
    const uncontrolledWrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              'form',
              null,
              h(
                GhostCheckboxGroup,
                {
                  defaultValue: seed,
                  name: 'notifications',
                  'onUpdate:modelValue': onUncontrolledUpdate,
                },
                {
                  default: () =>
                    defaultOptions.map((value) =>
                      h(GhostCheckbox, { value, id: `r-${value}` }),
                    ),
                },
              ),
            )
        },
      }),
      { attachTo: document.body },
    )

    const form = uncontrolledWrapper.get('form').element as HTMLFormElement

    // No emit when already equal to baseline.
    form.reset()
    await waitForFormResetDeferral()
    expect(onUncontrolledUpdate).not.toHaveBeenCalled()

    // Check digest, then prevented reset does nothing.
    await uncontrolledWrapper.get('#r-digest').setValue(true)
    expect(onUncontrolledUpdate).toHaveBeenCalledTimes(1)
    form.addEventListener(
      'reset',
      (event) => {
        event.preventDefault()
      },
      { once: true },
    )
    form.reset()
    await waitForFormResetDeferral()
    expect(onUncontrolledUpdate).toHaveBeenCalledTimes(1)
    expect(
      (uncontrolledWrapper.get('#r-digest').element as HTMLInputElement)
        .checked,
    ).toBe(true)

    // Unprevented reset emits a fresh copy of baseline once.
    form.reset()
    await waitForFormResetDeferral()
    expect(onUncontrolledUpdate).toHaveBeenCalledTimes(2)
    const resetEmit = onUncontrolledUpdate.mock.calls[1]?.[0] as string[]
    expect(resetEmit).toEqual(['mentions', 'assignments'])
    expect(resetEmit).not.toBe(seed)
    expect(new FormData(form).getAll('notifications')).toEqual([
      'mentions',
      'assignments',
    ])
    uncontrolledWrapper.unmount()

    // Select-all reset regression (controlled v-model + defaultValue + @change):
    const projectDefaults = ['mentions', 'assignments']
    const project = ref<string[]>([...projectDefaults])
    const groupEmits: string[][] = []
    const setAllSpy = vi.fn((checked: boolean) => {
      project.value = checked ? [...defaultOptions] : []
    })

    const selectAllWrapper = mount(
      defineComponent({
        setup() {
          const allProject = () =>
            defaultOptions.every((v) => project.value.includes(v))
          const someProject = () =>
            defaultOptions.some((v) => project.value.includes(v)) &&
            !allProject()
          return () =>
            h('form', null, [
              h(
                GhostCheckboxGroup,
                {
                  modelValue: project.value,
                  defaultValue: projectDefaults,
                  name: 'notifications',
                  'onUpdate:modelValue': (next: string[]) => {
                    groupEmits.push(next)
                    project.value = next
                  },
                },
                {
                  default: () => [
                    h(GhostCheckbox, {
                      id: 'sa',
                      modelValue: allProject(),
                      indeterminate: someProject(),
                      onChange: (event: Event) => {
                        if (event.target instanceof HTMLInputElement) {
                          setAllSpy(event.target.checked)
                        }
                      },
                    }),
                    ...defaultOptions.map((value) =>
                      h(GhostCheckbox, { value, id: `sa-${value}` }),
                    ),
                  ],
                },
              ),
            ])
        },
      }),
      { attachTo: document.body },
    )

    await flushPromises()
    const saInput = selectAllWrapper.get('#sa').element as HTMLInputElement
    expect(saInput.indeterminate).toBe(true)

    // Check every enabled option via select-all click.
    saInput.click()
    await flushPromises()
    expect(setAllSpy).toHaveBeenCalledTimes(1)
    expect(project.value).toEqual(['mentions', 'assignments', 'digest'])
    groupEmits.length = 0
    setAllSpy.mockClear()

    // Reset form: group emits baseline once, never [], setAllSpy never runs, select-all ends mixed.
    ;(selectAllWrapper.get('form').element as HTMLFormElement).reset()
    await waitForFormResetDeferral()
    await flushPromises()

    expect(groupEmits).toEqual([['mentions', 'assignments']])
    expect(setAllSpy).not.toHaveBeenCalled()
    expect(saInput.checked).toBe(false)
    expect(saInput.indeterminate).toBe(true)
    selectAllWrapper.unmount()
  })

  it('enforces root semantics, invalid mapping, class/style merging, and external form omission', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    // Default fieldset root omits role, drops required and form, merges class/style.
    const wrapper = mountGroup(
      { disabled: true, invalid: true },
      [{ value: 'a', disabled: true }],
      {
        class: 'custom-group',
        style: 'gap: 12px',
        required: true,
        form: 'external-form',
      },
    )
    const fieldset = wrapper.get('fieldset')
    expect(fieldset.attributes('role')).toBeUndefined()
    expect(fieldset.attributes('data-part')).toBe('root')
    expect(fieldset.attributes('data-state')).toBe('invalid')
    expect(fieldset.attributes('aria-invalid')).toBe('true')
    expect(fieldset.attributes('disabled')).toBeDefined()
    expect(fieldset.attributes('required')).toBeUndefined()
    expect(fieldset.attributes('form')).toBeUndefined()
    expect(fieldset.classes()).toEqual(['ghost-checkbox-group', 'custom-group'])
    expect(fieldset.attributes('style')).toContain('gap: 12px')
    expect(wrapper.get('#cb-a').attributes('aria-invalid')).toBeUndefined()
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('[ghostvue GHOST015]'),
    )

    // Non-fieldset root gets role="group", disabled data-state when not invalid.
    const divWrapper = mountGroup({ as: 'div', disabled: true })
    const divRoot = divWrapper.get('div')
    expect(divRoot.attributes('role')).toBe('group')
    expect(divRoot.attributes('data-state')).toBe('disabled')
    expect(divRoot.attributes('disabled')).toBeUndefined()

    // Invalid with zero members and GhostFieldControl fallthrough:
    const fieldInvalid = ref(false)
    const fieldWrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostField,
              { invalid: fieldInvalid.value },
              {
                default: () => [
                  h(GhostFieldControl, null, {
                    default: (field: Record<string, unknown>) =>
                      h(GhostCheckboxGroup, { ...field, id: 'field-group' }),
                  }),
                  h(GhostFieldDescription, null, {
                    default: () => 'Select options.',
                  }),
                ],
              },
            )
        },
      }),
    )
    await flushPromises()
    expect(
      fieldWrapper.get('#field-group').attributes('aria-invalid'),
    ).toBeUndefined()
    fieldInvalid.value = true
    await nextTick()
    expect(fieldWrapper.get('#field-group').attributes('aria-invalid')).toBe(
      'true',
    )
    expect(fieldWrapper.get('#field-group').attributes('data-state')).toBe(
      'invalid',
    )

    // Per-option aria-invalid stays on that input only.
    const perOption = mountGroup({ invalid: false }, [
      { value: 'a', ariaInvalid: 'true' },
      { value: 'b' },
    ])
    expect(perOption.get('#cb-a').attributes('aria-invalid')).toBe('true')
    expect(perOption.get('#cb-b').attributes('aria-invalid')).toBeUndefined()

    // Member form attribute is consumed (including in production mode), non-member keeps form.
    const origEnv = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    try {
      const formWrapper = mount(
        defineComponent({
          setup() {
            return () =>
              h(GhostCheckboxGroup, null, {
                default: () => [
                  h(GhostCheckbox, {
                    value: 'a',
                    id: 'm-form',
                    form: 'external-b',
                  }),
                  h(GhostCheckbox, { id: 's-form', form: 'external-b' }),
                ],
              })
          },
        }),
      )
      expect(formWrapper.get('#m-form').element.hasAttribute('form')).toBe(
        false,
      )
      expect(formWrapper.get('#s-form').attributes('form')).toBe('external-b')
    } finally {
      if (origEnv === undefined) {
        delete process.env.NODE_ENV
      } else {
        process.env.NODE_ENV = origEnv
      }
      warn.mockRestore()
    }
  })

  it('exposes focus() and blur() and restores focus when the focused member unmounts', async () => {
    const groupRef = ref<GhostCheckboxGroupExposed | null>(null)
    const options = ref([
      { value: 'mentions', disabled: false },
      { value: 'assignments', disabled: false },
      { value: 'digest', disabled: false },
    ])
    const showGroup = ref(true)
    const model = ref<string[]>(['assignments'])

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h('div', null, [
              h('button', { id: 'outside', type: 'button' }, 'Outside'),
              showGroup.value
                ? h(
                    GhostCheckboxGroup,
                    {
                      ref: groupRef,
                      modelValue: model.value,
                    },
                    {
                      default: () =>
                        options.value.map((opt) =>
                          h(GhostCheckbox, {
                            key: opt.value,
                            value: opt.value,
                            disabled: opt.disabled,
                            id: `f-${opt.value}`,
                          }),
                        ),
                    },
                  )
                : null,
            ])
        },
      }),
      { attachTo: document.body },
    )

    // focus() targets first enabled checked member.
    groupRef.value?.focus()
    expect(document.activeElement).toBe(wrapper.get('#f-assignments').element)

    // blur() blurs active member inside group.
    groupRef.value?.blur()
    expect(document.activeElement).toBe(document.body)

    // Removing focused middle member focuses next enabled member (digest).
    ;(wrapper.get('#f-assignments').element as HTMLInputElement).focus()
    options.value = [
      { value: 'mentions', disabled: false },
      { value: 'digest', disabled: false },
    ]
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(wrapper.get('#f-digest').element)

    // Removing focused last member focuses previous enabled member (mentions).
    options.value = [{ value: 'mentions', disabled: false }]
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(wrapper.get('#f-mentions').element)

    // Removing last remaining enabled member leaves focus on body.
    options.value = []
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(document.body)

    // When whole group unmounts, nothing steals focus.
    options.value = [{ value: 'mentions', disabled: false }]
    await nextTick()
    ;(wrapper.get('#f-mentions').element as HTMLInputElement).focus()
    showGroup.value = false
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(document.body)

    wrapper.unmount()
  })

  it('exports public surface without an injection key or provider', () => {
    expect(publicVueApi).toHaveProperty('GhostCheckboxGroup')
    expect(publicVueApi).toHaveProperty('useGhostCheckboxGroup')
    expect(publicVueApi).not.toHaveProperty('ghostCheckboxGroupContextKey')
    expect(publicVueApi).not.toHaveProperty('GhostCheckboxGroupProvider')

    // Calling useGhostCheckboxGroup on a plain div does not make child GhostCheckboxes members.
    const wrapper = mount(
      defineComponent({
        setup() {
          useGhostCheckboxGroup({ defaultValue: ['a'] })
          return () =>
            h('div', null, [h(GhostCheckbox, { value: 'a', id: 'plain-a' })])
        },
      }),
    )
    expect((wrapper.get('#plain-a').element as HTMLInputElement).checked).toBe(
      false,
    )
  })
})
