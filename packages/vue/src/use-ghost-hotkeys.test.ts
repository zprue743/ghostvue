import { mount } from '@vue/test-utils'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  KeepAlive,
  nextTick,
  ref,
  shallowRef,
  type Component,
  type VNode,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import {
  GhostDialog,
  GhostDialogContent,
  GhostPopover,
  GhostPopoverContent,
  useGhostHotkeys,
  type GhostHotkey,
  type UseGhostHotkeysOptions,
} from './index'
import { ghostKbdNavigator } from './use-ghost-kbd'

const mounted: ReturnType<typeof mount>[] = []
let warn: MockInstance<typeof console.warn>

function show(children: () => VNode | VNode[]) {
  const wrapper = mount(
    defineComponent({ setup: () => () => h('main', [children()].flat()) }),
    { attachTo: document.body },
  )
  mounted.push(wrapper)
  return wrapper
}

/** A component with one group of shortcuts around its slot. */
function group(
  hotkeys: Parameters<typeof useGhostHotkeys>[0],
  options?: UseGhostHotkeysOptions,
): Component {
  return defineComponent((_props, { slots }) => {
    useGhostHotkeys(hotkeys, options)
    return () => h('div', slots['default']?.())
  })
}

const answer = (name: string, log: string[]): GhostHotkey => ({
  keys: 's',
  handler: () => log.push(name),
})

function press(
  key: string,
  target: EventTarget = document.body,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    code: /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : '',
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

function element(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector)
  if (!found) throw new Error(`Missing ${selector}`)
  return found
}

const settle = async () => {
  await nextTick()
  await nextTick()
}

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  vi.spyOn(ghostKbdNavigator, 'read').mockReturnValue({
    platform: 'Win32',
    userAgent: '',
  })
})

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('one handler for one press', () => {
  it('runs it after preventDefault', () => {
    const handler = vi.fn((event: KeyboardEvent) => event.defaultPrevented)
    show(() => h(group([{ keys: ['mod', 'k'], handler }])))
    const event = press('k', document.body, { ctrlKey: true })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveReturnedWith(true)
    expect(event.defaultPrevented).toBe(true)
    expect(press('x').defaultPrevented).toBe(false)
  })

  it.each(['together', 'one after the other'])(
    'answers with the innermost of three nested groups mounted %s',
    async (how) => {
      const log: string[] = []
      const shown = ref(how === 'together' ? 3 : 1)
      const [Page, Panel, Row] = ['page', 'panel', 'row'].map((name) =>
        group([answer(name, log)]),
      ) as [Component, Component, Component]
      show(() =>
        h(Page, null, () =>
          shown.value > 1
            ? h(Panel, null, () => (shown.value > 2 ? h(Row) : null))
            : null,
        ),
      )
      for (let count = shown.value; count <= 3; count += 1) {
        shown.value = count
        await nextTick()
      }
      press('s')
      expect(log).toEqual(['row'])
      shown.value = 2
      await nextTick()
      press('s')
      expect(log).toEqual(['row', 'panel'])
    },
  )

  it('answers with the last of two equal shortcuts in one list', () => {
    const log: string[] = []
    show(() => h(group([answer('first', log), answer('second', log)])))
    press('s')
    expect(log).toEqual(['second'])
  })

  it('reports a tie once, and not when `within` decides', async () => {
    const log: string[] = []
    const keys = ['mod', 'j']
    const inner = shallowRef<HTMLElement | null>(null)
    const host = ref(true)
    show(() => [
      h(group([{ keys, handler: () => log.push('page') }])),
      h('button', {
        id: 'inner',
        ref: (node) => {
          inner.value = node as HTMLElement | null
        },
      }),
      h(group([{ keys, handler: () => log.push('inner') }], { within: inner })),
      host.value
        ? h(group([{ keys, handler: () => log.push('other') }]))
        : h('i'),
    ])
    press('j', element('#inner'), { ctrlKey: true })
    expect(log).toEqual(['inner'])
    expect(warn).not.toHaveBeenCalled()
    press('j', document.body, { ctrlKey: true })
    press('j', document.body, { ctrlKey: true })
    expect(log).toEqual(['inner', 'other', 'other'])
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain('GHOST231')
    host.value = false
    await nextTick()
    press('j', document.body, { ctrlKey: true })
    expect(log.at(-1)).toBe('page')
  })
})

describe('within and disabled', () => {
  it('answers only while focus is inside the element', async () => {
    const log: string[] = []
    const target = shallowRef<HTMLElement | null>(null)
    show(() => [
      h('section', { id: 'panel' }, [h('button', { id: 'in' })]),
      h('button', { id: 'out' }),
      h(group([answer('panel', log)], { within: target })),
    ])
    press('s', element('#in'))
    expect(log).toEqual([])
    target.value = element('#panel')
    await nextTick()
    press('s', element('#out'))
    expect(log).toEqual([])
    press('s', element('#in'))
    expect(log).toEqual(['panel'])
  })

  it('lets the outer shortcut answer for a disabled inner one', () => {
    const log: string[] = []
    const all = ref(false)
    const one = ref(true)
    show(() =>
      h(group([answer('page', log)]), null, () =>
        h(
          group([{ ...answer('inner', log), disabled: one }], {
            disabled: () => all.value,
          }),
        ),
      ),
    )
    press('s')
    one.value = false
    press('s')
    all.value = true
    press('s')
    expect(log).toEqual(['page', 'inner', 'page'])
  })

  it('reads a changed list at the time of the press', () => {
    const log: string[] = []
    const list = shallowRef([answer('old', log)])
    show(() => h(group(list)))
    list.value = [answer('new', log)]
    press('s')
    expect(log).toEqual(['new'])
  })
})

