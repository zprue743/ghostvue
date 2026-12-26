import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue'

import { waitForFormResetDeferral } from './form-reset'
import type { GhostFileUploadRejection } from './ghost-file-upload'
import type {
  GhostPromptComposerDraft,
  GhostPromptComposerExposed,
  GhostPromptComposerInputExposed,
  GhostPromptComposerSlotProps,
  GhostPromptComposerStopExposed,
  GhostPromptComposerSubmitExposed,
} from './ghost-prompt-composer'
import GhostFileUploadItem from './GhostFileUploadItem.vue'
import GhostFileUploadItemRemove from './GhostFileUploadItemRemove.vue'
import GhostFileUploadList from './GhostFileUploadList.vue'
import GhostFileUploadTrigger from './GhostFileUploadTrigger.vue'
import GhostPromptComposer from './GhostPromptComposer.vue'
import GhostPromptComposerInput from './GhostPromptComposerInput.vue'
import GhostPromptComposerStop from './GhostPromptComposerStop.vue'
import GhostPromptComposerSubmit from './GhostPromptComposerSubmit.vue'

/* Rules P1 to P13 are in docs/components/prompt-composer-spec.md. */

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const png = new File(['x'], 'screenshot.png', { type: 'image/png' })
const pdf = new File(['y'], 'report.pdf', { type: 'application/pdf' })

interface MountOptions {
  props?: Record<string, unknown>
  input?: Record<string, unknown>
  submit?: Record<string, unknown>
  stop?: Record<string, unknown>
  trigger?: boolean
  extra?: () => unknown
}

function mountComposer(options: MountOptions = {}) {
  const slot = shallowRef<GhostPromptComposerSlotProps>()
  const wrapper = mount(GhostPromptComposer, {
    attachTo: document.body,
    props: options.props ?? {},
    slots: {
      default: (props: GhostPromptComposerSlotProps) => {
        slot.value = props
        return [
          h(GhostFileUploadList, null, () =>
            props.entries.map((entry) =>
              h(
                GhostFileUploadItem,
                { key: entry.id, file: entry.file },
                () => [entry.file.name, h(GhostFileUploadItemRemove)],
              ),
            ),
          ),
          h(GhostPromptComposerInput, {
            'aria-label': 'Message',
            ...options.input,
          }),
          options.trigger === false
            ? null
            : h(GhostFileUploadTrigger, null, () => 'Attach'),
          options.extra?.(),
          h(GhostPromptComposerStop, options.stop),
          h(GhostPromptComposerSubmit, options.submit),
        ]
      },
    },
  })
  return {
    wrapper,
    slot: () => {
      if (!slot.value) throw new Error('The slot has not rendered')
      return slot.value
    },
  }
}

type Wrapper = ReturnType<typeof mountComposer>['wrapper']

const formOf = (wrapper: Wrapper) => wrapper.get('form').element

const textarea = (wrapper: Wrapper) => wrapper.get('textarea')
const submit = (wrapper: Wrapper) =>
  wrapper.get<HTMLButtonElement>('[data-part="submit"]')
const stop = (wrapper: Wrapper) =>
  wrapper.find<HTMLButtonElement>('[data-part="stop"]')
const sent = (wrapper: Wrapper) =>
  (wrapper.emitted<[GhostPromptComposerDraft]>('send') ?? []).map(
    ([draft]) => draft,
  )
const texts = (wrapper: Wrapper) =>
  (wrapper.emitted<[string]>('update:modelValue') ?? []).map(([text]) => text)
const fileUpdates = (wrapper: Wrapper) =>
  (wrapper.emitted<[File[]]>('update:files') ?? []).map(([files]) => files)

function press(
  target: Element,
  key: string,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

function click(target: Element, detail = 1): MouseEvent {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    detail,
  })
  target.dispatchEvent(event)
  return event
}

/** What a browser puts on the clipboard; jsdom has no `ClipboardEvent` data. */
function paste(target: Element, files: File[], text = ''): Event {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: {
      files,
      getData: (type: string) => (type === 'text/plain' ? text : ''),
    },
  })
  target.dispatchEvent(event)
  return event
}

/** The two ways to send (P2). */
const ways: [string, (wrapper: Wrapper) => void][] = [
  ['Enter', (wrapper) => press(textarea(wrapper).element, 'Enter')],
  ['the send button', (wrapper) => click(submit(wrapper).element)],
]

