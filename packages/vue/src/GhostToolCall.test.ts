import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import type {
  GhostToolCallDecideEvent,
  GhostToolCallExposed,
  GhostToolCallStatus,
} from './ghost-tool-call'
import GhostToolCall from './GhostToolCall.vue'

/* Rules T1 to T10 are in docs/components/tool-call-spec.md. */

const statuses: [GhostToolCallStatus, string][] = [
  ['pending', 'Pending'],
  ['awaiting-approval', 'Needs approval'],
  ['running', 'Running'],
  ['complete', 'Complete'],
  ['failed', 'Failed'],
  ['rejected', 'Rejected'],
  ['cancelled', 'Cancelled'],
]

function mountCall(
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
) {
  return mount(GhostToolCall, {
    attachTo: document.body,
    props: {
      callId: 'call-1',
      name: 'delete_file',
      input: { path: 'a.txt' },
      ...props,
    },
    // @ts-expect-error -- slots of any shape, checked by the type tests
    slots,
  })
}

type Wrapper = ReturnType<typeof mountCall>

const part = (wrapper: Wrapper, name: string) =>
  wrapper.find<HTMLElement>(`[data-part='${name}']`)
const trigger = (wrapper: Wrapper) => part(wrapper, 'trigger')
const approve = (wrapper: Wrapper) => part(wrapper, 'approve')
const reject = (wrapper: Wrapper) => part(wrapper, 'reject')
const expanded = (wrapper: Wrapper) =>
  trigger(wrapper).attributes('aria-expanded')
const code = (wrapper: Wrapper, section: 'input' | 'output') =>
  wrapper.find(`[data-part='${section}'] code`).element.textContent

function openRequests(wrapper: Wrapper): unknown[] {
  return (wrapper.emitted<[boolean]>('update:open') ?? []).map(([open]) => open)
}

function decisions(wrapper: Wrapper): GhostToolCallDecideEvent[] {
  return (wrapper.emitted<[GhostToolCallDecideEvent]>('decide') ?? []).map(
    ([event]) => event,
  )
}

function click(target: Element, detail = 1): void {
  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail }),
  )
}

