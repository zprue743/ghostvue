import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'

import type { GhostFieldsetExposed } from './ghost-fieldset'
import type { StandardSchemaV1 } from './ghost-form'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostFieldset from './GhostFieldset.vue'
import GhostForm from './GhostForm.vue'
import GhostInput from './GhostInput.vue'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

interface Billing {
  billing: { street: string; city: string }
}

const TOGETHER = 'Check the street and city together.'

/** Reports the group when only one of the two fields is filled. */
const schema: StandardSchemaV1<Billing> = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate(raw) {
      const value = raw as Billing
      return Boolean(value.billing.street) === Boolean(value.billing.city)
        ? { value }
        : { issues: [{ message: TOGETHER, path: ['billing'] }] }
    },
  },
}

function field(name: string, label: string, values: Billing['billing']) {
  const key = name as keyof Billing['billing']
  return h(GhostField, { name: `billing.${name}` }, () => [
    h(GhostFieldLabel, null, () => label),
    h(GhostFieldControl, null, {
      default: (props: Record<string, unknown>) =>
        h(GhostInput, {
          ...props,
          name,
          modelValue: values[key],
          'onUpdate:modelValue': (next: string) => {
            values[key] = next
          },
        }),
    }),
    h(GhostFieldError),
  ])
}

function mountForm(
  formProps: Record<string, unknown> = {},
  groupProps: Record<string, unknown> = {},
  extra: () => unknown = () => null,
) {
  const values = reactive<Billing>({ billing: { street: '', city: '' } })
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h('div', [
          h(GhostForm, { values, schema, ...formProps }, () => [
            h(
              GhostFieldset,
              { name: 'billing', id: 'group', ...groupProps },
              {
                legend: () => 'Billing address',
                description: () => 'Use the address on your invoice.',
                default: () => [
                  field('street', 'Street', values.billing),
                  field('city', 'City', values.billing),
                  extra(),
                ],
              },
            ),
          ]),
          h('button', { id: 'after' }, 'After'),
          h('div', { id: 'popup' }, [h('button', { id: 'day' }, '1')]),
        ]),
    }),
    { attachTo: document.body },
  )
  return {
    values,
    wrapper,
    group: wrapper.get('fieldset'),
    submit: async () => {
      await wrapper.get('form').trigger('submit')
      await flushPromises()
    },
  }
}