describe('GhostPromptComposer rendering', () => {
  it('renders a form with the input, Send and the stable hooks', () => {
    const { wrapper } = mountComposer({ props: { id: 'chat', class: 'mine' } })
    expect(wrapper.element).toBe(formOf(wrapper))
    expect(wrapper.classes()).toEqual(['mine', 'ghost-prompt-composer'])
    expect(wrapper.attributes('id')).toBe('chat')
    expect(wrapper.attributes('data-part')).toBe('root')
    expect(wrapper.attributes('data-busy')).toBeUndefined()
    expect(wrapper.attributes('data-can-send')).toBeUndefined()

    const input = textarea(wrapper)
    expect(input.attributes('data-part')).toBe('input')
    expect(input.classes()).toContain('ghost-prompt-composer-input')
    expect(input.attributes('rows')).toBe('1')
    expect(input.attributes('data-auto-resize')).toBe('')

    expect(submit(wrapper).text()).toBe('Send')
    expect(submit(wrapper).attributes('type')).toBe('submit')
    expect(submit(wrapper).classes()).toContain('ghost-prompt-composer-submit')
    expect(stop(wrapper).exists()).toBe(false)
  })

  it('shows Stop only while busy, and marks the root', async () => {
    const { wrapper } = mountComposer({
      props: { busy: true, defaultValue: 'next' },
    })
    expect(wrapper.attributes('data-busy')).toBe('')
    expect(stop(wrapper).text()).toBe('Stop')
    expect(stop(wrapper).attributes('type')).toBe('button')
    expect(stop(wrapper).classes()).toContain('ghost-prompt-composer-stop')
    await wrapper.setProps({ busy: false })
    expect(stop(wrapper).exists()).toBe(false)
    expect(wrapper.attributes('data-can-send')).toBe('')
  })

  it('takes button texts from messages', () => {
    const { wrapper } = mountComposer({
      props: { busy: true, messages: { send: 'Ask', stop: 'Cancel reply' } },
    })
    expect(submit(wrapper).text()).toBe('Ask')
    expect(stop(wrapper).text()).toBe('Cancel reply')
  })

  it('disables every part', () => {
    const { wrapper } = mountComposer({
      props: {
        disabled: true,
        busy: true,
        attachments: true,
        defaultValue: 'x',
        defaultFiles: [png],
      },
    })
    const disabled = wrapper
      .findAll<HTMLButtonElement>('textarea, button, input')
      .map(({ element }) => element.disabled)
    expect(disabled).toHaveLength(6)
    expect(disabled).not.toContain(false)
    // Natively disabled already says it.
    expect(submit(wrapper).attributes('aria-disabled')).toBeUndefined()
  })

  it('gives the slot the state of the draft', async () => {
    const { wrapper, slot } = mountComposer({
      props: { attachments: true, maxFiles: 3, defaultFiles: [png] },
    })
    expect(slot().entries.map(({ file }) => file)).toEqual([png])
    expect(slot().remaining).toBe(2)
    expect(slot().canSend).toBe(true)
    expect(slot().busy).toBe(false)
    await wrapper.setProps({ busy: true })
    expect(slot().canSend).toBe(false)
    expect(slot().busy).toBe(true)
  })

  it('exposes each element with focus and blur', () => {
    const root = ref<GhostPromptComposerExposed>()
    const input = ref<GhostPromptComposerInputExposed>()
    const send = ref<GhostPromptComposerSubmitExposed>()
    const stopping = ref<GhostPromptComposerStopExposed>()
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostPromptComposer, { ref: root, busy: true }, () => [
            h(GhostPromptComposerInput, {
              ref: input,
              'aria-label': 'Message',
            }),
            h(GhostPromptComposerStop, { ref: stopping }),
            h(GhostPromptComposerSubmit, { ref: send }),
          ]),
      }),
      { attachTo: document.body },
    )
    const area = wrapper.get('textarea').element
    expect(root.value?.element).toBe(wrapper.get('form').element)
    expect(input.value?.element).toBe(area)
    root.value?.focus()
    expect(document.activeElement).toBe(area)
    root.value?.blur()
    expect(document.activeElement).toBe(document.body)
    for (const exposed of [input, send, stopping]) {
      exposed.value?.focus()
      expect(document.activeElement).toBe(exposed.value?.element)
      exposed.value?.blur()
      expect(document.activeElement).toBe(document.body)
    }
  })

  it('opens the file picker from the ref and the slot', () => {
    const open = vi.spyOn(HTMLInputElement.prototype, 'click')
    const { wrapper, slot } = mountComposer({ props: { attachments: true } })
    ;(wrapper.vm as unknown as GhostPromptComposerExposed).openPicker()
    slot().openPicker()
    expect(open).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['GhostPromptComposerInput', GhostPromptComposerInput],
    ['GhostPromptComposerSubmit', GhostPromptComposerSubmit],
    ['GhostPromptComposerStop', GhostPromptComposerStop],
  ])('%s throws outside a composer', (name, component) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() => mount(component)).toThrow(
      `${name} must be used inside GhostPromptComposer`,
    )
  })
})