function keydown(target: Element, key: string, repeat = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    repeat,
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('GhostToolCall status (T1, T2)', () => {
  it.each(statuses)('writes out %s as "%s"', (status, text) => {
    const wrapper = mountCall({ status })
    expect(wrapper.attributes('data-status')).toBe(status)
    expect(part(wrapper, 'status').text()).toBe(text)
    expect(part(wrapper, 'approval').exists()).toBe(
      status === 'awaiting-approval',
    )
  })

  it('starts pending', () => {
    expect(mountCall().attributes('data-status')).toBe('pending')
  })

  it('reads the name and the status as separate words', () => {
    expect(trigger(mountCall()).element.textContent.trim()).toMatch(
      /^delete_file\s*,\s*Pending$/,
    )
  })

  it('takes the status text from messages', () => {
    const wrapper = mountCall({
      messages: { status: (status: string) => `is ${status}` },
    })
    expect(part(wrapper, 'status').text()).toBe('is pending')
  })
})

describe('GhostToolCall without anything to show', () => {
  it('has plain text until there is something, and then keeps the button', async () => {
    const wrapper = mountCall({ input: undefined })
    expect(trigger(wrapper).exists()).toBe(false)
    expect(wrapper.attributes('data-state')).toBeUndefined()
    expect(part(wrapper, 'label').text()).toContain('delete_file')

    await wrapper.setProps({ input: 'ls' })
    expect(expanded(wrapper)).toBe('false')
    expect(wrapper.attributes('data-state')).toBe('closed')

    await wrapper.setProps({ input: undefined })
    expect(trigger(wrapper).exists()).toBe(true)
  })

  it('has something to show for a result alone, also when it is null', () => {
    const wrapper = mountCall({
      input: undefined,
      output: null,
      defaultOpen: true,
    })
    expect(code(wrapper, 'output')).toBe('null')
    expect(part(wrapper, 'input').exists()).toBe(false)
  })

  it('says that there is no input while awaiting approval', () => {
    const wrapper = mountCall({ status: 'awaiting-approval', input: undefined })
    expect(expanded(wrapper)).toBe('true')
    expect(part(wrapper, 'content').text()).toBe('No input')
  })
})

describe('GhostToolCall details (T3)', () => {
  it('starts closed, and open only when awaiting approval', () => {
    for (const [status] of statuses) {
      const wrapper = mountCall({ status })
      expect(expanded(wrapper)).toBe(String(status === 'awaiting-approval'))
      expect(openRequests(wrapper)).toEqual([])
    }
  })

  it('takes defaultOpen for the mount only', async () => {
    const wrapper = mountCall({
      status: 'awaiting-approval',
      defaultOpen: false,
    })
    expect(expanded(wrapper)).toBe('false')
    await wrapper.setProps({ status: 'pending' })
    await wrapper.setProps({ status: 'awaiting-approval' })
    expect(expanded(wrapper)).toBe('true')
  })

  it('opens for a request and closes again after it', async () => {
    const wrapper = mountCall()
    await wrapper.setProps({ status: 'awaiting-approval' })
    expect(expanded(wrapper)).toBe('true')
    await wrapper.setProps({ status: 'running' })
    expect(expanded(wrapper)).toBe('false')
    await wrapper.setProps({ status: 'complete', output: 'done' })
    expect(openRequests(wrapper)).toEqual([true, false])
  })

  it('closes after a request that was there on mount', async () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    await wrapper.setProps({ status: 'rejected' })
    expect(expanded(wrapper)).toBe('false')
  })

  it('opens again for each request, also after the person closed them', async () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    await trigger(wrapper).trigger('click')
    expect(expanded(wrapper)).toBe('false')
    expect(approve(wrapper).exists()).toBe(true)
    await wrapper.setProps({ status: 'pending' })
    await wrapper.setProps({ status: 'awaiting-approval' })
    expect(expanded(wrapper)).toBe('true')
  })

  it('stays open when the person toggled the details during the request', async () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    await trigger(wrapper).trigger('click')
    await trigger(wrapper).trigger('click')
    await wrapper.setProps({ status: 'running' })
    expect(expanded(wrapper)).toBe('true')
  })

  it('leaves details open that were open before the request', async () => {
    const wrapper = mountCall({ defaultOpen: true })
    await wrapper.setProps({ status: 'awaiting-approval' })
    await wrapper.setProps({ status: 'running' })
    expect(expanded(wrapper)).toBe('true')
    expect(openRequests(wrapper)).toEqual([])
  })

  it('stays open while focus is inside the details', async () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    const copy = wrapper.get<HTMLElement>("[data-part='copy']").element
    copy.focus()
    await wrapper.setProps({ status: 'running' })
    expect(expanded(wrapper)).toBe('true')
    expect(document.activeElement).toBe(copy)
  })

  it('asks a parent that binds open, which may refuse', async () => {
    const wrapper = mountCall({ open: false })
    await wrapper.setProps({ status: 'awaiting-approval' })
    expect(openRequests(wrapper)).toEqual([true])
    expect(expanded(wrapper)).toBe('false')
    await wrapper.setProps({ status: 'running' })
    expect(openRequests(wrapper)).toEqual([true])
  })

  it('asks a parent that binds open also for a request on mount', async () => {
    const open = ref(false)
    const status = ref<GhostToolCallStatus>('awaiting-approval')
    const wrapper = mount(
      defineComponent(
        () => () =>
          h(GhostToolCall, {
            callId: 'a',
            name: 'n',
            input: 'x',
            status: status.value,
            open: open.value,
            'onUpdate:open': (next: boolean) => (open.value = next),
          }),
      ),
    )
    await nextTick()
    expect(open.value).toBe(true)
    status.value = 'running'
    await nextTick()
    await nextTick()
    expect(open.value).toBe(false)
    wrapper.unmount()

    const refused = mountCall({
      status: 'awaiting-approval',
      open: false,
      defaultOpen: false,
    })
    await nextTick()
    expect(openRequests(refused)).toEqual([])
  })

  it('keeps the approval and the footer outside the details', () => {
    const wrapper = mountCall(
      { status: 'awaiting-approval' },
      { footer: () => h('button', 'Cancel') },
    )
    const content = part(wrapper, 'content').element
    expect(content.contains(approve(wrapper).element)).toBe(false)
    expect(content.contains(part(wrapper, 'footer').element)).toBe(false)
  })
})

