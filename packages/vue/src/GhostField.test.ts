import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostCheckbox from './GhostCheckbox.vue'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldDescription from './GhostFieldDescription.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostForm from './GhostForm.vue'
import GhostInput from './GhostInput.vue'
import type { GhostFieldSlotProps } from './ghost-field'

function mountWithNoVueWarnings(
  component: ReturnType<typeof defineComponent>,
): { wrapper: VueWrapper; warnings: string[] } {
  const warnings: string[] = []
  const wrapper = mount(component, {
    global: {
      config: {
        warnHandler: (message: string) => {
          warnings.push(message)
        },
      },
    },
  })
  return { wrapper, warnings }
}

function mountInputField(options?: {
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  error?: string
  description?: string
}) {
  return mount(
    defineComponent({
      setup() {
        const value = ref('')
        return () =>
          h(
            GhostField,
            {
              invalid: options?.invalid ?? false,
              disabled: options?.disabled ?? false,
              required: options?.required ?? false,
            },
            () => [
              h(GhostFieldLabel, {}, () => 'Workspace name'),
              options?.description
                ? h(GhostFieldDescription, {}, () => options.description ?? '')
                : null,
              options?.error !== undefined
                ? h(GhostFieldError, {}, () => options.error ?? '')
                : null,
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, { ...field, modelValue: value.value }),
              }),
            ],
          )
      },
    }),
  )
}