describe('GhostPromptComposer sending (P1 to P5)', () => {
  it.each(ways)('sends the draft once with %s', async (_way, send) => {
    const files = [png, pdf]
    const { wrapper } = mountComposer({
      props: { attachments: true, defaultFiles: files },
    })
    await textarea(wrapper).setValue('  Compare these\n')
    send(wrapper)
    send(wrapper)
    await nextTick()
    send(wrapper)
    expect(sent(wrapper)).toEqual([
      { text: '  Compare these\n', files: [png, pdf] },
    ])
    expect(sent(wrapper)[0]?.files[0]).toBe(png)
    expect(sent(wrapper)[0]?.files).not.toBe(files)
    expect(textarea(wrapper).element.value).toBe('')
    expect(wrapper.findAll('li')).toHaveLength(0)
    expect(texts(wrapper).at(-1)).toBe('')
    expect(fileUpdates(wrapper)).toEqual([[]])
  })

  it('empties both models before it emits send', async () => {
    const log: unknown[] = []
    const { wrapper } = mountComposer({
      props: {
        defaultValue: 'hello',
        defaultFiles: [png],
        'onUpdate:modelValue': (text: string) => log.push(['text', text]),
        'onUpdate:files': (files: File[]) => log.push(['files', files]),
        onSend: () => log.push('send'),
      },
    })
    press(textarea(wrapper).element, 'Enter')
    await nextTick()
    expect(log).toEqual([['text', ''], ['files', []], 'send'])
  })

  it('does not emit update:files for a draft without files', () => {
    const { wrapper } = mountComposer({ props: { defaultValue: 'hello' } })
    press(textarea(wrapper).element, 'Enter')
    expect(sent(wrapper)).toHaveLength(1)
    expect(fileUpdates(wrapper)).toEqual([])
  })

  const blocked: [string, Record<string, unknown>][] = [
    ['an empty draft', {}],
    ['whitespace', { defaultValue: ' \n\t ' }],
    ['a reply on its way', { defaultValue: 'x', busy: true }],
    ['submitDisabled', { defaultValue: 'x', submitDisabled: true }],
  ]
  it.each(
    blocked.flatMap(([state, props]) =>
      ways.map(([way, send]) => ({ state, props, way, send })),
    ),
  )('does nothing for $state with $way', async ({ props, send }) => {
    const { wrapper, slot } = mountComposer({
      props,
      extra: () => h('input', { required: true, 'data-testid': 'extra' }),
    })
    const invalid = vi.fn()
    wrapper
      .get('[data-testid="extra"]')
      .element.addEventListener('invalid', invalid)
    const nativeSubmit = vi.fn()
    formOf(wrapper).addEventListener('submit', nativeSubmit)
    textarea(wrapper).element.focus()
    send(wrapper)
    await nextTick()
    expect(slot().canSend).toBe(false)
    expect(sent(wrapper)).toEqual([])
    expect(texts(wrapper)).toEqual([])
    expect(invalid).not.toHaveBeenCalled()
    expect(nativeSubmit).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(textarea(wrapper).element)
    expect(submit(wrapper).attributes('aria-disabled')).toBe('true')
    expect(submit(wrapper).element.disabled).toBe(false)
  })

  it('sends files without text', () => {
    const { wrapper } = mountComposer({ props: { defaultFiles: [png] } })
    expect(submit(wrapper).attributes('aria-disabled')).toBeUndefined()
    press(textarea(wrapper).element, 'Enter')
    expect(sent(wrapper)).toEqual([{ text: '', files: [png] }])
  })

  it('refuses a submission that goes around the buttons', () => {
    const { wrapper } = mountComposer({
      props: { defaultValue: 'x', submitDisabled: true },
    })
    const event = new Event('submit', { bubbles: true, cancelable: true })
    formOf(wrapper).dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(sent(wrapper)).toEqual([])
  })

  it.each(ways)(
    'validates the other controls of the form with %s',
    (_way, send) => {
      const { wrapper } = mountComposer({
        props: { defaultValue: 'x' },
        extra: () => h('input', { required: true }),
      })
      send(wrapper)
      expect(sent(wrapper)).toEqual([])
      wrapper.get<HTMLInputElement>('input[required]').element.value = 'gpt'
      send(wrapper)
      expect(sent(wrapper)).toHaveLength(1)
    },
  )

  it('leaves a consumer the last word on the native submit', () => {
    const onSubmit = vi.fn((event: Event) => {
      event.preventDefault()
    })
    const { wrapper } = mountComposer({
      props: { defaultValue: 'keep', onSubmit },
    })
    press(textarea(wrapper).element, 'Enter')
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(sent(wrapper)).toEqual([])
    expect(textarea(wrapper).element.value).toBe('keep')
  })

  it('lets a consumer cancel the click on Send', () => {
    const { wrapper } = mountComposer({
      props: { defaultValue: 'keep' },
      submit: {
        onClick: (event: Event) => {
          event.preventDefault()
        },
      },
    })
    click(submit(wrapper).element)
    expect(sent(wrapper)).toEqual([])
  })

  it('ignores a second submission until a bound model has rendered', async () => {
    const drafts: GhostPromptComposerDraft[] = []
    const text = ref('once')
    const files = shallowRef<File[]>([png])
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostPromptComposer,
            {
              modelValue: text.value,
              files: files.value,
              'onUpdate:modelValue': (next: string) => (text.value = next),
              'onUpdate:files': (next: File[]) => (files.value = next),
              onSend: (draft: GhostPromptComposerDraft) => drafts.push(draft),
            },
            () => h(GhostPromptComposerInput, { 'aria-label': 'Message' }),
          ),
      }),
      { attachTo: document.body },
    )
    const form = wrapper.get('form').element
    form.requestSubmit()
    form.requestSubmit()
    expect(drafts).toEqual([{ text: 'once', files: [png] }])
    await nextTick()
    text.value = 'twice'
    await nextTick()
    form.requestSubmit()
    expect(drafts.map((draft) => draft.text)).toEqual(['once', 'twice'])
  })

  it('keeps the draft of a parent that ignores the update', async () => {
    const { wrapper } = mountComposer({ props: { modelValue: 'fixed' } })
    press(textarea(wrapper).element, 'Enter')
    await nextTick()
    expect(textarea(wrapper).element.value).toBe('fixed')
    press(textarea(wrapper).element, 'Enter')
    expect(sent(wrapper)).toHaveLength(2)
  })

  it('does not change a sent draft afterwards (P4)', async () => {
    const files = [png]
    const { wrapper } = mountComposer({
      props: { attachments: true, defaultValue: 'first', defaultFiles: files },
    })
    press(textarea(wrapper).element, 'Enter')
    files.push(pdf)
    await textarea(wrapper).setValue('second')
    paste(textarea(wrapper).element, [pdf])
    await nextTick()
    expect(sent(wrapper)).toEqual([{ text: 'first', files: [png] }])
  })

  it('keeps a draft that the send handler puts back (P5)', async () => {
    const text = ref('')
    const files = shallowRef<File[]>([])
    const failed = vi.fn((draft: GhostPromptComposerDraft) => {
      text.value = draft.text
      files.value = draft.files
    })
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostPromptComposer,
            {
              modelValue: text.value,
              files: files.value,
              'onUpdate:modelValue': (next: string) => (text.value = next),
              'onUpdate:files': (next: File[]) => (files.value = next),
              onSend: failed,
            },
            () => h(GhostPromptComposerInput, { 'aria-label': 'Message' }),
          ),
      }),
      { attachTo: document.body },
    )
    const area = wrapper.get('textarea')
    await area.setValue('try me')
    files.value = [png]
    await nextTick()
    press(area.element, 'Enter')
    await nextTick()
    expect(area.element.value).toBe('try me')
    expect(files.value).toEqual([png])
    press(area.element, 'Enter')
    expect(failed).toHaveBeenCalledTimes(2)
    expect(failed.mock.lastCall).toEqual([{ text: 'try me', files: [png] }])
  })
})

