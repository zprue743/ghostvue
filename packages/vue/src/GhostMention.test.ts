import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'

import type {
  GhostMentionExposed,
  GhostMentionSearch,
  GhostMentionSelection,
  GhostMentionTrigger,
} from './ghost-mention'
import GhostInput from './GhostInput.vue'
import GhostMention from './GhostMention.vue'
import GhostMentionContent from './GhostMentionContent.vue'
import GhostMentionEmpty from './GhostMentionEmpty.vue'
import GhostMentionInput from './GhostMentionInput.vue'
import GhostMentionOption from './GhostMentionOption.vue'
import { findEdit, findMention, moveThroughEdit } from './mention-text'

enableAutoUnmount(afterEach)

const PEOPLE = ['mary', 'mark', 'jamal']

interface Settings {
  text?: string
  triggers?: GhostMentionTrigger[]
  loading?: boolean
  people?: string[]
  disabledPeople?: string[]
  insertText?: string
  empty?: boolean
  accept?: (next: string, current: string) => string
  input?: Record<string, unknown>
}

function setup(settings: Settings = {}) {
  const text = ref(settings.text ?? '')
  const loading = ref(settings.loading ?? false)
  const people: Ref<string[]> = ref(settings.people ?? PEOPLE)
  const inputProps = ref<Record<string, unknown>>(settings.input ?? {})
  const searches: GhostMentionSearch[] = []
  const selections: GhostMentionSelection[] = []
  const root = ref<GhostMentionExposed | null>(null)
  // Typed loosely, because `h()` also knows a native `select` event.
  const listeners: Record<string, unknown> = {
    onSelect: (selection: GhostMentionSelection) => {
      selections.push(selection)
    },
  }

  const wrapper = mount(
    defineComponent(
      () => () =>
        h(
          GhostMention,
          {
            ref: root,
            modelValue: text.value,
            triggers: settings.triggers,
            loading: loading.value,
            'onUpdate:modelValue': (next: string) => {
              text.value = settings.accept?.(next, text.value) ?? next
            },
            onSearch: (search: GhostMentionSearch) => {
              searches.push(search)
            },
            ...listeners,
          },
          () => [
            h(GhostMentionInput, {
              'aria-label': 'Message',
              ...inputProps.value,
            }),
            h(GhostMentionContent, { portal: false }, () => [
              ...people.value.map((name) =>
                h(GhostMentionOption, {
                  key: name,
                  value: `id-${name}`,
                  textValue: name,
                  insertText: settings.insertText,
                  disabled: settings.disabledPeople?.includes(name) ?? false,
                }),
              ),
              settings.empty
                ? h(GhostMentionEmpty, null, () => 'No matches')
                : null,
            ]),
          ],
        ),
    ),
    { attachTo: document.body },
  )
  const field = wrapper.get<HTMLTextAreaElement>('textarea, input').element

  /** Moves the caret as a click or an arrow key does. */
  async function moveCaret(start: number, end = start): Promise<void> {
    field.focus()
    field.setSelectionRange(start, end)
    document.dispatchEvent(new Event('selectionchange'))
    await flushPromises()
  }
  /** Replaces the selection and reports it, as typing or pasting does. */
  async function type(value: string): Promise<void> {
    field.focus()
    for (const character of value) {
      field.setRangeText(
        character,
        field.selectionStart,
        field.selectionEnd,
        'end',
      )
      field.dispatchEvent(new InputEvent('input', { bubbles: true }))
      document.dispatchEvent(new Event('selectionchange'))
      await flushPromises()
    }
  }
  async function press(
    key: string,
    init: KeyboardEventInit = {},
  ): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    })
    field.dispatchEvent(event)
    await flushPromises()
    return event
  }
  const options = () => wrapper.findAll('[role="option"]')
  const highlighted = () => wrapper.find('[data-highlighted]')

  return {
    wrapper,
    text,
    loading,
    people,
    inputProps,
    searches,
    selections,
    root,
    field,
    moveCaret,
    type,
    press,
    options,
    highlightedText: () =>
      highlighted().exists() ? highlighted().text() : undefined,
    isOpen: () => wrapper.find('[data-part="content"]:not([hidden])').exists(),
    announcement: () => wrapper.get('[data-part="announcer"]').text(),
  }
}