describe('GhostToolCall decision (T4, T5)', () => {
  it.each(['approve', 'reject'] as const)(
    'emits %s once, with the id and the input as rendered',
    async (decision) => {
      const input = { path: 'a.txt' }
      const wrapper = mountCall({ status: 'awaiting-approval', input })
      const button = part(wrapper, decision)
      await button.trigger('click')
      await approve(wrapper).trigger('click')
      await reject(wrapper).trigger('click')

      expect(decisions(wrapper)).toEqual([
        { callId: 'call-1', decision, input },
      ])
      expect(decisions(wrapper)[0]?.input).toBe(input)
      expect(approve(wrapper).attributes('aria-disabled')).toBe('true')
      expect(reject(wrapper).attributes('aria-disabled')).toBe('true')
      expect(approve(wrapper).attributes('disabled')).toBeUndefined()
      expect(part(wrapper, 'approval').attributes('data-decision')).toBe(
        decision,
      )
    },
  )

  it('asks again after the status left and came back', async () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    await approve(wrapper).trigger('click')
    await wrapper.setProps({ status: 'pending' })
    await wrapper.setProps({ status: 'awaiting-approval' })
    expect(approve(wrapper).attributes('aria-disabled')).toBeUndefined()
    expect(
      part(wrapper, 'approval').attributes('data-decision'),
    ).toBeUndefined()
    await reject(wrapper).trigger('click')
    expect(decisions(wrapper).map(({ decision }) => decision)).toEqual([
      'approve',
      'reject',
    ])
  })

  it('gives a slot functions that decide only their own request', async () => {
    const seen: {
      approve: () => void
      reject: () => void
      decided: boolean
    }[] = []
    const wrapper = mountCall(
      { status: 'awaiting-approval' },
      {
        approval: (props: (typeof seen)[number]) => {
          seen.push({ ...props })
          return h('button', { onClick: props.approve }, 'Allow once')
        },
      },
    )
    const first = seen[0]
    await wrapper.setProps({ status: 'pending' })
    first?.approve()
    expect(decisions(wrapper)).toEqual([])

    await wrapper.setProps({ status: 'awaiting-approval' })
    first?.approve()
    first?.reject()
    expect(decisions(wrapper)).toEqual([])

    seen.at(-1)?.approve()
    await nextTick()
    expect(decisions(wrapper)).toHaveLength(1)
    expect(seen.map(({ decided }) => decided)).toEqual([false, false, true])
  })
})

describe('GhostToolCall stray presses (T6)', () => {
  it('ignores the later clicks of a multiple click', () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    click(approve(wrapper).element, 2)
    click(reject(wrapper).element, 3)
    expect(decisions(wrapper)).toEqual([])
    // A click from the keyboard or assistive technology has no count.
    click(reject(wrapper).element, 0)
    expect(decisions(wrapper)).toHaveLength(1)
  })

  it('ignores a held key that did not start on the button', () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    for (const button of [
      approve(wrapper),
      reject(wrapper),
      trigger(wrapper),
    ]) {
      expect(keydown(button.element, 'Enter', true).defaultPrevented).toBe(true)
      expect(keydown(button.element, ' ', true).defaultPrevented).toBe(true)
      expect(keydown(button.element, 'Enter').defaultPrevented).toBe(false)
      expect(keydown(button.element, 'Enter', true).defaultPrevented).toBe(true)
      expect(keydown(button.element, 'Tab', true).defaultPrevented).toBe(false)
    }
  })

  it('lets a slowly released Space press the button it started on', () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    for (const button of [approve(wrapper), trigger(wrapper)]) {
      keydown(button.element, ' ')
      expect(keydown(button.element, ' ', true).defaultPrevented).toBe(false)
    }
  })

  it('gives each request its own buttons', async () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    const first = approve(wrapper).element
    await wrapper.setProps({ callId: 'call-2' })
    const second = approve(wrapper).element
    expect(second).not.toBe(first)
    expect(document.contains(first)).toBe(false)
    await wrapper.setProps({ input: 'other' })
    expect(approve(wrapper).element).toBe(second)
  })
})