describe('GhostPromptComposer Enter', () => {
  it('sends once for a key held on either element', () => {
    const { wrapper } = mountComposer({ props: { modelValue: 'kept' } })
    for (const element of [
      textarea(wrapper).element,
      submit(wrapper).element,
    ]) {
      const event = press(element, 'Enter', { repeat: true })
      expect(event.defaultPrevented).toBe(true)
    }
    expect(sent(wrapper)).toEqual([])
  })

  it.each([
    ['Shift', { shiftKey: true }],
    ['an input method', { isComposing: true }],
  ])('leaves Enter with %s to the browser', (_name, init) => {
    const { wrapper } = mountComposer({ props: { defaultValue: 'x' } })
    const event = press(textarea(wrapper).element, 'Enter', init)
    expect(event.defaultPrevented).toBe(false)
    expect(sent(wrapper)).toEqual([])
  })

  it('makes no line break when Enter cannot send', () => {
    const { wrapper } = mountComposer({ props: { busy: true } })
    const area = textarea(wrapper).element
    expect(press(area, 'Enter').defaultPrevented).toBe(true)
    expect(press(area, 'Enter', { shiftKey: true }).defaultPrevented).toBe(
      false,
    )
  })

  it('makes a line break with submitOnEnter off', () => {
    const { wrapper } = mountComposer({
      props: { defaultValue: 'x' },
      input: { submitOnEnter: false },
    })
    expect(press(textarea(wrapper).element, 'Enter').defaultPrevented).toBe(
      false,
    )
    expect(sent(wrapper)).toEqual([])
  })

  it('does not send with Enter while read-only, but does with the button', () => {
    const { wrapper } = mountComposer({
      props: { defaultValue: 'x' },
      input: { readonly: true },
    })
    expect(press(textarea(wrapper).element, 'Enter').defaultPrevented).toBe(
      true,
    )
    expect(sent(wrapper)).toEqual([])
    click(submit(wrapper).element)
    expect(sent(wrapper)).toHaveLength(1)
  })

  it('runs a consumer keydown first and lets it take Enter (P11)', () => {
    const onKeydown = vi.fn((event: Event) => {
      event.preventDefault()
    })
    const { wrapper } = mountComposer({
      props: { defaultValue: '@an' },
      input: { onKeydown },
    })
    press(textarea(wrapper).element, 'Enter')
    expect(onKeydown).toHaveBeenCalledOnce()
    expect(sent(wrapper)).toEqual([])
  })
})

