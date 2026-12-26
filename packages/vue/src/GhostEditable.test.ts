import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { waitForFormResetDeferral } from './form-reset'
import type { GhostEditableExposed } from './ghost-editable'
import GhostEditable from './GhostEditable.vue'

type Props = InstanceType<typeof GhostEditable>['$props']

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-part="${name}"]`)
const field = () => document.querySelector<HTMLInputElement>('[type="text"]')
const root = () => part('root')
const live = () => document.querySelector('[role="status"]')
const text = () => part('display')?.textContent

/** Lets the render, the focus after it and the live region settle. */
const settle = async () => {
  await nextTick()
  await nextTick()
}
const type = async (value: string) => {
  const input = field()
  if (!input) throw new Error('The field is not open.')
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}
const press = async (
  target: HTMLElement | null,
  key: string,
  init: KeyboardEventInit = {},
) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target?.dispatchEvent(event)
  await settle()
  return event
}

describe('GhostEditable', () => {
  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })
  const render = (props: Partial<Props> = {}, slots = {}) =>
    mount(GhostEditable, {
      props: { label: 'Title', ...props } as Props,
      slots,
      attachTo: document.body,
    })
  const open = async (props: Partial<Props> = {}) => {
    const wrapper = render({ defaultValue: 'A', ...props })
    part('trigger')?.click()
    await settle()
    return wrapper
  }

  it('shows the value in a button that is described as an edit action', () => {
    render({
      id: 'title',
      class: 'mine',
      'aria-describedby': 'hint',
      maxlength: 5,
      defaultValue: 'Q3 launch',
    })
    const button = part('trigger')
    expect(root()?.className).toBe('mine ghost-editable')
    expect(root()?.dataset['state']).toBe('display')
    expect(button?.id).toBe('title')
    expect(button?.hasAttribute('maxlength')).toBe(false)
    const [own, hint] = (button?.getAttribute('aria-describedby') ?? '').split(
      ' ',
    )
    expect(document.getElementById(own ?? '')?.textContent).toBe('Edit Title')
    expect(hint).toBe('hint')
    expect(
      document.getElementById(button?.getAttribute('aria-labelledby') ?? '')
        ?.textContent,
    ).toBe('Q3 launch')
  })

  it('shows the placeholder, else the label, for an empty value, without the slot', async () => {
    const wrapper = render(
      { placeholder: 'Untitled' },
      { display: ({ value }: { value: string }) => `<${value}>` },
    )
    expect(text()).toBe('Untitled')
    expect(root()?.hasAttribute('data-empty')).toBe(true)
    await wrapper.setProps({ placeholder: undefined })
    expect(text()).toBe('Title')
    await wrapper.setProps({ modelValue: 'A' })
    expect(text()).toBe('<A>')
    expect(root()?.hasAttribute('data-empty')).toBe(false)
  })

  it('opens a field with the value selected and passes native attributes to it', async () => {
    const onInput = vi.fn()
    await open({ id: 'title', maxlength: 5, required: true, onInput })
    const input = field()
    expect(document.activeElement).toBe(input)
    expect([input?.selectionStart, input?.selectionEnd]).toEqual([0, 1])
    expect(input?.id).toBe('title')
    expect(input?.maxLength).toBe(5)
    expect(input?.required).toBe(false)
    expect(input?.enterKeyHint ?? input?.getAttribute('enterkeyhint')).toBe(
      'done',
    )
    expect(input?.getAttribute('aria-label')).toBe('Title')
    await type('B')
    expect(onInput).toHaveBeenCalledOnce()
  })

  it.each(['blur', 'action'] as const)(
    'commits once with Enter and returns focus (%s)',
    async (commitOn) => {
      const wrapper = await open({ commitOn })
      await type(' B ')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      const enter = await press(field(), 'Enter')
      expect(enter.defaultPrevented).toBe(true)
      expect(wrapper.emitted('update:modelValue')).toEqual([[' B ']])
      expect(wrapper.emitted('update:editing')).toEqual([[true], [false]])
      expect(wrapper.emitted('cancel')).toBeUndefined()
      expect(document.activeElement).toBe(part('trigger'))
    },
  )

  it('emits no value for an unchanged draft', async () => {
    const wrapper = await open()
    await press(field(), 'Enter')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(root()?.dataset['state']).toBe('display')
  })

  it('restores the value and reports the draft with Escape', async () => {
    const wrapper = await open()
    await type('B')
    const escape = await press(field(), 'Escape')
    expect(escape.defaultPrevented).toBe(true)
    expect(text()).toBe('A')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('cancel')).toEqual([
      [{ reason: 'user', draft: 'B' }],
    ])
    expect(document.activeElement).toBe(part('trigger'))

    part('trigger')?.click()
    await settle()
    expect(field()?.value).toBe('A')
    await press(field(), 'Escape')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('leaves the keys of an input method alone', async () => {
    const wrapper = await open()
    await type('B')
    for (const [key, init] of [
      ['Enter', { isComposing: true }],
      ['Escape', { isComposing: true }],
      ['Enter', { keyCode: 229 }],
      ['Escape', { keyCode: 229 }],
    ] as const)
      expect((await press(field(), key, init)).defaultPrevented).toBe(false)
    expect(field()?.value).toBe('B')
    expect(wrapper.emitted('update:editing')).toEqual([[true]])
  })

  it('ignores a held Enter key on both sides', async () => {
    const wrapper = await open()
    const held = await press(field(), 'Enter', { repeat: true })
    expect(held.defaultPrevented).toBe(true)
    expect(field()).not.toBeNull()
    await press(field(), 'Enter')
    const again = await press(part('trigger'), 'Enter', { repeat: true })
    expect(again.defaultPrevented).toBe(true)
    expect(wrapper.emitted('update:editing')).toHaveLength(2)
  })

  it('commits on leaving, but not when only the window loses focus', async () => {
    const wrapper = await open()
    await type('B')
    field()?.dispatchEvent(new FocusEvent('blur'))
    await settle()
    expect(field()).not.toBeNull()

    const other = document.body.appendChild(document.createElement('button'))
    other.focus()
    await settle()
    expect(wrapper.emitted('update:modelValue')).toEqual([['B']])
    expect(document.activeElement).toBe(other)
  })

  it('keeps the draft open on leaving with commitOn="action", until Save or Cancel', async () => {
    const wrapper = await open({ commitOn: 'action' })
    await type('B')
    part('save')?.focus()
    await settle()
    expect(field()?.value).toBe('B')
    part('save')?.click()
    await settle()
    expect(wrapper.emitted('update:modelValue')).toEqual([['B']])
    expect(document.activeElement).toBe(part('trigger'))

    part('trigger')?.click()
    await settle()
    await type('C')
    part('cancel')?.click()
    await settle()
    expect(text()).toBe('B')

    part('trigger')?.click()
    await settle()
    await type('D')
    part('save')?.focus()
    await press(part('save'), 'Escape')
    expect(wrapper.emitted('cancel')).toEqual([
      [{ reason: 'user', draft: 'C' }],
      [{ reason: 'user', draft: 'D' }],
    ])
    expect(document.activeElement).toBe(part('trigger'))
  })

  it('keeps and explains an invalid draft until the text changes', async () => {
    const wrapper = await open({
      'aria-describedby': 'hint',
      validate: (draft) => (draft ? undefined : 'Enter a title.'),
    })
    await type('')
    await press(field(), 'Enter')
    expect(field()?.getAttribute('aria-invalid')).toBe('true')
    expect(field()?.getAttribute('aria-describedby')).toBe(
      `${part('error')?.id ?? ''} hint`,
    )
    expect(part('error')?.textContent).toBe('Enter a title.')
    expect(live()?.textContent).toBe('Enter a title.')
    expect(root()?.hasAttribute('data-invalid')).toBe(true)
    expect((wrapper.vm as unknown as GhostEditableExposed).commit()).toBe(false)

    // Leaving does not pull focus back, and does not lose the draft.
    field()?.blur()
    await settle()
    expect(field()?.value).toBe('')
    expect(document.activeElement).toBe(document.body)

    await type('B')
    expect(part('error')).toBeNull()
    expect(field()?.hasAttribute('aria-invalid')).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('drops a changed draft when the value changes elsewhere', async () => {
    vi.useFakeTimers()
    const wrapper = await open({ modelValue: 'A' })
    await type('B')
    await wrapper.setProps({ modelValue: 'A' })
    expect(field()?.value).toBe('B')
    await wrapper.setProps({ modelValue: 'C' })
    await settle()
    expect(text()).toBe('C')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:editing')).toEqual([[true], [false]])
    expect(wrapper.emitted('cancel')).toEqual([
      [{ reason: 'changed', draft: 'B' }],
    ])
    expect(document.activeElement).toBe(part('trigger'))
    expect(live()?.textContent).toBe('Title changed. Your edit was not saved.')
    vi.runAllTimers()
    await nextTick()
    expect(live()?.textContent).toBe('')
  })

  it('takes an outside value into an unchanged draft, and stays silent for an equal one', async () => {
    const wrapper = await open({ modelValue: 'A' })
    await wrapper.setProps({ modelValue: 'B' })
    expect(field()?.value).toBe('B')
    await type('C')
    await wrapper.setProps({ modelValue: 'C' })
    await settle()
    expect(text()).toBe('C')
    expect(wrapper.emitted('cancel')).toBeUndefined()
    expect(live()?.textContent).toBe('')
  })

  it('shows the value of a parent that refuses a commit', async () => {
    const wrapper = await open({ modelValue: 'A' })
    await type('B')
    await press(field(), 'Enter')
    expect(wrapper.emitted('update:modelValue')).toEqual([['B']])
    expect(text()).toBe('A')
  })

  it('starts a new draft when the parent keeps the field open', async () => {
    const wrapper = render({ modelValue: 'A', editing: true })
    expect(document.activeElement).toBe(document.body)
    await type('B')
    await press(field(), 'Escape')
    expect(field()?.value).toBe('A')
    await type('C')
    await press(field(), 'Enter')
    expect(field()?.value).toBe('A')
    expect(wrapper.emitted('update:modelValue')).toEqual([['C']])
    expect(wrapper.emitted('update:editing')).toEqual([[false], [false]])
    expect(wrapper.emitted('cancel')).toEqual([
      [{ reason: 'user', draft: 'B' }],
    ])
  })

  it('discards the draft when the parent closes the field, also with a new value', async () => {
    const wrapper = await open({ modelValue: 'A', editing: true })
    field()?.focus()
    await type('B')
    await wrapper.setProps({ editing: false, modelValue: 'C' })
    await settle()
    expect(text()).toBe('C')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:editing')).toBeUndefined()
    expect(wrapper.emitted('cancel')).toEqual([
      [{ reason: 'closed', draft: 'B' }],
    ])
    expect(document.activeElement).toBe(part('trigger'))
  })

  it.each(['disabled', 'readonly'] as const)(
    'ends the edit and keeps focus on the root when it becomes %s',
    async (lock) => {
      const wrapper = await open({ name: 'title' })
      await type('B')
      await wrapper.setProps({ [lock]: true })
      await settle()
      expect(document.activeElement).toBe(root())
      expect(root()?.hasAttribute(`data-${lock}`)).toBe(true)
      expect(wrapper.emitted('update:editing')).toEqual([[true], [false]])
      expect(wrapper.emitted('cancel')).toEqual([
        [{ reason: 'closed', draft: 'B' }],
      ])
      expect(part('trigger') !== null).toBe(lock === 'disabled')
      expect(
        document.querySelector<HTMLInputElement>('[name="title"]')?.disabled,
      ).toBe(lock === 'disabled')
      ;(wrapper.vm as unknown as GhostEditableExposed).edit()
      await settle()
      expect(field()).toBeNull()
    },
  )

  it.each([
    ['blur', 'B', [['B']], undefined],
    ['blur', '', undefined, [[{ reason: 'closed', draft: '' }]]],
    ['action', 'B', undefined, [[{ reason: 'closed', draft: 'B' }]]],
  ] as const)(
    'settles once when it unmounts (%s, "%s")',
    async (commitOn, draft, committed, cancelled) => {
      const wrapper = await open({
        commitOn,
        validate: (value) => (value ? undefined : 'Enter a title.'),
      })
      await type(draft)
      // Read first: the wrapper forgets its events when it unmounts.
      const emitted = wrapper.emitted()
      wrapper.unmount()
      await settle()
      expect(emitted['update:modelValue']).toEqual(committed)
      expect(emitted['cancel']).toEqual(cancelled)
      expect(emitted['update:editing']).toEqual([[true], [false]])
    },
  )

  it('submits the committed value, and a reset closes the edit without a commit', async () => {
    const value = ref<string>()
    const cancel = vi.fn()
    mount(
      defineComponent({
        setup: () => () =>
          h('form', [
            h(GhostEditable, {
              label: 'Title',
              name: 'title',
              defaultValue: 'A',
              commitOn: 'action',
              onCancel: cancel,
              'onUpdate:modelValue': (next: string) => {
                value.value = next
              },
            }),
          ]),
      }),
      { attachTo: document.body },
    )
    const form = document.querySelector('form')
    if (!form) throw new Error('No form.')
    const data = () => new FormData(form).get('title')
    part('trigger')?.click()
    await settle()
    await type('B')
    expect(data()).toBe('A')
    await press(field(), 'Enter')
    expect(data()).toBe('B')

    part('trigger')?.click()
    await settle()
    await type('C')
    form.reset()
    await waitForFormResetDeferral()
    await settle()
    expect(cancel).toHaveBeenCalledExactlyOnceWith({
      reason: 'closed',
      draft: 'C',
    })
    expect(value.value).toBe('A')
    expect(text()).toBe('A')
    expect(data()).toBe('A')
  })

  it('exposes the rendered control and its actions', async () => {
    const wrapper = render({ defaultValue: 'A' })
    const editable = wrapper.vm as unknown as GhostEditableExposed
    expect(editable.element).toBe(part('trigger'))
    editable.focus()
    expect(document.activeElement).toBe(part('trigger'))
    editable.edit()
    await settle()
    expect(editable.element).toBe(field())
    await type('B')
    editable.cancel()
    await settle()
    expect(text()).toBe('A')
    editable.edit()
    await settle()
    await type('B')
    expect(editable.commit()).toBe(true)
    await settle()
    expect(text()).toBe('B')
  })

  it('renders both modes on the server and hydrates without a mismatch', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    for (const defaultEditing of [false, true]) {
      const app = () =>
        createSSRApp(() =>
          h(GhostEditable, {
            label: 'Title',
            defaultValue: 'A',
            name: 'title',
            defaultEditing,
          }),
        )
      const host = document.body.appendChild(document.createElement('div'))
      host.innerHTML = await renderToString(app())
      expect(host.querySelector('[type="text"]') !== null).toBe(defaultEditing)
      app().mount(host)
      await settle()
      expect(document.activeElement).toBe(document.body)
    }
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })
})
