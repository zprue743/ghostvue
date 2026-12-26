import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, provide, reactive, ref } from 'vue'

import { ghostFormContextKey, type StandardSchemaV1 } from './ghost-form'
import type {
  GhostFormErrorSummaryExposed,
  GhostFormErrorSummarySelectPayload,
  GhostFormErrorSummarySlotProps,
} from './ghost-form-error-summary'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostFieldset from './GhostFieldset.vue'
import GhostForm from './GhostForm.vue'
import GhostFormErrorSummary from './GhostFormErrorSummary.vue'
import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

type Issues = Record<string, string | string[]>
type FormProps = Record<string, unknown>

/** Reports the current entries of `issues`; the key '' is the form itself. */
function schemaFor(
  issues: Issues,
  check: () => Promise<unknown> | undefined = () => undefined,
): StandardSchemaV1<Record<string, unknown>> {
  return {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate(value) {
        const run = () => {
          const list = Object.entries(issues).flatMap(([path, messages]) =>
            [messages].flat().map((message) => ({
              message,
              ...(path ? { path: path.split('.') } : {}),
            })),
          )
          return list.length > 0
            ? { issues: list }
            : { value: value as Record<string, unknown> }
        }
        const wait = check()
        return wait ? wait.then(run) : run()
      },
    },
  }
}

function field(
  name: string,
  props: Record<string, unknown> = {},
  control?: () => unknown,
) {
  return h(GhostField, { key: name, name, id: `c-${name}`, ...props }, () => [
    control?.() ??
      h(GhostFieldControl, null, {
        default: (slot: Record<string, unknown>) => h('input', slot),
      }),
    h(GhostFieldError),
  ])
}

function mountForm(
  issues: Issues,
  children: () => unknown = () => [field('name'), field('email')],
  {
    form = {},
    summary = {},
    summarySlot,
    check,
  }: {
    form?: FormProps
    summary?: Record<string, unknown>
    summarySlot?: (props: GhostFormErrorSummarySlotProps) => unknown
    check?: () => Promise<unknown> | undefined
  } = {},
) {
  const values = reactive<Record<string, unknown>>({ name: '', email: '' })
  const exposed = ref<GhostFormErrorSummaryExposed | null>(null)
  const formRef = ref<{
    validate: () => Promise<unknown>
    reset: () => void
    setFormErrors: (messages: string[]) => void
    setFieldErrors: (path: string, messages: string[]) => void
  } | null>(null)
  const schema = schemaFor(issues, check)
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h('div', [
          h(GhostForm, { ref: formRef, schema, values, ...form }, () => [
            h(
              GhostFormErrorSummary,
              { ref: exposed, ...summary },
              summarySlot ? { default: summarySlot } : undefined,
            ),
            children(),
            h('button', { type: 'submit', id: 'save' }, 'Save'),
          ]),
          h('input', { id: 'search' }),
        ]),
    }),
    { attachTo: document.body },
  )
  const root = () => wrapper.find<HTMLElement>('.ghost-form-error-summary')
  return {
    values,
    wrapper,
    exposed,
    root,
    form: () => {
      if (!formRef.value) throw new Error('no form')
      return formRef.value
    },
    alert: () => root().find('[role="alert"]').text(),
    /** `text -> #href`, `text (button)` or the plain text of each entry. */
    entries: () =>
      wrapper
        .findAll('.ghost-form-error-summary [data-part="item"]')
        .map((item) => {
          const link = item.find('a')
          if (link.exists()) {
            return `${link.text()} -> ${link.attributes('href') ?? ''}`
          }
          return item.find('button').exists()
            ? `${item.text()} (button)`
            : item.text()
        }),
    submit: async () => {
      wrapper.get<HTMLElement>('#save').element.focus()
      await wrapper.get('form').trigger('submit')
      await flushPromises()
    },
  }
}