describe('GhostPromptComposerInput models (P11)', () => {
  it('reports each edit once from the root and from the input', async () => {
    const onUpdate = vi.fn()
    const { wrapper } = mountComposer({
      input: { modelValue: 'ignored', 'onUpdate:modelValue': onUpdate },
    })
    expect(textarea(wrapper).element.value).toBe('')
    await textarea(wrapper).setValue('hi')
    expect(texts(wrapper)).toEqual(['hi'])
    expect(onUpdate.mock.calls).toEqual([['hi']])
    expect(textarea(wrapper).element.value).toBe('hi')
  })

  it('shows the draft of the root, not its own defaultValue', () => {
    const { wrapper } = mountComposer({
      props: { defaultValue: 'root' },
      input: { defaultValue: 'input' },
    })
    expect(textarea(wrapper).element.value).toBe('root')
    expect(textarea(wrapper).element.defaultValue).toBe('root')
  })
})

describe('GhostPromptComposer while busy (P6 to P8, P12)', () => {
  it('keeps the draft while a reply runs, stops and ends', async () => {
    const { wrapper } = mountComposer({
      props: { busy: true, attachments: true },
    })
    await textarea(wrapper).setValue('next question')
    paste(textarea(wrapper).element, [png])
    await nextTick()
    click(stop(wrapper).element)
    await wrapper.setProps({ busy: false })
    expect(textarea(wrapper).element.value).toBe('next question')
    press(textarea(wrapper).element, 'Enter')
    expect(sent(wrapper)).toEqual([{ text: 'next question', files: [png] }])
  })

  it('emits stop for every activation, but not for repeats', () => {
    const { wrapper } = mountComposer({
      props: { busy: true, defaultValue: 'draft' },
    })
    const button = stop(wrapper).element
    click(button)
    click(button, 2)
    click(button, 3)
    expect(wrapper.emitted('stop')).toEqual([[]])
    click(button, 0)
    expect(wrapper.emitted('stop')).toHaveLength(2)
    expect(press(button, 'Enter').defaultPrevented).toBe(false)
    expect(press(button, 'Enter', { repeat: true }).defaultPrevented).toBe(true)
    expect(textarea(wrapper).element.value).toBe('draft')
    expect(sent(wrapper)).toEqual([])
  })

  it('lets a consumer cancel the click on Stop', () => {
    const { wrapper } = mountComposer({
      props: { busy: true },
      stop: {
        onClick: (event: Event) => {
          event.preventDefault()
        },
      },
    })
    click(stop(wrapper).element)
    expect(wrapper.emitted('stop')).toBeUndefined()
  })

  function focusStop(wrapper: Wrapper, visible: boolean): void {
    const button = stop(wrapper).element
    button.focus()
    const matches = button.matches.bind(button)
    vi.spyOn(button, 'matches').mockImplementation((selector) =>
      selector === ':focus-visible' ? visible : matches(selector),
    )
  }

  it('moves keyboard focus from Stop to the input', async () => {
    const { wrapper } = mountComposer({ props: { busy: true } })
    focusStop(wrapper, true)
    await wrapper.setProps({ busy: false })
    await nextTick()
    expect(document.activeElement).toBe(textarea(wrapper).element)
  })

  it('does not move focus after a tap or click', async () => {
    const { wrapper } = mountComposer({ props: { busy: true } })
    focusStop(wrapper, false)
    await wrapper.setProps({ busy: false })
    await nextTick()
    expect(document.activeElement).toBe(document.body)
  })

  it('moves keyboard focus when the app removes Stop itself', async () => {
    const replying = ref(true)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostPromptComposer, { busy: true }, () => [
            h(GhostPromptComposerInput, { 'aria-label': 'Message' }),
            replying.value ? h(GhostPromptComposerStop) : null,
          ]),
      }),
      { attachTo: document.body },
    ) as unknown as Wrapper
    focusStop(wrapper, true)
    replying.value = false
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(textarea(wrapper).element)
  })

  it('leaves focus that the app has moved elsewhere', async () => {
    const { wrapper } = mountComposer({
      props: { busy: true },
      extra: () => h('a', { href: '#log', 'data-testid': 'log' }, 'Log'),
    })
    focusStop(wrapper, true)
    const link = wrapper.get<HTMLElement>('[data-testid="log"]').element
    const done = wrapper.setProps({ busy: false })
    link.focus()
    await done
    await nextTick()
    expect(document.activeElement).toBe(link)
  })

  it('does not type a key that was held down on Stop', async () => {
    const { wrapper } = mountComposer({ props: { busy: true } })
    focusStop(wrapper, true)
    press(stop(wrapper).element, ' ')
    await wrapper.setProps({ busy: false })
    await nextTick()
    const area = textarea(wrapper).element
    expect(press(area, ' ', { repeat: true }).defaultPrevented).toBe(true)
    expect(press(area, ' ').defaultPrevented).toBe(false)
    expect(press(area, ' ', { repeat: true }).defaultPrevented).toBe(false)
  })
})