describe('mention text', () => {
  const at: GhostMentionTrigger[] = [
    { char: '@' },
    { char: '#' },
    { char: '/', at: 'line' },
  ]

  // `|` is the caret.
  it.each([
    ['@|', { char: '@', start: 0, query: '' }],
    ['@ja|', { char: '@', start: 0, query: 'ja' }],
    ['@j|a', { char: '@', start: 0, query: 'j' }],
    ['|@ja', undefined],
    ['Hi @ja|, thanks', { char: '@', start: 3, query: 'ja' }],
    ['Hi @ja |', undefined],
    ['name@ja|', undefined],
    ['(@ja|', { char: '@', start: 1, query: 'ja' }],
    ['"@ja|', { char: '@', start: 1, query: 'ja' }],
    ['\u201c@ja|', { char: '@', start: 1, query: 'ja' }],
    [')@ja|', undefined],
    ['@one (@two|', { char: '@', start: 6, query: 'two' }],
    ['@one(#two|', { char: '#', start: 5, query: 'two' }],
    ['@a@b|', { char: '@', start: 0, query: 'a@b' }],
    ['line\n@ja|', { char: '@', start: 5, query: 'ja' }],
    ['/mu|', { char: '/', start: 0, query: 'mu' }],
    ['line\n/mu|', { char: '/', start: 5, query: 'mu' }],
    ['say /mu|', undefined],
    ['(/mu|', undefined],
    ['', undefined],
  ])('finds the trigger text in %j', (marked, expected) => {
    const caret = Math.max(marked.indexOf('|'), 0)
    expect(findMention(marked.replaceAll('|', ''), caret, at)).toEqual(expected)
  })

  it.each([
    // Typing before, inside and behind the character at the index.
    ['@ja', 0, 'x@ja', 1, 1],
    ['@ja', 0, '@@ja', 1, 1],
    ['@ja', 0, '@@ja', 2, 0],
    ['@ja', 0, '@jam', 4, 0],
    ['@ja', 0, 'ja', 0, undefined],
    ['a @b @c', 5, '@c', 0, 0],
    ['a @b @c', 2, '@c', 0, undefined],
    ['@ja', 0, '', 0, undefined],
  ])('follows %j[%i] into %j', (before, index, after, caret, expected) => {
    expect(moveThroughEdit(index, findEdit(before, after, caret))).toBe(
      expected,
    )
  })
})