describe('GhostToolCall reused for another call (T7)', () => {
  it('starts the request again', async () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    await approve(wrapper).trigger('click')
    await wrapper.setProps({ callId: 'call-2' })
    await reject(wrapper).trigger('click')
    expect(
      decisions(wrapper).map(({ callId, decision }) => [callId, decision]),
    ).toEqual([
      ['call-1', 'approve'],
      ['call-2', 'reject'],
    ])
  })

  it('forgets the toggle and the open state', async () => {
    const wrapper = mountCall({ status: 'complete', output: 'x' })
    await trigger(wrapper).trigger('click')
    expect(expanded(wrapper)).toBe('true')
    await wrapper.setProps({ callId: 'call-2' })
    expect(expanded(wrapper)).toBe('false')
    await wrapper.setProps({ callId: 'call-3', status: 'awaiting-approval' })
    expect(expanded(wrapper)).toBe('true')
    await wrapper.setProps({ callId: 'call-4', status: 'running' })
    expect(expanded(wrapper)).toBe('false')
  })

  it.each(['approve', 'copy'])(
    'moves focus from %s of the old call to the details button',
    async (name) => {
      const wrapper = mountCall({ status: 'awaiting-approval' })
      part(wrapper, name).element.focus()
      await wrapper.setProps({ callId: 'call-2' })
      await nextTick()
      expect(document.activeElement).toBe(trigger(wrapper).element)
    },
  )
})

describe('GhostToolCall focus (T8)', () => {
  it('does not take focus for a request', async () => {
    const other = document.createElement('button')
    document.body.append(other)
    const wrapper = mountCall()
    other.focus()
    await wrapper.setProps({ status: 'awaiting-approval' })
    await wrapper.setProps({ status: 'running' })
    await nextTick()
    expect(document.activeElement).toBe(other)
  })

  it('keeps focus on the button after a decision and moves it when that goes away', async () => {
    const wrapper = mountCall({ status: 'awaiting-approval' })
    approve(wrapper).element.focus()
    await approve(wrapper).trigger('click')
    expect(document.activeElement).toBe(approve(wrapper).element)
    await wrapper.setProps({ status: 'pending' })
    await nextTick()
    expect(document.activeElement).toBe(trigger(wrapper).element)
  })

  it('moves focus from the details to the button when the app closes them', async () => {
    const wrapper = mountCall({ status: 'complete', output: 'x', open: true })
    part(wrapper, 'copy').element.focus()
    await wrapper.setProps({ open: false })
    expect(document.activeElement).toBe(trigger(wrapper).element)
  })
})