describe('GhostPromptComposer files (P9, P10)', () => {
  it.each([
    ['no text', [png], ''],
    ['blank text', [png], ' \n'],
    ['the name of the file', [png], 'screenshot.png'],
    ['the names of the files', [png, pdf], 'report.pdf\r\nscreenshot.png\n'],
    [
      'the names on lines of an old Mac',
      [png, pdf],
      'screenshot.png\rreport.pdf',
    ],
  ])('attaches pasted files with %s', async (_name, files, text) => {
    const { wrapper } = mountComposer({ props: { attachments: true } })
    const event = paste(textarea(wrapper).element, files, text)
    await nextTick()
    expect(event.defaultPrevented).toBe(true)
    expect(fileUpdates(wrapper)).toEqual([files])
    expect(texts(wrapper)).toEqual([])
    await nextTick()
    expect(wrapper.get('[role="status"]').text()).toBe(
      files.length === 1 ? '1 file added.' : '2 files added.',
    )
  })

  it.each([
    ['a table and its picture', { attachments: true }, [png], 'a\tb\n1\t2'],
    ['only some of the names', { attachments: true }, [png, pdf], 'report.pdf'],
    ['a name and more', { attachments: true }, [png], 'screenshot.png\nand?'],
    ['text alone', { attachments: true }, [], 'hello'],
    ['files without attachments', {}, [png], ''],
  ])('leaves %s to the browser', async (_name, props, files, text) => {
    const { wrapper } = mountComposer({ props })
    const event = paste(textarea(wrapper).element, files, text)
    await nextTick()
    expect(event.defaultPrevented).toBe(false)
    expect(fileUpdates(wrapper)).toEqual([])
  })

  it('attaches nothing to a read-only input', () => {
    const { wrapper } = mountComposer({
      props: { attachments: true },
      input: { readonly: true },
    })
    paste(textarea(wrapper).element, [png])
    expect(fileUpdates(wrapper)).toEqual([])
  })

  it('runs a consumer paste first and lets it cancel', () => {
    const onPaste = vi.fn((event: Event) => {
      event.preventDefault()
    })
    const { wrapper } = mountComposer({
      props: { attachments: true },
      input: { onPaste },
    })
    paste(textarea(wrapper).element, [png])
    expect(onPaste).toHaveBeenCalledOnce()
    expect(fileUpdates(wrapper)).toEqual([])
  })

  it('checks pasted files like chosen ones', async () => {
    const { wrapper, slot } = mountComposer({
      props: {
        attachments: true,
        accept: 'image/*',
        maxFiles: 1,
        validate: (file: File) => (file.name === 'bad.png' ? 'nope' : null),
      },
    })
    const bad = new File([''], 'bad.png', { type: 'image/png' })
    const second = new File([''], 'two.png', { type: 'image/png' })
    const event = paste(textarea(wrapper).element, [pdf, bad, png, second])
    await nextTick()
    expect(event.defaultPrevented).toBe(true)
    const batches = wrapper.emitted<[GhostFileUploadRejection[]]>('reject')
    expect(batches).toHaveLength(1)
    expect(batches?.[0]?.[0].map(({ reason }) => reason)).toEqual([
      'file-type',
      'custom',
      'too-many-files',
    ])
    expect(fileUpdates(wrapper)).toEqual([[png]])
    // They stay until the next choice, also after a send.
    press(textarea(wrapper).element, 'Enter')
    await nextTick()
    expect(slot().rejections).toHaveLength(3)
    slot().clearRejections()
    await nextTick()
    expect(slot().rejections).toHaveLength(0)
  })

  it('says nothing about files when a draft is sent', async () => {
    const { wrapper } = mountComposer({
      props: { attachments: true, defaultFiles: [png] },
    })
    press(textarea(wrapper).element, 'Enter')
    await nextTick()
    await nextTick()
    expect(wrapper.get('[role="status"]').text()).toBe('')
  })

  it('disables the file parts without attachments', () => {
    const { wrapper } = mountComposer({ props: { defaultFiles: [png] } })
    const disabled = wrapper
      .findAll<HTMLButtonElement>(
        '[data-part="trigger"], [data-part="item-remove"]',
      )
      .map(({ element }) => element.disabled)
    expect(disabled).toEqual([true, true])
    expect(textarea(wrapper).element.disabled).toBe(false)
  })

  it.each([
    ['the attach button', true],
    ['the input when there is no attach button', false],
  ])('moves focus after the last removal to %s', async (_name, trigger) => {
    const { wrapper } = mountComposer({
      props: { attachments: true, defaultFiles: [png] },
      trigger,
    })
    const remove = wrapper.get<HTMLButtonElement>('[data-part="item-remove"]')
    remove.element.focus()
    await remove.trigger('click')
    await nextTick()
    expect(document.activeElement).toBe(
      trigger
        ? wrapper.get('[data-part="trigger"]').element
        : textarea(wrapper).element,
    )
  })

  it('does not check or copy files the app adds', async () => {
    const files = [pdf]
    const { wrapper } = mountComposer({
      props: { accept: 'image/*', files, attachments: true },
    })
    press(textarea(wrapper).element, 'Enter')
    expect(sent(wrapper)[0]?.files[0]).toBe(pdf)
    expect(files).toEqual([pdf])
    await nextTick()
  })
})