describe('GhostFormErrorSummary', () => {
  it('lists the errors after a failed submit and takes focus every time', async () => {
    const issues: Issues = {
      '': 'The two do not match',
      email: ['Enter an email', 'Use your work email'],
      name: 'Enter a name',
    }
    const { root, entries, submit, exposed } = mountForm(issues)
    expect(root().exists()).toBe(false)
    expect(exposed.value?.element).toBeNull()

    await submit()
    expect(root().attributes()).toMatchObject({
      class: 'ghost-form-error-summary',
      role: 'group',
      tabindex: '-1',
      'data-part': 'root',
    })
    const title = root().get('h2[data-part="title"]')
    expect(title.text()).toBe('There is a problem')
    expect(root().attributes('aria-labelledby')).toBe(title.attributes('id'))
    // Document order of the controls, not issue order.
    expect(entries()).toEqual([
      'The two do not match',
      'Enter a name -> #c-name',
      'Enter an email -> #c-email',
    ])
    expect(document.activeElement).toBe(root().element)
    expect(exposed.value?.element).toBe(root().element)

    await submit()
    expect(document.activeElement).toBe(root().element)
  })

  it('takes attributes, a heading level and its own title', async () => {
    const { root, submit } = mountForm(
      { name: 'Enter a name', email: 'Enter an email' },
      undefined,
      {
        summary: {
          id: 'problems',
          class: 'mine',
          headingLevel: 3,
          messages: { title: (count: number) => `Fix ${String(count)} fields` },
        },
      },
    )
    await submit()
    expect(root().attributes('id')).toBe('problems')
    expect(root().classes()).toContain('mine')
    expect(root().get('h3').text()).toBe('Fix 2 fields')
  })

  it('waits for a submit with field errors, but not with form errors', async () => {
    const { wrapper, entries, form, submit } = mountForm(
      { name: 'Enter a name' },
      undefined,
      { form: { validateOn: 'blur' } },
    )
    await wrapper.get('#c-name').trigger('focusout')
    await flushPromises()
    expect(wrapper.get('[data-part="error"]').text()).toBe('Enter a name')
    expect(entries()).toEqual([])

    form().setFormErrors(['The link has expired'])
    await flushPromises()
    expect(entries()).toEqual(['The link has expired'])

    await submit()
    expect(entries()).toEqual(['Enter a name -> #c-name'])
  })

  it('follows the form without moving focus, and goes away with the last error', async () => {
    const issues: Issues = { name: 'Enter a name', email: 'Enter an email' }
    const { wrapper, values, entries, root, submit } = mountForm(issues)
    await submit()
    const name = wrapper.get<HTMLInputElement>('#c-name').element
    name.focus()

    delete issues['name']
    values['name'] = 'Sam'
    await flushPromises()
    expect(entries()).toEqual(['Enter an email -> #c-email'])
    expect(document.activeElement).toBe(name)

    delete issues['email']
    values['email'] = 'sam@example.com'
    await flushPromises()
    expect(root().exists()).toBe(false)
    expect(document.activeElement).toBe(name)
  })

  it('goes away on reset', async () => {
    const { root, form, submit } = mountForm({ name: 'Enter a name' })
    await submit()
    form().reset()
    await flushPromises()
    expect(root().exists()).toBe(false)
  })

  it('catches focus when the focused link goes', async () => {
    const issues: Issues = { name: 'Enter a name', email: 'Enter an email' }
    const { wrapper, values, root, submit } = mountForm(issues)
    await submit()

    wrapper.get<HTMLElement>('a[href="#c-name"]').element.focus()
    delete issues['name']
    values['name'] = 'Sam'
    await flushPromises()
    expect(document.activeElement).toBe(root().element)

    wrapper.get<HTMLElement>('a[href="#c-email"]').element.focus()
    delete issues['email']
    values['email'] = 'sam@example.com'
    await flushPromises()
    expect(root().exists()).toBe(false)
    expect(document.activeElement?.id).toBe('c-email')
  })

  it('matches a path without a field to the closest field above it', async () => {
    const { entries, submit } = mountForm(
      {
        'tags.1': 'Tag 2 is too long',
        'billing.zip': 'Enter a postal code',
        billing: 'Check the address',
        other: 'Not here',
      },
      () => [
        h(GhostFieldset, { id: 'billing', name: 'billing' }, () =>
          h('input', { id: 'street' }),
        ),
        field('tags'),
        field('tagsets'),
      ],
    )
    await submit()
    expect(entries()).toEqual([
      'Enter a postal code -> #street',
      'Check the address -> #street',
      'Tag 2 is too long -> #c-tags',
      'Not here',
    ])
  })

  it('lists a field that hides its messages, and one with a disabled control as text', async () => {
    const { entries, submit } = mountForm(
      { name: 'Enter a name', email: 'Enter an email' },
      () => [
        field('name', { disabled: true }),
        field('email', { invalid: false }),
      ],
    )
    await submit()
    expect(entries()).toEqual(['Enter an email -> #c-email', 'Enter a name'])
  })

  it('follows controls that come, go, get enabled or move after the submit', async () => {
    const issues = { name: 'Enter a name', email: 'Enter an email' }
    const order = ref(['name', 'email'])
    const hasInput = ref(false)
    const isOff = ref(true)
    const { wrapper, entries, submit } = mountForm(issues, () =>
      order.value.map((name) =>
        field(name, {}, () => {
          if (name === 'email') {
            return h('input', { id: 'c-email', disabled: isOff.value })
          }
          return hasInput.value ? h('input', { id: 'c-name' }) : h('p')
        }),
      ),
    )
    await submit()
    expect(entries()).toEqual(['Enter a name', 'Enter an email'])

    isOff.value = false
    await flushPromises()
    expect(entries()).toEqual(['Enter an email -> #c-email', 'Enter a name'])

    hasInput.value = true
    await flushPromises()
    expect(entries()).toEqual([
      'Enter a name -> #c-name',
      'Enter an email -> #c-email',
    ])

    // The links move with the fields, and focus stays on its link.
    for (const path of ['name', 'email']) {
      const link = wrapper.get<HTMLElement>(`a[href="#c-${path}"]`).element
      link.focus()
      order.value = [...order.value].reverse()
      await flushPromises()
      expect(entries()[0]).toContain(`#c-${order.value[0] ?? ''}`)
      expect(document.activeElement).toBe(link)
    }

    isOff.value = true
    await flushPromises()
    expect(entries()).toEqual(['Enter a name -> #c-name', 'Enter an email'])
  })

  it('links to the first radio of a question and to a hidden control', async () => {
    const { wrapper, entries, submit } = mountForm(
      { plan: 'Choose a plan', email: 'Enter an email' },
      () => [
        field('plan', {}, () =>
          h(GhostRadioGroup, { name: 'plan', invalid: true }, () => [
            h(GhostRadioGroupItem, { value: 'a', id: 'plan-a' }),
            h(GhostRadioGroupItem, { value: 'b', id: 'plan-b' }),
          ]),
        ),
        h('div', { hidden: true }, [field('email')]),
      ],
    )
    await submit()
    expect(entries()).toEqual([
      'Choose a plan -> #plan-a',
      'Enter an email -> #c-email',
    ])
    await wrapper.get('a[href="#plan-a"]').trigger('click')
    await flushPromises()
    expect(document.activeElement?.id).toBe('plan-a')
  })

  it('moves focus on a plain click only, and keeps the address', async () => {
    const { wrapper, root, submit } = mountForm({ email: 'Enter an email' })
    await submit()
    const link = wrapper.get('a')
    const click = (init: MouseEventInit) => {
      const event = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        ...init,
      })
      // Stops jsdom from following the link after the check.
      document.addEventListener(
        'click',
        (seen) => {
          prevented = seen.defaultPrevented
          seen.preventDefault()
        },
        { once: true },
      )
      link.element.dispatchEvent(event)
    }
    let prevented = false

    click({ ctrlKey: true })
    await flushPromises()
    expect(prevented).toBe(false)
    expect(document.activeElement).toBe(root().element)

    click({})
    await flushPromises()
    expect(prevented).toBe(true)
    expect(document.activeElement?.id).toBe('c-email')
    expect(location.hash).toBe('')
  })

  it('lets select show the field first', async () => {
    const step = ref(1)
    const onSelect = vi.fn<
      (payload: GhostFormErrorSummarySelectPayload) => void
    >(() => {
      step.value = 2
    })
    const { wrapper, entries, submit } = mountForm(
      { email: 'Enter an email' },
      () => (step.value === 1 ? field('name') : field('email')),
      { summary: { onSelect } },
    )
    await submit()
    expect(entries()).toEqual(['Enter an email (button)'])
    await wrapper.get('[data-part="item"] button').trigger('click')
    await flushPromises()
    expect(onSelect.mock.calls[0]?.[0].item).toEqual({
      path: 'email',
      message: 'Enter an email',
      messages: ['Enter an email'],
      href: undefined,
    })
    expect(document.activeElement?.id).toBe('c-email')
    expect(entries()).toEqual(['Enter an email -> #c-email'])
  })

  it('leaves focus to the app after preventDefault, and warns when nothing can be focused', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    let prevent = true
    const { wrapper, root, exposed, submit } = mountForm(
      { email: 'Enter an email' },
      () => h('div', { hidden: true }, [field('email')]),
      {
        summary: {
          onSelect: (payload: GhostFormErrorSummarySelectPayload) => {
            if (prevent) payload.preventDefault()
          },
        },
      },
    )
    await submit()
    await wrapper.get('a').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(root().element)
    expect(warn).not.toHaveBeenCalled()

    prevent = false
    await wrapper.get('a').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(root().element)
    expect(warn.mock.calls.flat().join(' ')).toContain('GHOST174')

    expect(exposed.value?.focusItem('email')).toBe(false)
    wrapper.get('div[hidden]').element.removeAttribute('hidden')
    expect(exposed.value?.focusItem('email')).toBe(true)
    expect(document.activeElement?.id).toBe('c-email')
  })

  it('gives its entries to the default slot', async () => {
    const { wrapper, submit } = mountForm(
      { email: 'Enter an email' },
      undefined,
      {
        summarySlot: ({ items, focusItem }) =>
          items.map((item) =>
            h(
              'button',
              { type: 'button', onClick: () => focusItem(item.path ?? '') },
              `${item.path ?? ''}: ${item.message}`,
            ),
          ),
      },
    )
    await submit()
    const button = wrapper.get('.ghost-form-error-summary button')
    expect(button.text()).toBe('email: Enter an email')
    await button.trigger('click')
    expect(document.activeElement?.id).toBe('c-email')
  })

  it('keeps the focus rule of the form when it is asked to', async () => {
    const options = { summary: { focusOnSubmit: false } }
    const first = mountForm({ email: 'Enter an email' }, undefined, options)
    await first.submit()
    expect(document.activeElement?.id).toBe('c-email')
    first.wrapper.unmount()

    const none = mountForm({ email: 'Enter an email' }, undefined, {
      form: { focusInvalidOnSubmit: false },
    })
    await none.submit()
    expect(document.activeElement?.id).toBe('save')
  })

  it('never takes focus on validate()', async () => {
    const { wrapper, form, root } = mountForm({ email: 'Enter an email' })
    wrapper.get<HTMLElement>('#search').element.focus()
    await form().validate()
    await flushPromises()
    expect(root().exists()).toBe(true)
    expect(document.activeElement?.id).toBe('search')
  })

  it('does not count errors that were there on page load as news', async () => {
    const { entries, alert } = mountForm({}, undefined, {
      form: {
        initialIssues: [
          { message: 'The link has expired' },
          { message: 'Enter an email', path: ['email'] },
        ],
      },
    })
    await flushPromises()
    expect(entries()).toEqual([
      'The link has expired',
      'Enter an email -> #c-email',
    ])
    expect(alert()).toBe('')
    expect(document.activeElement).toBe(document.body)
  })

  it('announces once what no field shows, when focus does not', async () => {
    const issues: Issues = {
      '': 'The two do not match',
      name: 'Enter a name',
      email: 'Enter an email',
      'tags.1': 'Tag 2 is too long',
    }
    const { wrapper, alert, form } = mountForm(issues, () => [
      field('name'),
      field('email', { invalid: false }),
      field('tags'),
    ])
    await form().validate()
    await flushPromises()
    const texts = wrapper
      .findAll('.ghost-form-error-summary [role="alert"] p')
      .map((entry) => entry.text())
    expect(texts).toEqual([
      'The two do not match',
      'Enter an email',
      'Tag 2 is too long',
    ])

    form().setFormErrors(['The service is down'])
    await flushPromises()
    expect(alert()).toBe('The service is down')
  })

  it('stays silent when it takes focus', async () => {
    const { alert, submit } = mountForm({ '': 'The two do not match' })
    await submit()
    expect(alert()).toBe('')
  })

  it('announces after a submit that leaves focus to a control', async () => {
    const { alert, submit } = mountForm(
      { '': 'The two do not match', name: 'Enter a name' },
      undefined,
      { summary: { focusOnSubmit: false } },
    )
    await submit()
    expect(document.activeElement?.id).toBe('c-name')
    expect(alert()).toBe('The two do not match')
  })

  it.each([
    ['save', true],
    ['search', false],
  ])(
    'after a slow failed save with focus on %s, takes focus: %s',
    async (place, takesFocus) => {
      let settle: () => void = () => undefined
      const saving = new Promise<void>((resolve) => {
        settle = resolve
      })
      const { wrapper, root, alert, submit } = mountForm({}, undefined, {
        form: {
          onSubmit: (payload: {
            waitUntil: (work: Promise<unknown>) => void
            setFormErrors: (messages: string[]) => void
          }) => {
            payload.waitUntil(
              saving.then(() => {
                payload.setFormErrors(['The email is taken'])
              }),
            )
          },
        },
      })
      await submit()
      wrapper.get<HTMLElement>(`#${place}`).element.focus()
      settle()
      await flushPromises()
      expect(document.activeElement).toBe(
        takesFocus ? root().element : wrapper.get('#search').element,
      )
      expect(alert()).toBe(takesFocus ? '' : 'The email is taken')
    },
  )

  it('leaves focus alone when a newer validation replaces the attempt', async () => {
    const releases: (() => void)[] = []
    const { form, root, submit } = mountForm(
      { email: 'Enter an email' },
      undefined,
      {
        check: () =>
          new Promise<void>((resolve) => {
            releases.push(resolve)
          }),
      },
    )
    await submit()
    void form().validate()
    for (const release of releases) release()
    await flushPromises()
    expect(root().exists()).toBe(true)
    expect(document.activeElement?.id).toBe('save')
  })

  it('needs a form, and warns under a context it cannot read', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() => mount(GhostFormErrorSummary)).toThrow(
      'GhostFormErrorSummary must be used inside GhostForm',
    )

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    warn.mockClear()
    const wrapper = mount(
      defineComponent({
        setup() {
          provide(ghostFormContextKey, {
            isFieldInvalid: () => true,
            getFieldError: () => 'No',
            getFieldErrors: () => ['No'],
            isFieldTouched: () => false,
            isFieldDirty: () => false,
            registerField: () => () => undefined,
            blurField: () => undefined,
          })
          return () => h('div', [h(GhostFormErrorSummary)])
        },
      }),
    )
    await nextTick()
    expect(wrapper.find('[role="group"]').exists()).toBe(false)
    expect(warn.mock.calls.flat().join(' ')).toContain('GHOST173')
  })
})