describe('GhostMention', () => {
  it('opens after a trigger and reports every query', async () => {
    const { type, searches, isOpen, options, field, wrapper, announcement } =
      setup()
    expect(isOpen()).toBe(false)
    expect(options()).toHaveLength(0)

    await type('Hi @ma')
    expect(isOpen()).toBe(true)
    expect(searches).toEqual([
      { trigger: '@', query: '', requestId: 1 },
      { trigger: '@', query: 'm', requestId: 2 },
      { trigger: '@', query: 'ma', requestId: 3 },
    ])
    expect(announcement()).toBe('3 suggestions available')

    const listbox = wrapper.get('[role="listbox"]')
    expect(listbox.attributes('aria-label')).toBe('Suggestions')
    expect(field.getAttribute('aria-controls')).toBe(listbox.attributes('id'))
    expect(field.getAttribute('aria-activedescendant')).toBe(
      options()[0]?.attributes('id'),
    )
    expect(options()[0]?.attributes('aria-selected')).toBe('true')

    await type(' ')
    expect(isOpen()).toBe(false)
    expect(field.hasAttribute('aria-controls')).toBe(false)
    expect(field.hasAttribute('aria-activedescendant')).toBe(false)
    expect(announcement()).toBe('')
  })

  it('follows caret moves, and reopens with a new request', async () => {
    const { moveCaret, searches, isOpen } = setup({ text: '@ja, name@ja' })
    // Text that is already there opens nothing by itself.
    expect(isOpen()).toBe(false)

    await moveCaret(3)
    expect(isOpen()).toBe(true)
    await moveCaret(12)
    expect(isOpen()).toBe(false)
    await moveCaret(1, 3)
    expect(isOpen()).toBe(false)
    await moveCaret(2)
    expect(isOpen()).toBe(true)
    expect(searches.map(({ requestId }) => requestId)).toEqual([1, 2])
  })

  it('opens again for a click that leaves the caret where it was', async () => {
    const { moveCaret, field, isOpen } = setup({ text: '@ja' })
    await moveCaret(3)
    field.blur()
    await flushPromises()
    expect(isOpen()).toBe(false)

    field.focus()
    document.dispatchEvent(new Event('selectionchange'))
    await flushPromises()
    expect(isOpen()).toBe(false)

    field.click()
    await flushPromises()
    expect(isOpen()).toBe(true)
  })

  it.each([
    ['Hi @ma|, thanks', 'Hi @mary |, thanks', 'Hi @mary , thanks'],
    ['@m|', '@mary |', '@mary '],
    ['Ask @m|ore', 'Ask @mary |ore', 'Ask @mary ore'],
    ['Ask @m| now', 'Ask @mary| now', 'Ask @mary now'],
  ])('replaces only the trigger text in %j', async (marked, after, text) => {
    const context = setup({ text: marked.replaceAll('|', '') })
    await context.moveCaret(0)
    await context.moveCaret(marked.indexOf('|'))
    const event = await context.press('Enter')
    expect(event.defaultPrevented).toBe(true)
    expect(context.text.value).toBe(text)
    expect(context.field.selectionStart).toBe(after.indexOf('|'))
    expect(context.isOpen()).toBe(false)
    const start = marked.indexOf('@')
    expect(context.selections).toEqual([
      {
        trigger: '@',
        value: 'id-mary',
        text: '@mary',
        start,
        end: start + 5,
      },
    ])
  })

  it('removes the trigger text for an empty insertText', async () => {
    const { type, press, text, selections } = setup({ insertText: '' })
    await type('Hi @ma')
    await press('Tab')
    expect(text.value).toBe('Hi ')
    expect(selections).toEqual([
      { trigger: '@', value: 'id-mary', text: '', start: 3, end: 3 },
    ])
  })

  it('moves the highlight past disabled options and wraps', async () => {
    const { type, press, highlightedText, text } = setup({
      disabledPeople: ['mark'],
    })
    await type('@')
    expect(highlightedText()).toBe('mary')
    await press('ArrowDown')
    expect(highlightedText()).toBe('jamal')
    await press('ArrowDown')
    expect(highlightedText()).toBe('mary')
    await press('ArrowUp')
    await press('Enter')
    expect(text.value).toBe('@jamal ')
  })

  it('keeps the highlight on its value when options are replaced', async () => {
    const { type, press, people, highlightedText } = setup()
    await type('@')
    await press('ArrowDown')
    people.value = ['marta', 'mark']
    await flushPromises()
    expect(highlightedText()).toBe('mark')
    people.value = ['marta', 'jamal']
    await flushPromises()
    expect(highlightedText()).toBe('marta')
    people.value = ['anna', 'marta']
    await flushPromises()
    expect(highlightedText()).toBe('marta')
  })

  it('leaves every key to the field while loading', async () => {
    const { type, press, loading, highlightedText, options, text, wrapper } =
      setup()
    await type('@m')
    loading.value = true
    await flushPromises()
    expect(highlightedText()).toBeUndefined()
    expect(wrapper.get('[role="listbox"]').attributes('aria-busy')).toBe('true')
    for (const key of ['Enter', 'Tab', 'ArrowDown']) {
      expect((await press(key)).defaultPrevented).toBe(false)
    }
    // A press still counts, because people see what they press.
    await options()[1]?.trigger('click')
    await flushPromises()
    expect(text.value).toBe('@mark ')
  })

  it('stays closed for a dismissed trigger while it is in place', async () => {
    const { type, press, moveCaret, isOpen, field, text } = setup()
    await type('@m')
    expect((await press('Escape')).defaultPrevented).toBe(true)
    expect(isOpen()).toBe(false)
    expect((await press('Escape')).defaultPrevented).toBe(false)
    await type('ar')
    expect(isOpen()).toBe(false)

    // Text in front of the trigger moves it, but it is the same trigger.
    await moveCaret(0)
    await type('Hi ')
    await moveCaret(7)
    expect(text.value).toBe('Hi @mar')
    expect(isOpen()).toBe(false)

    field.setRangeText('', 3, 4, 'end')
    field.dispatchEvent(new InputEvent('input', { bubbles: true }))
    await flushPromises()
    await type('@')
    expect(text.value).toBe('Hi @mar')
    expect(isOpen()).toBe(true)
  })

  it('treats a chosen trigger as dismissed', async () => {
    const { type, press, moveCaret, isOpen } = setup()
    await type('@m')
    await press('Enter')
    await moveCaret(3)
    expect(isOpen()).toBe(false)
    await moveCaret(6)
    await type('@')
    expect(isOpen()).toBe(true)
  })

  it('shows only the state that has something to show', async () => {
    const { type, people, loading, isOpen, press, wrapper } = setup({
      people: [],
    })
    await type('@m')
    expect(isOpen()).toBe(false)
    expect((await press('Escape')).defaultPrevented).toBe(false)
    loading.value = true
    await flushPromises()
    expect(isOpen()).toBe(true)
    loading.value = false
    await flushPromises()
    expect(isOpen()).toBe(false)
    people.value = ['mary']
    await flushPromises()
    expect(isOpen()).toBe(true)
    expect(wrapper.find('[role="option"]').exists()).toBe(true)
  })

  it('shows the empty text without a listbox', async () => {
    const { type, press, isOpen, wrapper, announcement } = setup({
      people: [],
      empty: true,
    })
    await type('@x')
    expect(isOpen()).toBe(true)
    expect(wrapper.get('[data-part="empty"]').isVisible()).toBe(true)
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    expect(announcement()).toBe('No suggestions available')
    expect((await press('Enter')).defaultPrevented).toBe(false)
    expect((await press('Escape')).defaultPrevented).toBe(true)
    expect(isOpen()).toBe(false)
  })

  it.each([
    ['disabled', { disabled: true }],
    ['readonly', { readonly: true }],
  ])('closes when the field becomes %s', async (_name, state) => {
    const { type, inputProps, isOpen, moveCaret } = setup()
    await type('@m')
    expect(isOpen()).toBe(true)
    inputProps.value = state
    await flushPromises()
    expect(isOpen()).toBe(false)
    await moveCaret(1)
    expect(isOpen()).toBe(false)
  })

  it('inserts nothing when maxlength leaves no room', async () => {
    const { type, press, text, isOpen, selections, announcement } = setup({
      input: { maxlength: 5 },
    })
    await type('@m')
    await press('Enter')
    expect(text.value).toBe('@m')
    expect(isOpen()).toBe(true)
    expect(selections).toEqual([])
    expect(announcement()).toBe('Not enough room for this suggestion.')
    await type('a')
    expect(announcement()).toBe('3 suggestions available')
  })

  it('reports no selection that the parent refused', async () => {
    const { type, press, field, selections, isOpen } = setup({
      accept: (next: string, current: string) =>
        next.length > 4 ? current : next,
    })
    await type('@m')
    await press('Enter')
    expect(field.value).toBe('@m')
    expect(selections).toEqual([])
    expect(isOpen()).toBe(false)
  })

  it.each([
    ['composition', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
    ['Control', { ctrlKey: true }],
    ['Alt', { altKey: true }],
    ['Meta', { metaKey: true }],
  ])('leaves keys with %s alone', async (_name, init) => {
    const { type, press, isOpen, text } = setup()
    await type('@m')
    for (const key of ['Enter', 'Tab', 'Escape', 'ArrowDown']) {
      expect((await press(key, init)).defaultPrevented).toBe(false)
    }
    expect(isOpen()).toBe(true)
    expect(text.value).toBe('@m')
  })

  it('leaves Shift+Tab and Shift+Enter to the field', async () => {
    const { type, press, text } = setup()
    await type('@m')
    for (const key of ['Enter', 'Tab', 'ArrowDown']) {
      expect((await press(key, { shiftKey: true })).defaultPrevented).toBe(
        false,
      )
    }
    expect(text.value).toBe('@m')
  })

  it('lets a consumer listener run first and prevent a key', async () => {
    const onKeydown = vi.fn((event: KeyboardEvent) => {
      event.preventDefault()
    })
    const { type, press, isOpen, text } = setup({ input: { onKeydown } })
    await type('@m')
    await press('Enter')
    await press('Escape')
    expect(onKeydown).toHaveBeenCalledTimes(2)
    expect(isOpen()).toBe(true)
    expect(text.value).toBe('@m')
  })

  it('sends with Enter only while the list is closed', async () => {
    const requestSubmit = vi
      .spyOn(HTMLFormElement.prototype, 'requestSubmit')
      .mockImplementation(() => undefined)
    const form = document.createElement('form')
    form.id = 'chat'
    document.body.append(form)
    const { type, press } = setup({
      input: { submitOnEnter: true, form: 'chat' },
    })
    await type('@m')
    await press('Enter')
    expect(requestSubmit).not.toHaveBeenCalled()
    await press('Enter')
    expect(requestSubmit).toHaveBeenCalledTimes(1)
    form.remove()
    requestSubmit.mockRestore()
  })

  it('closes from the exposed method and gives access to the field', async () => {
    const { type, root, field, isOpen } = setup()
    await type('@m')
    expect(root.value?.element).toBe(field)
    root.value?.close()
    await flushPromises()
    expect(isOpen()).toBe(false)
    await type('a')
    expect(isOpen()).toBe(false)
    root.value?.blur()
    expect(document.activeElement).not.toBe(field)
    root.value?.focus()
    expect(document.activeElement).toBe(field)
  })

  it('works with another field component', async () => {
    const { type, press, text, field } = setup({
      input: { as: GhostInput, type: 'text' },
    })
    expect(field.tagName).toBe('INPUT')
    await type('@m')
    await press('Enter')
    expect(text.value).toBe('@mary ')
  })

  it('resets an uncontrolled text and closes the list', async () => {
    const form = document.createElement('form')
    document.body.append(form)
    const wrapper = mount(
      () =>
        h(GhostMention, { defaultValue: 'Hi @ja' }, () => [
          h(GhostMentionInput, { 'aria-label': 'Note', name: 'note' }),
          h(GhostMentionContent, { portal: false }, () =>
            h(GhostMentionOption, { value: '1', textValue: 'jamal' }),
          ),
        ]),
      { attachTo: form },
    )
    const field = wrapper.get('textarea').element
    field.focus()
    field.setSelectionRange(6, 6)
    document.dispatchEvent(new Event('selectionchange'))
    await flushPromises()
    expect(wrapper.find('[role="option"]').exists()).toBe(true)
    field.value = 'Hi @jam'
    field.dispatchEvent(new InputEvent('input', { bubbles: true }))
    await flushPromises()

    form.reset()
    await new Promise((resolve) => setTimeout(resolve))
    await flushPromises()
    expect(field.value).toBe('Hi @ja')
    expect(wrapper.find('[role="option"]').exists()).toBe(false)
    wrapper.unmount()
    form.remove()
  })

  it('ignores a model on the input part and says so', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { field } = setup({ text: 'root', input: { modelValue: 'part' } })
    await nextTick()
    expect(field.value).toBe('root')
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST195'))
    warn.mockRestore()
  })
})