describe('GhostFieldset', () => {
  it('renders a fieldset named by its legend, which comes first', () => {
    const wrapper = mount(GhostFieldset, {
      attrs: { class: 'mine', 'data-test': 'x' },
      props: { id: 'address', disabled: true },
      slots: {
        legend: '<h2>Address</h2>',
        description: 'A hint',
        default: '<input />',
      },
    })

    const root = wrapper.element as HTMLFieldSetElement
    expect(root.tagName).toBe('FIELDSET')
    expect(wrapper.attributes()).toEqual({
      id: 'address',
      class: 'ghost-fieldset mine',
      'data-test': 'x',
      'data-part': 'root',
      disabled: '',
      'aria-describedby': 'address-description',
    })
    expect(root.firstElementChild?.tagName).toBe('LEGEND')
    expect(wrapper.get('#address-description').text()).toBe('A hint')
    expect((wrapper.vm as GhostFieldsetExposed).element).toBe(root)
  })

  it('describes the group by the caller first, then by the messages it shows', async () => {
    const state = reactive({ hint: 'Hint', message: 'Wrong', caller: 'note' })
    const wrapper = mount(() =>
      h(
        GhostFieldset,
        {
          id: 'g',
          'aria-describedby': `${state.caller} g-error note`,
          'aria-invalid': 'true',
        },
        {
          legend: () => 'Group',
          description: () => state.hint,
          error: () => state.message,
        },
      ),
    )
    const describedBy = () => wrapper.attributes('aria-describedby')

    expect(describedBy()).toBe('note g-description g-error')
    expect(wrapper.get('[data-part="error"]').attributes('role')).toBe('alert')
    // An error message does not make the group invalid by itself.
    expect(wrapper.attributes('aria-invalid')).toBeUndefined()

    state.message = ''
    await nextTick()
    expect(describedBy()).toBe('note g-description')
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)

    state.hint = ''
    state.caller = ''
    await nextTick()
    expect(describedBy()).toBe('note')
    expect(wrapper.find('[data-part="description"]').exists()).toBe(false)
  })

  it('omits the description list when it is empty', () => {
    const wrapper = mount(GhostFieldset, { slots: { legend: 'Group' } })
    expect(wrapper.attributes('aria-describedby')).toBeUndefined()
    expect(wrapper.attributes('id')).toBeTruthy()
  })

  it('shows an issue on the group path once, and only on the group', async () => {
    const { wrapper, group, values, submit } = mountForm()
    values.billing.city = 'Berlin'
    await submit()

    expect(wrapper.text().split(TOGETHER)).toHaveLength(2)
    expect(group.get('[data-part="error"][role="alert"]').text()).toBe(TOGETHER)
    expect(group.attributes()).toMatchObject({
      'aria-invalid': 'true',
      'data-state': 'invalid',
      'aria-describedby': 'group-description group-error',
    })
    expect(group.attributes('name')).toBeUndefined()
    for (const input of wrapper.findAll('input')) {
      expect(input.attributes('aria-invalid')).toBeUndefined()
      expect(input.attributes('aria-describedby')).toBeUndefined()
      expect(input.attributes('id')).not.toBe('group')
    }

    values.billing.street = 'Main 1'
    await flushPromises()
    expect(group.attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.text()).not.toContain(TOGETHER)
  })

  it('lets invalid override the form in both directions', async () => {
    const hidden = mountForm({}, { invalid: false })
    hidden.values.billing.city = 'Berlin'
    await hidden.submit()
    expect(hidden.group.attributes('aria-invalid')).toBeUndefined()
    expect(hidden.group.find('[role="alert"]').exists()).toBe(false)

    const forced = mountForm({}, { invalid: true })
    expect(forced.group.attributes('aria-invalid')).toBe('true')
    expect(forced.group.find('[role="alert"]').exists()).toBe(false)
  })

  it('passes the errors to its slots', () => {
    const wrapper = mount(
      () =>
        h(
          GhostForm,
          {
            values: {},
            schema,
            initialIssues: [
              { message: 'One', path: ['billing'] },
              { message: 'Two', path: ['billing'] },
            ],
          },
          () =>
            h(
              GhostFieldset,
              { name: 'billing' },
              {
                legend: () => 'Group',
                error: (props: { message?: string; errors: string[] }) =>
                  `${props.message ?? ''}/${props.errors.join()}`,
                default: (props: Record<string, unknown>) =>
                  h('output', JSON.stringify(props)),
              },
            ),
        ),
      { attachTo: document.body },
    )
    expect(wrapper.get('[data-part="error"]').text()).toBe('One/One,Two')
    expect(wrapper.get('output').text()).toBe(
      '{"invalid":true,"error":"One","errors":["One","Two"]}',
    )
  })

  it('checks the group when focus leaves it, not when it moves inside', async () => {
    const { wrapper, group, values } = mountForm(
      { validateOn: 'blur' },
      {},
      () => h('button', { type: 'button', 'aria-controls': 'popup' }, 'Open'),
    )
    values.billing.city = 'Berlin'
    const [street, city] = wrapper.findAll('input').map((w) => w.element)
    const focus = async (target: HTMLElement | null | undefined) => {
      target?.focus()
      await flushPromises()
    }
    const isInvalid = () => group.attributes('aria-invalid') === 'true'

    await focus(city)
    await focus(street)
    expect(isInvalid()).toBe(false)
    // The popup of a control inside counts as inside.
    await focus(document.getElementById('day'))
    expect(isInvalid()).toBe(false)
    await focus(street)
    expect(isInvalid()).toBe(false)
    await focus(document.getElementById('after'))
    expect(isInvalid()).toBe(true)
  })

  it('waits for the submit with validateOn="change"', async () => {
    const { wrapper, group, submit } = mountForm({ validateOn: 'change' })
    await wrapper.get('input').setValue('Main 1')
    await flushPromises()
    expect(group.attributes('aria-invalid')).toBeUndefined()
    await submit()
    expect(group.attributes('aria-invalid')).toBe('true')
  })

  it('warns about a group without a name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const label = ref<string>()
    mount(GhostFieldset, { attrs: { 'aria-label': 'Group' } })
    mount(GhostFieldset, { attrs: { 'aria-labelledby': 'title' } })
    mount(GhostFieldset, { slots: { legend: 'Group' } })
    await flushPromises()
    expect(warn).not.toHaveBeenCalled()

    mount(() => h(GhostFieldset, { id: 'g', 'aria-label': label.value }))
    await flushPromises()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST172'))
  })
})