describe('GhostToolCall payload (T9)', () => {
  it('renders markup as text', () => {
    const html = '<img src=x onerror="alert(1)">'
    const wrapper = mountCall({
      name: '<b>x</b>',
      input: html,
      output: html,
      defaultOpen: true,
    })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('b').exists()).toBe(false)
    expect(code(wrapper, 'input')).toBe(html)
    expect(code(wrapper, 'output')).toBe(html)
  })

  it('writes out invisible characters in the name and the input, and reordering ones in the result', () => {
    const text = 'rm\u200B \u202Eexe'
    const wrapper = mountCall({
      name: 'read\u200B_file',
      status: 'awaiting-approval',
      input: text,
      output: text,
    })
    expect(part(wrapper, 'name').text()).toBe('read\\u200b_file')
    expect(approve(wrapper).attributes('aria-label')).toBe(
      'Approve read\\u200b_file',
    )
    expect(code(wrapper, 'input')).toBe('rm\\u200b \\u202eexe')
    expect(code(wrapper, 'output')).toBe('rm\u200B \\u202eexe')
  })

  it('says that a value cannot be shown, and warns', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const circular: Record<string, unknown> = {}
    circular['self'] = circular
    const wrapper = mountCall({ input: circular, defaultOpen: true })
    expect(code(wrapper, 'input')).toBe('This value cannot be shown.')
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.join(' ')).toContain('GHOST181')
  })

  it('names the code blocks of each call differently', () => {
    const wrapper = mountCall({
      status: 'failed',
      output: 'No such file',
      defaultOpen: true,
    })
    const labels = wrapper
      .findAll("[data-part='copy']")
      .map((button) => button.attributes('aria-label'))
    expect(labels).toEqual([
      'Copy Input of delete_file',
      'Copy Error of delete_file',
    ])
    const titles = wrapper
      .findAll("[data-part='title']")
      .map((title) => title.find('[aria-hidden]').text())
    expect(titles).toEqual(['Input', 'Error'])
  })

  it('never folds the input and folds a result longer than 20 lines', () => {
    const lines = (count: number) =>
      Array.from({ length: count }, (_, index) => String(index)).join('\n')
    const wrapper = mountCall({
      input: lines(60),
      output: lines(21),
      defaultOpen: true,
      messages: { code: { expand: (count: number) => `All ${String(count)}` } },
    })
    const toggles = wrapper.findAll("[data-part='fold-toggle']")
    expect(toggles.map((toggle) => toggle.text())).toEqual(['All 21'])
  })

  it('makes the text only while the details are open', async () => {
    const toJSON = vi.fn(() => 'text')
    const wrapper = mountCall({ input: { toJSON } })
    expect(toJSON).not.toHaveBeenCalled()
    await trigger(wrapper).trigger('click')
    expect(code(wrapper, 'input')).toBe('"text"')
    const calls = toJSON.mock.calls.length
    await wrapper.setProps({ status: 'running' })
    await trigger(wrapper).trigger('click')
    expect(toJSON).toHaveBeenCalledTimes(calls)
    // Closed: a newer value waits, and the old text stays for the closing motion.
    const later = vi.fn(() => 'later')
    await wrapper.setProps({ input: { toJSON: later } })
    expect(later).not.toHaveBeenCalled()
    await trigger(wrapper).trigger('click')
    expect(code(wrapper, 'input')).toBe('"later"')
  })
})

describe('GhostToolCall slots', () => {
  it('passes values and text', () => {
    const input = { a: 1 }
    const seen: Record<string, unknown>[] = []
    const record = (name: string) => (props: Record<string, unknown>) => {
      // The footer also runs to see whether it is empty.
      if (seen.at(-1)?.['slot'] !== name) seen.push({ slot: name, ...props })
      return name
    }
    const wrapper = mountCall(
      { status: 'failed', input, output: 'No', defaultOpen: true },
      {
        label: record('label'),
        input: record('input'),
        output: record('output'),
        footer: record('footer'),
      },
    )
    expect(seen).toEqual([
      { slot: 'label', name: 'delete_file', status: 'failed', open: true },
      { slot: 'input', value: input, text: '{\n  "a": 1\n}' },
      { slot: 'output', value: 'No', text: 'No', status: 'failed' },
      { slot: 'footer', status: 'failed' },
    ])
    expect(part(wrapper, 'name').text()).toBe('label')
    expect(part(wrapper, 'status').text()).toBe('Failed')
  })

  it('leaves the footer out while its slot is empty', async () => {
    const wrapper = mountCall(
      { status: 'complete' },
      {
        footer: ({ status }: { status: string }) =>
          status === 'failed' ? h('button', 'Retry') : undefined,
      },
    )
    expect(part(wrapper, 'footer').exists()).toBe(false)
    await wrapper.setProps({ status: 'failed' })
    expect(part(wrapper, 'footer').text()).toBe('Retry')
  })
})

describe('GhostToolCall attributes and ref', () => {
  it('passes attributes to the root and keeps its own', () => {
    const wrapper = mountCall({
      id: 'x',
      class: 'mine',
      'data-part': 'other',
    })
    expect(wrapper.attributes()).toMatchObject({
      id: 'x',
      class: 'ghost-tool-call mine',
      'data-part': 'root',
    })
  })

  it('exposes the root and the details button', () => {
    const wrapper = mountCall()
    const exposed = wrapper.vm as unknown as GhostToolCallExposed
    expect(exposed.element).toBe(wrapper.element)
    exposed.focus()
    expect(document.activeElement).toBe(trigger(wrapper).element)
    exposed.blur()
    expect(document.activeElement).toBe(document.body)
  })
})
