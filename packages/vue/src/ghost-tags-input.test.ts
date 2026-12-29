import { flushPromises, mount } from '@vue/test-utils'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick, ref } from 'vue'

import GhostTagsInput from './GhostTagsInput.vue'
import { waitForFormResetDeferral } from './form-reset'
import type {
  GhostTagsInputExposed,
  GhostTagsInputProps,
} from './ghost-tags-input'

const cleanup: (() => void)[] = []
afterEach(() => {
  for (const dispose of cleanup.splice(0).reverse()) dispose()
  vi.restoreAllMocks()
})

function editor(props: GhostTagsInputProps = {}) {
  const form = document.createElement('form')
  document.body.append(form)
  const wrapper = mount(GhostTagsInput, { attachTo: form, props })
  cleanup.push(() => {
    wrapper.unmount()
    form.remove()
  })
  return { wrapper, form, entry: wrapper.get('input') }
}

function paste(entry: HTMLInputElement, text: string) {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: { getData: () => text },
  })
  entry.dispatchEvent(event)
  return event
}

describe('GhostTagsInput', () => {
  it('normalizes the view without mutating or emitting, and proposes case-sensitive tags', async () => {
    const input = Object.freeze([' vue ', '', 'vue', 'internal  space'])
    const { wrapper, entry, form } = editor({
      defaultValue: input,
      name: 'labels',
    })
    expect(new FormData(form).getAll('labels')).toEqual([
      'vue',
      'internal  space',
    ])
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual([])
    await entry.setValue('  Vue  ')
    await entry.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual([
      [['vue', 'internal  space', 'Vue']],
    ])
    expect(entry.element.value).toBe('')
    await entry.setValue(' vue ')
    await entry.trigger('keydown', { key: 'Enter' })
    expect(wrapper.get('[role=status]').text()).toBe('vue already exists.')
    expect(entry.element.value).toBe(' vue ')
    expect(wrapper.emitted('update:modelValue') ?? []).toHaveLength(1)
    expect(input).toEqual([' vue ', '', 'vue', 'internal  space'])
  })

  it('only consumes configured delimiters at the end and pastes in one proposal', async () => {
    const { wrapper, entry } = editor({
      defaultValue: ['old'],
      delimiters: [',', ';'],
    })
    await entry.setValue('left middle right')
    entry.element.setSelectionRange(5, 11)
    const comma = new KeyboardEvent('keydown', { key: ',', cancelable: true })
    entry.element.dispatchEvent(comma)
    expect(comma.defaultPrevented).toBe(false)
    expect(paste(entry.element, 'new, old; next, new').defaultPrevented).toBe(
      true,
    )
    await nextTick()
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual([
      [['old', 'left new', 'next', 'new right']],
    ])
    await nextTick()
    expect(entry.element.value).toBe('')
    expect(wrapper.get('[role=status]').text()).toBe('3 tags added.')
    await entry.setValue('semicolon')
    entry.element.setSelectionRange(9, 9)
    await entry.trigger('keydown', { key: ';', shiftKey: true })
    expect(wrapper.emitted('update:modelValue') ?? []).toHaveLength(2)
  })

  it('commits a delimiter that arrives as text without a usable key', async () => {
    const { wrapper, entry } = editor({
      defaultValue: ['old'],
      delimiters: [','],
    })
    // On-screen keyboards such as Android's report every key as code 229.
    async function type(text: string, init: InputEventInit = {}) {
      const { element } = entry
      const start = element.selectionStart ?? element.value.length
      const end = element.selectionEnd ?? start
      await entry.trigger('keydown', { key: 'Unidentified', keyCode: 229 })
      element.setRangeText(text, start, end, 'end')
      element.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          data: text,
          inputType: 'insertText',
          ...init,
        }),
      )
      await nextTick()
    }
    const emitted = (): unknown[] => wrapper.emitted('update:modelValue') ?? []

    // A blank entry ignores the separator, as it does for the comma key.
    await type(',')
    expect(entry.element.value).toBe('')
    expect(emitted()).toEqual([])

    await type('new')
    await type(',')
    expect(emitted()).toEqual([[['old', 'new']]])
    expect(entry.element.value).toBe('')

    // A duplicate stays in the entry, without the separator.
    await type('old')
    await type(',')
    expect(entry.element.value).toBe('old')
    expect(wrapper.get('[role=status]').text()).toBe('old already exists.')

    // Everywhere else the separator is ordinary text.
    entry.element.setSelectionRange(1, 1)
    await type(',')
    expect(entry.element.value).toBe('o,ld')
    entry.element.setSelectionRange(1, 4)
    await type(',')
    expect(entry.element.value).toBe('o,')
    // Also right before a separator that is already in the text.
    entry.element.setSelectionRange(1, 1)
    await type(',')
    expect(entry.element.value).toBe('o,,')
    entry.element.setSelectionRange(1, 3)
    await type(';')
    expect(entry.element.value).toBe('o;')
    await type(',', { isComposing: true })
    expect(entry.element.value).toBe('o;,')
    await type(',', { inputType: 'insertFromDrop' })
    expect(entry.element.value).toBe('o;,,')
    expect(emitted()).toHaveLength(1)
  })

  it('preserves native paste and Enter on empty drafts, and leaves IME in charge', async () => {
    const { wrapper, entry } = editor()
    expect(paste(entry.element, 'one,two').defaultPrevented).toBe(false)
    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      cancelable: true,
    })
    entry.element.dispatchEvent(enter)
    expect(enter.defaultPrevented).toBe(false)
    await wrapper.setProps({ delimiters: [','] })
    await entry.trigger('compositionstart')
    await entry.setValue('日本語')
    await entry.trigger('keydown', { key: 'Enter' })
    await entry.trigger('keydown', { key: ',' })
    expect(paste(entry.element, 'one,two').defaultPrevented).toBe(false)
    await entry.trigger('compositionend')
    await entry.trigger('keydown', { key: 'Enter', keyCode: 229 })
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual([])
    await entry.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual([[['日本語']]])
  })

  it('settles controlled proposals against the current array and protects newer draft edits', async () => {
    const values = ref<readonly string[]>(Object.freeze(['start']))
    const proposals: string[][] = []
    const form = document.createElement('form')
    document.body.append(form)
    let accept = false
    const host = mount(
      {
        render: () =>
          h(GhostTagsInput, {
            modelValue: values.value,
            name: 'tags',
            'onUpdate:modelValue': (next: string[]) => {
              proposals.push(next)
              if (accept) values.value = Object.freeze([...next].reverse())
            },
          }),
      },
      { attachTo: form },
    )
    cleanup.push(() => {
      host.unmount()
      form.remove()
    })
    const entry = host.get('input')
    await entry.setValue('draft')
    const add = () =>
      entry.element.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }),
      )
    add()
    add()
    await nextTick()
    expect(proposals).toEqual([['start', 'draft']])
    expect(entry.element.value).toBe('draft')
    expect(new FormData(form).getAll('tags')).toEqual(['start'])
    expect(host.get('[role=status]').text()).toBe('')

    accept = true
    add()
    const typed = entry.setValue('newer')
    await typed
    expect(proposals).toHaveLength(2)
    expect(entry.element.value).toBe('newer')
    expect(new FormData(form).getAll('tags')).toEqual(['draft', 'start'])
    expect(host.get('[role=status]').text()).toBe('draft added.')
  })

  function hosted(
    initial: string[] | undefined,
    change: (next: string[]) => string[] | undefined,
    props: GhostTagsInputProps = {},
  ) {
    const values = ref(initial)
    const proposals: string[][] = []
    const form = document.createElement('form')
    document.body.append(form)
    const host = mount(
      () =>
        h(GhostTagsInput, {
          name: 'tags',
          ...props,
          modelValue: values.value,
          'onUpdate:modelValue': (next: string[]) => {
            proposals.push(next)
            values.value = change(next)
          },
        }),
      { attachTo: form },
    )
    cleanup.push(() => {
      host.unmount()
      form.remove()
    })
    const entry = host.get('input')
    return {
      host,
      form,
      entry,
      values,
      proposals,
      status: () => host.get('[role=status]').text(),
      submitted: () => new FormData(form).getAll('tags'),
      async enter(value: string) {
        await entry.setValue(value)
        await entry.trigger('keydown', { key: 'Enter' })
        await flushPromises()
      },
    }
  }

  it.each<
    [string, string[], (next: string[]) => string[], string, string[], string]
  >([
    [
      'lowercases',
      [],
      (next) => next.map((tag) => tag.toLowerCase()),
      'Urgent',
      ['urgent'],
      'urgent added.',
    ],
    [
      'puts new tags first',
      ['old'],
      (next) => [...next].reverse(),
      'new',
      ['new', 'old'],
      'new added.',
    ],
  ])(
    'clears the draft and announces the tag of a parent that %s',
    async (_name, initial, change, typed, expected, message) => {
      const field = hosted(initial, change)
      await field.enter(typed)
      expect(field.submitted()).toEqual(expected)
      expect(field.entry.element.value).toBe('')
      expect(field.status()).toBe(message)
    },
  )

  it('announces only the tags that a parent with a limit keeps', async () => {
    const field = hosted([], (next) => next.slice(0, 2), { delimiters: [','] })
    paste(field.entry.element, 'a,b,c')
    await flushPromises()
    expect(field.submitted()).toEqual(['a', 'b'])
    expect(field.status()).toBe('2 tags added.')

    await field.enter('d')
    expect(field.submitted()).toEqual(['a', 'b'])
    expect(field.entry.element.value).toBe('d')
    expect(field.status()).toBe('2 tags added.')
  })

  it('keeps the draft when the parent turns it into a tag that is there', async () => {
    const field = hosted(['urgent'], (next) => [
      ...new Set(next.map((tag) => tag.toLowerCase())),
    ])
    await field.enter('Urgent')
    expect(field.submitted()).toEqual(['urgent'])
    expect(field.entry.element.value).toBe('Urgent')
    expect(field.status()).toBe('')
  })

  it('keeps text typed after the request when the parent changes the tag', async () => {
    const field = hosted([], (next) => next.map((tag) => tag.toLowerCase()))
    await field.entry.setValue('Urgent')
    field.entry.element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }),
    )
    await field.entry.setValue('newer')
    await flushPromises()
    expect(field.submitted()).toEqual(['urgent'])
    expect(field.entry.element.value).toBe('newer')
    expect(field.status()).toBe('urgent added.')
  })

  it('treats an answer after another render as a replacement', async () => {
    const field = hosted([], () => [])
    await field.enter('late')
    field.values.value = ['late']
    await nextTick()
    expect(field.submitted()).toEqual(['late'])
    expect(field.entry.element.value).toBe('late')
    expect(field.status()).toBe('')
  })

  it('shows and submits tags that arrive after the first render', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const field = hosted(undefined, (next) => next, { defaultValue: ['base'] })
    await field.entry.setValue('draft')
    field.entry.element.focus()

    field.values.value = ['loaded', 'later']
    await nextTick()
    expect(field.submitted()).toEqual(['loaded', 'later'])
    expect(field.entry.element.value).toBe('draft')
    expect(document.activeElement).toBe(field.entry.element)
    expect(field.proposals).toEqual([])
    expect(field.status()).toBe('')
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0]?.join(' ')).toContain('GHOST001')

    // A focused tag keeps the focus when the list is replaced around it.
    const later = field.host.get<HTMLButtonElement>(
      '[aria-label="Remove later"]',
    )
    later.element.focus()
    field.values.value = ['first', 'later']
    await flushPromises()
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Remove later',
    )

    field.form.reset()
    await waitForFormResetDeferral()
    await flushPromises()
    expect(field.proposals).toEqual([['base']])
    expect(field.submitted()).toEqual(['base'])
  })

  it('keeps the last tags when the model goes back to undefined', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const field = hosted(['one'], () => undefined, { defaultValue: ['base'] })
    field.values.value = undefined
    await nextTick()
    expect(field.submitted()).toEqual(['one'])
    expect(field.proposals).toEqual([])

    await field.enter('two')
    expect(field.proposals).toEqual([['one', 'two']])
    expect(field.submitted()).toEqual(['one', 'two'])
  })

  it('stays quiet when an empty v-model stores the first tag', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const field = hosted(undefined, (next) => next)
    await field.enter('first')
    expect(field.values.value).toEqual(['first'])
    expect(field.status()).toBe('first added.')
    expect(warn).not.toHaveBeenCalled()
  })

  it.each<[string, string, GhostTagsInputProps['delimiters'], string[]]>([
    ['three lines', 'red\ngreen\nblue', undefined, ['red', 'green', 'blue']],
    ['Windows lines', 'red\r\ngreen\r\n', undefined, ['red', 'green']],
    ['blank lines', '\nred\n\nred\ngreen', undefined, ['red', 'green']],
    ['cells', 'red\t1\ngreen\t2', undefined, ['red\t1', 'green\t2']],
    ['a separator too', 'red,green\nblue', [','], ['red', 'green', 'blue']],
    ['one line with it', 'red,green\n', [','], ['red', 'green']],
  ])(
    'adds one tag for each pasted line: %s',
    async (_name, text, delimiters, expected) => {
      const { wrapper, entry } = editor({ delimiters: delimiters ?? [] })
      expect(paste(entry.element, text).defaultPrevented).toBe(true)
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toEqual([[expected]])
      expect(entry.element.value).toBe('')
    },
  )

  it.each(['red', 'red\n', 'red\r\n', '\n\n'])(
    'leaves a single pasted line to the browser: %j',
    (text) => {
      const { wrapper, entry } = editor({ delimiters: [','] })
      expect(paste(entry.element, text).defaultPrevented).toBe(false)
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    },
  )

  it('retains focus by value on reorder and recovers the old index on external removal', async () => {
    const { wrapper, entry } = editor({ modelValue: ['one', 'two', 'three'] })
    const button = (value: string) => {
      const target = wrapper.get(`button[aria-label="Remove ${value}"]`).element
      if (!(target instanceof HTMLButtonElement))
        throw new Error('Missing remove button')
      return target
    }
    const two = button('two')
    two.focus()
    await nextTick()
    await wrapper.setProps({ modelValue: ['new', 'three', 'two', 'one'] })
    await nextTick()
    expect(document.activeElement).toBe(two)
    await wrapper.setProps({ modelValue: ['new', 'three', 'one'] })
    await nextTick()
    expect(document.activeElement).toBe(button('one'))
    expect(wrapper.get('[role=status]').text()).toBe('')
    await wrapper.setProps({ readonly: true })
    await nextTick()
    expect(document.activeElement).toBe(entry.element)
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('updates localized names and native validity, resets the original seed, and respects cancellation', async () => {
    const seed = ['seed']
    const { wrapper, entry, form } = editor({
      name: 'tag',
      defaultValue: seed,
      required: true,
    })
    wrapper.get('button').element.click()
    await nextTick()
    await entry.setValue('draft')
    expect(entry.element.validationMessage).toBe('Add at least one tag.')
    await wrapper.setProps({
      messages: {
        required: 'Ajoutez une étiquette.',
        removeLabel: (name: string) => `Retirer ${name}`,
      },
    })
    expect(entry.element.validationMessage).toBe('Ajoutez une étiquette.')
    seed.push('late')
    window.addEventListener(
      'reset',
      (event) => {
        event.preventDefault()
      },
      { once: true },
    )
    form.reset()
    await waitForFormResetDeferral()
    expect(entry.element.value).toBe('draft')
    form.reset()
    await waitForFormResetDeferral()
    expect(entry.element.value).toBe('')
    expect(new FormData(form).getAll('tag')).toEqual(['seed'])
    expect(wrapper.get('button').attributes('aria-label')).toBe('Retirer seed')
    expect(entry.element.validity.valid).toBe(true)
    expect(wrapper.get('[role=status]').text()).toBe('')
  })

  it('follows explicit form ownership and skips a reset after the owner changes', async () => {
    const first = document.createElement('form')
    first.id = 'first-tags-form'
    const second = document.createElement('form')
    second.id = 'second-tags-form'
    document.body.append(first, second)
    const formId = ref(first.id)
    const wrapper = mount(
      {
        render: () =>
          h(GhostTagsInput, {
            name: 'tag',
            defaultValue: ['seed'],
            form: formId.value,
          }),
      },
      { attachTo: document.body },
    )
    cleanup.push(() => {
      wrapper.unmount()
      first.remove()
      second.remove()
    })
    const entry = wrapper.get('input')
    expect(entry.element.form).toBe(first)
    expect(new FormData(first).getAll('tag')).toEqual(['seed'])
    await entry.setValue('draft')
    first.reset()
    formId.value = second.id
    await nextTick()
    await waitForFormResetDeferral()
    expect(entry.element.form).toBe(second)
    expect(new FormData(first).getAll('tag')).toEqual([])
    expect(new FormData(second).getAll('tag')).toEqual(['seed'])
    expect(entry.element.value).toBe('draft')
    second.reset()
    await waitForFormResetDeferral()
    expect(entry.element.value).toBe('')
  })

  it('obeys disabled fieldsets while keeping the first legend exception', async () => {
    const { entry, form, wrapper } = editor({
      name: 'tag',
      defaultValue: ['seed'],
    })
    const fieldset = document.createElement('fieldset')
    fieldset.disabled = true
    const legend = document.createElement('legend')
    form.append(fieldset)
    const widget = entry.element.parentElement
    if (!widget) throw new Error('Missing tags widget')
    fieldset.append(legend, widget)
    await entry.setValue('draft')
    await entry.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual([])
    expect(new FormData(form).getAll('tag')).toEqual([])

    legend.append(widget)
    await entry.trigger('keydown', { key: 'Enter' })
    expect(new FormData(form).getAll('tag')).toEqual(['seed', 'draft'])
    await wrapper.setProps({ readonly: true })
    expect(new FormData(form).getAll('tag')).toEqual(['seed', 'draft'])
    await wrapper.setProps({ disabled: true })
    expect(new FormData(form).getAll('tag')).toEqual([])
  })

  it('renders and hydrates stable labels and values in sibling fields', async () => {
    const proposals: string[][] = []
    const makeApp = () =>
      createSSRApp({
        render: () =>
          h(
            'form',
            ['one', 'two'].flatMap((id) => [
              h('label', { for: id }, id),
              h(GhostTagsInput, {
                id,
                name: id,
                defaultValue: [' shared ', 'shared'],
                'onUpdate:modelValue': (values: string[]) => {
                  proposals.push(values)
                },
              }),
            ]),
          ),
      })
    const host = document.createElement('div')
    document.body.append(host)
    host.innerHTML = await renderToString(makeApp())
    const client = makeApp()
    const warnings: string[] = []
    client.config.warnHandler = (message) => {
      warnings.push(message)
    }
    client.mount(host)
    cleanup.push(() => {
      client.unmount()
      host.remove()
    })
    const form = host.querySelector('form')
    if (!form) throw new Error('Missing hydrated form')
    expect(
      Array.from(form.querySelectorAll('label'), (label) => label.control?.id),
    ).toEqual(['one', 'two'])
    expect([...new FormData(form)]).toEqual([
      ['one', 'shared'],
      ['two', 'shared'],
    ])
    expect(warnings).toEqual([])
    expect(proposals).toEqual([])
    expect(document.activeElement).toBe(document.body)
  })

  it('takes focus from the entry with blur() and keeps the draft', async () => {
    const { wrapper, entry } = editor({ defaultValue: ['vue'] })
    const field = wrapper.vm as GhostTagsInputExposed
    await entry.setValue('unfinished')
    field.focus()
    expect(document.activeElement).toBe(entry.element)

    field.blur()
    await flushPromises()
    expect(document.activeElement).toBe(document.body)
    expect(entry.element.value).toBe('unfinished')
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual([])
    expect(wrapper.get('[role=status]').text()).toBe('')
  })

  it('leaves a focused remove button alone on blur()', () => {
    const { wrapper } = editor({ defaultValue: ['vue'] })
    const remove = wrapper.get<HTMLButtonElement>('[data-part=remove]').element
    remove.focus()
    const field = wrapper.vm as GhostTagsInputExposed
    field.blur()
    expect(document.activeElement).toBe(remove)
  })
})