describe('GhostField', () => {
  it('wires label for, control id, and describedby', async () => {
    const wrapper = mountInputField({
      description: 'Shown on invoices.',
    })
    await flushPromises()
    const input = wrapper.get('input')
    const label = wrapper.get('label')
    expect(label.attributes('for')).toBe(input.attributes('id'))
    expect(input.attributes('aria-describedby')).toContain(
      wrapper.get('[data-part="description"]').attributes('id'),
    )
    wrapper.unmount()
  })

  it('includes error id in aria-describedby when invalid', async () => {
    const wrapper = mountInputField({
      invalid: true,
      error: 'Enter at least three characters.',
    })
    await flushPromises()
    const input = wrapper.get('input')
    const error = wrapper.get('[data-part="error"]')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toContain(
      error.attributes('id'),
    )
    expect(error.text()).toBe('Enter at least three characters.')
    wrapper.unmount()
  })

  it('omits empty error from the accessibility tree', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, null, () => [
              h(GhostFieldLabel, {}, () => 'Title'),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
              h(GhostFieldError),
            ])
        },
      }),
    )
    const error = wrapper.get('[data-part="error"]')
    expect(error.attributes('hidden')).toBeDefined()
    expect(error.attributes('role')).toBeUndefined()
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('toggles reactive error text in aria-describedby', async () => {
    const errorMessage = ref('')
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: true }, () => [
              h(GhostFieldLabel, {}, () => 'Name'),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
              h(GhostFieldError, {}, () => errorMessage.value),
            ])
        },
      }),
    )

    const input = () => wrapper.get('input')
    await nextTick()
    expect(input().attributes('aria-describedby')).toBeUndefined()
    expect(
      wrapper.get('[data-part="error"]').attributes('hidden'),
    ).toBeDefined()

    errorMessage.value = 'Too short'
    await nextTick()
    const errorId = wrapper.get('[data-part="error"]').attributes('id')
    expect(
      wrapper.get('[data-part="error"]').attributes('hidden'),
    ).toBeUndefined()
    expect(input().attributes('aria-describedby')).toBe(errorId)

    errorMessage.value = ''
    await nextTick()
    expect(
      wrapper.get('[data-part="error"]').attributes('hidden'),
    ).toBeDefined()
    expect(input().attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('toggles GhostFieldError with v-if', async () => {
    const showError = ref(false)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: true }, () => [
              h(GhostFieldLabel, {}, () => 'Name'),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
              showError.value ? h(GhostFieldError, {}, () => 'Required') : null,
            ])
        },
      }),
    )

    const input = () => wrapper.get('input')
    await nextTick()
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
    expect(input().attributes('aria-describedby')).toBeUndefined()

    showError.value = true
    await flushPromises()
    const errorId = wrapper.get('[data-part="error"]').attributes('id')
    expect(input().attributes('aria-describedby')).toBe(errorId)

    showError.value = false
    await nextTick()
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
    expect(input().attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('includes description in aria-describedby only when visible', async () => {
    const hint = ref('')
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, null, () => [
              h(GhostFieldLabel, {}, () => 'Name'),
              h(GhostFieldDescription, {}, () => hint.value),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
            ])
        },
      }),
    )

    await nextTick()
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined()

    hint.value = 'Visible on receipts'
    await nextTick()
    const descriptionId = wrapper
      .get('[data-part="description"]')
      .attributes('id')
    expect(wrapper.get('input').attributes('aria-describedby')).toBe(
      descriptionId,
    )

    hint.value = ''
    await nextTick()
    expect(
      wrapper.get('[data-part="description"]').attributes('hidden'),
    ).toBeDefined()
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('emits no Vue warnings when error text changes', async () => {
    const errorMessage = ref('')
    const { wrapper, warnings } = mountWithNoVueWarnings(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: true }, () => [
              h(GhostFieldLabel, {}, () => 'Name'),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
              h(GhostFieldError, {}, () => errorMessage.value),
            ])
        },
      }),
    )

    errorMessage.value = 'Too short'
    await nextTick()
    errorMessage.value = ''
    await nextTick()
    wrapper.unmount()
    expect(warnings).toEqual([])
  })

  it('propagates disabled and required to the control', () => {
    const wrapper = mountInputField({ disabled: true, required: true })
    const input = wrapper.get('input')
    expect(input.attributes('disabled')).toBeDefined()
    expect(input.attributes('required')).toBeDefined()
    expect(wrapper.get('.ghost-field').attributes('data-state')).toBe(
      'disabled',
    )
    wrapper.unmount()
  })

  it('prefers invalid data-state over disabled', () => {
    const wrapper = mountInputField({ disabled: true, invalid: true })
    expect(wrapper.get('.ghost-field').attributes('data-state')).toBe('invalid')
    wrapper.unmount()
  })

  it('associates a wrapping label with a checkbox', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, null, () => [
              h(
                GhostFieldLabel,
                { associate: 'wrap' },
                {
                  default: () => [
                    h(GhostFieldControl, null, {
                      default: (field: Record<string, unknown>) =>
                        h(GhostCheckbox, field),
                    }),
                    ' Email me digest summaries',
                  ],
                },
              ),
            ])
        },
      }),
    )
    const label = wrapper.get('label')
    expect(label.attributes('for')).toBeUndefined()
    expect(label.find('input[type="checkbox"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('honors a custom control id on the root', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { id: 'custom-filter-id' }, () => [
              h(GhostFieldLabel, {}, () => 'Filter'),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
            ])
        },
      }),
    )
    expect(wrapper.get('input').attributes('id')).toBe('custom-filter-id')
    expect(wrapper.get('label').attributes('for')).toBe('custom-filter-id')
    wrapper.unmount()
  })

  it('shows a required marker on the label', () => {
    const wrapper = mountInputField({ required: true })
    expect(wrapper.get('[data-part="required-indicator"]').text()).toContain(
      '*',
    )
    wrapper.unmount()
  })

  it('toggles error role and aria-describedby from a template parent', async () => {
    const wrapper = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldError,
          GhostFieldLabel,
        },
        setup() {
          const message = ref('')
          const showError = ref(true)
          return { message, showError }
        },
        template: `
          <GhostField :invalid="true">
            <GhostFieldLabel>Name</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <input type="text" v-bind="field" data-test="control" />
            </GhostFieldControl>
            <GhostFieldError v-if="showError">{{ message }}</GhostFieldError>
          </GhostField>
        `,
      }),
    )

    const error = () => wrapper.get('[data-part="error"]')
    const input = () => wrapper.get('[data-test="control"]')

    expect(error().attributes('hidden')).toBeDefined()
    expect(error().attributes('role')).toBeUndefined()
    expect(input().attributes('aria-describedby')).toBeUndefined()

    wrapper.vm.message = 'Required'
    await flushPromises()
    const errorId = error().attributes('id')
    expect(error().attributes('role')).toBe('alert')
    expect(error().attributes('hidden')).toBeUndefined()
    expect(input().attributes('aria-describedby')).toBe(errorId)

    wrapper.vm.message = ''
    await flushPromises()
    expect(error().attributes('hidden')).toBeDefined()
    expect(error().attributes('role')).toBeUndefined()
    expect(input().attributes('aria-describedby')).toBeUndefined()

    wrapper.vm.showError = false
    await nextTick()
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
    expect(input().attributes('aria-describedby')).toBeUndefined()

    wrapper.vm.showError = true
    wrapper.vm.message = 'Required'
    await flushPromises()
    expect(error().attributes('role')).toBe('alert')
    expect(input().attributes('aria-describedby')).toBe(errorId)

    wrapper.unmount()
  })

  it('renders deterministic SSR markup without a mounted root ref', () => {
    const wrapper = mount(GhostField, {
      slots: { default: 'Child' },
    })
    expect(wrapper.get('.ghost-field').attributes('data-ghost-field')).toBe('')
    expect(wrapper.get('.ghost-field').attributes('data-part')).toBe('root')
    wrapper.unmount()
  })

  it('uses custom description and error ids in aria-describedby', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: true }, () => [
              h(GhostFieldLabel, {}, () => 'Email'),
              h(
                GhostFieldDescription,
                { id: 'custom-hint' },
                () => 'Work email only.',
              ),
              h(
                GhostFieldError,
                { id: 'custom-error' },
                () => 'Enter a valid email.',
              ),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
            ])
        },
      }),
    )

    await flushPromises()
    const input = wrapper.get('input')
    const description = wrapper.get('[data-part="description"]')
    const error = wrapper.get('[data-part="error"]')

    expect(description.attributes('id')).toBe('custom-hint')
    expect(error.attributes('id')).toBe('custom-error')
    expect(input.attributes('aria-describedby')).toBe(
      'custom-hint custom-error',
    )
    wrapper.unmount()
  })

  it('supports mixed custom and generated description/error ids', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: true }, () => [
              h(GhostFieldLabel, {}, () => 'Email'),
              h(
                GhostFieldDescription,
                { id: 'custom-hint' },
                () => 'Work email only.',
              ),
              h(GhostFieldError, {}, () => 'Enter a valid email.'),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
            ])
        },
      }),
    )

    await flushPromises()
    const input = wrapper.get('input')
    const errorId = wrapper.get('[data-part="error"]').attributes('id') ?? ''

    expect(errorId).toMatch(/^ghost-field-error-/)
    expect(input.attributes('aria-describedby')).toBe(`custom-hint ${errorId}`)
    wrapper.unmount()
  })

  it('updates aria-describedby dynamically when custom ids change or fall back', async () => {
    const hintId = ref<string | undefined>('custom-hint')
    const errorId = ref<string | undefined>('custom-error')

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: true }, () => [
              h(GhostFieldLabel, {}, () => 'Username'),
              h(
                GhostFieldDescription,
                { id: hintId.value },
                () => 'Lowercase letters only.',
              ),
              h(GhostFieldError, { id: errorId.value }, () => 'Already taken.'),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
            ])
        },
      }),
    )

    await flushPromises()
    const input = () => wrapper.get('input')
    const description = () => wrapper.get('[data-part="description"]')
    const error = () => wrapper.get('[data-part="error"]')

    expect(input().attributes('aria-describedby')).toBe(
      'custom-hint custom-error',
    )

    hintId.value = 'updated-hint'
    await flushPromises()
    expect(description().attributes('id')).toBe('updated-hint')
    expect(input().attributes('aria-describedby')).toBe(
      'updated-hint custom-error',
    )

    hintId.value = undefined
    errorId.value = ''
    await flushPromises()
    const fallbackHintId = description().attributes('id') ?? ''
    const fallbackErrorId = error().attributes('id') ?? ''
    expect(fallbackHintId).toMatch(/^ghost-field-description-/)
    expect(fallbackErrorId).toMatch(/^ghost-field-error-/)
    expect(input().attributes('aria-describedby')).toBe(
      `${fallbackHintId} ${fallbackErrorId}`,
    )
    wrapper.unmount()
  })

  it('clears custom ids from aria-describedby on unmount', async () => {
    const showDescription = ref(true)
    const showError = ref(true)

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: true }, () => [
              h(GhostFieldLabel, {}, () => 'Token'),
              showDescription.value
                ? h(GhostFieldDescription, { id: 'custom-hint' }, () => 'Hint')
                : null,
              showError.value
                ? h(GhostFieldError, { id: 'custom-error' }, () => 'Error')
                : null,
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
            ])
        },
      }),
    )

    await flushPromises()
    const input = () => wrapper.get('input')
    expect(input().attributes('aria-describedby')).toBe(
      'custom-hint custom-error',
    )

    showError.value = false
    await flushPromises()
    expect(input().attributes('aria-describedby')).toBe('custom-hint')

    showDescription.value = false
    await flushPromises()
    expect(input().attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('inspects content when GhostFieldDescription and GhostFieldError use component hosts', async () => {
    const CustomDescription = defineComponent({
      setup(_props, { attrs, slots }) {
        return () => h('p', attrs, slots['default']?.())
      },
    })
    const CustomError = defineComponent({
      setup(_props, { attrs, slots }) {
        return () => h('span', attrs, slots['default']?.())
      },
    })

    const errorMessage = ref('Required field')
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: true }, () => [
              h(GhostFieldLabel, {}, () => 'Name'),
              h(
                GhostFieldDescription,
                { as: CustomDescription },
                () => 'Helpful hint',
              ),
              h(GhostFieldError, { as: CustomError }, () => errorMessage.value),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
            ])
        },
      }),
    )

    await flushPromises()
    const input = () => wrapper.get('input')
    const description = () => wrapper.get('[data-part="description"]')
    const error = () => wrapper.get('[data-part="error"]')

    const descriptionId = description().attributes('id') ?? ''
    const errorId = error().attributes('id') ?? ''
    expect(description().attributes('hidden')).toBeUndefined()
    expect(error().attributes('hidden')).toBeUndefined()
    expect(descriptionId).not.toBe('')
    expect(errorId).not.toBe('')
    expect(input().attributes('aria-describedby')).toBe(
      `${descriptionId} ${errorId}`,
    )

    errorMessage.value = ''
    await flushPromises()
    expect(error().attributes('hidden')).toBeDefined()
    expect(input().attributes('aria-describedby')).toBe(
      description().attributes('id'),
    )
    wrapper.unmount()
  })

  it('handles component hosts that render non-element nodes without throwing', async () => {
    const TextOnlyHost = defineComponent({
      inheritAttrs: false,
      setup(_props, { slots }) {
        return () => slots['default']?.()
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: true }, () => [
              h(GhostFieldLabel, {}, () => 'Name'),
              h(GhostFieldDescription, { as: TextOnlyHost }, () => 'Text hint'),
              h(GhostFieldError, { as: TextOnlyHost }, () => 'Text error'),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
            ])
        },
      }),
    )

    await flushPromises()
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('corrects a description whose slot component renders nothing', async () => {
    const hint = ref('')
    const MaybeHint = defineComponent(() => () => hint.value || null)
    const wrapper = mount(
      defineComponent(
        () => () =>
          h(GhostField, null, () => [
            h(GhostFieldDescription, null, () => h(MaybeHint)),
            h(GhostFieldControl, null, {
              default: (field: Record<string, unknown>) => h(GhostInput, field),
            }),
          ]),
      ),
    )
    await flushPromises()
    const description = wrapper.get('[data-part="description"]')
    expect(description.attributes('hidden')).toBeDefined()
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('unlinks a description removed right after it mounts', async () => {
    const shown = ref(true)
    const wrapper = mount(
      defineComponent(
        () => () =>
          h(GhostField, null, () => [
            shown.value
              ? h(GhostFieldDescription, null, () => 'Shown on invoices.')
              : null,
            h(GhostFieldControl, null, {
              default: (field: Record<string, unknown>) => h(GhostInput, field),
            }),
          ]),
      ),
    )
    expect(wrapper.get('input').attributes('aria-describedby')).toBeDefined()
    shown.value = false
    await flushPromises()
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('GhostField replaced parts', () => {
  // `v-if` / `v-else` and a changed `key` set up the new part before the old
  // part's unmount hook runs.
  it.each([
    ['description', 'default', GhostFieldDescription],
    ['description', 'custom', GhostFieldDescription],
    ['error', 'default', GhostFieldError],
    ['error', 'custom', GhostFieldError],
  ])(
    'keeps the control linked to a replaced %s with a %s id',
    async (part, ids, component) => {
      const version = ref(1)
      const text = ref('Shown on invoices.')
      const wrapper = mount(
        defineComponent(
          () => () =>
            h(GhostField, null, () => [
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostInput, field),
              }),
              h(
                component,
                {
                  key: version.value,
                  ...(ids === 'custom'
                    ? { id: `part-${String(version.value)}` }
                    : {}),
                },
                () => text.value,
              ),
            ]),
        ),
      )
      const describedBy = () =>
        wrapper.get('input').attributes('aria-describedby')
      const partId = () => wrapper.get(`[data-part="${part}"]`).attributes('id')
      await flushPromises()
      expect(describedBy()).toBe(partId())

      version.value = 2
      await flushPromises()
      expect(describedBy()).toBe(partId())

      text.value = ''
      await flushPromises()
      expect(describedBy()).toBeUndefined()

      // Replaced by a part that never had content.
      text.value = 'Back again.'
      await flushPromises()
      expect(describedBy()).toBe(partId())
      version.value = 3
      text.value = ''
      await flushPromises()
      expect(describedBy()).toBeUndefined()
      wrapper.unmount()
    },
  )
})

describe('GhostField short form', () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  const input = (field: Record<string, unknown>) => h(GhostInput, field)
  const boundInput = ({ control }: GhostFieldSlotProps) => input({ ...control })

  function mountField(
    getProps: () => Record<string, unknown>,
    slot: (props: GhostFieldSlotProps) => unknown = boundInput,
  ): VueWrapper {
    return mount(
      defineComponent(() => () => h(GhostField, getProps(), { default: slot })),
      { attachTo: document.body },
    )
  }

  /** Generated IDs differ between two fields; everything else must not. */
  function markupOf(wrapper: VueWrapper): string {
    const root = (wrapper.element as Element).cloneNode(true) as Element
    const comments = document.createNodeIterator(root, NodeFilter.SHOW_COMMENT)
    while (comments.nextNode()) (comments.referenceNode as Comment).remove()
    return root.outerHTML.replace(/(ghost-field-[a-z]+)-[\w-]+/g, '$1')
  }

  it.each([
    { name: 'valid', state: {} },
    { name: 'invalid', state: { invalid: true } },
    { name: 'required', state: { required: true } },
    { name: 'disabled', state: { disabled: true } },
  ])('renders what the parts render when $name', async ({ state }) => {
    const short = mountField(() => ({
      label: 'Email',
      description: 'For receipts.',
      ...state,
    }))
    const parts = mountField(
      () => state,
      () => [
        h(GhostFieldLabel, null, () => 'Email'),
        h(GhostFieldDescription, null, () => 'For receipts.'),
        h(GhostFieldControl, null, { default: input }),
        h(GhostFieldError),
      ],
    )
    await flushPromises()

    expect(markupOf(short)).toBe(markupOf(parts))
    expect(short.get('label').attributes('for')).toBe(
      short.get('input').attributes('id'),
    )
    short.unmount()
    parts.unmount()
  })

  it('links each message once and only while it exists', async () => {
    const state = ref<Record<string, unknown>>({ label: 'Email' })
    const wrapper = mountField(() => state.value)
    const field = wrapper.get('input')
    async function describedTexts(
      next: Record<string, unknown>,
    ): Promise<(string | undefined)[]> {
      state.value = { label: 'Email', ...next }
      await flushPromises()
      const ids = field.attributes('aria-describedby')?.split(' ') ?? []
      expect(new Set(ids).size).toBe(ids.length)
      return ids.map((id) => document.getElementById(id)?.textContent)
    }

    expect(await describedTexts({})).toEqual([])
    expect(await describedTexts({ description: 'Hint' })).toEqual(['Hint'])
    expect(
      await describedTexts({ description: 'New hint', error: 'Taken' }),
    ).toEqual(['New hint', 'Taken'])
    expect(wrapper.get('[role="alert"]').text()).toBe('Taken')
    expect(field.attributes('aria-invalid')).toBe('true')

    expect(await describedTexts({ error: 'Too short' })).toEqual(['Too short'])
    expect(await describedTexts({ description: '', error: '' })).toEqual([])
    expect(wrapper.find('[data-part="description"]').exists()).toBe(false)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(field.attributes('aria-invalid')).toBeUndefined()
    wrapper.unmount()
  })

  it('puts error before the messages of the form, and leaves the form alone', async () => {
    const error = ref<string | undefined>('From the app')
    let isFormInvalid: boolean | undefined
    const slot = ({ control, errors }: GhostFieldSlotProps) => [
      input({ ...control }),
      h('output', errors.join('|')),
    ]
    const wrapper = mount(
      defineComponent(
        () => () =>
          h(
            GhostForm,
            {
              values: { email: '' },
              schema: {
                '~standard': {
                  version: 1 as const,
                  vendor: 'test',
                  validate: (value: unknown) => ({
                    value: value as { email: string },
                  }),
                },
              },
              initialIssues: [{ message: 'From the form', path: ['email'] }],
            },
            {
              default: ({ isInvalid }: { isInvalid: boolean }) => {
                isFormInvalid = isInvalid
                return [
                  h(
                    GhostField,
                    { name: 'email', label: 'Email', error: error.value },
                    { default: slot },
                  ),
                  h(
                    GhostField,
                    { name: 'other', error: error.value },
                    { default: slot },
                  ),
                ]
              },
            },
          ),
      ),
    )
    await flushPromises()
    const outputs = () => wrapper.findAll('output').map((node) => node.text())
    expect(outputs()).toEqual(['From the app|From the form', 'From the app'])
    expect(wrapper.get('[role="alert"]').text()).toBe('From the app')

    error.value = undefined
    await flushPromises()
    expect(outputs()).toEqual(['From the form', ''])
    expect(isFormInvalid).toBe(true)
    wrapper.unmount()
  })

  it('hides every message with :invalid="false"', async () => {
    const wrapper = mountField(() => ({
      label: 'Email',
      error: 'Taken',
      invalid: false,
    }))
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('input').attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('names a group by its label ID', () => {
    const wrapper = mountField(
      () => ({ label: 'Channel' }),
      ({ control, labelId }) =>
        h('div', { id: control.id, role: 'group', 'aria-labelledby': labelId }),
    )
    const group = wrapper.get('[role="group"]')
    expect(
      document.getElementById(group.attributes('aria-labelledby') ?? '')
        ?.textContent,
    ).toBe('Channel')
    wrapper.unmount()
  })

  it('links label and description on the server and hydrates without a mismatch', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const Host = defineComponent(
      () => () =>
        h('div', [
          h(
            GhostField,
            { label: 'Email', description: 'For receipts.' },
            { default: boundInput },
          ),
          h(
            GhostField,
            { label: 'Name', error: 'Enter a name.' },
            { default: boundInput },
          ),
        ]),
    )
    const html = await renderToString(createSSRApp(Host))
    const root = document.createElement('div')
    root.innerHTML = html
    document.body.append(root)
    const [email, name] = root.querySelectorAll('input')
    expect(email?.labels?.[0]?.textContent).toContain('Email')
    expect(name?.labels?.[0]?.textContent).toContain('Name')
    expect(
      document.getElementById(email?.getAttribute('aria-describedby') ?? '')
        ?.textContent,
    ).toBe('For receipts.')

    const app = createSSRApp(Host)
    app.mount(root)
    await flushPromises()
    expect(root.querySelectorAll('input')[1]).toBe(name)
    expect(
      document.getElementById(name?.getAttribute('aria-describedby') ?? '')
        ?.textContent,
    ).toBe('Enter a name.')
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
    root.remove()
  })

  it('does not render again for a new message when the slot does not use control', async () => {
    const error = ref('')
    let renders = 0
    const wrapper = mountField(
      () => ({}),
      () => {
        renders += 1
        return [
          h(GhostFieldControl, null, { default: input }),
          h(GhostFieldDescription, null, () => 'Hint'),
          h(
            defineComponent(
              () => () => h(GhostFieldError, null, () => error.value),
            ),
          ),
        ]
      },
    )
    await flushPromises()
    error.value = 'Taken'
    await flushPromises()
    expect(wrapper.get('input').attributes('aria-describedby')).toContain(' ')
    expect(renders).toBe(1)
    wrapper.unmount()
  })

  describe('development warnings', () => {
    function spyOnCodes(): () => string[] {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      return () =>
        warn.mock.calls.map(([message]) =>
          String(message).replace(/ See https.*/, ''),
        )
    }

    it('warns once for each part that repeats a prop', async () => {
      const codes = spyOnCodes()
      const label = ref('Email')
      const wrapper = mountField(
        () => ({ label: label.value, description: 'Hint' }),
        (slotProps) => [
          h(GhostFieldLabel, null, () => 'Email'),
          h(GhostFieldDescription, null, () => 'Hint'),
          boundInput(slotProps),
          h(GhostFieldError),
        ],
      )
      label.value = 'Work email'
      await flushPromises()
      expect(codes()).toEqual(
        [
          ['GhostFieldLabel', 'label'],
          ['GhostFieldDescription', 'description'],
          ['GhostFieldError', 'label'],
        ].map(
          ([part, prop]) =>
            `[ghostvue GHOST126] GhostField already renders a ${String(part)} because of its ${String(prop)} prop, so the ${String(part)} inside it repeats the text. Remove one of the two.`,
        ),
      )
      wrapper.unmount()
    })

    it('accepts a label prop with a description part', async () => {
      const codes = spyOnCodes()
      const wrapper = mountField(
        () => ({ label: 'Email' }),
        (slotProps) => [
          boundInput(slotProps),
          h(GhostFieldDescription, null, () => 'Hint'),
        ],
      )
      await flushPromises()
      expect(codes()).toEqual([])
      wrapper.unmount()
    })

    it.each([
      ['development', 1],
      ['production', 0],
    ])('reports a forgotten control in %s: %i', async (mode, count) => {
      vi.stubEnv('NODE_ENV', mode)
      const codes = spyOnCodes()
      const wrapper = mountField(
        () => ({ label: 'Email' }),
        () => h(GhostInput),
      )
      await flushPromises()
      expect(codes()).toHaveLength(count)
      expect(codes().join('')).toContain(count ? '[ghostvue GHOST127]' : '')
      wrapper.unmount()
    })
  })
})