describe('GhostPromptComposer reset (P13)', () => {
  it('restores the first draft', async () => {
    const { wrapper, slot } = mountComposer({
      props: {
        attachments: true,
        accept: 'image/*',
        defaultValue: 'Summarize ',
        defaultFiles: [png],
      },
    })
    await textarea(wrapper).setValue('other')
    await wrapper.get('[data-part="item-remove"]').trigger('click')
    paste(textarea(wrapper).element, [pdf])
    await nextTick()
    await nextTick()
    const said = wrapper.get('[role="status"]').text()
    formOf(wrapper).reset()
    await waitForFormResetDeferral()
    await waitForFormResetDeferral()
    expect(textarea(wrapper).element.value).toBe('Summarize ')
    expect(slot().entries.map(({ file }) => file)).toEqual([png])
    expect(slot().rejections).toEqual([])
    expect(wrapper.get('[role="status"]').text()).toBe(said)
  })

  it('goes through bound models, over an input with another default', async () => {
    const text = ref('typed')
    const files = shallowRef<File[]>([pdf])
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostPromptComposer,
            {
              modelValue: text.value,
              defaultValue: 'first',
              files: files.value,
              'onUpdate:modelValue': (next: string) => (text.value = next),
              'onUpdate:files': (next: File[]) => (files.value = next),
            },
            () =>
              h(GhostPromptComposerInput, {
                'aria-label': 'Message',
                defaultValue: 'mention',
              }),
          ),
      }),
      { attachTo: document.body },
    )
    wrapper.get('form').element.reset()
    await waitForFormResetDeferral()
    await waitForFormResetDeferral()
    expect(text.value).toBe('first')
    expect(files.value).toEqual([])
    expect(wrapper.get('textarea').element.value).toBe('first')
  })

  it('does nothing for a prevented reset', async () => {
    const { wrapper } = mountComposer({
      props: {
        onReset: (event: Event) => {
          event.preventDefault()
        },
      },
    })
    await textarea(wrapper).setValue('keep')
    formOf(wrapper).reset()
    await waitForFormResetDeferral()
    await waitForFormResetDeferral()
    expect(textarea(wrapper).element.value).toBe('keep')
  })
})

