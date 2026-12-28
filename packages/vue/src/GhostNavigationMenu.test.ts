// @vitest-environment jsdom
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  type VNode,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostNavigationMenuExposed,
  GhostNavigationMenuProps,
} from './ghost-navigation-menu'
import GhostNavigationMenu from './GhostNavigationMenu.vue'
import GhostNavigationMenuContent from './GhostNavigationMenuContent.vue'
import GhostNavigationMenuItem from './GhostNavigationMenuItem.vue'
import GhostNavigationMenuList from './GhostNavigationMenuList.vue'
import GhostNavigationMenuTrigger from './GhostNavigationMenuTrigger.vue'

enableAutoUnmount(afterEach)

interface Section {
  value: string
  disabled?: boolean
}

let log: unknown[] = []
type MenuProps = GhostNavigationMenuProps & {
  'aria-label'?: string | undefined
}

let warnings: string[] = []

beforeEach(() => {
  vi.useFakeTimers()
  log = []
  warnings = []
  vi.spyOn(console, 'warn').mockImplementation((message) => {
    warnings.push(String(message))
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

function renderItem(section: Section): VNode {
  const { value, disabled = false } = section
  return h(GhostNavigationMenuItem, { key: value, value }, () => [
    h(GhostNavigationMenuTrigger, { disabled, id: `t-${value}` }, () => value),
    h(GhostNavigationMenuContent, null, () => [
      h('a', { href: `#${value}`, id: `l-${value}` }, 'Link'),
      h('p', { id: `p-${value}` }, 'Text'),
    ]),
  ])
}

function mountMenu(props: MenuProps = {}, names = 'a b c') {
  const initial: MenuProps = { 'aria-label': 'Main', ...props }
  const state = reactive({
    props: initial,
    sections: names.split(' ').map((value): Section => ({ value })),
  })
  const component = ref<GhostNavigationMenuExposed | null>(null)
  const wrapper = mount(
    defineComponent({
      setup: () => () => [
        h('button', { id: 'before' }),
        h(
          GhostNavigationMenu,
          {
            ref: component,
            'onUpdate:modelValue': (value: string | undefined) =>
              log.push(value),
            ...state.props,
          },
          () =>
            h(GhostNavigationMenuList, null, () => [
              ...state.sections.map(renderItem),
              h(GhostNavigationMenuItem, { key: 'plain' }, () =>
                h('a', { href: '#plain', id: 'plain' }, 'Plain'),
              ),
            ]),
        ),
        h('button', { id: 'after' }),
      ],
    }),
    { attachTo: document.body },
  )
  // Vue skips a handler for an event from the moment it was attached.
  vi.advanceTimersByTime(1)
  return { wrapper, state, component }
}

function byId(id: string): HTMLElement {
  const element = document.getElementById(id)
  if (!element) throw new Error(`#${id} is not rendered`)
  return element
}

function getPanel(name: string): HTMLElement {
  const panel = byId(`l-${name}`).closest<HTMLElement>('[data-part=content]')
  if (!panel) throw new Error('No panel')
  return panel
}

const openIds = (): string[] =>
  [...document.querySelectorAll('[data-part=content]')].map(
    (panel) => panel.querySelector('a')?.id.slice(2) ?? '',
  )

function point(
  target: Element,
  type: string,
  init: PointerEventInit = {},
): void {
  const event = new PointerEvent(type, {
    bubbles: !/enter|leave/.test(type),
    pointerType: 'mouse',
    movementX: 1,
    ...init,
  })
  // jsdom reads the real clock, not the fake one the menu's timers follow.
  Object.defineProperty(event, 'timeStamp', { value: Date.now() })
  target.dispatchEvent(event)
}

/** The pointer rests on a trigger for `time`. */
async function hover(name: string, time = 100): Promise<void> {
  point(byId(`t-${name}`), 'pointermove')
  await wait(time)
}

async function leave(name: string, time = 300): Promise<void> {
  point(byId(`t-${name}`), 'pointerleave')
  await wait(time)
}

async function wait(time: number): Promise<void> {
  vi.advanceTimersByTime(time)
  await nextTick()
  await nextTick()
}

/** A click of a mouse. `detail` 0 is what a key sends. */
async function click(id: string, init: MouseEventInit = {}): Promise<void> {
  byId(id).dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      detail: 1,
      ...init,
    }),
  )
  await nextTick()
  await nextTick()
}

async function press(key: string): Promise<void> {
  ;(document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  )
  await nextTick()
}

async function focus(id: string): Promise<void> {
  byId(id).focus()
  await nextTick()
  await nextTick()
}

const codes = (): (string | undefined)[] =>
  warnings.map((message) => /GHOST\d+/.exec(message)?.[0])

describe('GhostNavigationMenu', () => {
  it('names the parts and links the trigger to its panel', async () => {
    const { wrapper, component } = mountMenu()
    const nav = wrapper.get('nav')
    expect(component.value?.element).toBe(nav.element)
    expect(nav.attributes()).toMatchObject({
      'aria-label': 'Main',
      tabindex: '-1',
      'data-part': 'root',
      'data-orientation': 'horizontal',
    })
    expect(wrapper.get('ul').attributes('role')).toBe('list')
    const trigger = byId('t-a')
    expect(trigger.getAttribute('type')).toBe('button')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(trigger.hasAttribute('aria-controls')).toBe(false)
    expect(trigger.hasAttribute('aria-haspopup')).toBe(false)

    await click('t-a')
    const panel = wrapper.get('[data-part=content]')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(trigger.getAttribute('aria-controls')).toBe(panel.element.id)
    expect(panel.attributes('role')).toBeUndefined()
    expect(trigger.nextElementSibling).toBe(panel.element)
    expect(
      wrapper
        .findAll('[data-state=open]')
        .map((part) => part.attributes('data-part')),
    ).toEqual(['item', 'trigger', 'content'])
  })

  it('opens one panel at a time and emits once per change', async () => {
    mountMenu()
    await click('t-a')
    await click('t-b')
    expect(openIds()).toEqual(['b'])
    await click('t-b')
    expect(openIds()).toEqual([])
    expect(log).toEqual(['a', 'b', undefined])
  })

  it('adopts a v-model that starts undefined, and obeys one that refuses', async () => {
    const { state } = mountMenu({ modelValue: undefined })
    await click('t-a')
    state.props.modelValue = 'a'
    await nextTick()
    await click('t-b')
    expect(openIds()).toEqual(['a'])
    state.props.modelValue = undefined
    await nextTick()
    expect(openIds()).toEqual([])
    expect(log).toEqual(['a', 'b'])
    expect(codes()).toEqual([])
  })

  it('shows nothing for a value that names no item, and says nothing', async () => {
    const { state } = mountMenu({ modelValue: 'gone' })
    await nextTick()
    expect(openIds()).toEqual([])
    state.sections.push({ value: 'gone' })
    await nextTick()
    expect(openIds()).toEqual(['gone'])
    state.props.modelValue = 'other'
    await nextTick()
    expect(openIds()).toEqual([])
    expect(log).toEqual([])
  })

  it('closes and emits when the open item is removed or disabled', async () => {
    const { state } = mountMenu({ defaultValue: 'a' })
    state.sections.shift()
    await nextTick()
    expect(openIds()).toEqual([])
    await click('t-b')
    state.sections.reverse()
    await nextTick()
    expect(openIds()).toEqual(['b'])
    const [, first] = state.sections
    if (first) first.disabled = true
    await nextTick()
    expect(openIds()).toEqual([])
    expect(log).toEqual([undefined, 'b', undefined])
  })

  it('says nothing when the whole menu goes', async () => {
    const { wrapper } = mountMenu({ defaultValue: 'a' })
    await focus('l-a')
    wrapper.unmount()
    await nextTick()
    expect(log).toEqual([])
  })
})

describe('GhostNavigationMenu hover', () => {
  it('opens after openDelay and closes after closeDelay', async () => {
    mountMenu({ openDelay: 200, closeDelay: 500 })
    await hover('a', 199)
    expect(openIds()).toEqual([])
    await wait(1)
    expect(openIds()).toEqual(['a'])
    await leave('a', 499)
    expect(openIds()).toEqual(['a'])
    await wait(1)
    expect(openIds()).toEqual([])
    expect(log).toEqual(['a', undefined])
  })

  it('stays open while the pointer is on the panel', async () => {
    mountMenu()
    await hover('a')
    await leave('a', 200)
    const panel = getPanel('a')
    point(panel, 'pointerenter')
    await wait(1000)
    expect(openIds()).toEqual(['a'])
    point(panel, 'pointerleave')
    await wait(300)
    expect(openIds()).toEqual([])
  })

  it.each([0, 100, 200, 2000])(
    'a click %i ms after entering leaves the panel open',
    async (time) => {
      mountMenu()
      await hover('a', time)
      await click('t-a')
      expect(openIds()).toEqual(['a'])
      await leave('a', 1000)
      expect(openIds()).toEqual(['a'])
      expect(log).toEqual(['a'])

      // The next one closes it, until the pointer has left the trigger.
      await hover('a')
      await click('t-a')
      await hover('a', 1000)
      expect(openIds()).toEqual([])
      await leave('a')
      await hover('a')
      expect(openIds()).toEqual(['a'])
    },
  )

  it('a key closes what hover opened', async () => {
    mountMenu()
    await hover('a')
    await click('t-a', { detail: 0 })
    expect(openIds()).toEqual([])
  })

  it('moves to another trigger in one update', async () => {
    mountMenu()
    await hover('a')
    await leave('a', 50)
    await hover('b')
    await leave('b', 50)
    await hover('c')
    await wait(1000)
    expect(openIds()).toEqual(['c'])
    expect(log).toEqual(['a', 'b', 'c'])
  })

  it('lets the pointer cross a trigger on its way to the panel, but not rest there', async () => {
    mountMenu()
    await hover('a')
    vi.spyOn(getPanel('a'), 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 50, 600, 200),
    )
    // Slower than both delays, over the next trigger.
    await leave('a', 0)
    let y = 20
    const move = async (): Promise<void> => {
      y += 1
      point(byId('t-b'), 'pointermove', { clientX: 100 + 8 * y, clientY: y })
      await wait(60)
    }
    for (let step = 0; step < 12; step += 1) await move()
    expect(openIds()).toEqual(['a'])
    await wait(40)
    expect(openIds()).toEqual(['b'])
    expect(log).toEqual(['a', 'b'])
  })

  it('never replaces or closes a panel that contains focus', async () => {
    mountMenu()
    await hover('a')
    await focus('l-a')
    await leave('a', 1000)
    await hover('b', 1000)
    expect(openIds()).toEqual(['a'])
    expect(log).toEqual(['a'])
  })

  it.each([
    ['a finger', { pointerType: 'touch' }],
    ['a pen', { pointerType: 'pen' }],
    [
      'content that moves under a still pointer',
      { movementX: 0, movementY: 0 },
    ],
    ['a pointer that drags', { buttons: 1 }],
  ])('does not open for %s', async (_name, init) => {
    mountMenu()
    // jsdom does not take the movement from the options.
    const event = new PointerEvent('pointermove', {
      pointerType: 'mouse',
      ...init,
    })
    const movement = 'movementX' in init ? 0 : 1
    Object.defineProperties(event, {
      movementX: { value: movement },
      movementY: { value: movement },
    })
    byId('t-a').dispatchEvent(event)
    await wait(1000)
    expect(openIds()).toEqual([])
  })

  it('does not open for a disabled trigger, or when it is turned off', async () => {
    const { state } = mountMenu({ openOnHover: false })
    await hover('a', 1000)
    expect(openIds()).toEqual([])
    state.props.openOnHover = true
    const [first] = state.sections
    if (first) first.disabled = true
    await nextTick()
    await hover('a', 1000)
    expect(openIds()).toEqual([])
  })

  it('forgets a hover that an app refused', async () => {
    const { state } = mountMenu({ modelValue: 'none' })
    await hover('a')
    expect(log).toEqual(['a'])
    state.props.modelValue = 'a'
    await nextTick()
    await leave('a', 1000)
    expect(log).toEqual(['a'])
  })

  it('leaves no timer behind', async () => {
    const { wrapper } = mountMenu()
    await hover('a')
    await leave('a', 0)
    await hover('b', 0)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('GhostNavigationMenu focus and dismissal', () => {
  it('Escape closes the panel and returns to its trigger', async () => {
    mountMenu()
    await click('t-a')
    await focus('l-a')
    await press('Escape')
    expect(openIds()).toEqual([])
    expect(document.activeElement).toBe(byId('t-a'))
  })

  it('Escape closes a hovered panel and leaves focus elsewhere alone', async () => {
    mountMenu()
    await focus('before')
    await hover('a')
    await press('Escape')
    expect(openIds()).toEqual([])
    expect(document.activeElement).toBe(byId('before'))
    // The pointer is still on the trigger.
    await hover('a', 1000)
    expect(openIds()).toEqual([])
  })

  it('closes when focus moves out of the item, and leaves it there', async () => {
    mountMenu()
    await focus('t-a')
    expect(openIds()).toEqual([])
    await click('t-a')
    await focus('l-a')
    expect(openIds()).toEqual(['a'])
    await focus('t-b')
    expect(openIds()).toEqual([])
    expect(document.activeElement).toBe(byId('t-b'))
    expect(log).toEqual(['a', undefined])
  })

  it('stays open when focus goes nowhere, to an ancestor, or comes back with the window', async () => {
    mountMenu()
    await click('t-a')
    await focus('l-a')
    byId('l-a').blur()
    byId('l-a').closest('nav')?.focus()
    await nextTick()
    expect(openIds()).toEqual(['a'])

    await click('t-a')
    await focus('before')
    await hover('a')
    byId('before').dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    await nextTick()
    expect(openIds()).toEqual(['a'])
  })

  it('a press on another trigger switches in one update', async () => {
    mountMenu()
    await click('t-a')
    await focus('l-a')
    point(byId('t-b'), 'pointerdown')
    await focus('t-b')
    expect(openIds()).toEqual(['a'])
    await click('t-b')
    expect(openIds()).toEqual(['b'])
    expect(log).toEqual(['a', 'b'])
  })

  it('a press outside closes, and one in the menu does not', async () => {
    mountMenu()
    await click('t-a')
    point(byId('plain'), 'pointerdown')
    point(byId('p-a'), 'pointerdown')
    await nextTick()
    expect(openIds()).toEqual(['a'])
    point(byId('after'), 'pointerdown')
    await nextTick()
    expect(openIds()).toEqual([])
  })

  it('keeps a hovered panel once the user presses in it', async () => {
    mountMenu()
    await hover('a')
    await click('p-a')
    await leave('a', 1000)
    expect(openIds()).toEqual(['a'])
  })

  it('following a link closes the panel and keeps focus in the menu', async () => {
    mountMenu()
    await click('t-a')
    await focus('l-a')
    await click('l-a', { ctrlKey: true })
    expect(openIds()).toEqual(['a'])
    await click('l-a')
    expect(openIds()).toEqual([])
    expect(document.activeElement).toBe(byId('t-a'))

    await click('t-a')
    await click('plain')
    expect(openIds()).toEqual([])
    await click('t-a')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await nextTick()
    expect(openIds()).toEqual([])
  })

  it('stays open after a link with closeOnNavigate off', async () => {
    mountMenu({ closeOnNavigate: false })
    await click('t-a')
    await click('l-a')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await nextTick()
    expect(openIds()).toEqual(['a'])
  })

  it('gives focus to a neighbor when the item with it goes', async () => {
    const { state } = mountMenu({ defaultValue: 'b' })
    await focus('l-b')
    state.sections.splice(1, 1)
    await nextTick()
    expect(document.activeElement).toBe(byId('t-c'))

    await click('t-c')
    await focus('l-c')
    const [, last] = state.sections
    if (last) last.disabled = true
    await nextTick()
    expect(document.activeElement).toBe(byId('t-a'))

    await click('t-a')
    await focus('l-a')
    state.sections.splice(0)
    await nextTick()
    await nextTick()
    expect(document.activeElement?.tagName).toBe('NAV')
    expect(log).toEqual([undefined, 'c', undefined, 'a', undefined])
  })
})

describe('GhostNavigationMenu vertical', () => {
  it('opens by click only and stays open for focus and presses elsewhere', async () => {
    mountMenu({ orientation: 'vertical' })
    await hover('a', 1000)
    expect(openIds()).toEqual([])
    await click('t-a')
    await focus('l-a')
    await focus('after')
    point(byId('after'), 'pointerdown')
    await nextTick()
    expect(openIds()).toEqual(['a'])
    await click('t-b')
    expect(openIds()).toEqual(['b'])
    await focus('l-b')
    await press('Escape')
    expect(openIds()).toEqual([])
    expect(document.activeElement).toBe(byId('t-b'))
  })
})

describe('GhostNavigationMenu diagnostics and SSR', () => {
  it('reports a missing name when the page has another landmark', async () => {
    mountMenu({ 'aria-label': undefined })
    await nextTick()
    await nextTick()
    expect(codes()).toEqual([])
    mountMenu({ 'aria-label': undefined })
    await nextTick()
    await nextTick()
    expect(codes()).toEqual(['GHOST222'])
  })

  it('reports a trigger without content, and values that are missing or repeated', async () => {
    mount(GhostNavigationMenu, {
      attachTo: document.body,
      slots: {
        default: () =>
          h(GhostNavigationMenuList, null, () => [
            h(GhostNavigationMenuItem, { value: 'x' }, () =>
              h(GhostNavigationMenuTrigger, null, () => 'X'),
            ),
            renderItem({ value: 'y' }),
            h(GhostNavigationMenuItem, { value: 'y' }, () => [
              h(GhostNavigationMenuTrigger, null, () => 'Y'),
              h(GhostNavigationMenuContent),
            ]),
            h(GhostNavigationMenuItem, null, () => [
              h(GhostNavigationMenuTrigger, null, () => 'Z'),
              h(GhostNavigationMenuContent),
            ]),
          ]),
      },
    })
    await nextTick()
    await nextTick()
    expect(codes().sort()).toEqual(['GHOST223', 'GHOST224', 'GHOST224'])
    await click('t-y')
    expect(openIds()).toEqual(['y'])
  })

  it('parts outside their parent throw', () => {
    for (const part of [
      GhostNavigationMenuList,
      GhostNavigationMenuItem,
      GhostNavigationMenuTrigger,
      GhostNavigationMenuContent,
    ]) {
      expect(() => mount(part)).toThrow(/must be used inside/)
    }
  })

  it('renders a panel on the server only when it is open, and hydrates', async () => {
    const render = (value?: string) =>
      createSSRApp({
        render: () =>
          h(
            GhostNavigationMenu,
            { 'aria-label': 'Main', defaultValue: value },
            () =>
              h(GhostNavigationMenuList, null, () =>
                renderItem({ value: 'a' }),
              ),
          ),
      })
    expect(await renderToString(render())).not.toContain('data-part="content"')
    const html = await renderToString(render('a'))
    expect(html).toContain('data-part="content"')

    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const host = document.createElement('div')
    host.innerHTML = html
    document.body.append(host)
    render('a').mount(host)
    await nextTick()
    expect(error).not.toHaveBeenCalled()
    expect(warnings).toEqual([])
    expect(byId('t-a').getAttribute('aria-controls')).toBe(
      host.querySelector('[data-part=content]')?.id,
    )
  })
})