describe('presses that are ignored', () => {
  it('leaves handled, repeated and composing presses alone', () => {
    const handler = vi.fn()
    show(() => [
      h(group([{ keys: 'enter', handler, allowInEditable: true }])),
      h('input', {
        id: 'handled',
        onKeydown: (event: Event) => {
          event.preventDefault()
        },
      }),
      h('input', { id: 'plain' }),
    ])
    press('Enter', element('#handled'))
    const plain = element('#plain')
    press('Enter', plain, { repeat: true })
    press('Enter', plain, { isComposing: true })
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- WebKit reports an IME key this way.
    press('Enter', plain, { keyCode: 229 })
    expect(handler).not.toHaveBeenCalled()
    press('Enter', plain)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it.each([
    '<input>',
    '<input type="email">',
    '<input type="number">',
    '<textarea></textarea>',
    '<select></select>',
    '<div contenteditable=""><b></b></div>',
    '<div contenteditable="plaintext-only"><b></b></div>',
  ])('does not intercept typing in %s', (markup) => {
    const typed = vi.fn()
    const allowed = vi.fn()
    show(() => [
      h(
        group([
          { keys: ['mod', 'b'], handler: typed },
          { keys: ['mod', 'k'], handler: allowed, allowInEditable: true },
        ]),
      ),
      h('div', { id: 'host', innerHTML: markup }),
    ])
    const field = element('#host b, #host > :first-child')
    const target = field.querySelector('b') ?? field
    press('b', target, { ctrlKey: true })
    press('k', target, { ctrlKey: true })
    expect(typed).not.toHaveBeenCalled()
    expect(allowed).toHaveBeenCalledTimes(1)
  })

  it.each(['checkbox', 'radio', 'range', 'color', 'file'])(
    'answers on an input of type %s',
    (type) => {
      const handler = vi.fn()
      show(() => [h(group([{ keys: 'n', handler }])), h('input', { type })])
      press('n', element('input'))
      expect(handler).toHaveBeenCalledTimes(1)
    },
  )

  it('sees the real target in an open shadow root', () => {
    const handler = vi.fn()
    show(() => [h(group([{ keys: 'n', handler }])), h('div', { id: 'host' })])
    const root = element('#host').attachShadow({ mode: 'open' })
    root.innerHTML = '<input><button></button>'
    press('n', root.querySelector('input') ?? undefined)
    expect(handler).not.toHaveBeenCalled()
    press('n', root.querySelector('button') ?? undefined)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it.each([
    'menu',
    'menubar',
    'listbox',
    'tree',
    'combobox',
    'grid',
    'treegrid',
  ])('leaves single characters to a %s', (role) => {
    const typed = vi.fn()
    const command = vi.fn()
    show(() => [
      h(
        group([
          { keys: 'd', handler: typed, allowInEditable: true },
          { keys: ['shift', 'd'], handler: typed, allowInEditable: true },
          { keys: ['mod', 'd'], handler: command },
        ]),
      ),
      h('div', { role }, [h('span', { id: 'item', tabindex: -1 })]),
    ])
    press('d', element('#item'))
    press('D', element('#item'), { shiftKey: true })
    expect(typed).not.toHaveBeenCalled()
    press('d', element('#item'), { ctrlKey: true })
    expect(command).toHaveBeenCalledTimes(1)
  })

  it.each([
    '<button></button>',
    '<a href="#x"></a>',
    '<details><summary></summary></details>',
    '<input type="checkbox">',
    '<div role="switch" tabindex="0"></div>',
  ])('leaves Enter and Space to %s', (markup) => {
    const handler = vi.fn()
    show(() => [
      h(
        group([
          { keys: 'enter', handler },
          { keys: 'space', handler },
        ]),
      ),
      h('div', { id: 'host', innerHTML: markup }),
    ])
    const target =
      document.querySelector('summary') ?? element('#host > :first-child')
    expect(press('Enter', target).defaultPrevented).toBe(false)
    expect(press(' ', target).defaultPrevented).toBe(false)
    expect(handler).not.toHaveBeenCalled()
    press('Enter')
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('leaves the keys that move a native slider or radio group', () => {
    const handler = vi.fn()
    const keys = ['right', 'home', 'pageup'].flatMap((key) => [
      { keys: key, handler },
      { keys: ['mod', key], handler },
    ])
    show(() => [
      h(group(keys)),
      h('input', { id: 'range', type: 'range' }),
      h('input', { id: 'radio', type: 'radio' }),
    ])
    for (const key of ['ArrowRight', 'Home', 'PageUp']) {
      expect(press(key, element('#range')).defaultPrevented).toBe(false)
    }
    expect(press('ArrowRight', element('#radio')).defaultPrevented).toBe(false)
    expect(handler).not.toHaveBeenCalled()
    // Keys that the focused input does not use, and combinations, still answer.
    press('Home', element('#radio'))
    press('ArrowRight', element('#range'), { ctrlKey: true })
    press('ArrowRight')
    expect(handler).toHaveBeenCalledTimes(3)
  })

  it.each(['before', 'after'])(
    'leaves Escape to a popover opened %s the shortcut',
    async (when) => {
      const handler = vi.fn()
      const open = ref(when === 'before')
      const registered = ref(when === 'after')
      const Escape = group([{ keys: 'esc', handler }])
      show(() => [
        registered.value ? h(Escape) : h('i'),
        h(
          GhostPopover,
          {
            open: open.value,
            'onUpdate:open': (value: boolean) => (open.value = value),
          },
          () => h(GhostPopoverContent, { 'aria-label': 'Info' }, () => 'Body'),
        ),
      ])
      await settle()
      registered.value = true
      open.value = true
      await settle()
      press('Escape')
      await settle()
      expect(open.value).toBe(false)
      expect(handler).not.toHaveBeenCalled()
      press('Escape')
      expect(handler).toHaveBeenCalledTimes(1)
    },
  )
})

describe('an open modal', () => {
  const dialog = (open: boolean, content: () => VNode[]) =>
    h(GhostDialog, { open }, () =>
      h(GhostDialogContent, { 'aria-label': 'Edit' }, content),
    )

  it('blocks what is behind it, also a component that renders it', async () => {
    const log: string[] = []
    const open = ref(true)
    show(() =>
      h(group([answer('page', log)]), null, () =>
        dialog(open.value, () => [h('button', 'Save')]),
      ),
    )
    await settle()
    press('s', element('[role="dialog"] button'))
    expect(log).toEqual([])
    open.value = false
    await settle()
    press('s')
    expect(log).toEqual(['page'])
  })

  it('answers from its content, from teleported content and by `within`', async () => {
    const log: string[] = []
    const layer = ref<'content' | 'popover' | 'within' | 'none'>('content')
    const save = shallowRef<HTMLElement | null>(null)
    const FromContent = group([answer('content', log)])
    const FromPopover = group([answer('popover', log)])
    const FromWithin = group([answer('within', log)], { within: save })
    show(() => [
      layer.value === 'within' ? h(FromWithin) : h('i'),
      dialog(true, () => [
        h('button', {
          id: 'save',
          ref: (node) => {
            save.value = node as HTMLElement | null
          },
        }),
        layer.value === 'content' ? h(FromContent) : h('i'),
        h(GhostPopover, { open: layer.value === 'popover' }, () =>
          h(GhostPopoverContent, { 'aria-label': 'More' }, () =>
            h(FromPopover),
          ),
        ),
      ]),
    ])
    for (const next of ['content', 'popover', 'within', 'none'] as const) {
      layer.value = next
      await settle()
      press('s', element('#save'))
    }
    expect(log).toEqual(['content', 'popover', 'within'])
  })
})

describe('lifecycle', () => {
  const isOurs = (call: readonly unknown[]) => call[0] === 'keydown'

  it('shares one listener and removes it with the last group', async () => {
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    const count = ref(2)
    const First = group([])
    show(() =>
      Array.from({ length: count.value }, (_, key) => h(First, { key })),
    )
    expect(add.mock.calls.filter(isOurs)).toHaveLength(1)
    count.value = 1
    await nextTick()
    expect(remove.mock.calls.filter(isOurs)).toHaveLength(0)
    count.value = 0
    await nextTick()
    expect(remove.mock.calls.filter(isOurs)).toHaveLength(1)
  })

  it('is silent while KeepAlive holds the component', async () => {
    const log: string[] = []
    const remove = vi.spyOn(document, 'removeEventListener')
    const active = ref(true)
    const Route = group([answer('route', log)])
    const Other = defineComponent({ render: () => h('p') })
    show(() => h(KeepAlive, null, () => h(active.value ? Route : Other)))
    press('s')
    active.value = false
    await nextTick()
    expect(remove.mock.calls.filter(isOurs)).toHaveLength(1)
    press('s')
    active.value = true
    await nextTick()
    press('s')
    expect(log).toEqual(['route', 'route'])
  })

  it('does nothing on the server', async () => {
    const add = vi.spyOn(document, 'addEventListener')
    const html = await renderToString(
      createSSRApp(group([{ keys: 'mod+k', handler: vi.fn() }])),
    )
    expect(html).toBe('<div></div>')
    expect(add).not.toHaveBeenCalled()
  })
})

it('reports keys it cannot read, with the array to write', () => {
  show(() => h(group([{ keys: 'mod+p', handler: vi.fn() }])))
  expect(warn).toHaveBeenCalledTimes(1)
  expect(warn.mock.calls[0]?.[0]).toContain('GHOST230')
  expect(warn.mock.calls[0]?.[0]).toContain('["mod","p"]')
})