describe('GhostPromptComposer name of the input', () => {
  async function warnings(input: Record<string, unknown>): Promise<unknown[]> {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountComposer({ input: { 'aria-label': undefined, ...input } })
    await nextTick()
    await nextTick()
    await nextTick()
    return warn.mock.calls.filter((call) =>
      String(call[0]).includes('GHOST182'),
    )
  }

  it('warns when there is none, since a placeholder is not one', async () => {
    expect(await warnings({ placeholder: 'Message' })).toHaveLength(1)
  })

  it.each([
    ['aria-label', { 'aria-label': 'Message' }],
    ['aria-labelledby', { 'aria-labelledby': 'heading' }],
  ])('accepts %s', async (_name, input) => {
    expect(await warnings(input)).toEqual([])
  })

  it('accepts a label', async () => {
    document.body.innerHTML = '<label for="message">Message</label>'
    expect(await warnings({ id: 'message' })).toEqual([])
  })
})

describe('attributes added after mount', () => {
  it('reach every part that had none before', async () => {
    const added = ref(false)
    const wrapper = mount(
      () =>
        h(
          GhostPromptComposer,
          { busy: true, ...(added.value ? { title: 'root' } : {}) },
          () => [
            h(
              GhostPromptComposerInput,
              added.value ? { disabled: true } : null,
            ),
            h(GhostPromptComposerStop, added.value ? { title: 'stop' } : null),
            h(
              GhostPromptComposerSubmit,
              added.value ? { title: 'submit' } : null,
            ),
          ],
        ),
      { attachTo: document.body },
    )

    added.value = true
    await nextTick()

    expect(wrapper.get('form').attributes('title')).toBe('root')
    expect(wrapper.get('textarea').element.disabled).toBe(true)
    expect(wrapper.get('[data-part="stop"]').attributes('title')).toBe('stop')
    expect(wrapper.get('[data-part="submit"]').attributes('title')).toBe(
      'submit',
    )
  })
})
